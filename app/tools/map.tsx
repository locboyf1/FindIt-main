import LoadingOverlay from "@/components/loading-layout";
import { Colors } from "@/constants/theme";
import { useAppTheme } from "@/context/ThemeContext";
import useHideBottomBar from "@/hooks/use-hiden-bottom-bar";
import { getPosts } from "@/services/post-service";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Alert, FlatList, Image, Text, TouchableOpacity, View } from "react-native";
import MapView, { Marker } from "react-native-maps";
import { SafeAreaView } from "react-native-safe-area-context";

export default function PostsMapScreen() {
    // Man hinh ban do: hien cac bai viet co toa do geo.
    useHideBottomBar();

    const { colors } = useAppTheme();
    const [posts, setPosts] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const loadPosts = async () => {
            // Lay bai tu feed va chi giu bai co lat/lng de ve marker.
            setIsLoading(true);
            try {
                const data = await getPosts(50);
                setPosts((data?.posts || []).filter((post: any) => post.geo?.lat && post.geo?.lng));
            } catch (error: any) {
                Alert.alert("Lỗi", error.message || "Không thể tải bản đồ bài viết.");
            } finally {
                setIsLoading(false);
            }
        };

        loadPosts();
    }, []);

    const initialRegion = useMemo(() => {
        const firstPost = posts[0];

        return {
            latitude: firstPost?.geo?.lat || 10.762622,
            longitude: firstPost?.geo?.lng || 106.660172,
            latitudeDelta: 0.08,
            longitudeDelta: 0.08,
        };
    }, [posts]);

    return (
        <SafeAreaView className="flex-1" style={{ backgroundColor: colors.background }}>
            <View className="flex-row items-center px-5 py-4 border-b" style={{ borderColor: colors.border, backgroundColor: colors.surface }}>
                <TouchableOpacity onPress={() => router.back()} className="mr-4">
                    <Ionicons name="arrow-back" size={26} color={colors.text} />
                </TouchableOpacity>
                <Text className="text-xl font-[Nunito-Bold]" style={{ color: colors.text }}>Bản đồ bài viết</Text>
            </View>

            <MapView className="flex-1" initialRegion={initialRegion}>
                {posts.map((post) => (
                    <Marker
                        key={post.id}
                        coordinate={{ latitude: post.geo.lat, longitude: post.geo.lng }}
                        title={post.title}
                        description={post.location}
                        pinColor={post.type === 'lost' ? Colors.light.error : Colors.light.tint}
                        onCalloutPress={() => router.push({ pathname: '/post/detail-post', params: { id: post.id } })}
                    />
                ))}
            </MapView>

            <View className="absolute bottom-0 left-0 right-0 pb-5">
                <FlatList
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
                    data={posts}
                    keyExtractor={(item) => item.id}
                    renderItem={({ item }) => (
                        <TouchableOpacity
                            className="w-[260px] flex-row rounded-[16px] p-3 border"
                            style={{ backgroundColor: colors.surface, borderColor: colors.border }}
                            onPress={() => router.push({ pathname: '/post/detail-post', params: { id: item.id } })}
                        >
                            <Image source={{ uri: item.image }} className="w-16 h-16 rounded-xl mr-3" />
                            <View className="flex-1">
                                <Text numberOfLines={1} className="font-[Nunito-Bold]" style={{ color: colors.text }}>{item.title}</Text>
                                <Text numberOfLines={2} className="text-xs mt-1 font-[Nunito-Regular]" style={{ color: colors.secondaryText }}>{item.location}</Text>
                                <Text className="text-xs mt-1 font-[Nunito-Bold]" style={{ color: item.type === 'lost' ? Colors.light.error : Colors.light.tint }}>
                                    {item.type === 'lost' ? 'Mất đồ' : 'Nhặt được'}
                                </Text>
                            </View>
                        </TouchableOpacity>
                    )}
                />
            </View>

            <LoadingOverlay isLoading={isLoading} />
        </SafeAreaView>
    );
}
