import LoadingOverlay from "@/components/loading-layout";
import { useAppTheme } from "@/context/ThemeContext";
import useHideBottomBar from "@/hooks/use-hiden-bottom-bar";
import { getPosts } from "@/services/post-service";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, FlatList, Image, SafeAreaView, Text, TextInput, TouchableOpacity, View } from "react-native";

export default function ScanScreen() {
    // Man hinh tim/quet nhanh: chon anh hoac chup anh roi tim bai lien quan.
    useHideBottomBar();

    const { colors } = useAppTheme();
    const [image, setImage] = useState<string | null>(null);
    const [query, setQuery] = useState('');
    const [posts, setPosts] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        const loadPosts = async () => {
            // Tai danh sach bai de loc theo tu khoa nguoi dung nhap.
            setIsLoading(true);
            try {
                const data = await getPosts(50);
                setPosts(data?.posts || []);
            } catch (error: any) {
                Alert.alert('Lỗi', error.message || 'Không thể tải bài viết.');
            } finally {
                setIsLoading(false);
            }
        };

        loadPosts();
    }, []);

    const pickImage = async () => {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            quality: 0.7,
        });

        if (!result.canceled) {
            setImage(result.assets[0].uri);
        }
    };

    const takePhoto = async () => {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (permission.status !== 'granted') {
            Alert.alert('Thông báo', 'Bạn cần cấp quyền camera để quét vật phẩm.');
            return;
        }

        const result = await ImagePicker.launchCameraAsync({
            allowsEditing: true,
            quality: 0.7,
        });

        if (!result.canceled) {
            setImage(result.assets[0].uri);
        }
    };

    const filteredPosts = posts.filter((post) => {
        const cleanQuery = query.trim().toLowerCase();
        if (!cleanQuery) return true;

        return (
            post.title?.toLowerCase().includes(cleanQuery) ||
            post.location?.toLowerCase().includes(cleanQuery) ||
            post.province?.name?.toLowerCase().includes(cleanQuery) ||
            post.ward?.name?.toLowerCase().includes(cleanQuery)
        );
    });

    return (
        <SafeAreaView className="flex-1" style={{ backgroundColor: colors.background }}>
            <View className="flex-row items-center px-5 py-4 border-b" style={{ borderColor: colors.border, backgroundColor: colors.surface }}>
                <TouchableOpacity onPress={() => router.back()} className="mr-4">
                    <Ionicons name="arrow-back" size={26} color={colors.text} />
                </TouchableOpacity>
                <Text className="text-xl font-[Nunito-Bold]" style={{ color: colors.text }}>Quét vật phẩm</Text>
            </View>

            <FlatList
                data={filteredPosts}
                keyExtractor={(item) => item.id}
                contentContainerStyle={{ padding: 20, paddingBottom: 80 }}
                ListHeaderComponent={
                    <View>
                        <TouchableOpacity
                            className="h-[220px] rounded-[18px] border items-center justify-center overflow-hidden"
                            style={{ borderColor: colors.border, backgroundColor: colors.surface }}
                            onPress={pickImage}
                        >
                            {image ? (
                                <Image source={{ uri: image }} className="w-full h-full" resizeMode="cover" />
                            ) : (
                                <View className="items-center">
                                    <Ionicons name="scan-outline" size={48} color={colors.tint} />
                                    <Text className="mt-3 font-[Nunito-Bold]" style={{ color: colors.text }}>Chọn hoặc chụp ảnh vật phẩm</Text>
                                </View>
                            )}
                        </TouchableOpacity>

                        <View className="flex-row gap-3 my-4">
                            <TouchableOpacity className="flex-1 flex-row items-center justify-center py-3 rounded-xl" style={{ backgroundColor: colors.tint }} onPress={takePhoto}>
                                <Ionicons name="camera-outline" size={18} color="#fff" />
                                <Text className="ml-2 text-white font-[Nunito-Bold]">Camera</Text>
                            </TouchableOpacity>
                            <TouchableOpacity className="flex-1 flex-row items-center justify-center py-3 rounded-xl border" style={{ borderColor: colors.border, backgroundColor: colors.surface }} onPress={pickImage}>
                                <Ionicons name="image-outline" size={18} color={colors.text} />
                                <Text className="ml-2 font-[Nunito-Bold]" style={{ color: colors.text }}>Thư viện</Text>
                            </TouchableOpacity>
                        </View>

                        <View className="flex-row items-center rounded-2xl px-4 border mb-4" style={{ borderColor: colors.border, backgroundColor: colors.surface }}>
                            <Ionicons name="search" size={20} color={colors.secondaryText} />
                            <TextInput
                                className="flex-1 ml-2 py-3 font-[Nunito-Regular]"
                                style={{ color: colors.text }}
                                placeholder="Nhập tên, địa điểm hoặc khu vực để lọc kết quả"
                                placeholderTextColor={colors.secondaryText}
                                value={query}
                                onChangeText={setQuery}
                            />
                        </View>
                    </View>
                }
                ListEmptyComponent={
                    <View className="items-center py-10">
                        <Ionicons name="search-outline" size={36} color={colors.secondaryText} />
                        <Text className="mt-3 font-[Nunito-SemiBold]" style={{ color: colors.secondaryText }}>Không có bài viết phù hợp</Text>
                    </View>
                }
                renderItem={({ item }) => (
                    <TouchableOpacity
                        className="flex-row mb-4 rounded-[16px] p-3 border"
                        style={{ backgroundColor: colors.surface, borderColor: colors.border }}
                        onPress={() => router.push({ pathname: '/post/detail-post', params: { id: item.id } })}
                    >
                        <Image source={{ uri: item.image }} className="w-20 h-20 rounded-xl mr-3" />
                        <View className="flex-1">
                            <Text numberOfLines={1} className="font-[Nunito-Bold] text-base" style={{ color: colors.text }}>{item.title}</Text>
                            <Text numberOfLines={2} className="text-sm mt-1 font-[Nunito-Regular]" style={{ color: colors.secondaryText }}>{item.location}</Text>
                            <Text className="text-xs mt-2 font-[Nunito-Bold]" style={{ color: colors.tint }}>{item.time}</Text>
                        </View>
                    </TouchableOpacity>
                )}
            />
            <LoadingOverlay isLoading={isLoading} />
        </SafeAreaView>
    );
}
