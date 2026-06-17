import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
    Alert,
    FlatList,
    Image,
    KeyboardAvoidingView,
    Modal,
    Platform,
    ScrollView,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getPostById, updatePost } from "../../services/post-service";

import MapView, { Marker } from 'react-native-maps';

import { auth } from "../../configs/firebase-config";

import provinceData from "../../assets/data/provinces.json";
import wardData from "../../assets/data/wards.json";

import LoadingOverlay from "@/components/loading-layout";
import { useAppTheme } from "@/context/ThemeContext";
import * as Location from 'expo-location';
import { isMatchLocation } from "../../services/utilities-service";

type AddessItem = {
    id: number;
    name: string;
}

type Coords = {
    latitude: number;
    longitude: number;
}

export default function UpdatePostScreen() {
    // Man hinh sua bai viet, tai du lieu cu roi cap nhat lai len Firestore.
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(true);
    const { colors } = useAppTheme();

    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [location, setLocation] = useState('');
    const [type, setType] = useState<'lost' | 'found'>('lost');
    const [image, setImage] = useState<string | null>(null);
    const [isUrgent, setIsUrgent] = useState(false);

    const [provinces, setProvinces] = useState<any[]>([]);
    const [wards, setWards] = useState<any[]>([]);

    const [selectedProvince, setSelectedProvince] = useState<AddessItem | null>(null);
    const [selectedWard, setSelectedWard] = useState<AddessItem | null>(null);

    const [showMap, setShowMap] = useState(false);
    const mapRef = useRef<MapView>(null);
    const [coords, setCoords] = useState<Coords | null>(null);

    const [modalVisible, setModalVisible] = useState(false);
    const [modalType, setModalType] = useState<'province' | 'ward'>('province');


    const pickImage = async () => {
        let result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            aspect: [4, 3],
            quality: 0.5,
        });

        if (!result.canceled) {
            setImage(result.assets[0].uri);
        }
    };

    useEffect(() => {
        setProvinces(provinceData);
        fetchPost();
        // Chi lay bai mot lan khi vao man hinh sua.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const fetchPost = async () => {
        // Lay bai hien tai de dien vao form sua.
        setIsLoading(true);
        try {
            const fetch_post: any = await getPostById(id as string);
            if (!fetch_post) {
                Alert.alert('Lỗi', 'Không tìm thấy bài viết.');
                router.back();
                return;
            }
            setTitle(fetch_post.title);
            setDescription(fetch_post.description);
            setLocation(fetch_post.location);
            setType(fetch_post.type);
            setImage(fetch_post.image);
            setIsUrgent(!!fetch_post.isUrgent);
            setSelectedProvince({
                id: fetch_post.provinceId,
                name: fetch_post.provinceName
            });
            setSelectedWard({
                id: fetch_post.wardId,
                name: fetch_post.wardName
            });
            if(fetch_post.geo){
                setCoords({
                latitude: fetch_post.geo.lat,
                longitude: fetch_post.geo.lng,
            })
        }
        } catch (error) {
            console.error('Lỗi lúc lấy bài viết: ' + error);
            Alert.alert('Lỗi', 'Không thể lấy bài viết. Vui lòng thử lại.');
        }
        setIsLoading(false);
    };


    const handleSubmit = async () => {
        // Validate form va goi service updatePost.
        if (!title || !selectedProvince || !selectedWard || !image || !location) {
            Alert.alert('Thiếu thông tin', 'Vui lòng nhập tiêu đề, địa điểm và chọn ảnh.');
            return;
        }

        if (!auth.currentUser) {
            Alert.alert('Lỗi', 'Bạn cần đăng nhập để thực hiện chức năng này.');
            return;
        }

        setIsLoading(true);
        try {
            await updatePost(id as string, {
                title,
                description,
                location,
                province: selectedProvince,
                ward: selectedWard,
                coords: coords,
                type,
                image: image,
                isUrgent,
            });

            Alert.alert('Thành công', 'Bài viết đã được đăng!');
            router.back();
        } catch (error) {
            console.error('Lỗi lúc đăng bài: ' + error);
            Alert.alert('Lỗi', 'Không thể đăng bài. Vui lòng thử lại.');
        } finally {
            setIsLoading(false);
        }
    };

    const openAddressModal = (type: 'province' | 'ward') => {
        if (type === 'ward' && !selectedProvince) {
            Alert.alert('Thông báo', 'Vui lòng chọn Tỉnh/Thành phố trước.');
            return;
        }
        setModalType(type);
        setModalVisible(true);
    };

    const handleSelectAddress = (item: any) => {
        // Chon tinh/phuong xa, neu doi tinh thi reset phuong xa.
        if (modalType === 'province') {
            setSelectedProvince({ id: item.code, name: item.name });
            setSelectedWard(null);

            const wardList = wardData.filter((w: any) => w.province_code === item.code);
            setWards(wardList);
        } else {
            setSelectedWard({ id: item.code, name: item.name });
        }
        setModalVisible(false);
    };

    const getLocation = async (showAlert = false) => {
        try {
            const servicesEnabled = await Location.hasServicesEnabledAsync();
            if (!servicesEnabled) {
                if (showAlert) {
                    Alert.alert('Chưa bật vị trí', 'Vui lòng bật dịch vụ vị trí trên thiết bị hoặc chạm trực tiếp trên bản đồ để ghim vị trí.');
                }
                return;
            }

            let { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') {
                if (showAlert) {
                    Alert.alert('Lỗi', 'Không có quyền truy cập vị trí');
                }
                return;
            }
            let location = await Location.getLastKnownPositionAsync();

            if (!location) {
                location = await Location.getCurrentPositionAsync({
                    accuracy: Location.Accuracy.Balanced,
                    mayShowUserSettingsDialog: true,
                });
            }

            const currentCoords = {
                latitude: location.coords.latitude,
                longitude: location.coords.longitude,
            }

            setCoords(currentCoords);

            if (mapRef.current) {
                mapRef.current.animateToRegion({
                    latitude: location.coords.latitude,
                    longitude: location.coords.longitude,
                    latitudeDelta: 0.05,
                    longitudeDelta: 0.05,
                });
            }

            let geocode = await Location.reverseGeocodeAsync(currentCoords);

            if (geocode.length > 0) {
                const address = geocode[0];

                const curProvince = address.region || address.city;
                const curWard = address.subregion || address.city;
                if (curProvince) {
                    const matchedProvince = provinceData.find(p => isMatchLocation(p.name, curProvince));
                    if (matchedProvince) {
                        setSelectedProvince({ id: matchedProvince.code, name: matchedProvince.name });
                        setWards(wardData.filter(w => w.province_code === matchedProvince.code));

                        if (curWard) {
                            const matchedWard = wardData.find(w => isMatchLocation(w.name, curWard) && w.province_code === matchedProvince.code);
                            if (matchedWard) {
                                setSelectedWard({ id: matchedWard.code, name: matchedWard.name });
                            }
                        }
                        if (address.street) {
                            setLocation(address.street);
                        }
                    }
                }

            }
        } catch {
            if (showAlert) {
                Alert.alert('Không thể lấy vị trí', 'Thiết bị chưa cung cấp được vị trí hiện tại. Bạn vẫn có thể chạm trực tiếp trên bản đồ để ghim vị trí.');
            }
        }
    }

    const openMap = () => {
        setShowMap(true);

        if (!coords) {
            getLocation(true);
        }
    }

    return (
        <SafeAreaView className="flex-1" style={{ backgroundColor: colors.background }}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
            >
                <View className="flex-row justify-between items-center px-5 py-[15px] border-b" style={{ borderColor: colors.border }}>
                    <TouchableOpacity onPress={() => router.back()}>
                        <Ionicons name="close" size={28} color={colors.text} />
                    </TouchableOpacity>
                    <Text className="text-[18px] font-bold" style={{ color: colors.text }}>Chỉnh sửa bài viết</Text>
                    <TouchableOpacity onPress={handleSubmit} disabled={isLoading}>
                        <Text className="text-base font-bold" style={{ color: colors.tint }}>Lưu</Text>
                    </TouchableOpacity>
                </View>

                <ScrollView contentContainerStyle={{ padding: 20 }}>

                    <View className="flex-row mb-5 gap-[15px]">
                        <TouchableOpacity
                            className="flex-1 py-3 rounded-[10px] items-center border"
                            style={{ 
                                backgroundColor: type === 'lost' ? (colors.error + '1A') : colors.muted,
                                borderColor: type === 'lost' ? colors.error : 'transparent'
                            }}
                            onPress={() => setType('lost')}
                        >
                            <Text className="font-bold" style={{ color: type === 'lost' ? colors.text : colors.secondaryText }}>MẤT ĐỒ</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            className="flex-1 py-3 rounded-[10px] items-center border"
                            style={{ 
                                backgroundColor: type === 'found' ? (colors.tint + '1A') : colors.muted,
                                borderColor: type === 'found' ? colors.tint : 'transparent'
                            }}
                            onPress={() => setType('found')}
                        >
                            <Text className="font-bold" style={{ color: type === 'found' ? colors.text : colors.secondaryText }}>NHẶT ĐƯỢC</Text>
                        </TouchableOpacity>
                    </View>

                    <TouchableOpacity
                        className="flex-row items-center p-4 rounded-[14px] border mb-5"
                        style={{
                            backgroundColor: isUrgent ? '#FEF3C7' : colors.surface,
                            borderColor: isUrgent ? '#F59E0B' : colors.border,
                        }}
                        onPress={() => setIsUrgent((value) => !value)}
                    >
                        <View
                            className="w-6 h-6 rounded-lg border items-center justify-center mr-3"
                            style={{ borderColor: isUrgent ? '#F59E0B' : colors.border, backgroundColor: isUrgent ? '#F59E0B' : 'transparent' }}
                        >
                            {isUrgent && <Ionicons name="checkmark" size={16} color="#fff" />}
                        </View>
                        <View className="flex-1">
                            <Text className="font-[Nunito-Bold]" style={{ color: colors.text }}>Tin khẩn</Text>
                            <Text className="text-xs mt-1 font-[Nunito-Regular]" style={{ color: colors.secondaryText }}>
                                Bài viết sẽ được ghim ưu tiên lên đầu danh sách.
                            </Text>
                        </View>
                        <Ionicons name="alert-circle-outline" size={22} color="#F59E0B" />
                    </TouchableOpacity>

                    <TouchableOpacity 
                        className="w-full h-[200px] rounded-[15px] mb-[25px] border border-dashed overflow-hidden" 
                        style={{ backgroundColor: colors.surface, borderColor: colors.border }}
                        onPress={pickImage}
                    >
                        {image ? (
                            <Image source={{ uri: image }} className="w-full h-full" resizeMode="cover" />
                        ) : (
                            <View className="flex-1 justify-center items-center">
                                <Ionicons name="camera" size={40} color={colors.tabIconDefault} />
                                <Text className="mt-[5px]" style={{ color: colors.secondaryText }}>Thêm ảnh</Text>
                            </View>
                        )}
                    </TouchableOpacity>

                    <View className="mb-5">
                        <Text className="text-sm font-semibold" style={{ color: colors.text }}>Khu vực</Text>
                        <View className="gap-[10px]">
                            <TouchableOpacity
                                className="flex-row justify-between items-center p-3 rounded-[10px] border"
                                style={{ backgroundColor: colors.surface, borderColor: colors.border }}
                                onPress={() => openAddressModal('province')}
                            >
                                <Text className="text-sm" style={{ color: selectedProvince ? colors.text : colors.secondaryText }}>
                                    {selectedProvince ? selectedProvince.name : 'Chọn Tỉnh/Thành phố'}
                                </Text>
                                <Ionicons name="chevron-down" size={16} color={colors.icon} />
                            </TouchableOpacity>

                            <TouchableOpacity
                                className="flex-row justify-between items-center p-3 rounded-[10px] border"
                                style={{ backgroundColor: colors.surface, borderColor: colors.border }}
                                onPress={() => openAddressModal('ward')}
                            >
                                <Text className="text-sm" style={{ color: selectedWard ? colors.text : colors.secondaryText }}>
                                    {selectedWard ? selectedWard.name : 'Chọn Phường/Xã (Cơ sở)'}
                                </Text>
                                <Ionicons name="chevron-down" size={16} color={colors.icon} />
                            </TouchableOpacity>
                        </View>
                    </View>

                    <View className="mb-5">
                        <Text className="text-sm font-semibold" style={{ color: colors.text }}>Tiêu đề</Text>
                        <TextInput
                            className="p-3 rounded-[10px] border text-base"
                            style={{ backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }}
                            placeholderTextColor={colors.secondaryText}
                            placeholder="Ví dụ: Tìm thấy ví da màu nâu"
                            value={title}
                            onChangeText={setTitle}
                        />
                    </View>

                    <View className="mb-5">
                        <Text className="text-sm font-semibold" style={{ color: colors.text }}>Ghim định vị: {coords ? <Text style={{ color: colors.success }}>Đã chọn</Text> : <Text style={{ color: colors.error }}>Chưa chọn</Text>}</Text>
                        <TouchableOpacity 
                            className="flex-row justify-between items-center p-3 rounded-[10px] border" 
                            style={{ backgroundColor: colors.icon, borderColor: colors.border }}
                            onPress={() => openMap()} 
                        >
                            <Text className="text-white">Chọn vị trí</Text>
                        </TouchableOpacity>
                    </View>


                    <View className="mb-5">
                        <Text className="text-sm font-semibold" style={{ color: colors.text }}>Địa điểm</Text>
                        <View className="flex-row items-center p-3 rounded-[10px] border" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
                            <Ionicons name="location-outline" size={20} color={colors.icon} className="mr-2" />
                            <TextInput
                                className="flex-1"
                                style={{ color: colors.text }}
                                placeholderTextColor={colors.secondaryText}
                                placeholder="Ví dụ: Canteen B4, Thư viện..."
                                value={location}
                                onChangeText={setLocation}
                            />
                        </View>
                    </View>

                    <View className="mb-5">
                        <Text className="text-sm font-semibold" style={{ color: colors.text }}>Mô tả chi tiết</Text>
                        <TextInput
                            className="p-3 rounded-[10px] border text-base h-[100px]"
                            style={{ backgroundColor: colors.surface, borderColor: colors.border, color: colors.text, textAlignVertical: 'top' }}
                            placeholderTextColor={colors.secondaryText}
                            placeholder="Mô tả thêm về đặc điểm, thời gian..."
                            multiline
                            numberOfLines={4}
                            value={description}
                            onChangeText={setDescription}
                        />
                    </View>

                </ScrollView>
                <Modal visible={modalVisible} animationType="slide" presentationStyle="pageSheet">
                    <View className="flex-1 pt-5" style={{ backgroundColor: colors.background }}>
                        <View className="flex-row justify-between items-center px-5 pb-[15px] border-b" style={{ borderColor: colors.border }}>
                            <Text className="text-[18px] font-bold" style={{ color: colors.text }}>
                                {modalType === 'province' ? 'Chọn Tỉnh/Thành phố' : 'Chọn Phường/Xã'}
                            </Text>
                            <TouchableOpacity onPress={() => setModalVisible(false)}>
                                <Text className="text-base font-semibold" style={{ color: colors.tint }}>Đóng</Text>
                            </TouchableOpacity>
                        </View>

                        <FlatList
                            data={modalType === 'province' ? provinces : wards}
                            keyExtractor={(item) => item.code.toString()}
                            renderItem={({ item }) => (
                                <TouchableOpacity
                                    className="flex-row justify-between items-center py-[15px] px-5 border-b"
                                    onPress={() => handleSelectAddress(item)}
                                    style={{ borderColor: colors.border }}
                                >
                                    <Text className="text-base" style={{ color: colors.text }}>{item.name}</Text>
                                    <Ionicons name="chevron-forward" size={20} color={colors.border} />
                                </TouchableOpacity>
                            )}
                        />
                    </View>
                </Modal>
                <Modal visible={showMap} animationType="slide">
                    <View className="flex-1" >
                        <MapView
                            className="flex-1"
                            initialRegion={coords ? {
                                latitude: coords.latitude,
                                longitude: coords.longitude,
                                latitudeDelta: 0.05,
                                longitudeDelta: 0.05,
                            } : {
                                latitude: 21.0285,
                                longitude: 105.8542,
                                latitudeDelta: 0.05,
                                longitudeDelta: 0.05,
                            }}
                            onPress={(e) => setCoords(e.nativeEvent.coordinate)}
                        >
                            {coords && <Marker coordinate={coords} title="Vị trí vật phẩm" />}
                        </MapView>

                        <View className="absolute bottom-[30px] left-5 right-5 flex-row justify-between gap-[15px]">
                            <TouchableOpacity
                                className="flex-1 p-[15px] rounded-[10px] items-center shadow-md elevation-5"
                                style={{ backgroundColor: colors.surface }}
                                onPress={() => setShowMap(false)}
                            >
                                <Text style={{ color: colors.text }}>Hủy</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                className="flex-1 p-[15px] rounded-[10px] items-center shadow-md elevation-5"
                                style={{ backgroundColor: colors.tint }}
                                onPress={() => setShowMap(false)}
                            >
                                <Text className="text-white font-bold">Xác nhận</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </Modal>
            </KeyboardAvoidingView>
            <LoadingOverlay isLoading={isLoading} />
        </SafeAreaView>
    );
}

