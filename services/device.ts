// services/device.ts
// Device/FCM token management for push notifications

import { API_URL } from '@/constants/api';
import { getTokens } from './token';

/**
 * Register device FCM token with backend
 * @param fcmToken - Firebase Cloud Messaging token
 * @param platform - 'ANDROID' | 'IOS' | 'WEB'
 */
export async function registerDevice(
    fcmToken: string,
    platform: string
): Promise<void> {
    try {
        const tokens = await getTokens();
        if (!tokens?.accessToken) {
            console.warn('No access token available for device registration');
            return;
        }

        const response = await fetch(`${API_URL}/api/devices/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${tokens.accessToken}`,
            },
            body: JSON.stringify({
                fcmToken,
                platform,
            }),
        });

        if (!response.ok) {
            const error = await response.json().catch(() => ({}));
            console.error('Device registration failed:', error);
            return;
        }

        console.log('📱 FCM token registered successfully');
    } catch (error) {
        console.error('Error registering device:', error);
    }
}

/**
 * Unregister device FCM token from backend (on logout)
 * @param fcmToken - Firebase Cloud Messaging token to remove
 */
export async function unregisterDevice(fcmToken: string): Promise<void> {
    try {
        const tokens = await getTokens();
        if (!tokens?.accessToken) {
            return;
        }

        const response = await fetch(`${API_URL}/api/devices/delete`, {
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${tokens.accessToken}`,
            },
            body: JSON.stringify({
                fcmToken,
            }),
        });

        if (!response.ok) {
            console.warn('Device unregistration failed');
            return;
        }

        console.log('🗑️ FCM token unregistered');
    } catch (error) {
        console.error('Error unregistering device:', error);
    }
}
