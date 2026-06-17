import LoadingOverlay from "@/components/loading-layout";
import { auth } from "@/configs/firebase-config";
import { EMPTY_POST } from "@/constants/post";
import { DEFAULT_AVATAR } from "@/constants/user";
import { useAppTheme } from "@/context/ThemeContext";
import useHideBottomBar from "@/hooks/use-hiden-bottom-bar";
import {
    addPostComment,
    changeStatusPost,
    getPostById,
    getPostComments,
    reportPost,
    togglePostLike,
} from "@/services/post-service";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, Image, KeyboardAvoidingView, ScrollView, Text, TextInput, TouchableOpacity, View } from "react-native";
import MapView, { Marker } from "react-native-maps";
import { SafeAreaView } from "react-native-safe-area-context";

type CommentItem = {
    id: string;
    text: string;
    userId: string;
    userName?: string;
    userAvatar?: string | null;
    time?: string;
};

export default function DetailPostScreen() {
    useHideBottomBar();

    const { id } = useLocalSearchParams();
    const { colors } = useAppTheme();
    const [post, setPost] = useState<any>(EMPTY_POST);
    const [comments, setComments] = useState<CommentItem[]>([]);
    const [commentText, setCommentText] = useState("");
    const [isLiked, setIsLiked] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [isSendingComment, setIsSendingComment] = useState(false);

    useEffect(() => {
        if (id) {
            getPost(id as string);
        } else {
            Alert.alert("Lỗi", "Không tìm thấy bài viết.");
            router.back();
        }
        // Chi tai lai khi post id tren route thay doi.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id]);

    const getPost = async (postId: string) => {
        setIsLoading(true);
        try {
            const data: any = await getPostById(postId);
            if (!data) {
                Alert.alert("Lỗi", "Không tìm thấy bài viết.");
                router.back();
                return;
            }

            setPost(data);
            setIsLiked(!!data.likedBy?.includes(auth.currentUser?.uid));
            await loadComments(postId);
        } catch {
            Alert.alert("Lỗi", "Không thể tải bài viết.");
            router.back();
        } finally {
            setIsLoading(false);
        }
    };

    const loadComments = async (postId: string) => {
        const data = await getPostComments(postId);
        setComments(data as CommentItem[]);
    };

    const getStatusStyle = (type: string) => {
        if (type === "lost") {
            return { label: "Mất đồ", color: "#EF4444", icon: "search-outline" as const };
        }
        return { label: "Nhặt được", color: "#0EA5E9", icon: "checkmark-circle-outline" as const };
    };

    const handleLike = async () => {
        if (!auth.currentUser) {
            Alert.alert("Thông báo", "Bạn cần đăng nhập để thả tim bài viết.");
            return;
        }

        const wasLiked = isLiked;
        const nextCount = Math.max((post.likeCount || 0) + (wasLiked ? -1 : 1), 0);
        setIsLiked(!wasLiked);
        setPost((current: any) => ({ ...current, likeCount: nextCount }));

        try {
            await togglePostLike(post.id, wasLiked);
        } catch (error: any) {
            setIsLiked(wasLiked);
            setPost((current: any) => ({ ...current, likeCount: post.likeCount || 0 }));
            Alert.alert("Lỗi", error.message || "Không thể cập nhật lượt tim.");
        }
    };

    const handleAddComment = async () => {
        if (!commentText.trim()) return;

        setIsSendingComment(true);
        try {
            await addPostComment(post.id, commentText);
            setCommentText("");
            setPost((current: any) => ({ ...current, commentCount: (current.commentCount || 0) + 1 }));
            await loadComments(post.id);
        } catch (error: any) {
            Alert.alert("Lỗi", error.message || "Không thể gửi bình luận.");
        } finally {
            setIsSendingComment(false);
        }
    };

    // Chu bai co the bam "Xong/Mo lai" de an hoac hien lai bai tren bang tin.
    const changeStatus = async () => {
        try {
            await changeStatusPost(post.id);
            setPost({ ...post, status: post.status === "open" ? "resolved" : "open" });
            Alert.alert("Thông báo", "Đổi trạng thái thành công.");
        } catch {
            Alert.alert("Lỗi", "Không thể đổi trạng thái bài viết.");
        }
    };

    const handleReport = () => {
        const reasons = [
            "Thông tin sai sự thật",
            "Nội dung không phù hợp",
            "Bài viết trùng lặp",
            "Nghi ngờ lừa đảo",
        ];

        Alert.alert(
            "Báo cáo bài viết",
            "Chọn lý do báo cáo bài viết này.",
            [
                ...reasons.map((reason) => ({
                    text: reason,
                    onPress: async () => {
                        setIsLoading(true);
                        try {
                            await reportPost(post.id, reason);
                            Alert.alert("Thành công", "Cảm ơn bạn đã báo cáo. Quản trị viên sẽ xem xét bài viết này.");
                        } catch (error: any) {
                            Alert.alert("Lỗi", error.message || "Không thể gửi báo cáo.");
                        } finally {
                            setIsLoading(false);
                        }
                    },
                })),
                { text: "Hủy", style: "cancel" },
            ]
        );
    };

    const status = getStatusStyle(post.type);

    return (
        <SafeAreaView className="flex-1" style={{ backgroundColor: colors.background }}>
            <KeyboardAvoidingView behavior="padding" className="flex-1">
                <View className="flex-row justify-between items-center px-5 py-[15px] border-b" style={{ borderColor: colors.border, backgroundColor: colors.background }}>
                    <TouchableOpacity onPress={() => router.back()} className="w-[60px] items-start" hitSlop={12}>
                        <Ionicons name="arrow-back" size={26} color={colors.text} />
                    </TouchableOpacity>
                    <Text className="text-[18px] font-[Nunito-Bold]" style={{ color: colors.text }}>Chi tiết bài viết</Text>
                    {post.userId === auth.currentUser?.uid ? (
                        <TouchableOpacity onPress={() => router.push({ pathname: "/post/update-post", params: { id: post.id } })} disabled={isLoading} className="w-[60px] items-end">
                            <Text className="text-base font-[Nunito-Bold]" style={{ color: colors.tint }}>Sửa</Text>
                        </TouchableOpacity>
                    ) : (
                        <TouchableOpacity onPress={handleReport} disabled={isLoading} className="w-[60px] items-end">
                            <Text className="text-base font-[Nunito-Bold]" style={{ color: colors.tint }}>Báo cáo</Text>
                        </TouchableOpacity>
                    )}
                </View>

                <ScrollView showsVerticalScrollIndicator={false} className="flex-1" style={{ backgroundColor: colors.background }}>
                    <View className="relative">
                        <Image source={{ uri: post.image }} className="w-full h-[340px]" resizeMode="cover" />
                        {post.isUrgent && (
                            <View className="absolute top-4 right-4 flex-row items-center px-3 py-2 rounded-full" style={{ backgroundColor: "#F59E0B" }}>
                                <Ionicons name="alert-circle" size={15} color="#fff" />
                                <Text className="text-white text-xs font-[Nunito-Bold] ml-1">Tin khẩn</Text>
                            </View>
                        )}
                    </View>

                    <View className="rounded-t-[30px] -mt-[30px] p-5" style={{ backgroundColor: colors.background }}>
                        <View className="flex-row justify-between items-center mb-4">
                            <View className="flex-row items-center px-3 py-[7px] rounded-full" style={{ backgroundColor: status.color }}>
                                <Ionicons name={status.icon} size={14} color="#fff" />
                                <Text className="text-white font-[Nunito-Bold] text-[12px] ml-1">{status.label}</Text>
                            </View>
                            <Text className="text-sm font-[Nunito-Regular]" style={{ color: colors.secondaryText }}>{post.time}</Text>
                        </View>

                        <Text className="text-2xl font-[Nunito-Bold] mb-5 leading-8" style={{ color: colors.text }}>{post.title}</Text>

                        <View className="flex-row items-center mb-4">
                            <View className="w-11 h-11 rounded-[14px] justify-center items-center mr-3" style={{ backgroundColor: colors.backgroundIcon }}>
                                <Ionicons name="location" size={20} color={colors.tint} />
                            </View>
                            <View className="flex-1">
                                <Text className="text-[12px] mb-[2px] font-[Nunito-SemiBold]" style={{ color: colors.secondaryText }}>Địa điểm</Text>
                                <Text className="text-[15px] font-[Nunito-SemiBold]" style={{ color: colors.text }}>
                                    {post.location}
                                    {post.wardName ? `, ${post.wardName}` : ""}
                                    {post.provinceName ? `, ${post.provinceName}` : ""}
                                </Text>
                            </View>
                        </View>

                        <View className="h-px my-5" style={{ backgroundColor: colors.border }} />

                        <View className="flex-row items-center w-full">
                            <TouchableOpacity className="flex-1 flex-row items-center" onPress={() => router.push({ pathname: "/user/user", params: { id: post.userId } })}>
                                <Image source={post.userAvatar ? { uri: post.userAvatar } : DEFAULT_AVATAR} className="w-[50px] h-[50px] rounded-full mr-[15px]" />
                                <View className="flex-1">
                                    <Text className="text-base font-[Nunito-Bold]" style={{ color: colors.text }}>{post.userName || "Người dùng"}</Text>
                                    <Text className="text-[13px] mt-[2px] font-[Nunito-Regular]" style={{ color: colors.secondaryText }}>Người đăng bài</Text>
                                </View>
                            </TouchableOpacity>

                            {post.userId !== auth.currentUser?.uid && (
                                <TouchableOpacity className="flex-row items-center px-[15px] py-2.5 rounded-[20px]" style={{ backgroundColor: colors.tint }} disabled={isLoading} onPress={() => router.push({ pathname: "/chat/chat", params: { id: post.userId } })}>
                                    <Ionicons name="chatbubble-ellipses" size={18} color="#fff" />
                                    <Text className="text-white font-[Nunito-Bold] text-sm ml-1">Liên hệ</Text>
                                </TouchableOpacity>
                            )}

                            {post.userId === auth.currentUser?.uid && (
                                <TouchableOpacity className="flex-row items-center px-[15px] py-2.5 rounded-[20px]" style={{ backgroundColor: post.status === "open" ? colors.success : "#F59E0B" }} disabled={isLoading} onPress={changeStatus}>
                                    <Ionicons name={post.status === "open" ? "checkbox-outline" : "square-outline"} size={18} color="#fff" />
                                    <Text className="text-white font-[Nunito-Bold] text-sm ml-1">{post.status === "open" ? "Xong" : "Mở lại"}</Text>
                                </TouchableOpacity>
                            )}
                        </View>

                        <View className="h-px my-5" style={{ backgroundColor: colors.border }} />

                        <View className="flex-row items-center mb-5">
                            <TouchableOpacity
                                onPress={handleLike}
                                className="flex-row items-center px-4 py-2.5 rounded-full border mr-3"
                                style={{ backgroundColor: isLiked ? "#FEE2E2" : colors.surface, borderColor: isLiked ? "#EF4444" : colors.border }}
                            >
                                <Ionicons name={isLiked ? "heart" : "heart-outline"} size={20} color={isLiked ? "#EF4444" : colors.secondaryText} />
                                <Text className="ml-2 font-[Nunito-Bold]" style={{ color: isLiked ? "#EF4444" : colors.text }}>{post.likeCount || 0}</Text>
                            </TouchableOpacity>

                            <View className="flex-row items-center px-4 py-2.5 rounded-full border" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
                                <Ionicons name="chatbubble-outline" size={19} color={colors.secondaryText} />
                                <Text className="ml-2 font-[Nunito-Bold]" style={{ color: colors.text }}>{post.commentCount || comments.length || 0}</Text>
                            </View>
                        </View>

                        <Text className="text-[18px] font-[Nunito-Bold] mb-2.5" style={{ color: colors.text }}>Mô tả chi tiết</Text>
                        <Text className="text-[15px] leading-6 font-[Nunito-Regular]" style={{ color: colors.text }}>
                            {post.description || "Không có mô tả chi tiết cho bài viết này."}
                        </Text>

                        <View className="h-px my-5" style={{ backgroundColor: colors.border }} />

                        <Text className="text-[18px] font-[Nunito-Bold] mb-3" style={{ color: colors.text }}>Bình luận</Text>
                        <View className="flex-row items-center rounded-[18px] border px-3 py-2 mb-4" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
                            <TextInput
                                className="flex-1 min-h-[40px] font-[Nunito-Regular]"
                                style={{ color: colors.text }}
                                placeholder="Viết bình luận..."
                                placeholderTextColor={colors.secondaryText}
                                value={commentText}
                                onChangeText={setCommentText}
                                multiline
                            />
                            <TouchableOpacity
                                onPress={handleAddComment}
                                disabled={isSendingComment || !commentText.trim()}
                                className="w-10 h-10 rounded-full items-center justify-center ml-2"
                                style={{ backgroundColor: commentText.trim() ? colors.tint : colors.muted }}
                            >
                                <Ionicons name="send" size={18} color={commentText.trim() ? "#fff" : colors.secondaryText} />
                            </TouchableOpacity>
                        </View>

                        {comments.length === 0 ? (
                            <Text className="text-sm font-[Nunito-Regular] mb-5" style={{ color: colors.secondaryText }}>Chưa có bình luận nào.</Text>
                        ) : (
                            comments.map((comment) => (
                                <View key={comment.id} className="flex-row mb-4">
                                    <Image source={comment.userAvatar ? { uri: comment.userAvatar } : DEFAULT_AVATAR} className="w-9 h-9 rounded-full mr-3" />
                                    <View className="flex-1 rounded-[16px] px-3 py-2" style={{ backgroundColor: colors.surface }}>
                                        <View className="flex-row justify-between items-center mb-1">
                                            <Text className="font-[Nunito-Bold] flex-1 pr-2" numberOfLines={1} style={{ color: colors.text }}>
                                                {comment.userName || "Người dùng"}
                                            </Text>
                                            <Text className="text-[11px] font-[Nunito-Regular]" style={{ color: colors.secondaryText }}>{comment.time}</Text>
                                        </View>
                                        <Text className="text-sm leading-5 font-[Nunito-Regular]" style={{ color: colors.text }}>{comment.text}</Text>
                                    </View>
                                </View>
                            ))
                        )}

                        {post.geo && (
                            <View className="mt-2 mb-8">
                                <Text className="text-[18px] font-[Nunito-Bold] mb-2.5" style={{ color: colors.text }}>Vị trí trên bản đồ</Text>
                                <View className="w-full h-[210px] rounded-[18px] overflow-hidden border" style={{ borderColor: colors.border }}>
                                    <MapView
                                        className="w-full h-full"
                                        initialRegion={{
                                            latitude: post.geo.lat,
                                            longitude: post.geo.lng,
                                            latitudeDelta: 0.005,
                                            longitudeDelta: 0.005,
                                        }}
                                        scrollEnabled={false}
                                    >
                                        <Marker coordinate={{ latitude: post.geo.lat, longitude: post.geo.lng }} title="Vị trí vật phẩm" />
                                    </MapView>
                                </View>
                            </View>
                        )}
                    </View>
                </ScrollView>
                </KeyboardAvoidingView>
            <LoadingOverlay isLoading={isLoading} />
        </SafeAreaView>
    );
}
