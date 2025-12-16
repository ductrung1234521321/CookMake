import { Platform } from 'react-native';

// Đối với Android emulator, dùng 10.0.2.2 thay vì 192.168.0.103
// Đối với iOS simulator, dùng 192.168.0.103
// Đối với thiết bị thật, dùng IP của máy tính (ví dụ: 192.168.1.100)
// Đối với web, dùng 192.168.0.103

const getApiUrl = () => {
  if (Platform.OS === 'web') {
    return 'http://192.168.0.103:3000';
  }

  if (Platform.OS === 'android') {
    // Android emulator: dùng 10.0.2.2
    // Thiết bị thật: thay bằng IP máy tính của bạn (ví dụ: 192.168.1.100)
    // Bạn có thể tìm IP bằng lệnh: ipconfig (Windows) hoặc ifconfig (Mac/Linux)
    const url = __DEV__ ? 'http://192.168.0.103:3000' : 'http://YOUR_COMPUTER_IP:3000/api';
    console.log('🌐 Android API URL:', url);
    return url;
  }

  if (Platform.OS === 'ios') {
    // iOS simulator: dùng 192.168.0.103
    // Thiết bị thật: thay bằng IP máy tính của bạn
    const url = __DEV__ ? 'http://192.168.0.103:3000' : 'http://YOUR_COMPUTER_IP:3000/api';
    console.log('🌐 iOS API URL:', url);
    return url;
  }

  return 'http://192.168.0.103:3000';
};

export const API_URL = getApiUrl();
console.log('🚀 API_URL initialized:', API_URL);

const getMediaUrl = () => {
  if (Platform.OS === 'web') {
    return 'http://192.168.0.103:9000';
  }

  if (Platform.OS === 'android') {
    return __DEV__ ? 'http://192.168.0.103:9000' : 'http://YOUR_COMPUTER_IP:9000';
  }

  if (Platform.OS === 'ios') {
    return __DEV__ ? 'http://192.168.0.103:9000' : 'http://YOUR_COMPUTER_IP:9000';
  }

  return 'http://192.168.0.103:9000';
};

export const MEDIA_URL = getMediaUrl();