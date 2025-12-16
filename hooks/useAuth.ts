import Constants from 'expo-constants';
import { useState } from "react";
import { Platform } from 'react-native';
import { PlatformType } from "../constants/PlatformEnum";
import { loginApi, registerApi } from "../services/auth";
import { saveTokens } from "../services/token";
import { uploadImage } from "../services/upload";
import { updateUserAvatar } from "../services/user";

// Convert React Native Platform.OS to backend enum format
const getPlatformEnum = (): string => {
    switch (Platform.OS) {
        case "android":
            return PlatformType.ANDROID;
        case "ios":
            return PlatformType.IOS;
        case "web":
            return PlatformType.WEB;
        default:
            return PlatformType.WEB;
    }
};

// Lazy load notifications to avoid errors in Expo Go
let NotificationsModule: any = null;
let hasLoggedExpoGoWarning = false; // Track if we've already logged the warning

async function loadNotificationsModule() {
    if (NotificationsModule) {
        return NotificationsModule;
    }

    try {
        // Skip in Expo Go (not supported in SDK 53+)
        if (Constants.appOwnership === 'expo') {
            return null;
        }

        NotificationsModule = await import('expo-notifications');
        return NotificationsModule;
    } catch (error) {
        console.warn('expo-notifications not available:', error);
        return null;
    }
}

async function registerForPushNotificationsAsync(): Promise<string | null> {
    try {
        // Skip notifications on web platform
        if (Platform.OS === 'web') {
            return null;
        }

        // Skip notifications in Expo Go (not supported in SDK 53+)
        if (Constants.appOwnership === 'expo') {
            // Only log once to avoid spam
            if (!hasLoggedExpoGoWarning) {
                console.log('Push notifications not available in Expo Go. Use a development build.');
                hasLoggedExpoGoWarning = true;
            }
            return null;
        }

        const Notifications = await loadNotificationsModule();

        if (!Notifications) {
            return null;
        }

        let token;
        const { status: existingStatus } = await Notifications.getPermissionsAsync();
        let finalStatus = existingStatus;

        if (existingStatus !== 'granted') {
            const { status } = await Notifications.requestPermissionsAsync();
            finalStatus = status;
        }

        if (finalStatus !== 'granted') {
            console.log('Failed to get push token for push notification!');
            return null;
        }

        const tokenData = await Notifications.getExpoPushTokenAsync();
        token = tokenData?.data || null;

        if (token) {
            console.log('Push token:', token);
        }

        return token;
    } catch (error) {
        console.warn('Error getting push notification token:', error);
        return null;
    }
}


export function useAuth() {
    const [loading, setLoading] = useState(false);

    async function registerUser(form: any, avatarUri?: string | null) {
        try {
            setLoading(true);
            let avatarId = null;
            let expoPushToken = await registerForPushNotificationsAsync();

            // 1. Đăng ký trước (không có avatarId) để nhận token
            const payload = {
                ...form,
                device: {
                    platform: getPlatformEnum(), // Convert to backend enum format (ANDROID, IOS, WEB)
                    expoPushToken: expoPushToken,
                }
            };

            console.log('📝 Registering user first to get access token...');
            const res = await registerApi(payload);

            // 2. Lưu token ngay sau khi đăng ký thành công
            let accessToken: string | null = null;
            if (res.accessToken && res.refreshToken) {
                try {
                    await saveTokens(res.accessToken, res.refreshToken);
                    accessToken = res.accessToken;
                    console.log('✅ Tokens saved successfully');
                } catch (tokenError: any) {
                    console.warn('⚠️ Failed to save tokens, but registration was successful:', tokenError.message);
                    // Still use the token from response even if save fails
                    accessToken = res.accessToken;
                }
            }

            // 3. Upload avatar sau khi có token (để tránh lỗi 401)
            if (avatarUri && accessToken) {
                try {
                    console.log('📤 Uploading avatar with authentication token...');
                    const uploadRes = await uploadImage(avatarUri, accessToken);
                    avatarId = uploadRes.id; // Giả sử backend trả về { id: "..." }
                    console.log('✅ Avatar uploaded successfully:', avatarId);

                    if (avatarId) {
                        await updateUserAvatar(avatarId);
                    }
                } catch (uploadError: any) {
                    console.warn('⚠️ Avatar upload failed, but registration was successful:', uploadError.message);
                    // Registration đã thành công, chỉ log warning
                }
            }

            // Return response với avatarId nếu upload thành công
            return {
                ...res,
                avatarId: avatarId || undefined,
            };
        } catch (error) {
            throw error;
        } finally {
            setLoading(false);
        }
    }

    async function loginUser(email: string, password: string) {
        try {
            setLoading(true);
            const res = await loginApi({ email, password });

            if (res.accessToken && res.refreshToken) {
                try {
                    await saveTokens(res.accessToken, res.refreshToken);
                    console.log('✅ Login tokens saved successfully');
                } catch (tokenError: any) {
                    console.warn('⚠️ Failed to save tokens after login:', tokenError.message);
                }
            }

            return res;
        } catch (error) {
            throw error;
        } finally {
            setLoading(false);
        }
    }

    return {
        loading,
        registerUser,
        loginUser,
    };
}
