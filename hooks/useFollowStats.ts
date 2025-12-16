import { getFollowers, getFollowing } from '@/services/user';
import { useCallback, useEffect, useState } from 'react';

/**
 * Stats về followers và following
 */
export type FollowStats = {
    followersCount: number;
    followingCount: number;
    checkFollow: boolean; // User hiện tại có follow người này không
};

/**
 * Hook state
 */
type UseFollowStatsState = {
    stats: FollowStats | null;
    loading: boolean;
    error: string | null;
};

/**
 * Custom hook để load follower/following stats với checkFollow
 * 
 * @param userId - ID của user cần xem stats
 * @param currentUserId - ID của user hiện tại (để check follow)
 * @returns Stats và loading state
 */
export function useFollowStats(userId: string | undefined, currentUserId: string | undefined) {
    const [state, setState] = useState<UseFollowStatsState>({
        stats: null,
        loading: true,
        error: null,
    });

    const loadStats = useCallback(async () => {
        if (!userId) {
            setState({
                stats: null,
                loading: false,
                error: 'No user ID provided',
            });
            return;
        }

        setState(prev => ({ ...prev, loading: true, error: null }));

        try {
            // Load page 1 với limit 1 chỉ để lấy total và checkFollow
            // Không cần load hết danh sách
            const [followersResponse, followingResponse] = await Promise.all([
                getFollowers(userId, 1, 1),
                getFollowing(userId, 1, 1),
            ]);

            const stats: FollowStats = {
                followersCount: followersResponse.total || 0,
                followingCount: followingResponse.total || 0,
                checkFollow: followersResponse.checkFollow || false,
            };

            setState({
                stats,
                loading: false,
                error: null,
            });
        } catch (error) {
            console.error('Failed to load follow stats', error);
            setState({
                stats: null,
                loading: false,
                error: 'Failed to load follow stats',
            });
        }
    }, [userId, currentUserId]);

    // Auto load on mount or when userId changes
    useEffect(() => {
        loadStats();
    }, [loadStats]);

    return {
        stats: state.stats,
        loading: state.loading,
        error: state.error,
        reload: loadStats,
    };
}
