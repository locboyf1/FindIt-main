import { useAppTheme } from "@/context/ThemeContext";
import { AntDesign, Ionicons } from "@expo/vector-icons";
import { Image, Text, TouchableOpacity, View } from "react-native";

export type Post = {
    id: string;
    title: string;
    type: 'lost' | 'found';
    location: string;
    time: string;
    image: string;
    isHidden: boolean;
    isBanned: boolean;
    status: 'open' | 'resolved';
    userName?: string;
    userAvatar?: string;
}

export default function PostList({ item, isOwner, onPress }: { item: Post, isOwner: boolean, onPress: () => void }) {
    // Item bai viet dang trong trang ca nhan user.
    const { colors } = useAppTheme();

    return (
        <TouchableOpacity
            className="mb-3 mx-4 rounded-2xl overflow-hidden border shadow-sm"
            style={{ backgroundColor: colors.surface, borderColor: colors.border }}
            onPress={onPress}
        >
            <View className="flex-row p-3">
                <Image
                    source={{ uri: item.image }}
                    className="w-24 h-24 rounded-xl"
                    style={{ backgroundColor: colors.muted }}
                />
                <View className="flex-1 ml-3 justify-between py-1">
                    <View>
                        <View className="flex-row justify-between items-start">
                            <View
                                className="px-2 py-0.5 rounded-md"
                                style={{ backgroundColor: item.type === 'lost' ? '#FEF2F2' : '#EFF6FF' }}
                            >
                                <Text
                                    className="text-[10px] font-bold"
                                    style={{ color: item.type === 'lost' ? '#EF4444' : '#3B82F6' }}
                                >
                                    {item.type === 'lost' ? 'MẤT ĐỒ' : 'NHẶT ĐƯỢC'}
                                </Text>
                            </View>
                            {/* Neu bai da xong thi hien icon check. */}
                            {item.status === 'resolved' && (
                                <AntDesign name="check-circle" size={14} color={colors.success} />
                            )}
                        </View>
                        <Text className="text-base font-bold mt-1" numberOfLines={1} style={{ color: colors.text }}>
                            {item.title}
                        </Text>
                        <View className="flex-row items-center mt-1">
                            <Ionicons name="location-outline" size={12} color={colors.secondaryText} />
                            <Text className="text-xs ml-1" numberOfLines={1} style={{ color: colors.secondaryText }}>{item.location}</Text>
                        </View>
                    </View>
                    <Text className="text-[10px] italic" style={{ color: colors.secondaryText }}>{item.time}</Text>
                </View>
            </View>
            {/* Chu bai van thay canh bao bai dang bi an. */}
            {item.isHidden && isOwner && (
                <View className="py-1.5 px-3 flex-row items-center border-t" style={{ backgroundColor: colors.muted, borderTopColor: colors.border }}>
                    <Ionicons name="eye-off" size={12} color={colors.secondaryText} />
                    <Text className="text-[10px] ml-1 italic" style={{ color: colors.secondaryText }}>Bài viết này đang ẩn với mọi người</Text>
                </View>
            )}
        </TouchableOpacity>
    );
}
