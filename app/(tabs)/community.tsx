import AppHeader from "@/components/app-header";
import EmptyState from "@/components/empty-state";
import LoadingOverlay from "@/components/loading-layout";
import PostCard from "@/components/post-card";
import { useAppTheme } from "@/context/ThemeContext";
import { getPosts } from "@/services/post-service";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, FlatList, RefreshControl, Text, TextInput, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type CommunityFilter = 'all' | 'lost' | 'found' | 'urgent';
type TimeFilter = 'all' | 'today' | 'week' | 'month';

const getPostDate = (post: any) => {
  const rawDate = post.createdAt;

  if (!rawDate) return null;
  if (typeof rawDate === 'number') return new Date(rawDate * 1000);
  if (rawDate.seconds) return new Date(rawDate.seconds * 1000);
  if (typeof rawDate.toDate === 'function') return rawDate.toDate();

  return null;
};

const matchesTimeFilter = (post: any, timeFilter: TimeFilter) => {
  if (timeFilter === 'all') return true;

  const postDate = getPostDate(post);
  if (!postDate) return false;

  const now = new Date();
  const start = new Date(now);

  if (timeFilter === 'today') {
    start.setHours(0, 0, 0, 0);
  }

  if (timeFilter === 'week') {
    start.setDate(now.getDate() - 7);
  }

  if (timeFilter === 'month') {
    start.setDate(now.getDate() - 30);
  }

  return postDate >= start;
};

export default function CommunityScreen() {
  // Man hinh cong dong: xem nhanh cac bai viet cong khai va loc theo nhu cau.
  const { colors } = useAppTheme();
  const [posts, setPosts] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [activeType, setActiveType] = useState<CommunityFilter>('all');
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('all');
  const [searchText, setSearchText] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  const loadPosts = useCallback(async () => {
    // Tai bai tu service feed, sau do loc tren client theo bo loc dang chon.
    setIsLoading(true);
    try {
      const data = await getPosts(50);
      setPosts(data?.posts || []);
    } catch (error: any) {
      Alert.alert('Lỗi', error.message || 'Không thể tải cộng đồng.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  const filteredPosts = useMemo(() => {
    const cleanQuery = searchText.trim().toLowerCase();

    return posts.filter((post) => {
      const matchesType =
        activeType === 'all' ||
        (activeType === 'urgent' && post.isUrgent) ||
        post.type === activeType;
      const matchesTime = matchesTimeFilter(post, timeFilter);
      const matchesSearch = !cleanQuery ||
        post.title?.toLowerCase().includes(cleanQuery) ||
        post.description?.toLowerCase().includes(cleanQuery) ||
        post.location?.toLowerCase().includes(cleanQuery) ||
        post.provinceName?.toLowerCase().includes(cleanQuery) ||
        post.province?.name?.toLowerCase().includes(cleanQuery) ||
        post.ward?.name?.toLowerCase().includes(cleanQuery);

      return matchesType && matchesTime && matchesSearch;
    });
  }, [activeType, posts, searchText, timeFilter]);

  const resetFilters = () => {
    setActiveType('all');
    setTimeFilter('all');
    setSearchText('');
  };

  const FilterButton = ({ label, value }: { label: string; value: CommunityFilter }) => (
    <TouchableOpacity
      className="px-4 py-2 rounded-full border mr-2 mb-2"
      style={{
        backgroundColor: activeType === value ? colors.tint : colors.surface,
        borderColor: activeType === value ? colors.tint : colors.border,
      }}
      onPress={() => setActiveType(value)}
    >
      <Text className="font-[Nunito-Bold] text-xs" style={{ color: activeType === value ? '#fff' : colors.secondaryText }}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  const TimeButton = ({ label, value }: { label: string; value: TimeFilter }) => (
    <TouchableOpacity
      className="px-4 py-2 rounded-full border mr-2 mb-2"
      style={{
        backgroundColor: timeFilter === value ? colors.tint : colors.background,
        borderColor: timeFilter === value ? colors.tint : colors.border,
      }}
      onPress={() => setTimeFilter(value)}
    >
      <Text className="font-[Nunito-Bold] text-xs" style={{ color: timeFilter === value ? '#fff' : colors.secondaryText }}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  const hasAdvancedFilters = activeType === 'urgent' || timeFilter !== 'all';

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: colors.background }} edges={['left', 'right']}>
      <FlatList
        data={filteredPosts}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={loadPosts} tintColor={colors.tint} />}
        contentContainerStyle={{ paddingBottom: 110 }}
        ListHeaderComponent={
          <View>
            <AppHeader
              title="Cộng đồng"
              subtitle="Bảng tin đồ thất lạc và nhặt được"
              right={
                <TouchableOpacity onPress={() => router.push('/post/create-post')} className="w-11 h-11 rounded-2xl items-center justify-center" style={{ backgroundColor: colors.tint }}>
                  <Ionicons name="add" size={24} color="#fff" />
                </TouchableOpacity>
              }
            />

            <View className="px-5 pt-5 pb-4">
              <View className="rounded-[18px] p-4 border mb-4" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
                <View className="flex-row items-center justify-between">
                  <View className="flex-1 pr-3">
                    <Text className="font-[Nunito-Bold] text-base" style={{ color: colors.text }}>Cùng nhau tìm lại đồ thất lạc</Text>
                    <Text className="font-[Nunito-Regular] text-sm mt-1 leading-5" style={{ color: colors.secondaryText }}>
                      {filteredPosts.length} bài viết phù hợp trong cộng đồng FindIt.
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => setShowFilters((prev) => !prev)}
                    className="w-10 h-10 rounded-2xl items-center justify-center border"
                    style={{
                      backgroundColor: showFilters || hasAdvancedFilters ? colors.tint : colors.background,
                      borderColor: showFilters || hasAdvancedFilters ? colors.tint : colors.border,
                    }}
                  >
                    <Ionicons name="options-outline" size={22} color={showFilters || hasAdvancedFilters ? '#fff' : colors.tint} />
                  </TouchableOpacity>
                </View>

                <View className="flex-row items-center rounded-[16px] px-4 border mt-4" style={{ backgroundColor: colors.background, borderColor: colors.border }}>
                  <Ionicons name="search-outline" size={18} color={colors.secondaryText} />
                  <TextInput
                    className="flex-1 ml-2 py-3 font-[Nunito-Regular]"
                    style={{ color: colors.text }}
                    placeholder="Tìm theo tiêu đề, địa điểm..."
                    placeholderTextColor={colors.secondaryText}
                    value={searchText}
                    onChangeText={setSearchText}
                  />
                  {searchText ? (
                    <TouchableOpacity onPress={() => setSearchText('')} hitSlop={8}>
                      <Ionicons name="close-circle" size={18} color={colors.secondaryText} />
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>

              <View className="flex-row flex-wrap">
                <FilterButton label="Tất cả" value="all" />
                <FilterButton label="Mất đồ" value="lost" />
                <FilterButton label="Nhặt được" value="found" />
              </View>

              {showFilters && (
                <View className="mt-2 rounded-[18px] p-4 border" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
                  <View className="flex-row items-center justify-between mb-3">
                    <Text className="font-[Nunito-Bold] text-base" style={{ color: colors.text }}>Bộ lọc</Text>
                    <TouchableOpacity onPress={resetFilters}>
                      <Text className="font-[Nunito-Bold] text-xs" style={{ color: colors.tint }}>Đặt lại</Text>
                    </TouchableOpacity>
                  </View>

                  <Text className="font-[Nunito-Bold] text-sm mb-2" style={{ color: colors.text }}>Loại bài viết</Text>
                  <View className="flex-row flex-wrap mb-3">
                    <FilterButton label="Tất cả" value="all" />
                    <FilterButton label="Mất đồ" value="lost" />
                    <FilterButton label="Nhặt được" value="found" />
                    <FilterButton label="Tin khẩn" value="urgent" />
                  </View>

                  <Text className="font-[Nunito-Bold] text-sm mb-2" style={{ color: colors.text }}>Thời gian đăng</Text>
                  <View className="flex-row flex-wrap">
                    <TimeButton label="Tất cả" value="all" />
                    <TimeButton label="Hôm nay" value="today" />
                    <TimeButton label="7 ngày" value="week" />
                    <TimeButton label="30 ngày" value="month" />
                  </View>
                </View>
              )}
            </View>
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            icon="people-outline"
            title="Chưa có bài viết phù hợp"
            message="Thử đổi từ khóa hoặc bộ lọc để xem thêm bài viết trong cộng đồng."
          />
        }
        renderItem={({ item }) => (
          <View className="px-5">
            <PostCard
              item={item}
              onPress={() => router.push({ pathname: '/post/detail-post', params: { id: item.id } })}
            />
          </View>
        )}
      />
      <LoadingOverlay isLoading={isLoading} />
    </SafeAreaView>
  );
}
