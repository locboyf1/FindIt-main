import { DEFAULT_AVATAR } from "@/constants/user";
import { useAppTheme } from "@/context/ThemeContext";
import { Ionicons } from "@expo/vector-icons";
import { Image, Text, TouchableOpacity, View } from "react-native";

export type Post = {
  id: string;
  title: string;
  type: "lost" | "found";
  location: string;
  time: string;
  image: string;
  userId: string;
  userName?: string;
  userAvatar?: string;
  isUrgent?: boolean;
  likeCount?: number;
  commentCount?: number;
};

export default function PostCard({ item, onPress }: { item: Post; onPress: () => void }) {
  // Card hien thi mot bai viet tren bang tin trang chu.
  const { colors } = useAppTheme();

  // Doi mau/nhan theo loai bai: mat do hoac nhat duoc.
  const status = item.type === "lost"
    ? { label: "Mất đồ", color: "#EF4444", icon: "search-outline" as const }
    : { label: "Nhặt được", color: "#0EA5E9", icon: "checkmark-circle-outline" as const };

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.88}
      className="rounded-[18px] mb-5 border overflow-hidden"
      style={{
        backgroundColor: colors.surface,
        borderColor: colors.border,
        shadowColor: "#000",
        shadowOpacity: 0.06,
        shadowRadius: 14,
        shadowOffset: { width: 0, height: 8 },
        elevation: 3,
      }}
    >
      <View className="w-full h-[190px] relative" style={{ backgroundColor: colors.muted }}>
        <Image source={{ uri: item.image }} className="w-full h-full" resizeMode="cover" />

        <View className="absolute top-3 left-3 flex-row items-center px-3 py-1.5 rounded-full" style={{ backgroundColor: status.color }}>
          <Ionicons name={status.icon} size={13} color="#fff" />
          <Text className="text-white text-[11px] font-[Nunito-Bold] ml-1">{status.label}</Text>
        </View>

        {/* Tin khan duoc gan nhan vang de nguoi dung chu y hon. */}
        {item.isUrgent && (
          <View className="absolute top-3 right-3 flex-row items-center px-3 py-1.5 rounded-full" style={{ backgroundColor: "#F59E0B" }}>
            <Ionicons name="alert-circle" size={13} color="#fff" />
            <Text className="text-white text-[11px] font-[Nunito-Bold] ml-1">Tin khẩn</Text>
          </View>
        )}
      </View>

      <View className="p-4">
        <View className="flex-row justify-between items-start">
          <View className="flex-1 pr-3">
            <Text numberOfLines={2} className="text-[17px] leading-6 font-[Nunito-Bold]" style={{ color: colors.text }}>
              {item.title}
            </Text>
            <View className="flex-row items-center mt-2">
              <Ionicons name="location-outline" size={15} color={colors.secondaryText} />
              <Text numberOfLines={1} className="text-[13px] font-[Nunito-Regular] flex-1 ml-1" style={{ color: colors.secondaryText }}>
                {item.location}
              </Text>
            </View>
          </View>
          <Image
            source={item.userAvatar ? { uri: item.userAvatar } : DEFAULT_AVATAR}
            className="w-10 h-10 rounded-full border"
            style={{ borderColor: colors.border }}
            resizeMode="cover"
          />
        </View>

        <View className="flex-row justify-between items-center pt-3 mt-3 border-t" style={{ borderTopColor: colors.muted }}>
          <View className="flex-row items-center flex-1 min-w-0">
            <Ionicons name="time-outline" size={13} color={colors.secondaryText} />
            <Text numberOfLines={1} className="text-[12px] font-[Nunito-Regular] ml-1 flex-1" style={{ color: colors.secondaryText }}>
              {item.time}
            </Text>
          </View>

          {/* Hien so luot thich va binh luan cua bai viet. */}
          <View className="flex-row items-center mx-3">
            <Ionicons name="heart-outline" size={14} color={colors.secondaryText} />
            <Text className="text-[12px] font-[Nunito-SemiBold] ml-1 mr-3" style={{ color: colors.secondaryText }}>
              {item.likeCount || 0}
            </Text>
            <Ionicons name="chatbubble-outline" size={14} color={colors.secondaryText} />
            <Text className="text-[12px] font-[Nunito-SemiBold] ml-1" style={{ color: colors.secondaryText }}>
              {item.commentCount || 0}
            </Text>
          </View>

          <View className="flex-row items-center">
            <Text className="text-[12px] font-[Nunito-Bold]" style={{ color: colors.tint }}>Chi tiết</Text>
            <Ionicons name="chevron-forward" size={13} color={colors.tint} />
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}
