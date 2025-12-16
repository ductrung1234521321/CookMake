import Header from '@/components/Header';
import { borderRadius, fs, hp, maxContentWidth, SCREEN_WIDTH, spacing, wp } from '@/constants/responsive';
import { Fonts } from '@/constants/theme';
import { fetchRecipes, likeRecipe, unlikeRecipe } from '@/services/recipes';
import type { Recipe } from '@/types';
import { fixImageUrl } from '@/utils/format';
import Feather from '@expo/vector-icons/Feather';
import { ResizeMode, Video } from 'expo-av';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const CARD_SPACING = spacing.md;
const CARD_MAX_WIDTH = maxContentWidth;
const CARD_WIDTH = Math.min(SCREEN_WIDTH - CARD_SPACING * 2, CARD_MAX_WIDTH);
const HEADER_HEIGHT = hp(7);

type RecipeCard = {
  id: string;
  nickName: string;
  userAvatar: string;
  recipeTitle: string;
  recipeDescription: string;
  recipeImage: string;
  coverMediaType?: 'IMAGE' | 'VIDEO';
  stats: { likes: number; comments: number; duration: string };
  tags?: string[];
  likedByMe?: boolean;
  authorId?: string; // Add author ID for navigation
};

const DEFAULT_AVATAR = 'https://images.unsplash.com/photo-1544723795-3fb6469f5b39?auto=format&fit=crop&w=200&q=60';
const DEFAULT_IMAGE = 'https://images.unsplash.com/photo-1467003909585-2f8a72700288?auto=format&fit=crop&w=800&q=60';

type ApiRecipe = Partial<Recipe> & {
  coverMedia?: { url?: string; type?: 'IMAGE' | 'VIDEO' };
  author?: {
    nickName?: string;
    avatar?: { url?: string };
  };
  authorId?: string;
  titleNorm?: string;
  commentsCount?: number;
  likesCount?: number;
  likedByMe?: boolean;
  _count?: { likes?: number };
  created_at?: string;
  updated_at?: string;
};

const formatDateLabel = (iso?: string) => {
  if (!iso) return 'New';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'New';
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
};

export default function HomeScreen() {
  const router = useRouter();
  const [recipes, setRecipes] = useState<RecipeCard[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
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

  const mapRecipeItem = useCallback(
    (item: ApiRecipe): RecipeCard => {
      // console.log('🖼️ coverMedia:', item.coverMedia);
      // console.log('📦 Full item:', JSON.stringify(item, null, 2));

      return {
        id: item.id || `${item.titleNorm || 'recipe'}-${Math.random().toString(36).slice(2, 8)}`,
        nickName: item.author?.nickName || 'CookMate user',
        userAvatar: fixImageUrl(item.author?.avatar?.url) || DEFAULT_AVATAR,
        recipeTitle: item.title || 'Untitled recipe',
        recipeDescription: item.description || 'Công thức đang cập nhật.',
        recipeImage: fixImageUrl(item.coverMedia?.url) || DEFAULT_IMAGE,
        coverMediaType: item.coverMedia?.type,
        stats: {
          likes: item.likesCount ?? item._count?.likes ?? 0,
          comments: item.commentsCount ?? 0,
          duration: formatDateLabel(item.created_at || item.createdAt || item.updated_at),
        },
        tags: (item as any).tags || [],
        likedByMe: item.likedByMe ?? false,
        authorId: item.authorId || item.author?.id, // Add author ID
      };
    },
    []
  );

  const loadRecipes = useCallback(
    async (isRefresh = false) => {
      isRefresh ? setRefreshing(true) : setLoading(true);
      try {
        const response = await fetchRecipes({ page: 1, limit: 10 });
        const items = (response?.items || response?.data || []) as ApiRecipe[];
        if (Array.isArray(items)) {
          const mapped = items.map(mapRecipeItem);
          setRecipes(mapped);
        }
      } catch (error) {
        console.warn('Failed to load recipes', error);
      } finally {
        isRefresh ? setRefreshing(false) : setLoading(false);
      }
    },
    [mapRecipeItem]
  );

  // Load recipes only once on mount, not on every focus
  useEffect(() => {
    loadRecipes();
  }, [loadRecipes]);

  // Only use API data, no fake data
  const dataSource = recipes;

  const renderCard = ({ item }: { item: RecipeCard }) => (
    <TouchableOpacity
      activeOpacity={0.95}
      style={styles.card}
      onPress={() => router.push(`/recipe-detail?id=${item.id}`)}
    >
      {/* Header: Author Info */}
      <TouchableOpacity
        style={styles.userRow}
        onPress={(e) => {
          e.stopPropagation();
          // Navigate to user profile if we have author ID
          const authorId = (item as any).authorId || (item as any).author?.id;
          if (authorId) {
            router.push(`/user-profile?userId=${authorId}`);
          }
        }}
        activeOpacity={0.7}
      >
        <Image source={{ uri: item.userAvatar }} style={styles.avatar} />
        <View style={styles.userInfo}>
          <Text style={styles.nickName}>{item.nickName}</Text>
          <Text style={styles.subtleText}>Shared a new recipe</Text>
        </View>
        {/* Duration Badge - Moved to top */}
        <View style={styles.durationBadge}>
          <Feather name="clock" size={14} color="#95A5A6" />
          <Text style={styles.durationText}>{item.stats.duration}</Text>
        </View>
        <TouchableOpacity hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Feather name="bookmark" size={20} color="#666" />
        </TouchableOpacity>
      </TouchableOpacity>

      {/* Recipe Image with Gradient Overlay */}
      <View style={styles.recipeImageWrapper}>
        {item.coverMediaType === 'VIDEO' ? (
          <Video
            source={{ uri: item.recipeImage }}
            style={styles.recipeImage}
            resizeMode={ResizeMode.COVER}
            isLooping
            shouldPlay
            isMuted
          />
        ) : (
          <Image source={{ uri: item.recipeImage }} style={styles.recipeImage} resizeMode="cover" />
        )}
        <LinearGradient
          colors={['transparent', 'rgba(0,0,0,0.8)']}
          style={styles.gradientOverlay}
          locations={[0.4, 1]}
        >
          <Text style={styles.recipeTitle} numberOfLines={2}>{item.recipeTitle}</Text>
        </LinearGradient>
      </View>

      {/* Description */}
      <Text style={styles.recipeDescription} numberOfLines={2} ellipsizeMode="tail">
        {item.recipeDescription}
      </Text>

      {/* Tags */}
      {item.tags && item.tags.length > 0 && (
        <View style={styles.tagRow}>
          {item.tags.slice(0, 3).map((tag, index) => (
            <View key={`${tag}-${index}`} style={styles.tagPill}>
              <Text style={styles.tagText}>{tag}</Text>
            </View>
          ))}
        </View>
      )}

      {/* Footer Stats - Interactive Like and Comment Buttons */}
      <View style={styles.footerRow}>
        {/* Like Button - Stops propagation to card */}
        <TouchableOpacity
          style={styles.footerItem}
          onPress={(e) => {
            e.stopPropagation();
            handleLike(item.id, item.likedByMe || false);
          }}
          activeOpacity={0.7}
        >
          <Feather
            name="heart"
            size={20}
            color={item.likedByMe ? "#FF6B6B" : "#666"}
            fill={item.likedByMe ? "#FF6B6B" : "none"}
          />
          <Text style={[styles.footerText, item.likedByMe && styles.footerTextLiked]}>
            {item.stats.likes}
          </Text>
        </TouchableOpacity>

        {/* Comment Button - Opens recipe detail */}
        <TouchableOpacity
          style={styles.footerItem}
          onPress={(e) => {
            e.stopPropagation();
            router.push(`/recipe-detail?id=${item.id}`);
          }}
          activeOpacity={0.7}
        >
          <Feather name="message-circle" size={20} color="#666" />
          <Text style={styles.footerText}>{item.stats.comments}</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  const handleLike = async (recipeId: string, isLiked: boolean) => {
    // Optimistic update
    setRecipes((prev) =>
      prev.map((recipe) =>
        recipe.id === recipeId
          ? {
            ...recipe,
            likedByMe: !isLiked,
            stats: {
              ...recipe.stats,
              likes: isLiked ? recipe.stats.likes - 1 : recipe.stats.likes + 1,
            },
          }
          : recipe
      )
    );

    try {
      if (isLiked) {
        await unlikeRecipe(recipeId);
      } else {
        await likeRecipe(recipeId);
      }
    } catch (err) {
      console.error('Failed to toggle like:', err);
      // Revert on error
      setRecipes((prev) =>
        prev.map((recipe) =>
          recipe.id === recipeId
            ? {
              ...recipe,
              likedByMe: isLiked,
              stats: {
                ...recipe.stats,
                likes: recipe.stats.likes,
              },
            }
            : recipe
        )
      );
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <Animated.View
        style={[
          styles.headerWrapper,
          {
            transform: [{ translateY: headerTranslate }],
            opacity: headerOpacity,
          },
        ]}
      >
        <Header />
      </Animated.View>

      <View style={styles.content}>
        <Animated.FlatList
          data={dataSource}
          keyExtractor={(i) => i.id}
          numColumns={1}
          contentContainerStyle={styles.feedContainer}
          renderItem={renderCard}
          showsVerticalScrollIndicator={false}
          refreshing={refreshing}
          onRefresh={() => loadRecipes(true)}
          ListHeaderComponent={
            loading && !refreshing ? (
              <View style={styles.loaderWrap}>
                <ActivityIndicator color="#D95D39" />
              </View>
            ) : null
          }
          // map nativeEvent y -> scrollY
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { y: scrollY } } }],
            { useNativeDriver: true }
          )}
          scrollEventThrottle={16}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF', // Match profile background
  },
  headerWrapper: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    backgroundColor: '#FFF', // Match container
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  content: {
    flex: 1,
    paddingHorizontal: CARD_SPACING,
  },
  feedContainer: {
    paddingTop: HEADER_HEIGHT + CARD_SPACING * 2,
    paddingBottom: hp(10),
    rowGap: CARD_SPACING,
  },
  card: {
    width: CARD_WIDTH,
    alignSelf: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: borderRadius.xl,
    padding: 0,
    marginBottom: CARD_SPACING,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#F0F0F0', // Consistent border
    // Subtle shadow
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
    gap: spacing.sm + 4,
    backgroundColor: '#fff', // Cleaner white
  },
  avatar: {
    width: wp(10.5),
    height: wp(10.5),
    borderRadius: wp(5.25),
    borderWidth: 1.5,
    borderColor: '#f0f0f0',
  },
  userInfo: {
    flex: 1,
  },
  nickName: {
    fontWeight: '700',
    fontSize: fs(15),
    color: '#2C3E50',
    letterSpacing: -0.2,
    fontFamily: Fonts.serif, // Serif font
  },
  subtleText: {
    fontSize: fs(12),
    color: '#95A5A6',
    marginTop: 2,
    fontFamily: Fonts.serif,
  },
  recipeImageWrapper: {
    position: 'relative',
    width: '100%',
    overflow: 'hidden',
    backgroundColor: '#F5F5F5',
  },
  recipeImage: {
    width: '100%',
    height: undefined,
    aspectRatio: 4 / 3,
  },
  gradientOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-end',
    padding: spacing.md,
    paddingTop: spacing.xxxl,
  },
  recipeTitle: {
    fontSize: fs(20), // Slightly larger
    fontWeight: '700',
    color: '#FFFFFF',
    lineHeight: fs(26),
    textShadowColor: 'rgba(0, 0, 0, 0.6)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
    fontFamily: Fonts.serif, // Serif font
  },
  recipeDescription: {
    fontSize: fs(14),
    color: '#555',
    lineHeight: fs(22),
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    fontFamily: Fonts.serif, // Serif font
  },
  durationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: '#F8F9FA',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
  },
  durationText: {
    fontSize: fs(11),
    fontWeight: '600',
    color: '#666',
    fontFamily: Fonts.serif,
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm + 4,
  },
  tagPill: {
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: spacing.xs + 2,
    borderRadius: borderRadius.md + 4,
    backgroundColor: '#F0F8FF',
  },
  tagText: {
    fontSize: fs(11),
    color: '#3498DB',
    fontWeight: '600',
    letterSpacing: 0.2,
    fontFamily: Fonts.serif,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start', // Align left
    gap: spacing.xl, // More spacing between items
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    backgroundColor: '#fff',
  },
  footerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  footerText: {
    fontSize: fs(14),
    fontWeight: '600',
    color: '#666',
    fontFamily: Fonts.serif,
  },
  footerTextLiked: {
    fontWeight: '700',
    color: '#FF6B6B',
  },
  loaderWrap: {
    paddingVertical: spacing.sm,
    alignItems: 'center',
  },
});
