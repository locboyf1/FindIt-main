import LoadingOverlay from "@/components/loading-layout";
import { useAppTheme } from "@/context/ThemeContext";
import { getAllPostsForAdmin } from "@/services/post-service";
import { getAllUsers } from "@/services/user-service";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Alert, RefreshControl, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

const goBackFromAdmin = () => {
    if (router.canGoBack()) {
        router.back();
    } else {
        router.replace('/(tabs)/menu');
    }
};

function AdminHeader({ title, subtitle }: { title: string; subtitle: string }) {
    const { colors } = useAppTheme();
    const insets = useSafeAreaInsets();

    return (
        <View
            className="px-6 pb-5 border-b"
            style={{ paddingTop: insets.top + 18, borderColor: colors.border, backgroundColor: colors.surface }}
        >
            <View className="flex-row items-center">
                <TouchableOpacity
                    onPress={goBackFromAdmin}
                    hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                    activeOpacity={0.75}
                    className="w-12 h-12 rounded-2xl items-center justify-center mr-4"
                    style={{ backgroundColor: colors.backgroundIcon }}
                >
                    <Ionicons name="arrow-back" size={24} color={colors.text} />
                </TouchableOpacity>
                <View className="flex-1">
                    <Text className="text-[24px] font-[Nunito-Bold]" style={{ color: colors.text }} numberOfLines={1}>
                        {title}
                    </Text>
                    <Text className="text-sm font-[Nunito-Regular] mt-1" style={{ color: colors.secondaryText }} numberOfLines={2}>
                        {subtitle}
                    </Text>
                </View>
            </View>
        </View>
    );
}

export default function AdminDashboardScreen() {
    // Dashboard tong quan cho admin: thong ke bai viet va nguoi dung.
    const { colors } = useAppTheme();

    const [isLoading, setIsLoading] = useState(false);
    const [stats, setStats] = useState({
        totalPosts: 0,
        totalUsers: 0,
        hiddenPosts: 0,
        bannedPosts: 0,
        bannedUsers: 0,
    });

    const loadDashboard = useCallback(async () => {
        // Lay du lieu admin tu service, service se kiem tra role admin.
        setIsLoading(true);

        try {
            const [posts, users] = await Promise.all([
                getAllPostsForAdmin(),
                getAllUsers(),
            ]);

            setStats({
                totalPosts: posts.length,
                totalUsers: users.length,
                hiddenPosts: posts.filter((post: any) => post.isHidden).length,
                bannedPosts: posts.filter((post: any) => post.isBanned).length,
                bannedUsers: users.filter((user: any) => user.isBanned).length,
            });
        } catch (error: any) {
            Alert.alert("Lỗi", error.message || "Không thể tải dữ liệu quản trị.");
            goBackFromAdmin();
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        loadDashboard();
    }, [loadDashboard]);

    const StatCard = ({
        title,
        value,
        icon,
        tone,
        iconColor,
    }: {
        title: string;
        value: number;
        icon: keyof typeof Ionicons.glyphMap;
        tone: string;
        iconColor: string;
    }) => (
        <View
            className="w-[48%] rounded-[18px] p-4 mb-4 border"
            style={{ backgroundColor: colors.surface, borderColor: colors.border }}
        >
            <View className="flex-row items-center justify-between mb-4">
                <View className="w-11 h-11 rounded-2xl items-center justify-center" style={{ backgroundColor: tone }}>
                    <Ionicons name={icon} size={22} color={iconColor} />
                </View>
                <Text className="text-2xl font-[Nunito-Bold]" style={{ color: colors.text }}>
                    {value}
                </Text>
            </View>
            <Text className="text-sm font-[Nunito-SemiBold]" style={{ color: colors.secondaryText }}>
                {title}
            </Text>
        </View>
    );

    const AdminButton = ({
        title,
        subtitle,
        icon,
        onPress,
    }: {
        title: string;
        subtitle: string;
        icon: keyof typeof Ionicons.glyphMap;
        onPress: () => void;
    }) => (
        <TouchableOpacity
            onPress={onPress}
            activeOpacity={0.82}
            className="flex-row items-center rounded-[18px] p-4 mb-4 border"
            style={{ backgroundColor: colors.surface, borderColor: colors.border }}
        >
            <View className="w-12 h-12 rounded-2xl items-center justify-center mr-4" style={{ backgroundColor: colors.backgroundIcon }}>
                <Ionicons name={icon} size={24} color={colors.tint} />
            </View>

            <View className="flex-1">
                <Text className="text-base font-[Nunito-Bold]" style={{ color: colors.text }}>{title}</Text>
                <Text className="text-sm font-[Nunito-Regular] mt-1 leading-5" style={{ color: colors.secondaryText }}>{subtitle}</Text>
            </View>

            <Ionicons name="chevron-forward" size={20} color={colors.secondaryText} />
        </TouchableOpacity>
    );

    return (
        <SafeAreaView className="flex-1" style={{ backgroundColor: colors.background }} edges={['left', 'right']}>
            <AdminHeader title="Quản trị hệ thống" subtitle="Theo dõi bài viết, người dùng và trạng thái kiểm duyệt" />

            <ScrollView
                contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
                showsVerticalScrollIndicator={false}
                refreshControl={<RefreshControl refreshing={isLoading} onRefresh={loadDashboard} tintColor={colors.tint} />}
            >
                <Text className="text-lg font-[Nunito-Bold] mb-4" style={{ color: colors.text }}>Thống kê nhanh</Text>

                <View className="flex-row flex-wrap justify-between">
                    <StatCard title="Tổng bài viết" value={stats.totalPosts} icon="document-text-outline" tone="#E0F2FE" iconColor="#0284C7" />
                    <StatCard title="Tổng người dùng" value={stats.totalUsers} icon="people-outline" tone="#ECFDF5" iconColor="#059669" />
                    <StatCard title="Bài đã ẩn" value={stats.hiddenPosts} icon="eye-off-outline" tone="#FEF3C7" iconColor="#D97706" />
                    <StatCard title="Bài bị khóa" value={stats.bannedPosts} icon="ban-outline" tone="#FEE2E2" iconColor="#DC2626" />
                    <StatCard title="User bị khóa" value={stats.bannedUsers} icon="person-remove-outline" tone="#F3E8FF" iconColor="#7C3AED" />
                </View>

                <Text className="text-lg font-[Nunito-Bold] mb-4 mt-2" style={{ color: colors.text }}>Chức năng quản lý</Text>

                <AdminButton
                    title="Quản lý bài viết"
                    subtitle="Xem, ẩn, hiện, khóa hoặc mở khóa bài viết"
                    icon="newspaper-outline"
                    onPress={() => router.push('/admin/posts')}
                />

                <AdminButton
                    title="Quản lý người dùng"
                    subtitle="Xem danh sách, khóa hoặc mở khóa tài khoản"
                    icon="people-outline"
                    onPress={() => router.push('/admin/users')}
                />
            </ScrollView>

            <LoadingOverlay isLoading={isLoading} />
        </SafeAreaView>
    );
}
