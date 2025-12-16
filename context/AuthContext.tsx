// context/AuthContext.tsx
import { apiClient } from '@/services/apiClient';
import { firebaseLoginApi, loginApi } from '@/services/auth';
import { registerDevice, unregisterDevice } from '@/services/device';
import {
  configureGoogleSignIn,
  signInWithGoogle as firebaseSignInWithGoogle,
  getFcmToken,
  isExpoGo,
  signOutGoogle
} from '@/services/firebase';
import { clearTokens, getTokens, saveTokens } from '@/services/token';
import { User } from '@/types/index';
import { ProfileCache } from '@/utils/cache';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { Platform } from 'react-native';

// Platform enum for device registration
const getPlatformEnum = (): string => {
  switch (Platform.OS) {
    case 'android':
      return 'ANDROID';
    case 'ios':
      return 'IOS';
    default:
      return 'WEB';
  }
};

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isLoadingProfile: boolean;
  isGoogleLoading: boolean;
  isGoogleAvailable: boolean;
  signIn: (email: string, pass: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signOut: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({} as any);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingProfile, setIsLoadingProfile] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [fcmToken, setFcmToken] = useState<string | null>(null);

  // Google Sign-In not available in Expo Go
  const isGoogleAvailable = !isExpoGo;

  // Initialize Google Sign-In on mount
  useEffect(() => {
    const init = async () => {
      if (!isExpoGo) {
        await configureGoogleSignIn();
      }
      await loadUser();
    };
    init();
  }, []);

  /**
   * Register FCM token after login
   */
  const registerFcmToken = async () => {
    if (isExpoGo) {
      console.log('⚠️ FCM not available in Expo Go');
      return;
    }

    try {
      const token = await getFcmToken();
      if (token) {
        setFcmToken(token);
        await registerDevice(token, getPlatformEnum());
        console.log('📱 FCM token registered');
      }
    } catch (error) {
      console.warn('FCM registration failed:', error);
    }
  };

  /**
   * Load user with cache-first strategy
   */
  const loadUser = async () => {
    try {
      const tokens = await getTokens();

      if (!tokens || !tokens.accessToken) {
        setIsLoading(false);
        return;
      }

      apiClient.defaults.headers.common['Authorization'] = `Bearer ${tokens.accessToken}`;

      // Try cache first
      const cachedProfile = await ProfileCache.getProfile();
      if (cachedProfile) {
        console.log('⚡ Loaded cached profile');
        setUser(cachedProfile);
        setIsLoading(false);
      }

      // Fetch fresh profile
      try {
        setIsLoadingProfile(true);
        const res = await apiClient.get('/api/auth/me');
        const freshProfile = res.data;

        await ProfileCache.saveProfile(freshProfile);
        setUser(freshProfile);
        console.log('✅ Fresh profile loaded');

        // Register FCM token
        await registerFcmToken();
      } catch (fetchError) {
        console.error('Failed to fetch fresh profile:', fetchError);
        if (!cachedProfile) {
          await clearTokens();
          setUser(null);
        }
      } finally {
        setIsLoadingProfile(false);
      }
    } catch (e) {
      console.error('Load user error:', e);
      await clearTokens();
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Sign in with email/password
   */
  const signIn = async (email: string, pass: string) => {
    try {
      const data = await loginApi({ email, password: pass });

      await saveTokens(data.accessToken, data.refreshToken);
      setUser(data.user);
      await ProfileCache.saveProfile(data.user);

      // Set auth header for API client
      apiClient.defaults.headers.common['Authorization'] = `Bearer ${data.accessToken}`;

      // Register FCM token
      await registerFcmToken();

      console.log('✅ Login successful');
    } catch (error) {
      console.error('Sign in error:', error);
      throw error;
    }
  };

  /**
   * Sign in with Google
   */
  const signInWithGoogle = async () => {
    if (isExpoGo) {
      throw new Error('Google Sign-In không khả dụng trong Expo Go. Vui lòng sử dụng development build.');
    }

    try {
      setIsGoogleLoading(true);

      // 1. Sign in with Google and get Firebase idToken
      const { idToken } = await firebaseSignInWithGoogle();

      // 2. Send idToken to backend for verification and JWT
      const data = await firebaseLoginApi(idToken);

      // 3. Save tokens
      await saveTokens(data.accessToken, data.refreshToken);
      setUser(data.user);
      await ProfileCache.saveProfile(data.user);

      // Set auth header
      apiClient.defaults.headers.common['Authorization'] = `Bearer ${data.accessToken}`;

      // 4. Register FCM token
      await registerFcmToken();

      console.log('✅ Google Sign-In successful');
    } catch (error) {
      console.error('Google Sign-In error:', error);
      throw error;
    } finally {
      setIsGoogleLoading(false);
    }
  };

  /**
   * Sign out
   */
  const signOut = () => {
    setUser(null);

    // Cleanup in background
    const cleanupTasks = [
      clearTokens(),
      ProfileCache.clearProfile(),
    ];

    if (!isExpoGo) {
      cleanupTasks.push(signOutGoogle());
      if (fcmToken) {
        cleanupTasks.push(unregisterDevice(fcmToken));
      }
    }

    Promise.all(cleanupTasks).catch(error => {
      console.error('Error during sign out:', error);
    });

    setFcmToken(null);
    console.log('👋 Signed out');
  };

  /**
   * Refresh user profile
   */
  const refreshUser = async () => {
    const tokens = await getTokens();
    if (tokens && tokens.accessToken) {
      try {
        setIsLoadingProfile(true);
        apiClient.defaults.headers.common['Authorization'] = `Bearer ${tokens.accessToken}`;
        const res = await apiClient.get('/api/auth/me');
        const freshProfile = res.data;

        await ProfileCache.saveProfile(freshProfile);
        setUser(freshProfile);
        console.log('✅ User profile refreshed');
      } catch (error) {
        console.error('Failed to refresh user', error);
      } finally {
        setIsLoadingProfile(false);
      }
    }
  };

  return (
    <AuthContext.Provider value={{
      user,
      isLoading,
      isLoadingProfile,
      isGoogleLoading,
      isGoogleAvailable,
      signIn,
      signInWithGoogle,
      signOut,
      refreshUser
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuthContext = () => useContext(AuthContext);