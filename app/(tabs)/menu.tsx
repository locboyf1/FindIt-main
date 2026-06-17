import LoadingOverlay from "@/components/loading-layout";
import { auth } from "@/configs/firebase-config";
import { DEFAULT_AVATAR, Empty_USER } from "@/constants/user";
import { useAppTheme } from "@/context/ThemeContext";
import { getUserById } from "@/services/user-service";
import { Ionicons } from "@expo/vector-icons";
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
    Image,
    SafeAreaView,
    ScrollView,
    Switch,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

export default function MenuScreen() {
    const [isLoading, setIsLoading] = useState(false);
    const [isNotificationsEnabled, setIsNotificationsEnabled] = useState(false);
    const { isDarkMode, colors, toggleTheme } = useAppTheme();
    const [user, setUser] = useState<any>(Empty_USER);
    const [isLocationPermissionGranted, setIsLocationPermissionGranted] = useState(false);
    useEffect(() => {
    const loadMenuData = async () => {
        setIsLoading(true);

        try {
            await checkPermissionLocation();
            await checkPermissionNotifications();

            const currentUser = await getUserById(auth.currentUser?.uid || '');

            if (currentUser) {
                setUser(currentUser);
            }
        } catch (error) {
            console.log("Lỗi khi tải menu:", error);
        } finally {
            setIsLoading(false);
        }
    };

    loadMenuData();
}, []);

    const checkPermissionNotifications = async () => {
        let { status } = await Notifications.getPermissionsAsync();
        setIsNotificationsEnabled(status === 'granted');
    }

    const handleRequestPermissionNotifications = async () => {
        if (isNotificationsEnabled) {
            return;
        }
        await Notifications.requestPermissionsAsync();
        checkPermissionNotifications();
    }

    const checkPermissionLocation = async () => {
        let { status } = await Location.getForegroundPermissionsAsync();
        setIsLocationPermissionGranted(status === 'granted');
    }

    const handleRequestPermissionLocation = async () => {
        if (isLocationPermissionGranted) {
            return;
        }
        await Location.requestForegroundPermissionsAsync();
        checkPermissionLocation();
    }

    const handleLogout = async () => {
        // Firebase Auth signOut se lam RootLayout dua user ve man hinh login.
        await auth.signOut();
    };

    const MenuItem = ({
        icon,
        label,
        value,
        isLast = false,
        showSwitch = false,
        switchValue = false,
        showBadge = false,
        onPress = () => { },
        onSwitchChange = () => { },
    }: {
        icon: keyof typeof Ionicons.glyphMap;
        label: string;
        value?: string;
        isLast?: boolean;
        showSwitch?: boolean;
        switchValue?: boolean;
        showBadge?: boolean;
        onPress?: () => void;
        onSwitchChange?: (value: boolean) => void;
    }) => (
        // Component con tai su dung cho tung dong menu.
        <TouchableOpacity
            activeOpacity={0.7}
            onPress={onPress}
            className={`flex-row items-center justify-between py-4 ${!isLast ? "border-b" : ""}`}
            style={{ borderBottomColor: colors.muted }}
        >
            <View className="flex-row items-center flex-1">
                <View className="w-10 h-10 rounded-2xl items-center justify-center mr-3 shadow-sm" style={{ backgroundColor: colors.backgroundIcon }}>
                    <Ionicons name={icon} size={22} color={colors.icon} />
                </View>
                <Text className="text-[16px] font-[Nunito-Bold]" style={{ color: colors.text }}>
                    {label}
                </Text>
            </View>

            <View className="flex-row items-center">
                {showBadge && (
                    <View className="w-2.5 h-2.5 rounded-full bg-blue-500 mr-3" />
                )}
                {value && (
                    <Text className="text-sm font-[Nunito-Regular] mr-2" style={{ color: colors.secondaryText }}>
                        {value}
                    </Text>
                )}
                {showSwitch ? (
                    <Switch
                        value={switchValue}
                        onValueChange={onSwitchChange}
                        trackColor={{ false: colors.muted, true: colors.tint }}
                        thumbColor="#FFFFFF"
                    />
                ) : (
                    <Ionicons name="chevron-forward-outline" size={18} color={colors.secondaryText} />
                )}
            </View>
        </TouchableOpacity>
    );

    const SectionCard = ({
        title,
        children,
    }: {
        title: string;
        children: React.ReactNode;
    }) => (
        <View className="mb-6 px-5">
            <Text className="text-[13px] font-[Nunito-Bold] uppercase tracking-widest mb-3 ml-2" style={{ color: colors.secondaryText }}>
                {title}
            </Text>
            <View className="rounded-[20px] px-4 shadow-sm border" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
                {children}
            </View>
        </View>
    );

    return (
        <SafeAreaView className="flex-1" style={{ backgroundColor: colors.background }}>
            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingTop: 20, paddingBottom: 60 }}
            >
                <View className="px-5 mb-8">
                    <Text className="text-3xl font-[Nunito-Bold]" style={{ color: colors.text }}>Menu</Text>
                </View>

                <View className="px-5 mb-8">
                    <TouchableOpacity
                        activeOpacity={0.9}
                        onPress={() => { router.push({pathname: '/user/user', params: {id: user.id}})}}
                        className="rounded-[20px] p-5 flex-row items-center shadow-sm border"
                        style={{ backgroundColor: colors.surface, borderColor: colors.border }}
                    >
                        <View className="relative">
                            <Image
                                source={user?.userAvatar ? { uri: user?.userAvatar } : DEFAULT_AVATAR}
                                className="w-16 h-16 rounded-full border-2 border-white"
                            />
                            <View
                                style={{
                                    position: 'absolute',
                                    bottom: 2,
                                    right: 2,
                                    width: 16,
                                    height: 16,
                                    backgroundColor: '#22c55e',
                                    borderRadius: 8,
                                    borderWidth: 2,
                                    borderColor: 'white',
                                    elevation: 5
                                }}
                            />
                        </View>
                        <View className="flex-1 ml-4">
                            <Text className="text-lg font-[Nunito-Bold]" style={{ color: colors.text }}>
                                {user?.userName || 'Người dùng FindIt'}
                            </Text>
                            <Text className="text-sm font-[Nunito-Regular]" style={{ color: colors.secondaryText }}>
                                {user?.email || ''}
                            </Text>
                        </View>
                        <Ionicons name="chevron-forward-outline" size={20} color={colors.secondaryText} />
                    </TouchableOpacity>
                </View>

                <SectionCard title="Quản lý tài khoản" >
                    <MenuItem
                        icon="people-outline"
                        label="Chuyển đổi tài khoản"
                        showBadge
                    />
                    <MenuItem
                        onPress={() => router.push('/settings/setting_account')}
                        icon="lock-closed-outline"
                        label="Tài khoản & Mật khẩu"
                    />
                    <MenuItem
                        icon="shield-checkmark-outline"
                        label="Xác thực sinh trắc học / 2 lớp"
                        isLast
                    />
                    
                </SectionCard>
                {user?.role === 'admin' && (
                <SectionCard title="Quản trị hệ thống">
                    <MenuItem
                        icon="speedometer-outline"
                        label="Bảng quản trị"
                        onPress={() => router.push('/admin')}
                    />
                    <MenuItem
                        icon="newspaper-outline"
                        label="Quản lý bài viết"
                        onPress={() => router.push('/admin/posts')}
                    />
                    <MenuItem
                        icon="people-outline"
                        label="Quản lý người dùng"
                        onPress={() => router.push('/admin/users')}
                        isLast
                    />
                </SectionCard>
            )}

                <SectionCard title="Cài đặt ứng dụng">
                    <MenuItem
                        icon="notifications-outline"
                        label="Quyền thông báo"
                        value={isNotificationsEnabled ? 'Đã cấp quyền' : 'Chưa được cấp quyền'}
                        onPress={handleRequestPermissionNotifications}
                    />
                    <MenuItem
                        icon="location-outline"
                        label="Quyền truy cập vị trí"
                        value={isLocationPermissionGranted ? 'Đã cấp quyền' : 'Chưa được cấp quyền'}
                        onPress={handleRequestPermissionLocation}
                    />
                    <MenuItem
                        icon="globe-outline"
                        label="Ngôn ngữ"
                        value="Tiếng Việt "
                        isLast
                    />
                </SectionCard>

                <SectionCard title="Hỗ trợ & Thông tin">
                    <MenuItem
                        icon="moon-outline"
                        label="Chế độ tối"
                        showSwitch
                        switchValue={isDarkMode}
                        onSwitchChange={toggleTheme}
                    />
                    <MenuItem
                        icon="help-circle-outline"
                        label="Trợ giúp & Báo lỗi"
                    />
                    <MenuItem
                        icon="document-text-outline"
                        label="Điều khoản sử dụng"
                    />
                    <MenuItem
                        icon="information-circle-outline"
                        label="Giới thiệu về FindIt"
                        value="v1.0.0"
                        isLast
                    />
                </SectionCard>

                <View className="px-5 mt-4">
                    <TouchableOpacity
                        activeOpacity={0.7}
                        onPress={handleLogout}
                        className="flex-row items-center justify-center py-4 rounded-[20px] border shadow-sm"
                        style={{ backgroundColor: isDarkMode ? '#2C1B1B' : '#FEF2F2', borderColor: isDarkMode ? '#452323' : '#FEE2E2' }}
                    >
                        <Ionicons name="log-out-outline" size={22} color="#EF4444" />
                        <Text className="ml-1 font-[Nunito-Bold] text-red-500">
                            Đăng xuất
                        </Text>
                    </TouchableOpacity>
                </View>

                <View className="items-center mt-10">
                    <Text className="text-xs font-[Nunito-Regular]" style={{ color: colors.secondaryText }}>
                        © 2026 FindIt App Team
                    </Text>
                </View>
            </ScrollView>
            <LoadingOverlay isLoading={isLoading} />
        </SafeAreaView>
    );
}
