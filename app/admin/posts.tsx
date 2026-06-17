import EmptyState from "@/components/empty-state";
import LoadingOverlay from "@/components/loading-layout";
import { useAppTheme } from "@/context/ThemeContext";
import {
    getAllPostsForAdmin,
    updatePostBannedStatus,
    updatePostHiddenStatus,
} from "@/services/post-service";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    Alert,
    FlatList,
    Image,
    RefreshControl,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

const goBackFromAdmin = () => {
    // Neu khong co stack de quay lai thi dua admin ve menu.
    if (router.canGoBack()) {
        router.back();
    } else {
        router.replace('/(tabs)/menu');
    }
};

function Header({ count, query, onChangeQuery }: { count: number; query: string; onChangeQuery: (value: string) => void }) {
    const { colors } = useAppTheme();
    const insets = useSafeAreaInsets();

    return (
        <View className="px-6 pb-5 border-b" style={{ paddingTop: insets.top + 18, backgroundColor: colors.surface, borderColor: colors.border }}>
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
                    <Text className="text-[24px] font-[Nunito-Bold]" style={{ color: colors.text }}>Quản lý bài viết</Text>
                    <Text className="text-sm font-[Nunito-Regular] mt-1" style={{ color: colors.secondaryText }}>{count} bài viết trong hệ thống</Text>
                </View>
            </View>

            <View className="flex-row items-center rounded-[16px] px-4 border mt-4" style={{ borderColor: colors.border, backgroundColor: colors.background }}>
                <Ionicons name="search" size={18} color={colors.secondaryText} />
                <TextInput
                    className="flex-1 ml-2 py-3 font-[Nunito-Regular]"
                    style={{ color: colors.text }}
                    placeholder="Tìm theo tiêu đề, địa điểm, người đăng..."
                    placeholderTextColor={colors.secondaryText}
                    value={query}
                    onChangeText={onChangeQuery}
                />
            </View>
        </View>
    );
}

export default function AdminPostsScreen() {
    // Man hinh admin quan ly tat ca bai viet trong he thong.
    const { colors } = useAppTheme();

    const [posts, setPosts] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [query, setQuery] = useState('');

    const loadPosts = useCallback(async () => {
        // Service se tu kiem tra quyen admin truoc khi tra du lieu.
        setIsLoading(true);

        try {
            const data = await getAllPostsForAdmin();
            setPosts(data);
        } catch (error: any) {
            Alert.alert("Lỗi", error.message || "Không thể tải bài viết.");
            goBackFromAdmin();
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        loadPosts();
    }, [loadPosts]);

    const filteredPosts = useMemo(() => {
        // Loc tren client de admin tim nhanh theo tieu de, dia diem hoac nguoi dang.
        const keyword = query.trim().toLowerCase();
        if (!keyword) return posts;

        return posts.filter((item) => (
            item.title?.toLowerCase().includes(keyword) ||
            item.location?.toLowerCase().includes(keyword) ||
            item.userName?.toLowerCase().includes(keyword) ||
            item.provinceName?.toLowerCase().includes(keyword)
        ));
    }, [posts, query]);

    const confirmAction = (title: string, message: string, action: () => Promise<void>) => {
        // Cac thao tac an/khoa can xac nhan de tranh bam nham.
        Alert.alert(title, message, [
            { text: 'Hủy', style: 'cancel' },
            {
                text: 'Xác nhận',
                style: 'destructive',
                onPress: async () => {
                    setIsLoading(true);
                    try {
                        await action();
                    } finally {
                        setIsLoading(false);
                    }
                },
            },
        ]);
    };

    const toggleHidden = (item: any) => {
        const newValue = !item.isHidden;
        confirmAction(
            newValue ? "Ẩn bài viết" : "Hiện bài viết",
            newValue ? "Bài viết sẽ không còn hiển thị với người dùng." : "Bài viết sẽ hiển thị lại với người dùng.",
            async () => {
                await updatePostHiddenStatus(item.id, newValue);
                setPosts((prev) => prev.map((post) => post.id === item.id ? { ...post, isHidden: newValue } : post));
            }
        );
    };

    const toggleBanned = (item: any) => {
        const newValue = !item.isBanned;
        confirmAction(
            newValue ? "Khóa bài viết" : "Mở khóa bài viết",
            newValue ? "Bài viết sẽ bị đánh dấu vi phạm và bị ẩn khỏi luồng công khai." : "Bài viết sẽ được mở khóa.",
            async () => {
                await updatePostBannedStatus(item.id, newValue);
                setPosts((prev) => prev.map((post) => post.id === item.id ? { ...post, isBanned: newValue } : post));
            }
        );
    };

    const Chip = ({ label, tone, textColor }: { label: string; tone: string; textColor: string }) => (
        <View className="px-2.5 py-1 rounded-full mr-2 mb-2" style={{ backgroundColor: tone }}>
            <Text className="text-xs font-[Nunito-Bold]" style={{ color: textColor }}>{label}</Text>
        </View>
    );

    const ActionButton = ({ label, icon, color, onPress }: { label: string; icon: keyof typeof Ionicons.glyphMap; color: string; onPress: () => void }) => (
        <TouchableOpacity onPress={onPress} className="flex-row items-center px-3 py-2 rounded-xl mr-2 mb-2" style={{ backgroundColor: color }}>
            <Ionicons name={icon} size={14} color="#fff" />
            <Text className="text-white text-xs font-[Nunito-Bold] ml-1">{label}</Text>
        </TouchableOpacity>
    );

    const renderItem = ({ item }: { item: any }) => (
        <View className="rounded-[18px] border mb-4 overflow-hidden" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
            <View className="flex-row p-4">
                <Image source={{ uri: item.image }} className="w-20 h-20 rounded-[14px] mr-3" resizeMode="cover" />

                <View className="flex-1">
                    <Text numberOfLines={2} className="text-base leading-5 font-[Nunito-Bold]" style={{ color: colors.text }}>
                        {item.title}
                    </Text>

                    <Text numberOfLines={1} className="text-sm mt-1 font-[Nunito-Regular]" style={{ color: colors.secondaryText }}>
                        {item.location}
                        {item.wardName ? `, ${item.wardName}` : ""}
                        {item.provinceName ? `, ${item.provinceName}` : ""}
                    </Text>

                    <Text numberOfLines={1} className="text-xs mt-1 font-[Nunito-Regular]" style={{ color: colors.secondaryText }}>
                        Người đăng: {item.userName || "Không rõ"} • {item.time}
                    </Text>
                </View>
            </View>

            <View className="px-4 pb-2 flex-row flex-wrap">
                <Chip
                    label={item.type === "lost" ? "Mất đồ" : "Nhặt được"}
                    tone={item.type === "lost" ? "#FEE2E2" : "#DBEAFE"}
                    textColor={item.type === "lost" ? "#DC2626" : "#2563EB"}
                />
                {item.isHidden && <Chip label="Đã ẩn" tone="#E5E7EB" textColor="#374151" />}
                {item.isBanned && <Chip label="Đã khóa" tone="#FEE2E2" textColor="#DC2626" />}
                {item.reportCount > 0 && <Chip label={`${item.reportCount} báo cáo`} tone="#FEF3C7" textColor="#D97706" />}
            </View>

            <View className="px-4 pb-4 flex-row flex-wrap">
                <ActionButton label="Xem" icon="eye-outline" color="#2563EB" onPress={() => router.push({ pathname: "/post/detail-post", params: { id: item.id } })} />
                <ActionButton label={item.isHidden ? "Hiện" : "Ẩn"} icon={item.isHidden ? "eye-outline" : "eye-off-outline"} color="#6B7280" onPress={() => toggleHidden(item)} />
                <ActionButton label={item.isBanned ? "Mở khóa" : "Khóa"} icon={item.isBanned ? "lock-open-outline" : "ban-outline"} color={item.isBanned ? "#059669" : "#DC2626"} onPress={() => toggleBanned(item)} />
            </View>
        </View>
    );

    return (
        <SafeAreaView className="flex-1" style={{ backgroundColor: colors.background }} edges={['left', 'right']}>
            <Header count={posts.length} query={query} onChangeQuery={setQuery} />

            <FlatList
                data={filteredPosts}
                keyExtractor={(item) => item.id}
                renderItem={renderItem}
                contentContainerStyle={{ padding: 20, paddingBottom: 60, flexGrow: 1 }}
                refreshControl={<RefreshControl refreshing={isLoading} onRefresh={loadPosts} tintColor={colors.tint} />}
                ListEmptyComponent={!isLoading ? (
                    <EmptyState icon="newspaper-outline" title="Không có bài viết" message="Không tìm thấy bài viết phù hợp với bộ lọc hiện tại." />
                ) : null}
            />

            <LoadingOverlay isLoading={isLoading} />
        </SafeAreaView>
    );
}
