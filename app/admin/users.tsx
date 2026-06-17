import EmptyState from "@/components/empty-state";
import LoadingOverlay from "@/components/loading-layout";
import { auth } from "@/configs/firebase-config";
import { DEFAULT_AVATAR } from "@/constants/user";
import { useAppTheme } from "@/context/ThemeContext";
import { getAllUsers, updateUserBanStatus } from "@/services/user-service";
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
                    <Text className="text-[24px] font-[Nunito-Bold]" style={{ color: colors.text }}>Quản lý người dùng</Text>
                    <Text className="text-sm font-[Nunito-Regular] mt-1" style={{ color: colors.secondaryText }}>{count} tài khoản trong hệ thống</Text>
                </View>
            </View>

            <View className="flex-row items-center rounded-[16px] px-4 border mt-4" style={{ borderColor: colors.border, backgroundColor: colors.background }}>
                <Ionicons name="search" size={18} color={colors.secondaryText} />
                <TextInput
                    className="flex-1 ml-2 py-3 font-[Nunito-Regular]"
                    style={{ color: colors.text }}
                    placeholder="Tìm theo tên, email hoặc quyền..."
                    placeholderTextColor={colors.secondaryText}
                    value={query}
                    onChangeText={onChangeQuery}
                />
            </View>
        </View>
    );
}

export default function AdminUsersScreen() {
    // Man hinh admin quan ly tai khoan nguoi dung.
    const { colors } = useAppTheme();

    const [users, setUsers] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [query, setQuery] = useState('');

    const currentUserId = auth.currentUser?.uid;

    const loadUsers = useCallback(async () => {
        // Tai danh sach user, service tu kiem tra quyen admin.
        setIsLoading(true);

        try {
            const data = await getAllUsers();
            setUsers(data);
        } catch (error: any) {
            Alert.alert("Lỗi", error.message || "Không thể tải danh sách người dùng.");
            goBackFromAdmin();
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        loadUsers();
    }, [loadUsers]);

    const filteredUsers = useMemo(() => {
        const keyword = query.trim().toLowerCase();
        if (!keyword) return users;

        return users.filter((item) => (
            item.userName?.toLowerCase().includes(keyword) ||
            item.email?.toLowerCase().includes(keyword) ||
            item.role?.toLowerCase().includes(keyword)
        ));
    }, [query, users]);

    const toggleBanUser = (item: any) => {
        const userId = item.userId || item.id;
        const isCurrentUser = currentUserId === userId;

        if (isCurrentUser) {
            Alert.alert("Không thể thao tác", "Admin không thể tự khóa tài khoản của mình.");
            return;
        }

        const newValue = !item.isBanned;

        Alert.alert(
            newValue ? "Khóa tài khoản" : "Mở khóa tài khoản",
            newValue ? "Người dùng này sẽ không thể đăng nhập hoặc thao tác trong hệ thống." : "Người dùng này sẽ được mở khóa.",
            [
                { text: "Hủy", style: "cancel" },
                {
                    text: "Xác nhận",
                    style: "destructive",
                    onPress: async () => {
                        setIsLoading(true);
                        try {
                            await updateUserBanStatus(userId, newValue);
                            setUsers((prev) => prev.map((user) => user.id === item.id ? { ...user, isBanned: newValue } : user));
                        } catch (error: any) {
                            Alert.alert("Lỗi", error.message || "Không thể cập nhật người dùng.");
                        } finally {
                            setIsLoading(false);
                        }
                    },
                },
            ]
        );
    };

    const renderItem = ({ item }: { item: any }) => {
        const userId = item.userId || item.id;
        const isCurrentUser = currentUserId === userId;
        const isAdmin = item.role === "admin";

        return (
            <View className="p-4 mb-4 rounded-[18px] border" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
                <View className="flex-row items-center">
                    <Image source={item.userAvatar ? { uri: item.userAvatar } : DEFAULT_AVATAR} className="w-14 h-14 rounded-2xl mr-3" />

                    <View className="flex-1">
                        <Text numberOfLines={1} className="text-base font-[Nunito-Bold]" style={{ color: colors.text }}>
                            {item.userName || "Người dùng"}
                        </Text>
                        <Text numberOfLines={1} className="text-sm mt-1 font-[Nunito-Regular]" style={{ color: colors.secondaryText }}>
                            {item.email || "Không có email"}
                        </Text>
                        <Text className="text-xs mt-1 font-[Nunito-Regular]" style={{ color: colors.secondaryText }}>
                            Ngày tham gia: {item.time || "Không rõ"}
                        </Text>
                    </View>
                </View>

                <View className="flex-row flex-wrap mt-3">
                    <View className="px-2.5 py-1 rounded-full mr-2 mb-2" style={{ backgroundColor: isAdmin ? "#DBEAFE" : "#E5E7EB" }}>
                        <Text className="text-xs font-[Nunito-Bold]" style={{ color: isAdmin ? "#2563EB" : "#374151" }}>
                            {isAdmin ? "Admin" : "User"}
                        </Text>
                    </View>
                    {item.accountType && (
                        <View className="px-2.5 py-1 rounded-full mr-2 mb-2" style={{ backgroundColor: colors.backgroundIcon }}>
                            <Text className="text-xs font-[Nunito-Bold]" style={{ color: colors.icon }}>{item.accountType}</Text>
                        </View>
                    )}
                    {item.isBanned && (
                        <View className="px-2.5 py-1 rounded-full mr-2 mb-2 bg-red-100">
                            <Text className="text-xs font-[Nunito-Bold] text-red-600">Đã khóa</Text>
                        </View>
                    )}
                    {isCurrentUser && (
                        <View className="px-2.5 py-1 rounded-full mr-2 mb-2 bg-emerald-100">
                            <Text className="text-xs font-[Nunito-Bold] text-emerald-700">Bạn</Text>
                        </View>
                    )}
                </View>

                <View className="flex-row justify-end">
                    <TouchableOpacity
                        disabled={isCurrentUser}
                        onPress={() => toggleBanUser(item)}
                        className="flex-row items-center px-3 py-2 rounded-xl"
                        style={{
                            backgroundColor: isCurrentUser ? "#9CA3AF" : item.isBanned ? "#059669" : "#DC2626",
                        }}
                    >
                        <Ionicons name={item.isBanned ? "lock-open-outline" : "ban-outline"} size={14} color="#fff" />
                        <Text className="text-white text-xs font-[Nunito-Bold] ml-1">
                            {isCurrentUser ? "Không thao tác" : item.isBanned ? "Mở khóa" : "Khóa"}
                        </Text>
                    </TouchableOpacity>
                </View>
            </View>
        );
    };

    return (
        <SafeAreaView className="flex-1" style={{ backgroundColor: colors.background }} edges={['left', 'right']}>
            <Header count={users.length} query={query} onChangeQuery={setQuery} />

            <FlatList
                data={filteredUsers}
                keyExtractor={(item) => item.id}
                renderItem={renderItem}
                contentContainerStyle={{ padding: 20, paddingBottom: 60, flexGrow: 1 }}
                refreshControl={<RefreshControl refreshing={isLoading} onRefresh={loadUsers} tintColor={colors.tint} />}
                ListEmptyComponent={!isLoading ? (
                    <EmptyState icon="people-outline" title="Không có người dùng" message="Không tìm thấy tài khoản phù hợp với bộ lọc hiện tại." />
                ) : null}
            />

            <LoadingOverlay isLoading={isLoading} />
        </SafeAreaView>
    );
}
