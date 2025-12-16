import { getUserProfile } from '@/services/user';
import { ProfileCache } from '@/utils/cache';
import { useCallback, useEffect, useState } from 'react';

/**
 * Hook state
 */
type UseCachedProfileState = {
    profile: any | null;
    loading: boolean;
    error: string | null;
    fromCache: boolean;
};

/**
 * Custom hook để load user profile với cache-first strategy
 * 
 * Flow:
 * 1. Load từ cache trước (instant)
 * 2. Fetch từ API trong background
 * 3. Update cache khi API returns
 * 4. Re-render với fresh data
 * 
 * @param userId - ID của user cần load profile
 * @param enabled - Có load profile hay không (default: true)
 * @returns Profile data, loading states, và reload function
 */
export function useCachedProfile(userId: string | undefined, enabled: boolean = true) {
    const [state, setState] = useState<UseCachedProfileState>({
        profile: null,
        loading: true,
        error: null,
        fromCache: false,
    });

    const loadProfile = useCallback(async (useCache: boolean = true) => {
        if (!userId || !enabled) {
            setState({
                profile: null,
                loading: false,
                error: null,
                fromCache: false,
            });
            return;
        }

        setState(prev => ({ ...prev, loading: true, error: null }));

        try {
            // Step 1: Try to load from cache first
            if (useCache) {
                const cachedProfile = await ProfileCache.getProfile();
                if (cachedProfile && cachedProfile.id === userId) {
                    console.log('⚡ Using cached profile (instant load)');
                    setState({
                        profile: cachedProfile,
                        loading: false, // Not loading anymore since we have data
                        error: null,
                        fromCache: true,
                    });

                    // Continue to fetch fresh data in background
                }
            }

            // Step 2: Fetch fresh data from API
            console.log('🔄 Fetching fresh profile from API...');
            const freshProfile = await getUserProfile(userId);

            // Step 3: Update cache with fresh data
            await ProfileCache.saveProfile(freshProfile);

            // Step 4: Update state with fresh data
            setState({
                profile: freshProfile,
                loading: false,
                error: null,
                fromCache: false,
            });

            console.log('✅ Fresh profile loaded and cached');
        } catch (error) {
            console.error('❌ Failed to load profile:', error);

            // If we already have cached data, keep it and just mark as not loading
            setState(prev => ({
                ...prev,
                loading: false,
                error: 'Failed to load profile',
            }));
        }
    }, [userId, enabled]);

    // Reload without cache
    const forceReload = useCallback(async () => {
        await loadProfile(false);
    }, [loadProfile]);

    // Clear cache and reload
    const clearCache = useCallback(async () => {
        await ProfileCache.clearProfile();
        await loadProfile(false);
    }, [loadProfile]);

    // Auto load on mount or when userId changes
    useEffect(() => {
        loadProfile();
    }, [loadProfile]);

    return {
        profile: state.profile,
        loading: state.loading,
        error: state.error,
        fromCache: state.fromCache,
        reload: loadProfile,
        forceReload,
        clearCache,
    };
}

/**
 * Hook để preload profile vào cache (không return data)
 * Useful khi muốn cache profile sau khi login
 */
export function usePreloadProfile(userId: string | undefined) {
    const preload = useCallback(async () => {
        if (!userId) return;

        try {
            console.log('📥 Preloading profile into cache...');
            const profile = await getUserProfile(userId);
            await ProfileCache.saveProfile(profile);
            console.log('✅ Profile preloaded');
        } catch (error) {
            console.error('❌ Failed to preload profile:', error);
        }
    }, [userId]);

    return { preload };
}
