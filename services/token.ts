// services/token.ts
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Keychain from "react-native-keychain";

const TOKEN_KEY = '@CookMake:tokens';

/**
 * Lưu access + refresh token vào Keychain / Keystore
 * Fallback sang AsyncStorage nếu Keychain không available (Expo Go)
 */
export async function saveTokens(accessToken: string, refreshToken: string) {
  try {
    // Thử dùng Keychain trước (secure storage)
    await Keychain.setGenericPassword(accessToken, refreshToken, {
      accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
    console.log('✅ Tokens saved to Keychain');
  } catch (error: any) {
    // Fallback sang AsyncStorage nếu Keychain không available (Expo Go)
    console.warn('⚠️ Keychain not available, using AsyncStorage:', error.message);
    try {
      await AsyncStorage.setItem(TOKEN_KEY, JSON.stringify({ accessToken, refreshToken }));
      console.log('✅ Tokens saved to AsyncStorage');
    } catch (storageError) {
      console.error('❌ Failed to save tokens:', storageError);
      throw new Error('Failed to save tokens');
    }
  }
}

/** Lấy token, trả về null nếu không có */
export async function getTokens(): Promise<{ accessToken: string; refreshToken: string } | null> {
  // Try AsyncStorage first in Expo Go (more reliable)
  try {
    const stored = await AsyncStorage.getItem(TOKEN_KEY);
    if (stored) {
      const tokens = JSON.parse(stored);
      console.log('✅ Tokens retrieved from AsyncStorage');
      return { accessToken: tokens.accessToken, refreshToken: tokens.refreshToken };
    }
  } catch (error) {
    console.warn('⚠️ Failed to get tokens from AsyncStorage:', error);
  }

  // Then try Keychain (for dev builds)
  try {
    const creds = await Keychain.getGenericPassword();
    if (creds) {
      console.log('✅ Tokens retrieved from Keychain');
      return { accessToken: creds.username, refreshToken: creds.password };
    }
  } catch (error: any) {
    console.warn('⚠️ Keychain not available:', error.message);
  }

  return null;
}

/** Xóa token (logout) */
export async function clearTokens() {
  try {
    await Keychain.resetGenericPassword();
    console.log('✅ Tokens cleared from Keychain');
  } catch (error: any) {
    console.warn('⚠️ Keychain not available, clearing AsyncStorage:', error.message);
  }

  try {
    await AsyncStorage.removeItem(TOKEN_KEY);
    console.log('✅ Tokens cleared from AsyncStorage');
  } catch (error) {
    console.error('❌ Failed to clear tokens:', error);
  }
}

/** Thay token (khi refresh thành công) */
export async function updateTokens(accessToken: string, refreshToken: string) {
  // setGenericPassword sẽ ghi đè nếu đã có
  await saveTokens(accessToken, refreshToken);
}
