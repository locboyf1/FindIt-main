import { AntDesign } from "@expo/vector-icons";
import { Stack, useRouter } from "expo-router";
import { useState } from "react";
import { Alert, Keyboard, KeyboardAvoidingView, Platform, Text, TextInput, TouchableOpacity, TouchableWithoutFeedback, View } from "react-native";


import LoadingOverlay from "@/components/loading-layout";
import { useAppTheme } from "@/context/ThemeContext";
import { registerAccount } from "@/services/user-service";
import { SafeAreaView } from "react-native-safe-area-context";

export default function Register() {
    // Man hinh dang ky tai khoan moi.
    const router = useRouter();
    const { colors } = useAppTheme();  

    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const handleRegister = async () => {
        // Tao account Firebase Auth va document user trong Firestore.
        setIsLoading(true);
        try {
            await registerAccount({
                email : email,
                password : password,
                confirmPassword: confirmPassword,
                userName: name,
            })
            setIsLoading(false);
            Alert.alert('Thông báo', 'Đăng ký thành công');
            router.replace('/(tabs)');
        } catch (error: any) {
            setIsLoading(false);
            Alert.alert('Lỗi', error.message);
        }
    };

    return (
        <SafeAreaView className="flex-1 bg-white" style={{ backgroundColor: colors.background }}>
            <Stack.Screen
                options={{
                    headerShown: false,
                }} />
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}>
                <TouchableWithoutFeedback
                    onPress={Keyboard.dismiss}>
                    <View className="flex-1 justify-center">
                        <View className="w-full items-center justify-center flex-1">
                            <TouchableOpacity onPress={() => router.replace('/auth/login')} className="absolute top-0 left-5">
                                <AntDesign name="left" size={20} color={colors.text} />
                            </TouchableOpacity>

                            <View className="w-[80%] items-center gap-10">
                                <View>
                                    <Text className="text-2xl font-bold" style={{ color: colors.text }}>Đăng ký tài khoản</Text>
                                </View>

                                <View className="w-full">
                                    <Text className="font-semibold mb-2 mt-[15px]" style={{ color: colors.text }}>Tên</Text>
                                    <TextInput className="h-[50px] border rounded-[10px] px-[15px] text-base w-full"
                                        style={{ borderColor: colors.border, color: colors.text }}
                                        placeholder="John Doe"
                                        placeholderTextColor="#999"
                                        value={name}
                                        onChangeText={setName}
                                        autoCapitalize="none"
                                    />
                                </View>

                                <View className="w-full">
                                    <Text className="font-semibold mb-2 mt-[15px]" style={{ color: colors.text }}>Email</Text>
                                    <TextInput className="h-[50px] border rounded-[10px] px-[15px] text-base w-full"
                                        placeholder="john.doe@example.com"
                                        placeholderTextColor="#999"
                                        value={email}
                                        onChangeText={setEmail}
                                        style={{ borderColor: colors.border, color: colors.text }}
                                        autoCapitalize="none"
                                        keyboardType="email-address"
                                    />
                                </View>
                                <View className="w-full">
                                    <Text className="font-semibold mb-2 mt-[15px]" style={{ color: colors.text }}>Mật khẩu</Text>
                                    <TextInput className="h-[50px] border rounded-[10px] px-[15px] text-base w-full"
                                        placeholder="********"
                                        placeholderTextColor="#999"
                                        style={{ borderColor: colors.border, color: colors.text }}
                                        value={password}
                                        onChangeText={setPassword}
                                        secureTextEntry
                                    />
                                </View>

                                <View className="w-full">
                                    <Text className="font-semibold mb-2 mt-[15px]" style={{ color: colors.text }}>Xác nhận mật khẩu</Text>
                                    <TextInput className="h-[50px] border rounded-[10px] px-[15px] text-base w-full"
                                        placeholder="********"
                                        placeholderTextColor="#999"
                                        style={{ borderColor: colors.border, color: colors.text }}
                                        value={confirmPassword}
                                        onChangeText={setConfirmPassword}
                                        secureTextEntry
                                    />
                                </View>

                                <TouchableOpacity onPress={handleRegister} className="h-[50px] w-full bg-[#007AFF] rounded-[10px] items-center justify-center border border-[#999]"
                                    disabled={isLoading}
                                >
                                    <Text className="text-white text-base font-medium">Đăng ký</Text>
                                </TouchableOpacity>
                            </View>

                        </View>
                    </View>

                </TouchableWithoutFeedback>
            </KeyboardAvoidingView>
            <LoadingOverlay isLoading={isLoading} />
        </SafeAreaView >
    );
}
