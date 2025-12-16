import Header from '@/components/Header';
import { MEDIA_URL } from '@/constants/api';
import { borderRadius, fs, hp, spacing, wp } from '@/constants/responsive';
import { Fonts } from '@/constants/theme';
import { useAuthContext } from '@/context/AuthContext';
import { useFollowStats } from '@/hooks/useFollowStats';
import { getRecipesByUserId } from '@/services/recipes';
import { followUser, getUserProfile, unfollowUser } from '@/services/user';
import { fixImageUrl } from '@/utils/format';
import { Feather, Ionicons } from '@expo/vector-icons';
import { ResizeMode, Video } from 'expo-av';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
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

export default function UserProfileScreen() {
    const router = useRouter();
    const { userId } = useLocalSearchParams<{ userId: string }>();
    const { user: currentUser } = useAuthContext();
    const [user, setUser] = useState<any>(null);
    const [recipes, setRecipes] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    // Follow state
    const [isFollowed, setIsFollowed] = useState(false);
    const [followersCount, setFollowersCount] = useState(0);
    const [followingCount, setFollowingCount] = useState(0);
    const [followLoading, setFollowLoading] = useState(false);

    // Load follow stats (total counts and checkFollow status)
    const { stats: followStats, loading: statsLoading, reload: reloadStats } = useFollowStats(userId, currentUser?.id);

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

    const loadUserProfile = useCallback(async (isRefresh = false) => {
        if (!userId) return;

        isRefresh ? setRefreshing(true) : setLoading(true);
        try {
            const profileData = await getUserProfile(userId);
            setUser(profileData);

            // Set follow stats from profile (fallback)
            setIsFollowed(!!profileData.isFollowed);
            setFollowersCount(profileData.followersCount || 0);
            setFollowingCount(profileData.followingCount || 0);

            // Fetch user's recipes using the new endpoint
            const recipesData = await getRecipesByUserId(userId, { page: 1, limit: 20 });
            const items = recipesData?.items || recipesData?.data || [];
            setRecipes(Array.isArray(items) ? items : []);

            // Reload stats to get accurate checkFollow
            reloadStats();
        } catch (error) {
            console.error('Failed to load user profile', error);
        } finally {
            isRefresh ? setRefreshing(false) : setLoading(false);
        }
    }, [userId, reloadStats]);

    const handleFollowToggle = async () => {
        console.log('🔘 Follow button pressed', {
            hasUser: !!user,
            userId: userId,
            isLoading: followLoading,
            hasCurrentUser: !!currentUser
        });

        if (!userId || followLoading) {
            console.log('❌ Follow action blocked:', { userId: !!userId, loading: followLoading });
            return;
        }

        if (!currentUser) {
            console.log('⚠️ Login required');
            Alert.alert('Login Required', 'Please login to follow users', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Login', onPress: () => router.push('/login') }
            ]);
            return;
        }

        setFollowLoading(true);
        // Optimistic update
        const prevIsFollowed = isFollowed;
        const prevFollowers = followersCount;

        setIsFollowed(!prevIsFollowed);
        setFollowersCount(prevIsFollowed ? prevFollowers - 1 : prevFollowers + 1);

        try {
            if (prevIsFollowed) {
                await unfollowUser(userId);
            } else {
                await followUser(userId);
            }
        } catch (error) {
            // Revert on error
            setIsFollowed(prevIsFollowed);
            setFollowersCount(prevFollowers);
            Alert.alert('Error', 'Failed to update follow status');
        } finally {
            setFollowLoading(false);
        }
    };

    useEffect(() => {
        loadUserProfile();
    }, [loadUserProfile]);

    // Update stats when followStats loads from API
    useEffect(() => {
        if (followStats) {
            console.log('📊 Follow stats loaded:', followStats);
            setIsFollowed(followStats.checkFollow);
            setFollowersCount(followStats.followersCount);
            setFollowingCount(followStats.followingCount);
        }
    }, [followStats]);

    const avatarUrl = user?.avatar?.url
        ? fixImageUrl(user.avatar.url)
        : user?.avatarUrl
            ? (user.avatarUrl.startsWith('http') ? user.avatarUrl : `${MEDIA_URL}/${user.avatarUrl}`)
            : user?.avatarId
                ? `${MEDIA_URL}/${user.avatarId}`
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

    if (loading) {
        return (
            <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
                <Stack.Screen options={{ headerShown: false }} />
                <Header showBack onBack={() => router.back()} title="Profile" />
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#000" />
                </View>
            </SafeAreaView>
        );
    }

    if (!user) {
        return (
            <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
                <Stack.Screen options={{ headerShown: false }} />
                <Header showBack onBack={() => router.back()} title="Profile" />
                <View style={styles.emptyContainer}>
                    <Feather name="user-x" size={64} color="#ccc" />
                    <Text style={styles.emptyText}>User not found</Text>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <Stack.Screen options={{ headerShown: false }} />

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
                    title={user.nickName || 'Profile'}
                    showBack
                    onBack={() => router.back()}
                    rightComponent={
                        <TouchableOpacity>
                            <Ionicons name="ellipsis-horizontal" size={24} color="#333" />
                        </TouchableOpacity>
                    }
                    containerStyle={styles.headerContainer}
                />
            </Animated.View>

            <Animated.ScrollView
                style={styles.scrollView}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => loadUserProfile(true)} />}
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

                    <Text style={styles.fullName}>{user.fullName || user.nickName || 'No Name'}</Text>
                    {user.nickName && user.nickName !== user.fullName && (
                        <Text style={styles.nickName}>@{user.nickName}</Text>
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
                            onPress={() => router.push(`/following?userId=${userId}&userName=${user.nickName || user.fullName}`)}
                            activeOpacity={0.7}
                        >
                            <Text style={styles.statValue}>{followingCount}</Text>
                            <Text style={styles.statLabel}>Following</Text>
                        </TouchableOpacity>
                        <View style={styles.statDivider} />
                        <TouchableOpacity
                            style={styles.statItem}
                            onPress={() => router.push(`/followers?userId=${userId}&userName=${user.nickName || user.fullName}`)}
                            activeOpacity={0.7}
                        >
                            <Text style={styles.statValue}>{followersCount}</Text>
                            <Text style={styles.statLabel}>Followers</Text>
                        </TouchableOpacity>
                    </View>

                    {/* Follow Button */}
                    {(!currentUser || currentUser.id !== user.id) && (
                        <TouchableOpacity
                            style={[
                                styles.followButton,
                                isFollowed && styles.followingButton
                            ]}
                            onPress={handleFollowToggle}
                            disabled={followLoading}
                        >
                            <Text style={[
                                styles.followButtonText,
                                isFollowed && styles.followingButtonText
                            ]}>
                                {isFollowed ? 'Unfollow' : 'Follow'}
                            </Text>
                        </TouchableOpacity>
                    )}

                    {/* Bio / Details */}
                    <View style={styles.detailsSection}>
                        {(user.address || user.dob) && (
                            <View style={styles.detailsRow}>
                                {user.address && (
                                    <View style={styles.detailItem}>
                                        <Ionicons name="location-outline" size={16} color="#666" />
                                        <Text style={styles.detailText}>{user.address}</Text>
                                    </View>
                                )}
                                {user.dob && (
                                    <View style={styles.detailItem}>
                                        <Ionicons name="calendar-outline" size={16} color="#666" />
                                        <Text style={styles.detailText}>
                                            {new Date(user.dob).toLocaleDateString('vi-VN', {
                                                year: 'numeric',
                                                month: 'short',
                                                day: 'numeric',
                                            })}
                                        </Text>
                                    </View>
                                )}
                            </View>
                        )}
                    </View>
                </View>

                {/* Content Section */}
                <View style={styles.contentSection}>
                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionTitle}>Recipes</Text>
                    </View>

                    {user.isLocked ? (
                        <View style={styles.lockedState}>
                            <Feather name="lock" size={40} color="#FF6B6B" />
                            <Text style={styles.lockedText}>This account is private</Text>
                        </View>
                    ) : recipes.length === 0 ? (
                        <View style={styles.emptyState}>
                            <Feather name="book-open" size={40} color="#ccc" />
                            <Text style={styles.emptyStateText}>No recipes yet</Text>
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
        paddingTop: HEADER_HEIGHT + spacing.lg, // Add padding for absolute header
        paddingBottom: spacing.xl,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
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
        backgroundColor: '#FFF', // Ensure header has background
        borderBottomWidth: 0, // Remove default border for cleaner look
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
        borderWidth: 4,
        borderColor: '#FFF',
        padding: 0,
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
        // shadowColor: '#000',
        // shadowOffset: { width: 0, height: 2 },
        // shadowOpacity: 0.05,
        // shadowRadius: 4,
        // elevation: 2,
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

    // States
    lockedState: {
        alignItems: 'center',
        padding: spacing.xl,
    },
    lockedText: {
        marginTop: spacing.sm,
        color: '#999',
        fontSize: fs(14),
        fontFamily: Fonts.serif,
    },
    emptyState: {
        alignItems: 'center',
        padding: spacing.xl,
    },
    emptyStateText: {
        marginTop: spacing.sm,
        color: '#999',
        fontSize: fs(14),
        fontFamily: Fonts.serif,
    },
    // Follow Button
    followButton: {
        backgroundColor: '#1A1A1A',
        paddingHorizontal: spacing.xl,
        paddingVertical: spacing.sm,
        borderRadius: borderRadius.full,
        marginTop: spacing.sm,
        marginBottom: spacing.md,
        minWidth: wp(30),
        alignItems: 'center',
    },
    followingButton: {
        backgroundColor: '#F0F0F0',
        borderWidth: 1,
        borderColor: '#E0E0E0',
    },
    followButtonText: {
        color: '#FFF',
        fontSize: fs(14),
        fontWeight: '600',
        fontFamily: Fonts.serif,
    },
    followingButtonText: {
        color: '#333',
    },
});
