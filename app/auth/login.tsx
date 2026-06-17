import LoadingOverlay from "@/components/loading-layout";
import { useAppTheme } from "@/context/ThemeContext";
import { googleConfigure, loginAccount, loginWithApple, loginWithGithub, loginWithGoogle } from "@/services/user-service";
import { AntDesign, Ionicons } from "@expo/vector-icons";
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
        <View className="w-full">
            {renderLogo()}

            <View className="gap-3">
                <TouchableOpacity
                    className="h-[52px] w-full rounded-[14px] items-center justify-center"
                    style={{ backgroundColor: colors.tint }}
                    onPress={() => setShowLoginForm(true)}
                >
                    <Text className="text-white text-base font-[Nunito-Bold]">Đăng nhập</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    className="h-[52px] w-full rounded-[14px] items-center justify-center border"
                    style={{ backgroundColor: colors.surface, borderColor: colors.border }}
                    onPress={() => router.replace('/auth/register')}
                >
                    <Text className="text-base font-[Nunito-Bold]" style={{ color: colors.tint }}>Tạo tài khoản</Text>
                </TouchableOpacity>
            </View>

            <View className="flex-row items-center my-8">
                <View className="flex-1 h-px" style={{ backgroundColor: colors.border }} />
                <Text className="mx-3 text-sm font-[Nunito-Regular]" style={{ color: colors.secondaryText }}>Hoặc tiếp tục với</Text>
                <View className="flex-1 h-px" style={{ backgroundColor: colors.border }} />
            </View>

            <View className="gap-3">
                <SocialButton icon="google" label="Google" onPress={handleGoogleLogin} />
                <SocialButton icon="github" label="Github" onPress={handleGithubLogin} />
                <SocialButton icon="apple" label="Apple" onPress={handleAppleLogin} />
            </View>
        </View>
    );

    const renderLoginForm = () => (
        <View className="w-full">
            <TouchableOpacity onPress={() => setShowLoginForm(false)} className="w-11 h-11 rounded-2xl items-center justify-center mb-5" style={{ backgroundColor: colors.backgroundIcon }}>
                <Ionicons name="arrow-back" size={22} color={colors.text} />
            </TouchableOpacity>

            {renderLogo()}

            <View className="gap-4">
                <View>
                    <Text className="font-[Nunito-Bold] mb-2" style={{ color: colors.text }}>Email</Text>
                    <TextInput
                        className="h-[52px] border rounded-[14px] px-[15px] text-base w-full font-[Nunito-Regular]"
                        placeholder="john.doe@example.com"
                        placeholderTextColor={colors.secondaryText}
                        value={email}
                        onChangeText={setEmail}
                        autoCapitalize="none"
                        keyboardType="email-address"
                        style={{ borderColor: colors.border, color: colors.text, backgroundColor: colors.surface }}
                    />
                </View>
                <View>
                    <Text className="font-[Nunito-Bold] mb-2" style={{ color: colors.text }}>Mật khẩu</Text>
                    <TextInput
                        className="h-[52px] border rounded-[14px] px-[15px] text-base w-full font-[Nunito-Regular]"
                        placeholder="Nhập mật khẩu"
                        placeholderTextColor={colors.secondaryText}
                        value={password}
                        onChangeText={setPassword}
                        secureTextEntry
                        style={{ borderColor: colors.border, color: colors.text, backgroundColor: colors.surface }}
                    />
                </View>

                <TouchableOpacity
                    onPress={handleLogin}
                    className="h-[52px] w-full rounded-[14px] items-center justify-center mt-2"
                    style={{ backgroundColor: colors.tint }}
                    disabled={isLoading}
                >
                    <Text className="text-white text-base font-[Nunito-Bold]">Đăng nhập</Text>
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
