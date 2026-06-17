import LoadingOverlay from "@/components/loading-layout";
import { auth } from "@/configs/firebase-config";
import { DEFAULT_AVATAR, userType } from "@/constants/user";
import { useAppTheme } from "@/context/ThemeContext";
import useHideBottomBar from "@/hooks/use-hiden-bottom-bar";
import { changePassword, getUserById, updateAccount } from "@/services/user-service";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from 'expo-image-picker';
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Image, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function EditProfile() {
    useHideBottomBar();

    const [isLoading, setIsLoading] = useState(true);
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [avatar, setAvatar] = useState<string | null>(null);

    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [user, setUser] = useState<userType | null>(null);

    const {colors} = useAppTheme();

    useEffect(() => {
        const loadUser = async () => {
            setIsLoading(true);
            try {
                const currentUser = await getUserById(auth.currentUser?.uid || '');

                if (currentUser) {
                    setUser(currentUser);
                    setName(currentUser.userName || '');
                    setEmail(currentUser.email || '');
                    setAvatar(currentUser.userAvatar || null);
                }
            } catch (error: any) {
                Alert.alert('Lỗi', error.message || 'Không thể tải thông tin tài khoản');
            } finally {
                setIsLoading(false);
            }
        };

        loadUser();
    }, []);

    const pickImage = async () => {
        let result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.5
        })

        if (!result.canceled) {
            setAvatar(result.assets[0].uri);
        }
    }

    const handleSave = async () => {
        setIsLoading(true);
        try {
            await updateAccount({
                name: name.trim(),
                avatar: avatar || null
            });
            Alert.alert('Thành công', 'Cập nhật thông tin thành công');
            router.back();
        } catch (error: any) {
            Alert.alert('Lỗi', error.message);
        } finally {
            setIsLoading(false);
        }
    }

    const handleChangePassword = async () => {
        setIsLoading(true);
        try {
            await changePassword({
                currentPassword: currentPassword.trim(),
                newPassword: newPassword.trim(),
                confirmPassword: confirmPassword.trim()
            });
            Alert.alert('Thành công', 'Đổi mật khẩu thành công');
            setCurrentPassword('');
            setNewPassword('');
            setConfirmPassword('');
        } catch (error: any) {
            Alert.alert('Lỗi', error.message);
        } finally {
            setIsLoading(false);
        }
    }

    return (
        <SafeAreaView className="flex-1" style={{ backgroundColor: colors.background }}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}>

                <View className="flex-row justify-between items-center px-5 py-[15px] border-b" style={{ borderColor: colors.border, backgroundColor: colors.surface }}>
                    <TouchableOpacity onPress={() => router.back()} className="w-[60px] items-center">
                        <Ionicons name="arrow-back" size={26} color={colors.text} />
                    </TouchableOpacity>
                    <Text className="text-[18px] font-bold" style={{ color: colors.text }}>Cài đặt tài khoản</Text>
                    <TouchableOpacity onPress={handleSave} disabled={isLoading} className="w-[60px] items-center">
                        {isLoading ? (
                            <ActivityIndicator size="small" color={colors.tint} />
                        ) : (
                            <Text className="text-base font-bold" style={{color: colors.tint}}>Lưu</Text>
                        )}
                    </TouchableOpacity>
                </View>

                <ScrollView showsVerticalScrollIndicator={false}>

                    <View className="p-5" style={{ backgroundColor: colors.surface }}>
                        <View className="items-center mb-[30px]">
                            <TouchableOpacity onPress={pickImage} className="w-[120px] h-[120px] rounded-full justify-center items-center relative shadow-lg elevation-5 border-[3px]" style={{ backgroundColor: colors.muted, borderColor: colors.surface }}>
                                <Image source={avatar ? { uri: avatar } : DEFAULT_AVATAR} className="w-full h-full rounded-full" />
                                <View className="absolute bottom-0 right-0 w-9 h-9 rounded-full justify-center items-center border-[3px]" style={{ backgroundColor: colors.tint, borderColor: colors.surface }}>
                                    <Ionicons name="camera" size={16} color="#fff" />
                                </View>
                            </TouchableOpacity>
                            <Text className="mt-[15px] text-sm" style={{ color: colors.secondaryText }}>Chạm để đổi ảnh đại diện</Text>
                        </View>

                        <View className="w-full mb-4">
                            <Text className="text-sm font-semibold mb-2 ml-1" style={{ color: colors.secondaryText }}>Tên hiển thị</Text>
                            <TextInput
                                className="p-[15px] rounded-[12px] border text-base"
                                style={{ backgroundColor: colors.background, borderColor: colors.border, color: colors.text }}
                                placeholder="Nhập tên của bạn"
                                placeholderTextColor={colors.secondaryText}
                                value={name}
                                onChangeText={setName}
                            />
                        </View>

                        <View className="w-full mb-4">
                            <Text className="text-sm font-semibold mb-2 ml-1" style={{ color: colors.secondaryText }}>Email</Text>
                            <TextInput
                                className="p-[15px] rounded-[12px] border text-base"
                                style={{ backgroundColor: colors.muted, borderColor: colors.border, color: colors.secondaryText }}
                                value={email || ''}
                                editable={false}
                            />
                        </View>
                    </View>

                    <View className="h-[1px] bg-[#8e8e8e] my-5 w-[50%] mx-auto" />

                    {user?.accountType === 'email' && <View className="p-5" style={{ backgroundColor: colors.surface }}>
                        <View className="flex-row items-center mb-5 gap-2">
                            <Text className="text-[18px] font-bold" style={{ color: colors.text }}>Đổi mật khẩu</Text>
                        </View>

                        <View className="w-full mb-4">
                            <Text className="text-sm font-semibold mb-2 ml-1" style={{ color: colors.secondaryText }}>Mật khẩu hiện tại</Text>
                            <TextInput
                                className="p-[15px] rounded-[12px] border text-base"
                                style={{ backgroundColor: colors.background, borderColor: colors.border, color: colors.text }}
                                placeholder="Nhập mật khẩu cũ..."
                                placeholderTextColor={colors.secondaryText}
                                value={currentPassword}
                                onChangeText={setCurrentPassword}
                                secureTextEntry
                            />
                        </View>

                        <View className="w-full mb-4">
                            <Text className="text-sm font-semibold mb-2 ml-1" style={{ color: colors.secondaryText }}>Mật khẩu mới</Text>
                            <TextInput
                                className="p-[15px] rounded-[12px] border text-base"
                                style={{ backgroundColor: colors.background, borderColor: colors.border, color: colors.text }}
                                placeholder="Tối thiểu 8 ký tự..."
                                placeholderTextColor={colors.secondaryText}
                                value={newPassword}
                                onChangeText={setNewPassword}
                                secureTextEntry
                            />
                        </View>

                        <View className="w-full mb-4">
                            <Text className="text-sm font-semibold mb-2 ml-1" style={{ color: colors.secondaryText }}>Xác nhận mật khẩu mới</Text>
                            <TextInput
                                className="p-[15px] rounded-[12px] border text-base"
                                style={{ backgroundColor: colors.background, borderColor: colors.border, color: colors.text }}
                                placeholder="Nhập lại mật khẩu mới..."
                                placeholderTextColor={colors.secondaryText}
                                value={confirmPassword}
                                onChangeText={setConfirmPassword}
                                secureTextEntry
                            />
                        </View>

                        <TouchableOpacity
                            className="py-[15px] rounded-[12px] items-center mt-2.5 shadow-md elevation-4"
                            style={{ backgroundColor: colors.tint }}
                            onPress={handleChangePassword}
                            disabled={isLoading}
                        >
                            <Text className="text-white text-base font-bold">Cập nhật mật khẩu</Text>
                        </TouchableOpacity>
                    </View>}

                    <View className="h-10" />

                </ScrollView>
            </KeyboardAvoidingView>
            <LoadingOverlay isLoading={isLoading} />
        </SafeAreaView>
    );
}
