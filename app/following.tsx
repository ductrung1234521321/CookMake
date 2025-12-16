import Header from '@/components/Header';
import { borderRadius, fs, spacing, wp } from '@/constants/responsive';
import { Fonts } from '@/constants/theme';
import { useAuthContext } from '@/context/AuthContext';
import { useFollowingList, type FollowUser } from '@/hooks/useFollowList';
import { followUser, unfollowUser } from '@/services/user';
import { fixImageUrl } from '@/utils/format';
import { Feather } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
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

export default function FollowingScreen() {
    const router = useRouter();
    const { userId, userName } = useLocalSearchParams<{ userId: string; userName?: string }>();
    const { user: currentUser } = useAuthContext();

    // Use custom hook for following list management
    const {
        following,
        loading,
        refreshing,
        loadingMore,
        hasMore,
        error,
        loadFollowing,
        refresh,
        loadMore
    } = useFollowingList(userId);

    const [followingStates, setFollowingStates] = useState<Record<string, boolean>>({});

    // Load following on mount
    useEffect(() => {
        loadFollowing(1);
    }, [loadFollowing]);

    // Initialize following states when data loads
    useEffect(() => {
        if (following.length > 0) {
            const initialStates: Record<string, boolean> = {};
            following.forEach((user) => {
                // All users in following list are followed by default
                initialStates[user.id] = true;
            });
            setFollowingStates(prev => ({ ...initialStates, ...prev }));
        }
    }, [following]);

    // Show error if exists
    useEffect(() => {
        if (error) {
            Alert.alert('Error', error);
        }
    }, [error]);

    const handleFollowToggle = async (targetUserId: string, isFollowed: boolean) => {
        if (!currentUser) {
            Alert.alert('Login Required', 'Please login to follow users', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Login', onPress: () => router.push('/login') }
            ]);
            return;
        }

        // Optimistic update
        setFollowingStates(prev => ({ ...prev, [targetUserId]: !isFollowed }));

        try {
            if (isFollowed) {
                await unfollowUser(targetUserId);
            } else {
                await followUser(targetUserId);
            }
        } catch (error) {
            // Revert on error
            setFollowingStates(prev => ({ ...prev, [targetUserId]: isFollowed }));
            Alert.alert('Error', 'Failed to update follow status');
        }
    };

    const renderFollowing = ({ item }: { item: FollowUser }) => {
        const avatarUrl = fixImageUrl(item.avatar?.url) || DEFAULT_AVATAR;
        const isCurrentUser = currentUser?.id === item.id;
        const isFollowed = followingStates[item.id] ?? true; // Default to true for following list

        return (
            <TouchableOpacity
                style={styles.followingItem}
                onPress={() => router.push(`/user-profile?userId=${item.id}`)}
                activeOpacity={0.7}
            >
                <Image source={{ uri: avatarUrl }} style={styles.avatar} />
                <View style={styles.userInfo}>
                    <Text style={styles.fullName}>{item.fullName || item.nickName}</Text>
                    <Text style={styles.nickName}>@{item.nickName}</Text>
                </View>
                {!isCurrentUser && (
                    <TouchableOpacity
                        style={[
                            styles.followButton,
                            isFollowed && styles.followingButton
                        ]}
                        onPress={(e) => {
                            e.stopPropagation();
                            handleFollowToggle(item.id, isFollowed);
                        }}
                        activeOpacity={0.7}
                    >
                        <Text style={[
                            styles.followButtonText,
                            isFollowed && styles.followingButtonText
                        ]}>
                            {isFollowed ? 'Unfollow' : 'Follow'}
                        </Text>
                    </TouchableOpacity>
                )}
            </TouchableOpacity>
        );
    };

    if (loading) {
        return (
            <SafeAreaView style={styles.container}>
                <Stack.Screen options={{ headerShown: false }} />
                <Header
                    showBack
                    onBack={() => router.back()}
                    title="Following"
                    rightComponent={<View />}
                    containerStyle={{ paddingTop: spacing.md - 25 }}
                />
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#000" />
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container}>
            <Stack.Screen options={{ headerShown: false }} />
            <Header
                showBack
                onBack={() => router.back()}
                title={userName ? `${userName}'s Following` : 'Following'}
                rightComponent={<View />}
                containerStyle={{ paddingTop: spacing.md - 25 }}
            />

            <FlatList
                data={following}
                renderItem={renderFollowing}
                keyExtractor={(item) => item.id}
                contentContainerStyle={styles.listContent}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={refresh}
                    />
                }
                onEndReached={loadMore}
                onEndReachedThreshold={0.5}
                ListFooterComponent={
                    loadingMore ? (
                        <View style={styles.loadingMore}>
                            <ActivityIndicator size="small" color="#666" />
                        </View>
                    ) : null
                }
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <Feather name="user-plus" size={64} color="#ccc" />
                        <Text style={styles.emptyText}>Not following anyone yet</Text>
                    </View>
                }
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFF',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    listContent: {
        padding: spacing.md,
        flexGrow: 1,
    },
    followingItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.md,
        backgroundColor: '#FFF',
        borderRadius: borderRadius.lg,
        marginBottom: spacing.sm,
        borderWidth: 1,
        borderColor: '#F0F0F0',
    },
    avatar: {
        width: wp(12),
        height: wp(12),
        borderRadius: wp(6),
        backgroundColor: '#F5F5F5',
    },
    userInfo: {
        flex: 1,
        marginLeft: spacing.md,
    },
    fullName: {
        fontSize: fs(15),
        fontWeight: '600',
        color: '#1A1A1A',
        fontFamily: Fonts.serif,
        marginBottom: 2,
    },
    nickName: {
        fontSize: fs(13),
        color: '#666',
        fontFamily: Fonts.serif,
    },
    followButton: {
        backgroundColor: '#1A1A1A',
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.xs + 2,
        borderRadius: borderRadius.full,
        minWidth: wp(22),
        alignItems: 'center',
    },
    followingButton: {
        backgroundColor: '#F0F0F0',
        borderWidth: 1,
        borderColor: '#E0E0E0',
    },
    followButtonText: {
        color: '#FFF',
        fontSize: fs(13),
        fontWeight: '600',
        fontFamily: Fonts.serif,
    },
    followingButtonText: {
        color: '#333',
    },
    loadingMore: {
        padding: spacing.lg,
        alignItems: 'center',
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: spacing.xxxl,
    },
    emptyText: {
        fontSize: fs(16),
        color: '#999',
        fontFamily: Fonts.serif,
        marginTop: spacing.md,
    },
});
