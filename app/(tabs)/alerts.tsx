import AppHeader from "@/components/app-header";
import EmptyState from "@/components/empty-state";
import { ScreenWrapper } from "@/components/screen-wrapper";
import { useAppTheme } from "@/context/ThemeContext";
import { markNotificationAsRead, subscribeUserNotifications } from "@/services/notification-service";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, FlatList, Image, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function AlertsScreen() {
  // Man hinh thong bao cua user hien tai.
  const [notifications, setNotifications] = useState<any[]>([]);
  const { colors } = useAppTheme();

  useEffect(() => {
    // Lang nghe realtime notification tu Firestore.
    const unsubscribe = subscribeUserNotifications(setNotifications, (error) => {
      Alert.alert("Lỗi", error.message || "Không thể tải thông báo.");
    });

    return unsubscribe;
  }, []);

  const handleOpenNotification = async (item: any) => {
    // Khi bam thong bao: danh dau da doc, neu co postId thi mo chi tiet bai.
    if (!item.isRead) {
      await markNotificationAsRead(item.id);
    }

    if (item.postId) {
      router.push({ pathname: '/post/detail-post', params: { id: item.postId } });
    }
  };

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: colors.background }} edges={['left', 'right']}>
      <ScreenWrapper>
        <AppHeader title="Thông báo" subtitle={`${notifications.filter(item => !item.isRead).length} thông báo chưa đọc`} icon="notifications-outline" />
        <FlatList
          contentContainerStyle={{ padding: 20, gap: 14, flexGrow: 1 }}
          data={notifications}
          keyExtractor={(item) => item.id}
          ListEmptyComponent={
            <EmptyState
              icon="notifications-off-outline"
              title="Chưa có thông báo mới"
              message="Khi có tin nhắn, báo cáo hoặc cập nhật bài viết, thông báo sẽ xuất hiện tại đây."
            />
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              className="flex-row items-center rounded-[18px] p-3 border"
              style={{ backgroundColor: colors.surface, borderColor: item.isRead ? colors.border : colors.tint }}
              onPress={() => handleOpenNotification(item)}
            >
              <View className="w-[58px] h-[58px] rounded-2xl overflow-hidden items-center justify-center" style={{ backgroundColor: colors.backgroundIcon }}>
                {item.image ? <Image source={{ uri: item.image }} className="w-full h-full" resizeMode="cover" /> : <Ionicons name="notifications-outline" size={24} color={colors.tint} />}
              </View>
              <View className="flex-1 ml-3">
                <View className="flex-row items-center">
                  <Text numberOfLines={1} className="flex-1 font-[Nunito-Bold] text-base" style={{ color: colors.text }}>{item.title}</Text>
                  {!item.isRead && <View className="w-2.5 h-2.5 rounded-full ml-2" style={{ backgroundColor: colors.tint }} />}
                </View>
                <Text numberOfLines={2} className="font-[Nunito-Regular] text-[13px] mt-1" style={{ color: colors.secondaryText }}>{item.body}</Text>
                <Text className="font-[Nunito-Regular] text-[12px] mt-2" style={{ color: colors.secondaryText }}>{item.time}</Text>
              </View>
            </TouchableOpacity>
          )}
        />
      </ScreenWrapper>
    </SafeAreaView>
  )
}
