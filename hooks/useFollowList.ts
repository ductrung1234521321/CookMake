import { getFollowers, getFollowing } from '@/services/user';
import { useCallback, useState } from 'react';

/**
 * Response type from followers/following API
 */
export type FollowListResponse<T> = {
    page: number;
    limit: number;
    checkFollow?: boolean;
    total: number;
    totalPages: number;
    items: T[];
};

/**
 * Parsed follower/following data for UI
 */
export type FollowListData<T> = {
    page: number;
    limit: number;
    totalPages: number;
    items: T[];
    hasMore: boolean;
};

/**
 * User type in follower/following list
 */
export type FollowUser = {
    id: string;
    fullName: string;
    nickName: string;
    avatar: {
        id: string;
        type: string;
        url: string;
    } | null;
    isFollowed?: boolean;
};

/**
 * Hook state for managing follower/following lists
 */
export type UseFollowListState<T> = {
    data: T[];
    loading: boolean;
    refreshing: boolean;
    loadingMore: boolean;
    page: number;
    hasMore: boolean;
    error: string | null;
};

/**
 * Parse API response to extract pagination data
 */
function parseFollowListResponse<T>(response: FollowListResponse<T>): FollowListData<T> {
    return {
        page: response.page,
        limit: response.limit,
        totalPages: response.totalPages,
        items: response.items || [],
        hasMore: response.page < response.totalPages,
    };
}

/**
 * Custom hook for managing followers list
 */
export function useFollowersList(userId: string | undefined) {
    const [state, setState] = useState<UseFollowListState<FollowUser>>({
        data: [],
        loading: true,
        refreshing: false,
        loadingMore: false,
        page: 1,
        hasMore: true,
        error: null,
    });

    const loadFollowers = useCallback(async (pageNum: number, isRefresh = false) => {
        if (!userId) return;

        setState(prev => ({
            ...prev,
            loading: pageNum === 1 && !isRefresh,
            refreshing: isRefresh,
            loadingMore: pageNum > 1,
            error: null,
        }));

        try {
            const response = await getFollowers(userId, pageNum, 20);
            const parsed = parseFollowListResponse<FollowUser>(response);

            setState(prev => ({
                ...prev,
                data: isRefresh || pageNum === 1
                    ? parsed.items
                    : [...prev.data, ...parsed.items],
                page: parsed.page,
                hasMore: parsed.hasMore,
                loading: false,
                refreshing: false,
                loadingMore: false,
            }));
        } catch (error) {
            console.error('Failed to load followers', error);
            setState(prev => ({
                ...prev,
                error: 'Failed to load followers',
                loading: false,
                refreshing: false,
                loadingMore: false,
            }));
        }
    }, [userId]);

    const refresh = useCallback(() => {
        loadFollowers(1, true);
    }, [loadFollowers]);

    const loadMore = useCallback(() => {
        if (!state.loadingMore && state.hasMore) {
            const nextPage = state.page + 1;
            loadFollowers(nextPage);
        }
    }, [state.loadingMore, state.hasMore, state.page, loadFollowers]);

    return {
        followers: state.data,
        loading: state.loading,
        refreshing: state.refreshing,
        loadingMore: state.loadingMore,
        hasMore: state.hasMore,
        error: state.error,
        loadFollowers,
        refresh,
        loadMore,
    };
}

/**
 * Custom hook for managing following list
 */
export function useFollowingList(userId: string | undefined) {
    const [state, setState] = useState<UseFollowListState<FollowUser>>({
        data: [],
        loading: true,
        refreshing: false,
        loadingMore: false,
        page: 1,
        hasMore: true,
        error: null,
    });

    const loadFollowing = useCallback(async (pageNum: number, isRefresh = false) => {
        if (!userId) return;

        setState(prev => ({
            ...prev,
            loading: pageNum === 1 && !isRefresh,
            refreshing: isRefresh,
            loadingMore: pageNum > 1,
            error: null,
        }));

        try {
            const response = await getFollowing(userId, pageNum, 20);
            const parsed = parseFollowListResponse<FollowUser>(response);

            setState(prev => ({
                ...prev,
                data: isRefresh || pageNum === 1
                    ? parsed.items
                    : [...prev.data, ...parsed.items],
                page: parsed.page,
                hasMore: parsed.hasMore,
                loading: false,
                refreshing: false,
                loadingMore: false,
            }));
        } catch (error) {
            console.error('Failed to load following', error);
            setState(prev => ({
                ...prev,
                error: 'Failed to load following',
                loading: false,
                refreshing: false,
                loadingMore: false,
            }));
        }
    }, [userId]);

    const refresh = useCallback(() => {
        loadFollowing(1, true);
    }, [loadFollowing]);

    const loadMore = useCallback(() => {
        if (!state.loadingMore && state.hasMore) {
            const nextPage = state.page + 1;
            loadFollowing(nextPage);
        }
    }, [state.loadingMore, state.hasMore, state.page, loadFollowing]);

    return {
        following: state.data,
        loading: state.loading,
        refreshing: state.refreshing,
        loadingMore: state.loadingMore,
        hasMore: state.hasMore,
        error: state.error,
        loadFollowing,
        refresh,
        loadMore,
    };
}
