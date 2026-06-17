import AppHeader from "@/components/app-header";
import EmptyState from "@/components/empty-state";
import { ScreenWrapper } from "@/components/screen-wrapper";
import { auth } from "@/configs/firebase-config";
import { DEFAULT_AVATAR } from "@/constants/user";
import { useAppTheme } from "@/context/ThemeContext";
import { getOtherUserInfos, hideChatRoomForCurrentUser, subscribeUserChatRooms } from "@/services/chat-service";
import { decryptMessage, formatTime } from "@/services/utilities-service";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Alert, FlatList, Image, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function MessagesScreen() {
  // Man hinh danh sach cac phong chat cua user hien tai.
  const [rooms, setRooms] = useState<any[]>([]);
  const curUser = auth.currentUser;
  const { colors } = useAppTheme();

  useEffect(() => {
    // Lang nghe realtime cac phong chat, co tin moi se tu cap nhat UI.
    const unsubscribe = subscribeUserChatRooms(setRooms, (error) => {
      Alert.alert("Lỗi", error.message || "Không thể tải tin nhắn.");
    });

    return unsubscribe;
  }, []);

  const unreadTotal = useMemo(() => {
    // Tinh tong so tin chua doc de hien tren subtitle.
    return rooms.reduce((total, room) => total + (room.unreadCounts?.[curUser?.uid || ''] || 0), 0);
  }, [curUser?.uid, rooms]);

  const handleDeleteRoom = (roomId: string, userName?: string) => {
    // An cuoc tro chuyen voi user hien tai, khong xoa du lieu cua nguoi con lai.
    Alert.alert(
      'Xóa cuộc trò chuyện',
      `Ẩn cuộc trò chuyện với ${userName || 'người dùng'} khỏi danh sách tin nhắn của bạn?`,
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xóa',
          style: 'destructive',
          onPress: async () => {
            try {
              await hideChatRoomForCurrentUser(roomId);
            } catch (error: any) {
              Alert.alert('Lỗi', error.message || 'Không thể xóa cuộc trò chuyện.');
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: colors.background }} edges={['left', 'right']}>
      <ScreenWrapper>
        <AppHeader title="Tin nhắn" subtitle={`${rooms.length} cuộc trò chuyện, ${unreadTotal} tin chưa đọc`} icon="chatbubble-ellipses-outline" />
        <FlatList
          contentContainerStyle={{ padding: 20, gap: 14, flexGrow: 1 }}
          data={rooms}
          keyExtractor={(item) => item.id}
          ListEmptyComponent={
            <EmptyState
              icon="chatbubbles-outline"
              title="Chưa có cuộc trò chuyện"
              message="Nhấn Liên hệ ở bài viết để bắt đầu trao đổi với người đăng."
            />
          }
          renderItem={({ item }) => {
            const otherUser = getOtherUserInfos(item.usersInfos, curUser?.uid || '')[0];
            const unreadCount = item.unreadCounts?.[curUser?.uid || ''] || 0;
            const lastMessage = item.lastMessage ? decryptMessage(item.lastMessage.text, item.secretKey) : 'Chưa có tin nhắn';

            return (
              <View
                className="flex-row w-full items-center rounded-[18px] p-3 border"
                style={{ backgroundColor: colors.surface, borderColor: unreadCount > 0 ? colors.tint : colors.border }}
              >
                <TouchableOpacity
                  onPress={() => router.push({ pathname: '/chat/chat', params: { id: otherUser?.userId } })}
                  className="flex-row flex-1 items-center"
                  activeOpacity={0.82}
                >
                  <Image
                    source={otherUser?.userAvatar ? { uri: otherUser.userAvatar } : DEFAULT_AVATAR}
                    className="w-[58px] h-[58px] rounded-2xl"
                    resizeMode="cover"
                  />
                  <View className="flex-1 ml-3">
                    <View className="flex-row items-center justify-between">
                      <Text numberOfLines={1} className="flex-1 font-[Nunito-Bold] text-[16px]" style={{ color: colors.text }}>
                        {otherUser?.userName || 'Người dùng'}
                      </Text>
                      <Text className="font-[Nunito-Regular] text-[12px] ml-2" style={{ color: colors.secondaryText }}>
                        {item.lastMessage ? formatTime(item.lastMessage.timestamp) : ''}
                      </Text>
                    </View>
                    <View className="flex-row items-center mt-1">
                      <Text numberOfLines={1} className="flex-1 font-[Nunito-Regular] text-[14px]" style={{ color: unreadCount > 0 ? colors.text : colors.secondaryText }}>
                        {lastMessage}
                      </Text>
                      {unreadCount > 0 && (
                        <View className="ml-2 min-w-[22px] h-[22px] px-1 rounded-full items-center justify-center" style={{ backgroundColor: colors.tint }}>
                          <Text className="font-[Nunito-Bold] text-[10px] text-white">{unreadCount > 99 ? '99+' : unreadCount}</Text>
                        </View>
                      )}
                    </View>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => handleDeleteRoom(item.id, otherUser?.userName)}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  className="w-10 h-10 rounded-xl items-center justify-center ml-2"
                  style={{ backgroundColor: '#FEE2E2' }}
                >
                  <Ionicons name="trash-outline" size={18} color="#DC2626" />
                </TouchableOpacity>
              </View>
            );
          }}
        />
      </ScreenWrapper>
    </SafeAreaView>
  );
}
