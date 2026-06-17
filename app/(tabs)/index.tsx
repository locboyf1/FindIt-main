import EmptyState from "@/components/empty-state";
import LoadingOverlay from "@/components/loading-layout";
import PostCard from "@/components/post-card";
import { db } from "@/configs/firebase-config";
import { Colors } from "@/constants/theme";
import { useAppTheme } from "@/context/ThemeContext";
import { getPosts, loadPostsFromSQLite, savePostsToSQLite } from "@/services/post-service";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { doc, getDoc } from "firebase/firestore";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, FlatList, Image, RefreshControl, Text, TextInput, TouchableOpacity, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

type PostFilter = 'all' | 'lost' | 'found' | 'urgent';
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

export default function HomeScreen() {
  const [activeFilter, setActiveFilter] = useState<PostFilter>('all');
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('all');
  const [showFilters, setShowFilters] = useState(false);
  const [posts, setPosts] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchText, setSearchText] = useState('');

  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();

  // Tai lai danh sach bai viet moi tu Firestore va luu vao SQLite de co cache cuc bo.
  const onRefresh = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await getPosts();
      if (data) {
        setPosts(data.posts);
        savePostsToSQLite(data.posts);
      }
    } catch {
      Alert.alert("Lỗi", "Không thể tải bài viết mới.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Lan dau vao man hinh: uu tien doc cache SQLite de hien nhanh, neu chua co thi goi Firestore.
  const fetchPosts = useCallback(async () => {
    setIsLoading(true);
    try {
      const localPosts = loadPostsFromSQLite();
      if (localPosts && localPosts.length > 0) {
        setPosts(localPosts);
      } else {
        await onRefresh();
      }
    } catch {
      Alert.alert("Lỗi", "Không thể tải bài viết mới.");
    } finally {
      setIsLoading(false);
    }
  }, [onRefresh]);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  // Khi quay lai bang tin sau khi doi trang thai bai viet, refresh de an/hien bai dung voi du lieu moi.
  useFocusEffect(
    useCallback(() => {
      onRefresh();
    }, [onRefresh])
  );

  // Phan trang: lay document cuoi cung lam moc de Firestore tra ve nhom bai tiep theo.
  const handleLoadMore = async () => {
    if (!posts.length) return;

    try {
      const lastPostId = posts[posts.length - 1].id;
      const docRef = doc(db, 'posts', lastPostId);
      const docSnapshot = await getDoc(docRef);
      const data = await getPosts(10, docSnapshot);

      if (data && data.posts.length > 0) {
        setPosts(prevPosts => [...prevPosts, ...data.posts]);
        savePostsToSQLite(data.posts);
      }
    } catch (error) {
      console.log("Lỗi phân trang theo ID:", error);
    }
  };

  // Loc bai viet theo loai, thoi gian va tu khoa tim kiem ngay tren client.
  const filteredPosts = useMemo(() => {
    const cleanQuery = searchText.trim().toLowerCase();

    return posts.filter(item => {
      const matchesType =
        activeFilter === 'all' ||
        (activeFilter === 'urgent' && item.isUrgent) ||
        item.type?.toLowerCase() === activeFilter;
      const matchesTime = matchesTimeFilter(item, timeFilter);
      const matchesSearch = !cleanQuery ||
        item.title?.toLowerCase().includes(cleanQuery) ||
        item.description?.toLowerCase().includes(cleanQuery) ||
        item.location?.toLowerCase().includes(cleanQuery) ||
        item.provinceName?.toLowerCase().includes(cleanQuery);

      return matchesType && matchesTime && matchesSearch;
    });
  }, [activeFilter, posts, searchText, timeFilter]);

  const quickActions = [
    { id: 1, title: 'Bản đồ', icon: 'map-outline', color: '#E0F2FE', iconColor: '#0284C7', onPress: () => router.push('/tools/map') },
    { id: 2, title: 'Quét', icon: 'scan-outline', color: '#ECFDF5', iconColor: '#059669', onPress: () => router.push('/tools/scan') },
    {
      id: 3,
      title: 'Tin khẩn cấp',
      icon: 'alert-circle-outline',
      color: '#FFFBEB',
      iconColor: '#D97706',
      onPress: () => {
        setActiveFilter('urgent');
        setTimeFilter('all');
        setSearchText('');
      },
    },
    { id: 4, title: 'Đăng tin', icon: 'add-circle-outline', color: '#FDF2F8', iconColor: '#DB2777', onPress: () => router.push('/post/create-post') },
  ];

  const FilterButton = ({ label, value }: { label: string; value: PostFilter }) => (
    <TouchableOpacity
      className="py-2 px-4 rounded-full border mr-2"
      style={{
        backgroundColor: activeFilter === value ? colors.tint : colors.surface,
        borderColor: activeFilter === value ? colors.tint : colors.border,
      }}
      onPress={() => setActiveFilter(value)}
    >
      <Text className="text-xs font-[Nunito-Bold]" style={{ color: activeFilter === value ? '#fff' : colors.secondaryText }}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  const TimeButton = ({ label, value }: { label: string; value: TimeFilter }) => (
    <TouchableOpacity
      className="py-2 px-4 rounded-full border mr-2 mb-2"
      style={{
        backgroundColor: timeFilter === value ? colors.tint : colors.background,
        borderColor: timeFilter === value ? colors.tint : colors.border,
      }}
      onPress={() => setTimeFilter(value)}
    >
      <Text className="text-xs font-[Nunito-Bold]" style={{ color: timeFilter === value ? '#fff' : colors.secondaryText }}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: colors.background }} edges={['left', 'right']}>
      <FlatList
        data={filteredPosts}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={
          <View className="px-5 pb-2" style={{ paddingTop: insets.top + 16, backgroundColor: colors.background }}>
            <View className="flex-row items-center justify-between mb-5">
              <View className="flex-row items-center flex-1">
                <Image source={require('../../assets/images/icon.png')} className="w-[46px] h-[46px] rounded-2xl mr-3" />
                <View className="flex-1">
                  <Text className="text-[26px] font-[Nunito-Bold]" style={{ color: colors.text }}>FindIt</Text>
                  <Text className="text-sm font-[Nunito-Regular]" style={{ color: colors.secondaryText }}>Tìm lại vật thất lạc quanh bạn</Text>
                </View>
              </View>
              <TouchableOpacity
                onPress={() => router.push('/post/create-post')}
                className="w-11 h-11 rounded-2xl items-center justify-center"
                style={{ backgroundColor: colors.tint }}
              >
                <Ionicons name="add" size={24} color="#fff" />
              </TouchableOpacity>
            </View>

            <View className="flex-row items-center rounded-[18px] px-4 border mb-5" style={{ borderColor: colors.border, backgroundColor: colors.surface }}>
              <Ionicons name="search" size={20} color={colors.secondaryText} />
              <TextInput
                placeholder="Tìm vật phẩm, giấy tờ, địa điểm..."
                className="flex-1 ml-2 text-sm font-[Nunito-Regular] py-3"
                style={{ color: colors.text }}
                placeholderTextColor={colors.secondaryText}
                onChangeText={setSearchText}
                value={searchText}
              />
            </View>

            <View className="flex-row justify-between mb-7">
              {quickActions.map((action) => (
                <View key={action.id} className="items-center flex-1">
                  <TouchableOpacity
                    onPress={action.onPress}
                    style={{ backgroundColor: action.color }}
                    className="w-14 h-14 rounded-2xl items-center justify-center"
                  >
                    <Ionicons name={action.icon as any} size={25} color={action.iconColor} />
                  </TouchableOpacity>
                  <Text className="mt-2 text-xs font-[Nunito-Bold]" style={{ color: colors.text }}>{action.title}</Text>
                </View>
              ))}
            </View>

            <View className="mb-4">
              <View className="flex-row justify-between items-end mb-4">
                <View>
                  <Text className="text-xl font-[Nunito-Bold]" style={{ color: colors.text }}>Tin mới xung quanh bạn</Text>
                  <Text className="text-sm font-[Nunito-Regular] mt-1" style={{ color: colors.secondaryText }}>{filteredPosts.length} bài viết phù hợp</Text>
                </View>
                <TouchableOpacity
                  onPress={() => setShowFilters((prev) => !prev)}
                  className="w-10 h-10 rounded-2xl items-center justify-center border"
                  style={{
                    backgroundColor: showFilters || timeFilter !== 'all' || activeFilter === 'urgent' ? colors.tint : colors.surface,
                    borderColor: showFilters || timeFilter !== 'all' || activeFilter === 'urgent' ? colors.tint : colors.border,
                  }}
                >
                  <Ionicons name="options-outline" size={22} color={showFilters || timeFilter !== 'all' || activeFilter === 'urgent' ? '#fff' : colors.tint} />
                </TouchableOpacity>
              </View>

              <View className="flex-row">
                <FilterButton label="Tất cả" value="all" />
                <FilterButton label="Mất đồ" value="lost" />
                <FilterButton label="Nhặt được" value="found" />
              </View>

              {showFilters && (
                <View className="mt-4 rounded-[18px] p-4 border" style={{ backgroundColor: colors.surface, borderColor: colors.border }}>
                  <View className="flex-row items-center justify-between mb-3">
                    <Text className="font-[Nunito-Bold] text-base" style={{ color: colors.text }}>Lọc nâng cao</Text>
                    <TouchableOpacity
                      onPress={() => {
                        setActiveFilter('all');
                        setTimeFilter('all');
                        setSearchText('');
                      }}
                    >
                      <Text className="font-[Nunito-Bold] text-xs" style={{ color: colors.tint }}>Đặt lại</Text>
                    </TouchableOpacity>
                  </View>

                  <Text className="font-[Nunito-Bold] text-sm mb-2" style={{ color: colors.text }}>Loại bài viết</Text>
                  <View className="flex-row mb-3">
                    <FilterButton label="Tất cả" value="all" />
                    <FilterButton label="Mất đồ" value="lost" />
                    <FilterButton label="Nhặt được" value="found" />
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
            icon="search-outline"
            title="Không tìm thấy bài viết"
            message="Thử đổi từ khóa, bộ lọc hoặc kéo xuống để tải lại dữ liệu mới nhất."
          />
        }
        renderItem={({ item }) => (
          <View className="px-5">
            <PostCard
              item={item}
              onPress={() => router.push({ pathname: '../post/detail-post', params: { id: item.id } })}
            />
          </View>
        )}
        contentContainerStyle={{ paddingBottom: 110 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={onRefresh} colors={[Colors.light.tint]} tintColor={colors.tint} />
        }
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.2}
      />

      <LoadingOverlay isLoading={isLoading} />
    </SafeAreaView>
  );
}
