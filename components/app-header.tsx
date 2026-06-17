import { useAppTheme } from "@/context/ThemeContext";
import { Ionicons } from "@expo/vector-icons";
import { ReactNode } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function AppHeader({
  title,
  subtitle,
  icon,
  onIconPress,
  right,
}: {
  title: string;
  subtitle?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  onIconPress?: () => void;
  right?: ReactNode;
}) {
  // Header dung chung cho cac man hinh co tieu de, subtitle va nut ben phai.
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      className="px-5 pb-4 border-b"
      style={{
        paddingTop: Math.max(insets.top, 12),
        backgroundColor: colors.surface,
        borderBottomColor: colors.border,
      }}
    >
      <View className="flex-row items-center justify-between">
        <View className="flex-1 pr-4">
          <Text className="text-[26px] font-[Nunito-Bold]" style={{ color: colors.text }} numberOfLines={1}>
            {title}
          </Text>
          {subtitle ? (
            <Text className="text-sm font-[Nunito-Regular] mt-1" style={{ color: colors.secondaryText }} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {/* Uu tien render right custom, neu khong co thi render icon mac dinh. */}
        {right || (icon ? (
          <TouchableOpacity
            onPress={onIconPress}
            className="w-11 h-11 rounded-2xl items-center justify-center"
            style={{ backgroundColor: colors.backgroundIcon }}
          >
            <Ionicons name={icon} size={22} color={colors.icon} />
          </TouchableOpacity>
        ) : null)}
      </View>
    </View>
  );
}
