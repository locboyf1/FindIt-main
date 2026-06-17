import { useAppTheme } from "@/context/ThemeContext";
import { Ionicons } from "@expo/vector-icons";
import { Text, View } from "react-native";

export default function EmptyState({
  icon,
  title,
  message,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  message?: string;
}) {
  const { colors } = useAppTheme();

  return (
    <View className="flex-1 items-center justify-center px-8 py-20">
      <View className="w-16 h-16 rounded-3xl items-center justify-center" style={{ backgroundColor: colors.backgroundIcon }}>
        <Ionicons name={icon} size={30} color={colors.tint} />
      </View>
      <Text className="mt-4 text-base font-[Nunito-Bold] text-center" style={{ color: colors.text }}>
        {title}
      </Text>
      {message ? (
        <Text className="mt-2 text-sm font-[Nunito-Regular] text-center leading-5" style={{ color: colors.secondaryText }}>
          {message}
        </Text>
      ) : null}
    </View>
  );
}
