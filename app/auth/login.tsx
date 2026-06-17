import LoadingOverlay from "@/components/loading-layout";
import { useAppTheme } from "@/context/ThemeContext";
import { googleConfigure, loginAccount, loginWithApple, loginWithGithub, loginWithGoogle } from "@/services/user-service";
import { AntDesign } from "@expo/vector-icons";
import Constants, { AppOwnership } from 'expo-constants';
import { Stack, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, Image, Keyboard, KeyboardAvoidingView, Platform, Text, TextInput, TouchableOpacity, TouchableWithoutFeedback, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function Login() {
    // Man hinh dang nhap, goi service de xac thuc user bang Firebase Auth.
    const router = useRouter();
    const { colors } = useAppTheme();

    const [showLoginForm, setShowLoginForm] = useState(false);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        if (Constants.appOwnership !== AppOwnership.Expo) {
            googleConfigure();
        }
    }, []);

    const handleLogin = async () => {
        // Dang nhap email/password va de RootLayout dieu huong sau khi thanh cong.
        setIsLoading(true);
        try {
            await loginAccount({
                email: email.trim(),
                password: password.trim()
            });
            Alert.alert('Thông báo', 'Đăng nhập thành công!');
            router.replace('/(tabs)');
        } catch (error: any) {
            Alert.alert('Lỗi', error.message);
        } finally {
            setIsLoading(false);
        }
    };

    const handleGoogleLogin = async () => {
        // Google login khong chay trong Expo Go, can dev build/native build.
        if (Constants.appOwnership === AppOwnership.Expo) {
            Alert.alert('Lỗi cấu hình', 'Google Sign-In cần chạy bằng development build, không chạy trực tiếp trong Expo Go.');
            return;
        }

        setIsLoading(true);
        try {
            const user = await loginWithGoogle();
            if (user) {
                Alert.alert('Thông báo', 'Đăng nhập thành công!');
                router.replace('/(tabs)');
            }
        } catch (error: any) {
            Alert.alert('Lỗi', error.message);
        } finally {
            setIsLoading(false);
        }
    };

    const handleGithubLogin = async () => {
        // Placeholder cho dang nhap Github neu sau nay cau hinh provider.
        setIsLoading(true);
        try {
            await loginWithGithub();
            router.replace('/(tabs)');
        } catch (error: any) {
            Alert.alert('Lỗi cấu hình', error.message);
        } finally {
            setIsLoading(false);
        }
    };

    const handleAppleLogin = async () => {
        // Placeholder cho dang nhap Apple neu sau nay cau hinh provider.
        setIsLoading(true);
        try {
            await loginWithApple();
            router.replace('/(tabs)');
        } catch (error: any) {
            Alert.alert('Lỗi cấu hình', error.message);
        } finally {
            setIsLoading(false);
        }
    };

    const handleSocialLogin = (provider: string) => {
        Alert.alert('Lỗi cấu hình', `${provider} Sign-In cần chạy bằng development build, không chạy trực tiếp trong Expo Go.`);
    };

    const SocialButton = ({
        icon,
        label,
        onPress,
    }: {
        icon: keyof typeof AntDesign.glyphMap;
        label: string;
        onPress: () => void;
    }) => (
        <TouchableOpacity
            className="flex-row h-[50px] w-full rounded-[14px] border items-center justify-center"
            style={{ backgroundColor: colors.surface, borderColor: colors.border }}
            onPress={onPress}
            disabled={isLoading}
        >
            <AntDesign name={icon} size={20} color={colors.text} />
            <Text className="ml-2.5 font-[Nunito-Bold]" style={{ color: colors.text }}>{label}</Text>
        </TouchableOpacity>
    );

    const renderLogo = () => (
        <View className="items-center mb-8">
            <Image
                source={require('../../assets/images/icon.png')}
                className="w-20 h-20 rounded-[22px]"
                resizeMode="contain"
            />
            <Text className="text-[32px] font-[Nunito-Bold] mt-5" style={{ color: colors.text }}>FindIt</Text>
            <Text className="text-sm font-[Nunito-Regular] mt-2 text-center leading-5" style={{ color: colors.secondaryText }}>
                Đăng tin, tìm kiếm và kết nối để tìm lại đồ thất lạc nhanh hơn.
            </Text>
        </View>
    );

    const renderWelcomeView = () => (
        <View className="w-full h-full items-center justify-center">
            {renderLogo()}
            <View className="w-[80%] items-center gap-[30px]">
                <TouchableOpacity
                    className="h-[50px] w-full rounded-[10px] items-center justify-center border"
                    style={{ backgroundColor: colors.tint, borderColor: colors.border }}
                    onPress={() => setShowLoginForm(true)}
                >
                    <Text className="text-white text-base font-medium">Đăng nhập</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    className="h-[50px] w-full rounded-[10px] items-center justify-center"
                    style={{ backgroundColor: colors.backgroundIcon }}
                    onPress={() => router.replace('/auth/register')}
                >
                    <Text className="text-base font-medium" style={{ color: colors.tint }}>Đăng ký</Text>
                </TouchableOpacity>
            </View>

            <View className="flex-row items-center my-[50px]">
                <View className="flex-1 h-px max-w-[20%]" style={{ backgroundColor: colors.border }} />
                <Text className="mx-2.5 font-[Nunito-Regular]" style={{ color: colors.secondaryText }}>Hoặc</Text>
                <View className="flex-1 h-px max-w-[20%]" style={{ backgroundColor: colors.border }} />
            </View>

            <View className="w-[80%] items-center gap-5">
                <TouchableOpacity
                    className="flex-row h-[50px] w-full rounded-[10px] border-2 items-center justify-center"
                    style={{ backgroundColor: colors.surface, borderColor: colors.border }}
                    onPress={handleGoogleLogin}
                >
                    <AntDesign name="google" size={20} color={colors.text} />
                    <Text className="ml-2.5 font-[Nunito-SemiBold]" style={{ color: colors.text }}>Đăng nhập với Google</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    className="flex-row h-[50px] w-full rounded-[10px] border-2 items-center justify-center"
                    style={{ backgroundColor: colors.surface, borderColor: colors.border }}
                    onPress={handleGithubLogin}
                >
                    <AntDesign name="github" size={20} color={colors.text} />
                    <Text className="ml-2.5 font-[Nunito-SemiBold]" style={{ color: colors.text }}>Đăng nhập với Github</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    className="flex-row h-[50px] w-full rounded-[10px] border-2 items-center justify-center"
                    style={{ backgroundColor: colors.surface, borderColor: colors.border }}
                    onPress={handleAppleLogin}
                >
                    <AntDesign name="apple" size={20} color={colors.text} />
                    <Text className="ml-2.5 font-[Nunito-SemiBold]" style={{ color: colors.text }}>Đăng nhập với Apple</Text>
                </TouchableOpacity>
            </View>
        </View>
    );

    const renderLoginForm = () => (
        <View className="w-full h-full items-center justify-center">
            <TouchableOpacity onPress={() => setShowLoginForm(false)} className="absolute top-0 left-5">
                <AntDesign name="left" size={20} color={colors.text} />
            </TouchableOpacity>

            {renderLogo()}

            <View className="w-[80%] items-center gap-10">
                <View className="w-full">
                    <Text className="font-semibold mb-2 mt-[15px]" style={{ color: colors.text }}>Email</Text>
                    <TextInput
                        className="h-[50px] border rounded-[10px] px-[15px] text-base w-full"
                        placeholder="john.doe@example.com"
                        placeholderTextColor="#999"
                        value={email}
                        onChangeText={setEmail}
                        autoCapitalize="none"
                        keyboardType="email-address"
                        style={{ borderColor: colors.border, color: colors.text }}
                    />
                </View>
                <View className="w-full">
                    <Text className="font-semibold mb-2 mt-[15px]" style={{ color: colors.text }}>Mật khẩu</Text>
                    <TextInput
                        className="h-[50px] border rounded-[10px] px-[15px] text-base w-full"
                        placeholder="********"
                        placeholderTextColor="#999"
                        value={password}
                        onChangeText={setPassword}
                        secureTextEntry
                        style={{ borderColor: colors.border, color: colors.text }}
                    />
                </View>
                <TouchableOpacity
                    onPress={handleLogin}
                    className="h-[50px] w-full rounded-[10px] items-center justify-center border"
                    style={{ backgroundColor: colors.tint, borderColor: colors.border }}
                    disabled={isLoading}
                >
                    <Text className="text-white text-base font-medium">Đăng nhập</Text>
                </TouchableOpacity>
            </View>
        </View>
    );

    return (
        <SafeAreaView className="flex-1" style={{ backgroundColor: colors.background }}>
            <Stack.Screen options={{ headerShown: false }} />
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
                <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
                    <View className="flex-1 justify-center px-6">
                        {showLoginForm ? renderLoginForm() : renderWelcomeView()}
                    </View>
                </TouchableWithoutFeedback>
            </KeyboardAvoidingView>
            <LoadingOverlay isLoading={isLoading} />
        </SafeAreaView>
    );
}
