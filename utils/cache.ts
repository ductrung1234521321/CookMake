import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

/**
 * Cache keys
 */
const CACHE_KEYS = {
    USER_PROFILE: 'user_profile',
    USER_PROFILE_TIMESTAMP: 'user_profile_timestamp',
    TOKEN_ACCESS: 'access_token',
    TOKEN_REFRESH: 'refresh_token',
} as const;

/**
 * Cache configuration
 */
const CACHE_CONFIG = {
    PROFILE_TTL: 24 * 60 * 60 * 1000, // 24 hours in milliseconds
} as const;

/**
 * Check if cache is expired
 */
function isCacheExpired(timestamp: number, ttl: number = CACHE_CONFIG.PROFILE_TTL): boolean {
    const now = Date.now();
    return now - timestamp > ttl;
}

/**
 * Secure Storage (for sensitive data like tokens)
 */
export const SecureCache = {
    /**
     * Save data to secure storage
     */
    async set(key: string, value: string): Promise<void> {
        try {
            await SecureStore.setItemAsync(key, value);
        } catch (error) {
            console.error(`SecureCache.set error for key ${key}:`, error);
            throw error;
        }
    },

    /**
     * Get data from secure storage
     */
    async get(key: string): Promise<string | null> {
        try {
            return await SecureStore.getItemAsync(key);
        } catch (error) {
            console.error(`SecureCache.get error for key ${key}:`, error);
            return null;
        }
    },

    /**
     * Remove data from secure storage
     */
    async remove(key: string): Promise<void> {
        try {
            await SecureStore.deleteItemAsync(key);
        } catch (error) {
            console.error(`SecureCache.remove error for key ${key}:`, error);
        }
    },

    /**
     * Clear all secure storage
     */
    async clear(): Promise<void> {
        try {
            await SecureStore.deleteItemAsync(CACHE_KEYS.TOKEN_ACCESS);
            await SecureStore.deleteItemAsync(CACHE_KEYS.TOKEN_REFRESH);
        } catch (error) {
            console.error('SecureCache.clear error:', error);
        }
    },
};

/**
 * Async Storage (for non-sensitive data)
 */
export const DataCache = {
    /**
     * Save data to async storage
     */
    async set<T>(key: string, value: T): Promise<void> {
        try {
            const jsonValue = JSON.stringify(value);
            await AsyncStorage.setItem(key, jsonValue);
        } catch (error) {
            console.error(`DataCache.set error for key ${key}:`, error);
            throw error;
        }
    },

    /**
     * Get data from async storage
     */
    async get<T>(key: string): Promise<T | null> {
        try {
            const jsonValue = await AsyncStorage.getItem(key);
            return jsonValue != null ? JSON.parse(jsonValue) : null;
        } catch (error) {
            console.error(`DataCache.get error for key ${key}:`, error);
            return null;
        }
    },

    /**
     * Remove data from async storage
     */
    async remove(key: string): Promise<void> {
        try {
            await AsyncStorage.removeItem(key);
        } catch (error) {
            console.error(`DataCache.remove error for key ${key}:`, error);
        }
    },

    /**
     * Clear all async storage
     */
    async clear(): Promise<void> {
        try {
            await AsyncStorage.clear();
        } catch (error) {
            console.error('DataCache.clear error:', error);
        }
    },
};

/**
 * Token Cache (uses SecureStore)
 */
export const TokenCache = {
    /**
     * Save access and refresh tokens
     */
    async saveTokens(accessToken: string, refreshToken: string): Promise<void> {
        await Promise.all([
            SecureCache.set(CACHE_KEYS.TOKEN_ACCESS, accessToken),
            SecureCache.set(CACHE_KEYS.TOKEN_REFRESH, refreshToken),
        ]);
        console.log('✅ Tokens cached securely');
    },

    /**
     * Get access token
     */
    async getAccessToken(): Promise<string | null> {
        return await SecureCache.get(CACHE_KEYS.TOKEN_ACCESS);
    },

    /**
     * Get refresh token
     */
    async getRefreshToken(): Promise<string | null> {
        return await SecureCache.get(CACHE_KEYS.TOKEN_REFRESH);
    },

    /**
     * Get both tokens
     */
    async getTokens(): Promise<{ accessToken: string | null; refreshToken: string | null }> {
        const [accessToken, refreshToken] = await Promise.all([
            SecureCache.get(CACHE_KEYS.TOKEN_ACCESS),
            SecureCache.get(CACHE_KEYS.TOKEN_REFRESH),
        ]);
        return { accessToken, refreshToken };
    },

    /**
     * Clear all tokens
     */
    async clearTokens(): Promise<void> {
        await Promise.all([
            SecureCache.remove(CACHE_KEYS.TOKEN_ACCESS),
            SecureCache.remove(CACHE_KEYS.TOKEN_REFRESH),
        ]);
        console.log('🗑️ Tokens cleared');
    },
};

/**
 * User Profile Cache (uses AsyncStorage with TTL)
 */
export const ProfileCache = {
    /**
     * Save user profile with timestamp
     */
    async saveProfile(profile: any): Promise<void> {
        const timestamp = Date.now();
        await Promise.all([
            DataCache.set(CACHE_KEYS.USER_PROFILE, profile),
            DataCache.set(CACHE_KEYS.USER_PROFILE_TIMESTAMP, timestamp),
        ]);
        console.log('✅ Profile cached');
    },

    /**
     * Get cached profile (returns null if expired)
     */
    async getProfile(): Promise<any | null> {
        const [profile, timestamp] = await Promise.all([
            DataCache.get(CACHE_KEYS.USER_PROFILE),
            DataCache.get<number>(CACHE_KEYS.USER_PROFILE_TIMESTAMP),
        ]);

        if (!profile || !timestamp) {
            console.log('📭 No cached profile found');
            return null;
        }

        if (isCacheExpired(timestamp)) {
            console.log('⏰ Cached profile expired');
            await this.clearProfile();
            return null;
        }

        console.log('✅ Using cached profile (fresh)');
        return profile;
    },

    /**
     * Clear profile cache
     */
    async clearProfile(): Promise<void> {
        await Promise.all([
            DataCache.remove(CACHE_KEYS.USER_PROFILE),
            DataCache.remove(CACHE_KEYS.USER_PROFILE_TIMESTAMP),
        ]);
        console.log('🗑️ Profile cache cleared');
    },

    /**
     * Check if profile cache is valid
     */
    async isCacheValid(): Promise<boolean> {
        const timestamp = await DataCache.get<number>(CACHE_KEYS.USER_PROFILE_TIMESTAMP);
        if (!timestamp) return false;
        return !isCacheExpired(timestamp);
    },
};

/**
 * Clear all caches
 */
export async function clearAllCaches(): Promise<void> {
    await Promise.all([
        TokenCache.clearTokens(),
        ProfileCache.clearProfile(),
    ]);
    console.log('🗑️ All caches cleared');
}
