// services/firebase.ts
// Firebase initialization and configuration for React Native
// Note: Firebase requires development build, not Expo Go

import Constants from 'expo-constants';
import { Platform } from 'react-native';

// Check if running in Expo Go (Firebase not supported)
const isExpoGo = Constants.appOwnership === 'expo';

// Web Client ID from google-services.json (client_type: 3)
const WEB_CLIENT_ID = '279217740769-inf9j1q64bvqo9ac0hv1a1mk1ousjis6.apps.googleusercontent.com';

// iOS Client ID from GoogleService-Info.plist
const IOS_CLIENT_ID = '279217740769-3f5jm4ta0rs7ro3r5sfgv3rd8lve2hdd.apps.googleusercontent.com';

// Lazy load Firebase modules to avoid crashes in Expo Go
let auth: any = null;
let messaging: any = null;
let GoogleSignin: any = null;

async function loadFirebaseModules() {
    if (isExpoGo) {
        console.log('⚠️ Firebase not available in Expo Go. Use development build.');
        return false;
    }

    try {
        const authModule = await import('@react-native-firebase/auth');
        const messagingModule = await import('@react-native-firebase/messaging');
        const googleSigninModule = await import('@react-native-google-signin/google-signin');

        auth = authModule.default;
        messaging = messagingModule.default;
        GoogleSignin = googleSigninModule.GoogleSignin;

        return true;
    } catch (error) {
        console.warn('Failed to load Firebase modules:', error);
        return false;
    }
}

/**
 * Initialize Google Sign-In
 * Must be called before any sign-in attempts
 */
export async function configureGoogleSignIn() {
    if (isExpoGo) {
        console.log('⚠️ Google Sign-In not available in Expo Go');
        return;
    }

    const loaded = await loadFirebaseModules();
    if (!loaded || !GoogleSignin) return;

    GoogleSignin.configure({
        webClientId: WEB_CLIENT_ID,
        iosClientId: Platform.OS === 'ios' ? IOS_CLIENT_ID : undefined,
        offlineAccess: true,
    });
}

/**
 * Sign in with Google and get Firebase credential
 * @returns Firebase idToken for backend authentication
 */
export async function signInWithGoogle(): Promise<{
    idToken: string;
    user: any;
}> {
    if (isExpoGo) {
        throw new Error('Google Sign-In không khả dụng trong Expo Go. Vui lòng sử dụng development build.');
    }

    const loaded = await loadFirebaseModules();
    if (!loaded || !GoogleSignin || !auth) {
        throw new Error('Firebase modules not loaded');
    }

    try {
        // Check if device supports Google Play Services (Android)
        await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });

        // Sign in with Google
        const signInResult = await GoogleSignin.signIn();

        // Get the ID token
        const idToken = signInResult.data?.idToken;

        if (!idToken) {
            throw new Error('Google Sign-In failed: No ID token received');
        }

        // Create a Firebase credential with the token
        const googleCredential = auth.GoogleAuthProvider.credential(idToken);

        // Sign-in to Firebase with the credential
        const userCredential = await auth().signInWithCredential(googleCredential);

        // Get the Firebase ID token for backend
        const firebaseIdToken = await userCredential.user.getIdToken();

        console.log('✅ Google Sign-In successful:', userCredential.user.email);

        return {
            idToken: firebaseIdToken,
            user: userCredential.user,
        };
    } catch (error: any) {
        console.error('❌ Google Sign-In error:', error);

        // Handle specific error codes
        if (error.code === 'SIGN_IN_CANCELLED') {
            throw new Error('Đăng nhập bị hủy');
        } else if (error.code === 'IN_PROGRESS') {
            throw new Error('Đang xử lý đăng nhập...');
        } else if (error.code === 'PLAY_SERVICES_NOT_AVAILABLE') {
            throw new Error('Google Play Services không khả dụng');
        }

        throw error;
    }
}

/**
 * Sign out from Google and Firebase
 */
export async function signOutGoogle(): Promise<void> {
    if (isExpoGo) return;

    const loaded = await loadFirebaseModules();
    if (!loaded || !GoogleSignin || !auth) return;

    try {
        await GoogleSignin.signOut();
        await auth().signOut();
        console.log('👋 Signed out from Google & Firebase');
    } catch (error) {
        console.error('Sign out error:', error);
    }
}

/**
 * Get FCM token for push notifications
 */
export async function getFcmToken(): Promise<string | null> {
    if (isExpoGo) {
        console.log('⚠️ FCM not available in Expo Go');
        return null;
    }

    const loaded = await loadFirebaseModules();
    if (!loaded || !messaging) return null;

    try {
        const authStatus = await messaging().requestPermission();
        const enabled =
            authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
            authStatus === messaging.AuthorizationStatus.PROVISIONAL;

        if (!enabled) {
            console.log('❌ Notification permission denied');
            return null;
        }

        const token = await messaging().getToken();
        console.log('🔔 FCM Token:', token);
        return token;
    } catch (error) {
        console.warn('Error getting FCM token:', error);
        return null;
    }
}

/**
 * Check if Firebase is available (not in Expo Go)
 */
export function isFirebaseAvailable(): boolean {
    return !isExpoGo;
}

// Export for direct usage when needed
export { auth, isExpoGo, messaging };

