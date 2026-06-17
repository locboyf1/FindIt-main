import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    Alert,
    FlatList,
    Image,
    RefreshControl,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import LoadingOverlay from "@/components/loading-layout";
import PostList from '@/components/post-list';
import { auth } from "@/configs/firebase-config";
import { Colors } from "@/constants/theme";
import { DEFAULT_AVATAR } from "@/constants/user";
import { useAppTheme } from "@/context/ThemeContext";
import { getPostsByUserId } from "@/services/post-service";
import { getUserById } from '@/services/user-service';

export default function UserProfileScreen() {
    // Trang ca nhan: hien thong tin user va danh sach bai viet cua user do.
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const currentUserId = auth.currentUser?.uid;
    const isOwner = id === currentUserId;
    const { colors } = useAppTheme();

    const [posts, setPosts] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    const [userInfo, setUserInfo] = useState<any>({
        userName: 'Người dùng',
        userAvatar: null,
        time: '',
    });

    useEffect(() => {
        if (id) {
            fetchUserPosts();
            fetchUserInfo();
        }
        // Tai lai khi route user hoac quyen owner thay doi.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id, isOwner]);

    const fetchUserInfo = async () => {
        // Lay thong tin ho so user theo id tren route.
        setIsLoading(true);
        try {
            const info = await getUserById(id as string);
            if (info) {
                setUserInfo(info);
            } else {
                setUserInfo({
                    userName: 'Người dùng',
                    userAvatar: null,
                    time: '',
                });
            }
        } catch (error: any) {
            Alert.alert("Lỗi", error.message);
        } finally {
            setIsLoading(false);
        }
    }

    const fetchUserPosts = async () => {
        // Chu tai khoan xem duoc bai cua minh, nguoi khac chi xem bai cong khai.
        setIsLoading(true);
        try {
            const data = await getPostsByUserId(id as string, isOwner);
            setPosts(data);
        } catch (error) {
            console.error("Lỗi khi tải bài đăng của user:", error);
        } finally {
            setIsLoading(false);
        }
    };

    const onRefresh = () => {
        setIsLoading(true);
        fetchUserPosts();
        setIsLoading(false);
    };

    const renderHeader = () => (
        <View className="items-center py-8 border-b mb-4" style={{ backgroundColor: colors.surface, borderBottomColor: colors.border }}>
            <View className="relative">
                <Image
                    source={userInfo.userAvatar ? { uri: userInfo.userAvatar } : DEFAULT_AVATAR}
                    className="w-24 h-24 rounded-full border-4 bg-gray-200"
                    style={{ borderColor: colors.border }}
                />
                {isOwner && (
                    <TouchableOpacity
                        className="absolute bottom-0 right-0 p-2 rounded-full border-2"
                        style={{ backgroundColor: colors.tint, borderColor: colors.surface }}
                        onPress={() => router.push('/settings/setting_account')}
                    >
                        <Ionicons name="pencil" size={14} color="white" />
                    </TouchableOpacity>
                )}
            </View>

            <Text className="text-xl font-bold mt-4" style={{ color: colors.text }}>{userInfo.userName || 'Người dùng'}</Text>
            <Text className="text-sm" style={{ color: colors.secondaryText }}>{isOwner ? 'Trang cá nhân của bạn' : 'Người dùng FindIt'}</Text>

            <View className="flex-row mt-6 w-full px-10 justify-around">
                <View className="items-center">
                    <Text className="text-md font-bold" style={{ color: colors.text }}>{posts.length}</Text>
                    <Text className="text-xs" style={{ color: colors.secondaryText }}>Bài đăng</Text>
                </View>
                <View className="w-[1px] h-8" style={{ backgroundColor: colors.border }} />
                <View className="items-center">
                    <Text className="text-md font-bold" style={{ color: colors.text }}>
                        {userInfo.time}
                    </Text>
                    <Text className="text-xs" style={{ color: colors.secondaryText }}>Ngày tham gia</Text>
                </View>
            </View>
        </View>
    );

    return (
        <SafeAreaView className="flex-1" style={{ backgroundColor: colors.background }} edges={['bottom']}>
            <Stack.Screen options={{
                headerShown: true,
                title: isOwner ? 'Tường của tôi' : 'Trang cá nhân',
                headerShadowVisible: false,
                headerTitleStyle: { fontWeight: 'bold', color: colors.text },
                headerStyle: { backgroundColor: colors.surface },
                headerTintColor: colors.tint,
            }} />

            <FlatList
                data={posts}
                keyExtractor={(item) => item.id}
                ListHeaderComponent={renderHeader}
                renderItem={({ item }) => (
                    <PostList item={item} isOwner={isOwner} onPress={() => router.push({ pathname: '/post/detail-post', params: { id: item.id } })} />
                )}
                contentContainerStyle={{ paddingBottom: 40 }}
                ListEmptyComponent={
                    !isLoading ? (
                        <View className="items-center justify-center py-20">
                            <Ionicons name="document-text-outline" size={60} color={colors.border} />
                            <Text className="mt-4 text-center px-10" style={{ color: colors.secondaryText }}>
                                {isOwner ? "Bạn chưa có bài đăng nào. Hãy bắt đầu chia sẻ để giúp đỡ mọi người nhé!" : "Người dùng này chưa có bài đăng công khai nào."}
                            </Text>
                        </View>
                    ) : null
                }
                refreshControl={
                    <RefreshControl
                        refreshing={false}
                        onRefresh={onRefresh}
                        colors={Colors ? [Colors.light.tint] : ['#007AFF']}
                    />
                }
            />

            <LoadingOverlay isLoading={isLoading} />
        </SafeAreaView>
    );
}
