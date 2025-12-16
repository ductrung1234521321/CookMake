// hooks/useNotifications.ts
// Centralized FCM notification handling
// Note: FCM requires development build, not Expo Go

import { registerDevice, unregisterDevice } from '@/services/device';
import { getFcmToken, isExpoGo } from '@/services/firebase';
import { getTokens } from '@/services/token';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

// Platform enum matching backend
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

interface NotificationData {
    type?: 'like' | 'comment' | 'follow' | 'mention';
    recipeId?: string;
    userId?: string;
    commentId?: string;
}

/**
 * Hook for managing FCM push notifications
 * Handles token registration, foreground/background messages, and navigation
 */
export function useNotifications() {
    const [fcmToken, setFcmToken] = useState<string | null>(null);
    const [isEnabled, setIsEnabled] = useState(false);
    const unsubscribeRef = useRef<(() => void) | null>(null);

    /**
     * Request notification permissions and get FCM token
     */
    const requestPermission = async (): Promise<string | null> => {
        if (isExpoGo) {
            console.log('⚠️ FCM not available in Expo Go');
            return null;
        }

        try {
            const token = await getFcmToken();
            if (token) {
                setFcmToken(token);
                setIsEnabled(true);
            }
            return token;
        } catch (error) {
            console.error('Error requesting notification permission:', error);
            return null;
        }
    };

    /**
     * Register FCM token with backend after login
     */
    const registerToken = async (): Promise<void> => {
        if (isExpoGo) return;

        try {
            const tokens = await getTokens();
            if (!tokens?.accessToken) return;

            const token = await requestPermission();
            if (token) {
                await registerDevice(token, getPlatformEnum());
            }
        } catch (error) {
            console.error('Error registering FCM token:', error);
        }
    };

    /**
     * Unregister FCM token from backend on logout
     */
    const unregisterToken = async (): Promise<void> => {
        if (fcmToken) {
            await unregisterDevice(fcmToken);
            setFcmToken(null);
        }
    };

    /**
     * Handle notification navigation based on type
     */
    const handleNotificationNavigation = (data: NotificationData) => {
        console.log('📬 Navigating from notification:', data);

        switch (data.type) {
            case 'like':
            case 'comment':
            case 'mention':
                if (data.recipeId) {
                    router.push(`/recipe-detail?id=${data.recipeId}`);
                }
                break;
            case 'follow':
                if (data.userId) {
                    router.push(`/user-profile?id=${data.userId}`);
                }
                break;
            default:
                console.log('Unknown notification type:', data.type);
        }
    };

    /**
     * Setup notification listeners (only in development build)
     */
    useEffect(() => {
        if (isExpoGo) {
            console.log('⚠️ Notification listeners not available in Expo Go');
            return;
        }

        // Lazy load messaging module
        const setupListeners = async () => {
            try {
                const messagingModule = await import('@react-native-firebase/messaging');
                const messaging = messagingModule.default;

                // Foreground message handler
                const unsubscribeForeground = messaging().onMessage(async (remoteMessage) => {
                    console.log('📱 Foreground notification:', remoteMessage);
                });

                // Background/quit message handler - opens app on tap
                messaging().onNotificationOpenedApp((remoteMessage) => {
                    console.log('📱 Notification opened app:', remoteMessage);
                    if (remoteMessage.data) {
                        handleNotificationNavigation(remoteMessage.data as NotificationData);
                    }
                });

                // Check if app was opened from quit state by notification
                messaging()
                    .getInitialNotification()
                    .then((remoteMessage) => {
                        if (remoteMessage) {
                            console.log('📱 App opened from quit state:', remoteMessage);
                            if (remoteMessage.data) {
                                handleNotificationNavigation(remoteMessage.data as NotificationData);
                            }
                        }
                    });

                // Token refresh listener
                const unsubscribeTokenRefresh = messaging().onTokenRefresh(async (newToken) => {
                    console.log('🔄 FCM Token refreshed:', newToken);
                    setFcmToken(newToken);
                    await registerDevice(newToken, getPlatformEnum());
                });

                unsubscribeRef.current = () => {
                    unsubscribeForeground();
                    unsubscribeTokenRefresh();
                };
            } catch (error) {
                console.warn('Failed to setup notification listeners:', error);
            }
        };

        setupListeners();

        return () => {
            unsubscribeRef.current?.();
        };
    }, []);

    return {
        fcmToken,
        isEnabled,
        isAvailable: !isExpoGo,
        requestPermission,
        registerToken,
        unregisterToken,
        handleNotificationNavigation,
    };
}

/**
 * Background message handler - must be called at app entry point
 * This handles notifications when the app is in background/killed
 */
export async function setupBackgroundMessageHandler() {
    if (isExpoGo) return;

    try {
        const messagingModule = await import('@react-native-firebase/messaging');
        const messaging = messagingModule.default;

        messaging().setBackgroundMessageHandler(async (remoteMessage) => {
            console.log('📱 Background message:', remoteMessage);
        });
    } catch (error) {
        console.warn('Failed to setup background message handler:', error);
    }
}
