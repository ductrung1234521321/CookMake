import Header from '@/components/Header';
import { MEDIA_URL } from '@/constants/api';
import { borderRadius, fs, hp, spacing, wp } from '@/constants/responsive';
import { Fonts } from '@/constants/theme';
import { useAuthContext } from '@/context/AuthContext';
import { getOwnerRecipes } from '@/services/recipes';
import { fixImageUrl } from '@/utils/format';
import { Feather, Ionicons } from '@expo/vector-icons';
import { ResizeMode, Video } from 'expo-av';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  FlatList,
  Image,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const DEFAULT_AVATAR = 'https://via.placeholder.com/150/E5E5EA/666?text=User';
const HEADER_HEIGHT = hp(7);

import { useFollowStats } from '@/hooks/useFollowStats';
import { getUserProfile } from '@/services/user';

// ...

export default function ProfileScreen() {
  const router = useRouter();
  const { user } = useAuthContext();
  const [profile, setProfile] = useState<any>(user); // Initialize with auth user
  const [recipes, setRecipes] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Load follow stats for current user
  const { stats: followStats, loading: statsLoading, reload: reloadStats } = useFollowStats(user?.id, user?.id);

  const scrollY = useRef(new Animated.Value(0)).current;

  // Direct interpolation for robust header visibility at top
  const headerTranslate = scrollY.interpolate({
    inputRange: [0, HEADER_HEIGHT],
    outputRange: [0, -HEADER_HEIGHT],
    extrapolate: 'clamp',
  });

  const headerOpacity = scrollY.interpolate({
    inputRange: [0, HEADER_HEIGHT / 2, HEADER_HEIGHT],
    outputRange: [1, 0.6, 0],
    extrapolate: 'clamp',
  });

  const loadData = useCallback(async (isRefresh = false) => {
    if (!user?.id) return;

    isRefresh ? setRefreshing(true) : setLoading(true);
    try {
      // Fetch both profile and recipes
      const [profileData, recipesData] = await Promise.all([
        getUserProfile(user.id),
        getOwnerRecipes({ page: 1, limit: 20 })
      ]);

      setProfile(profileData);

      const items = recipesData?.items || recipesData?.data || [];
      setRecipes(Array.isArray(items) ? items : []);

      // Reload stats to get accurate counts (hook will update automatically)
      reloadStats();
    } catch (error) {
      console.error('Failed to load profile data', error);
    } finally {
      isRefresh ? setRefreshing(false) : setLoading(false);
    }
  }, [user?.id, reloadStats]);

  useFocusEffect(
    useCallback(() => {
      if (user) {
        loadData();
      }
    }, [user, loadData])
  );

  // Get follow counts from hook (with fallback to profile data to avoid showing 0)
  const followersCount = followStats?.followersCount ?? profile?.followersCount ?? 0;
  const followingCount = followStats?.followingCount ?? profile?.followingCount ?? 0;

  // Use profile instead of user for display
  const displayUser = profile || user;

  const avatarUrl = displayUser?.avatar?.url
    ? fixImageUrl(displayUser.avatar.url)
    : displayUser?.avatarUrl
      ? (displayUser.avatarUrl.startsWith('http') ? displayUser.avatarUrl : `${MEDIA_URL}/${displayUser.avatarUrl}`)
      : displayUser?.avatarId
        ? `${MEDIA_URL}/${displayUser.avatarId}`
        : DEFAULT_AVATAR;

  const renderRecipeItem = ({ item }: { item: any }) => {
    const mediaUrl = fixImageUrl(item.coverMedia?.url) || 'https://via.placeholder.com/300/E5E5EA';
    const isVideo = item.coverMedia?.type === 'VIDEO';

    return (
      <TouchableOpacity
        style={styles.recipeCard}
        onPress={() => router.push(`/recipe-detail?id=${item.id}`)}
        activeOpacity={0.9}
      >
        <View style={styles.recipeImageContainer}>
          {isVideo ? (
            <Video
              source={{ uri: mediaUrl }}
              style={styles.recipeImage}
              resizeMode={ResizeMode.COVER}
              isLooping
              shouldPlay={false}
              isMuted
            />
          ) : (
            <Image source={{ uri: mediaUrl }} style={styles.recipeImage} resizeMode="cover" />
          )}
          {isVideo && (
            <View style={styles.videoIndicator}>
              <Feather name="play-circle" size={20} color="#FFF" />
            </View>
          )}
          <View style={styles.cardOverlay} />
          <View style={styles.cardStats}>
            <View style={styles.cardStatItem}>
              <Ionicons name="heart" size={12} color="#FFF" />
              <Text style={styles.cardStatText}>{item.likesCount || 0}</Text>
            </View>
          </View>
        </View>
        <View style={styles.recipeInfo}>
          <Text style={styles.recipeTitle} numberOfLines={2}>
            {item.title || 'Untitled Recipe'}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  if (!user) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.emptyContainer}>
          <Feather name="user-x" size={64} color="#ccc" />
          <Text style={styles.emptyText}>Please log in to view your profile</Text>
          <TouchableOpacity style={styles.loginButton} onPress={() => router.push('/login')}>
            <Text style={styles.loginButtonText}>Log In</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
      <Animated.View
        style={[
          styles.headerWrapper,
          {
            transform: [{ translateY: headerTranslate }],
            opacity: headerOpacity,
          },
        ]}
      >
        <Header
          title={displayUser.nickName || 'Profile'}
          showBack={false}
          rightComponent={
            <TouchableOpacity onPress={() => router.push('/login')}>
              <Feather name="settings" size={24} color="#333" />
            </TouchableOpacity>
          }
          containerStyle={styles.headerContainer}
        />
      </Animated.View>

      <Animated.ScrollView
        style={styles.scrollView}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => loadData(true)} />}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: true }
        )}
        scrollEventThrottle={16}
      >
        {/* Cover Image */}
        <View style={styles.coverContainer}>
          <Image
            source={require('@/assets/images/anhbia.jpeg')}
            style={styles.coverImage}
            resizeMode="cover"
          />
        </View>

        {/* Profile Header Section */}
        <View style={styles.profileHeader}>
          <View style={styles.avatarWrapper}>
            <Image source={{ uri: avatarUrl }} style={styles.avatar} />
          </View>

          <Text style={styles.fullName}>{displayUser.fullName || displayUser.nickName || 'No Name'}</Text>
          {displayUser.nickName && displayUser.nickName !== displayUser.fullName && (
            <Text style={styles.nickName}>@{displayUser.nickName}</Text>
          )}

          {/* Stats Row */}
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{recipes.length}</Text>
              <Text style={styles.statLabel}>Recipes</Text>
            </View>
            <View style={styles.statDivider} />
            <TouchableOpacity
              style={styles.statItem}
              onPress={() => router.push(`/following?userId=${displayUser.id}&userName=${displayUser.nickName || displayUser.fullName}`)}
              activeOpacity={0.7}
            >
              <Text style={styles.statValue}>{followingCount}</Text>
              <Text style={styles.statLabel}>Following</Text>
            </TouchableOpacity>
            <View style={styles.statDivider} />
            <TouchableOpacity
              style={styles.statItem}
              onPress={() => router.push(`/followers?userId=${displayUser.id}&userName=${displayUser.nickName || displayUser.fullName}`)}
              activeOpacity={0.7}
            >
              <Text style={styles.statValue}>{followersCount}</Text>
              <Text style={styles.statLabel}>Followers</Text>
            </TouchableOpacity>
          </View>

          {/* Bio / Details */}
          <View style={styles.detailsSection}>
            <View style={styles.detailsRow}>
              {displayUser.email && (
                <View style={styles.detailItem}>
                  <Ionicons name="mail-outline" size={16} color="#666" />
                  <Text style={styles.detailText}>{displayUser.email}</Text>
                </View>
              )}
              {displayUser.phone && (
                <View style={styles.detailItem}>
                  <Ionicons name="call-outline" size={16} color="#666" />
                  <Text style={styles.detailText}>{displayUser.phone}</Text>
                </View>
              )}
              {displayUser.address && (
                <View style={styles.detailItem}>
                  <Ionicons name="location-outline" size={16} color="#666" />
                  <Text style={styles.detailText}>{displayUser.address}</Text>
                </View>
              )}
              {displayUser.dob && (
                <View style={styles.detailItem}>
                  <Ionicons name="calendar-outline" size={16} color="#666" />
                  <Text style={styles.detailText}>
                    {new Date(displayUser.dob).toLocaleDateString('vi-VN', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </Text>
                </View>
              )}
            </View>

            {/* Edit Profile Button */}
            <TouchableOpacity
              style={styles.editProfileButton}
              onPress={() => router.push('/edit-profile')}
            >
              <Text style={styles.editProfileText}>Edit Profile</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Content Section */}
        <View style={styles.contentSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>My Recipes</Text>
          </View>

          {loading && recipes.length === 0 ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#007AFF" />
            </View>
          ) : recipes.length === 0 ? (
            <View style={styles.emptyRecipes}>
              <Feather name="book-open" size={48} color="#ccc" />
              <Text style={styles.emptyRecipesText}>No recipes yet</Text>
              <Text style={styles.emptyRecipesSubtext}>Share your first recipe with the community!</Text>
              <TouchableOpacity
                style={styles.createButton}
                onPress={() => router.push('/(tabs)/upload')}
              >
                <Feather name="plus" size={20} color="#FFF" />
                <Text style={styles.createButtonText}>Create Recipe</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <FlatList
              data={recipes}
              renderItem={renderRecipeItem}
              keyExtractor={(item) => item.id}
              numColumns={2}
              scrollEnabled={false}
              columnWrapperStyle={styles.recipeRow}
              contentContainerStyle={styles.recipeList}
            />
          )}
        </View>
      </Animated.ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: HEADER_HEIGHT + spacing.lg,
    paddingBottom: spacing.xl,
  },
  loadingContainer: {
    paddingVertical: spacing.xxl,
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  emptyText: {
    fontSize: fs(16),
    color: '#666',
    fontFamily: Fonts.serif,
    marginTop: spacing.md,
  },
  headerWrapper: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    backgroundColor: '#FFF',
  },
  headerContainer: {
    backgroundColor: '#FFF',
    borderBottomWidth: 0,
  },

  // Profile Header
  coverContainer: {
    width: '100%',
    height: hp(22),
  },
  coverImage: {
    width: '100%',
    height: '100%',
  },
  profileHeader: {
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    marginTop: -wp(14), // Pull up to overlap cover
  },
  avatarWrapper: {
    width: wp(28),
    height: wp(28),
    borderRadius: wp(14),
    borderWidth: 4, // Thicker border to separate from cover
    borderColor: '#FFF', // White border
    padding: 0, // Remove padding
    marginBottom: spacing.md,
    backgroundColor: '#FFF',
  },
  avatar: {
    width: '100%',
    height: '100%',
    borderRadius: wp(14),
    backgroundColor: '#F5F5F5',
  },
  fullName: {
    fontSize: fs(22),
    fontWeight: '700',
    color: '#1A1A1A',
    fontFamily: Fonts.serif,
    marginBottom: 2,
    textAlign: 'center',
  },
  nickName: {
    fontSize: fs(14),
    color: '#666',
    fontFamily: Fonts.serif,
    marginBottom: spacing.lg,
  },

  // Stats
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    marginBottom: spacing.lg,
    paddingHorizontal: spacing.xl,
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statValue: {
    fontSize: fs(18),
    fontWeight: '700',
    color: '#1A1A1A',
    fontFamily: Fonts.serif,
  },
  statLabel: {
    fontSize: fs(12),
    color: '#666',
    marginTop: 2,
    fontFamily: Fonts.serif,
  },
  statDivider: {
    width: 1,
    height: 24,
    backgroundColor: '#E5E5E5',
    marginHorizontal: spacing.sm,
  },

  // Details
  detailsSection: {
    width: '100%',
    alignItems: 'center',
  },
  detailsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  detailText: {
    fontSize: fs(13),
    color: '#666',
    fontFamily: Fonts.serif,
  },
  editProfileButton: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xl,
    backgroundColor: '#F0F0F0',
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: '#E5E5E5',
  },
  editProfileText: {
    fontSize: fs(14),
    fontWeight: '600',
    color: '#333',
    fontFamily: Fonts.serif,
  },

  // Content
  contentSection: {
    flex: 1,
    paddingTop: spacing.lg,
  },
  sectionHeader: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  sectionTitle: {
    fontSize: fs(18),
    fontWeight: '700',
    color: '#1A1A1A',
    fontFamily: Fonts.serif,
  },

  // Recipe Grid
  recipeList: {
    paddingHorizontal: spacing.md,
  },
  recipeRow: {
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  recipeCard: {
    width: (wp(100) - spacing.md * 3) / 2,
    backgroundColor: '#FFF',
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },
  recipeImageContainer: {
    width: '100%',
    aspectRatio: 0.8,
    backgroundColor: '#F5F5F5',
    position: 'relative',
  },
  recipeImage: {
    width: '100%',
    height: '100%',
  },
  videoIndicator: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderRadius: 12,
    padding: 4,
  },
  cardOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.1)',
  },
  cardStats: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardStatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0,0,0,0.4)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  cardStatText: {
    color: '#FFF',
    fontSize: fs(10),
    fontWeight: '600',
  },
  recipeInfo: {
    padding: spacing.sm,
  },
  recipeTitle: {
    fontSize: fs(13),
    fontWeight: '600',
    color: '#333',
    fontFamily: Fonts.serif,
    lineHeight: fs(18),
  },

  // Empty States
  emptyRecipes: {
    alignItems: 'center',
    paddingVertical: spacing.xxxl,
  },
  emptyRecipesText: {
    fontSize: fs(18),
    fontWeight: '600',
    color: '#666',
    fontFamily: Fonts.serif,
    marginTop: spacing.md,
  },
  emptyRecipesSubtext: {
    fontSize: fs(14),
    color: '#999',
    fontFamily: Fonts.serif,
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: '#007AFF',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
  },
  createButtonText: {
    fontSize: fs(16),
    fontWeight: '600',
    color: '#FFF',
    fontFamily: Fonts.serif,
  },
  loginButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.full,
  },
  loginButtonText: {
    fontSize: fs(16),
    fontWeight: '600',
    color: '#FFF',
    fontFamily: Fonts.serif,
  },
});
