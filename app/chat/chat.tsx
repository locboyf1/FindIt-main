import LoadingOverlay from "@/components/loading-layout";
import { auth } from "@/configs/firebase-config";
import { DEFAULT_AVATAR } from "@/constants/user";
import { useAppTheme } from "@/context/ThemeContext";
import { getOrCreatePrivateChat, hideChatRoomForCurrentUser, markRoomAsRead, sendMessage, subscribeChatRoom, subscribeRoomMessages } from "@/services/chat-service";
import { getUserById } from "@/services/user-service";
import { decryptMessage, formatTime } from "@/services/utilities-service";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, FlatList, Image, KeyboardAvoidingView, Platform, Text, TextInput, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function ChatScreen() {
    // Man hinh chat rieng voi mot user, lay targetUserId tu params dieu huong.
    const currentUser = auth.currentUser;
    const { id } = useLocalSearchParams();
    const targetUserId = Array.isArray(id) ? id[0] : id;
    const { colors } = useAppTheme();

    const [message, setMessage] = useState('');
    const [roomId, setRoomId] = useState('');
    const [roomChat, setRoomChat] = useState<any>(null);
    const [messages, setMessages] = useState<any[]>([]);
    const [targetUser, setTargetUser] = useState<any>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        // Khoi tao phong chat: lay thong tin nguoi nhan, tao/lay room va danh dau da doc.
        const setupChat = async () => {
            if (!targetUserId) {
                Alert.alert('Lỗi', 'Không tìm thấy người dùng để nhắn tin.');
                router.back();
                return;
            }

            setIsLoading(true);
            try {
                const user = await getUserById(targetUserId);

                if (!user) {
                    throw new Error('Không tìm thấy người dùng.');
                }

                setTargetUser(user);
                const createdRoomId = await getOrCreatePrivateChat(
                    targetUserId,
                    user.userName || 'Người dùng',
                    user.userAvatar || null
                );
                setRoomId(createdRoomId);
                await markRoomAsRead(createdRoomId);
            } catch (error: any) {
                Alert.alert('Lỗi', error.message || 'Không thể mở cuộc trò chuyện.');
                router.back();
            } finally {
                setIsLoading(false);
            }
        };

        setupChat();
    }, [targetUserId]);

    useEffect(() => {
        if (!roomId) return;

        // Lang nghe realtime ca thong tin room va danh sach message.
        const unsubscribeRoom = subscribeChatRoom(roomId, setRoomChat, (error) => {
            Alert.alert('Lỗi', error.message || 'Không thể tải phòng chat.');
        });
        const unsubscribeMessages = subscribeRoomMessages(roomId, setMessages, (error) => {
            Alert.alert('Lỗi', error.message || 'Không thể tải tin nhắn.');
        });

        return () => {
            unsubscribeRoom();
            unsubscribeMessages();
        };
    }, [roomId]);

    const handleSend = async () => {
        // Gui tin nhan sau khi trim, service se ma hoa va cap nhat unread count.
        const cleanMessage = message.trim();
        if (!cleanMessage || !roomChat || !targetUserId) return;

        setMessage('');
        try {
            await sendMessage(roomChat.id, cleanMessage, [targetUserId], roomChat.secretKey);
        } catch (error: any) {
            Alert.alert('Lỗi', error.message || 'Không thể gửi tin nhắn.');
            setMessage(cleanMessage);
        }
    };

    const handleDeleteConversation = () => {
        // Chi an cuoc tro chuyen khoi danh sach cua user hien tai.
        if (!roomId) return;

        Alert.alert(
            'Xóa cuộc trò chuyện',
            'Ẩn cuộc trò chuyện này khỏi danh sách tin nhắn của bạn?',
            [
                { text: 'Hủy', style: 'cancel' },
                {
                    text: 'Xóa',
                    style: 'destructive',
                    onPress: async () => {
                        setIsLoading(true);
                        try {
                            await hideChatRoomForCurrentUser(roomId);
                            router.back();
                        } catch (error: any) {
                            Alert.alert('Lỗi', error.message || 'Không thể xóa cuộc trò chuyện.');
                        } finally {
                            setIsLoading(false);
                        }
                    },
                },
            ]
        );
    };

    const renderMessage = ({ item }: { item: any }) => {
        // Giai ma tin nhan truoc khi hien thi len UI.
        const isMine = item.senderId === currentUser?.uid;
        const text = decryptMessage(item.text, roomChat?.secretKey || '');

        return (
            <View className={`px-4 py-1 ${isMine ? 'items-end' : 'items-start'}`}>
                <View
                    className="max-w-[78%] rounded-2xl px-4 py-2"
                    style={{ backgroundColor: isMine ? colors.tint : colors.surface, borderWidth: isMine ? 0 : 1, borderColor: colors.border }}
                >
                    <Text className="text-[15px] font-[Nunito-Regular]" style={{ color: isMine ? '#fff' : colors.text }}>
                        {text}
                    </Text>
                    <Text className="text-[10px] mt-1" style={{ color: isMine ? '#EAF4FF' : colors.secondaryText }}>
                        {formatTime(item.timestamp)}
                    </Text>
                </View>
            </View>
        );
    };

    return (
        <SafeAreaView className="flex-1" style={{ backgroundColor: colors.background }}>
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1">
                <View className="flex-row px-[20px] justify-between items-center border-b" style={{ borderColor: colors.border, backgroundColor: colors.surface }}>
                    <TouchableOpacity onPress={() => router.back()} className="items-center">
                        <Ionicons name="arrow-back" size={26} color={colors.text} />
                    </TouchableOpacity>
                    <TouchableOpacity className="flex-row py-[10px] px-[10px] items-center" onPress={() => targetUserId && router.push({ pathname: '/user/user', params: { id: targetUserId } })}>
                        <Image source={targetUser?.userAvatar ? { uri: targetUser.userAvatar } : DEFAULT_AVATAR} className="w-[40px] h-[40px] rounded-full" />
                        <View className="flex-col px-[10px] justify-between">
                            <Text className="text-[15px] font-bold" style={{ color: colors.text }}>{targetUser?.userName || 'Người dùng'}</Text>
                            <Text className="text-[13px]" style={{ color: colors.secondaryText }}>Nhấn để xem thêm</Text>
                        </View>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={handleDeleteConversation} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                        <Ionicons name="trash-outline" size={23} color="#DC2626" />
                    </TouchableOpacity>
                </View>

                <FlatList
                    className="flex-1"
                    data={messages}
                    keyExtractor={(item) => item.id}
                    renderItem={renderMessage}
                    contentContainerStyle={{ paddingVertical: 12, flexGrow: 1 }}
                    ListEmptyComponent={
                        <View className="flex-1 items-center justify-center px-8">
                            <Ionicons name="chatbubble-outline" size={42} color={colors.secondaryText} />
                            <Text className="mt-3 text-center font-[Nunito-SemiBold]" style={{ color: colors.secondaryText }}>
                                Bắt đầu cuộc trò chuyện
                            </Text>
                        </View>
                    }
                />
                <View className="flex-row items-center justify-center gap-[10px] px-5 py-[15px] border-t" style={{ backgroundColor: colors.surface, borderTopColor: colors.border }}>
                    <TextInput
                        value={message}
                        onChangeText={setMessage}
                        placeholder="Nhập tin nhắn"
                        placeholderTextColor={colors.secondaryText}
                        className="flex-1 border rounded-[10px] py-[8px] px-[10px]"
                        style={{ backgroundColor: colors.background, borderColor: colors.border, color: colors.text }}
                    />
                    <TouchableOpacity onPress={handleSend} disabled={!message.trim() || !roomChat}>
                        <Ionicons name="send" size={30} color={message.trim() ? colors.tint : colors.secondaryText} />
                    </TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
            <LoadingOverlay isLoading={isLoading} />
        </SafeAreaView>
    )
}
