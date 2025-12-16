// services/apiClient.ts
import { API_URL } from '@/constants/api';
import axios from 'axios';
import { refreshTokenApi } from './auth';
import { clearTokens, getTokens, saveTokens } from './token';

// Tạo instance axios mặc định
console.log('📡 apiClient baseURL:', API_URL);
export const apiClient = axios.create({
  baseURL: API_URL,
  timeout: 15000, // Add timeout
  headers: {
    'Content-Type': 'application/json',
  },
});

// 1. Request Interceptor: Tự động gắn Access Token vào mọi request
apiClient.interceptors.request.use(
  async (config) => {
    const tokens = await getTokens();
    if (tokens?.accessToken) {
      config.headers.Authorization = `Bearer ${tokens.accessToken}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// 2. Response Interceptor: Tự động xử lý khi Token hết hạn (401)
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Nếu lỗi 401 và chưa từng retry (tránh lặp vô tận)
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true; // Đánh dấu đã thử lại

      try {
        const tokens = await getTokens();
        if (!tokens?.refreshToken) throw new Error('No refresh token');

        // Gọi API refresh token
        const { accessToken: newAccess, refreshToken: newRefresh } = await refreshTokenApi(tokens.refreshToken);

        // Lưu token mới
        await saveTokens(newAccess, newRefresh);

        // Gắn token mới vào header và gọi lại request ban đầu
        originalRequest.headers.Authorization = `Bearer ${newAccess}`;
        return apiClient(originalRequest);
      } catch (refreshError) {
        // Nếu refresh cũng lỗi -> Đăng xuất
        await clearTokens();
        // TODO: Điều hướng về màn hình Login (có thể dùng EventEmmiter hoặc Context)
        return Promise.reject(refreshError);
      }
    }
    return Promise.reject(error);
  }
);