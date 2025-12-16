// services/auth.ts
import { API_URL } from "@/constants/api";

// Format error messages to be user-friendly
const formatErrorMessage = (message: string): string => {
  // Common error messages mapping
  const errorMap: Record<string, string> = {
    'Email already exists': 'Email này đã được sử dụng. Vui lòng dùng email khác hoặc đăng nhập.',
    'email already exists': 'Email này đã được sử dụng. Vui lòng dùng email khác hoặc đăng nhập.',
    'Email is already registered': 'Email này đã được đăng ký. Vui lòng đăng nhập.',
    'Invalid email': 'Email không hợp lệ. Vui lòng kiểm tra lại.',
    'Password too short': 'Mật khẩu quá ngắn. Vui lòng nhập ít nhất 6 ký tự.',
    'Password is required': 'Vui lòng nhập mật khẩu.',
    'Full name is required': 'Vui lòng nhập họ và tên.',
    'Invalid credentials': 'Email hoặc mật khẩu không đúng.',
    'User not found': 'Không tìm thấy tài khoản với email này.',
  };

  // Check if message matches any key (case insensitive)
  const lowerMessage = message.toLowerCase();
  for (const [key, value] of Object.entries(errorMap)) {
    if (lowerMessage.includes(key.toLowerCase())) {
      return value;
    }
  }

  // If message already contains "Registration failed" or is clear, return as is
  if (message.includes('Registration failed:') || message.includes('Login failed:')) {
    return message.replace('Registration failed: ', '').replace('Login failed: ', '');
  }

  // Return original message if no mapping found
  return message;
};

const fetchWithTimeout = async (url: string, options: RequestInit, timeout = 10000) => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    return response;
  } catch (error: any) {
    clearTimeout(timeoutId);
    if (error.name === 'AbortError') {
      throw new Error('Request timeout. Please check your connection.');
    }
    throw error;
  }
};

export async function registerApi(payload: any) {
  const url = `${API_URL}/api/auth/register`;
  console.log('🔗 Register API URL:', url);
  console.log('📦 Register payload:', JSON.stringify(payload, null, 2));

  try {
    const res = await fetchWithTimeout(
      url,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      },
      15000 // 15 seconds timeout
    );

    // Check if response is ok before parsing JSON
    if (!res.ok) {
      let errorMessage = "Đăng ký thất bại. Vui lòng thử lại.";
      try {
        const json = await res.json();
        // Handle Prisma/GraphQL errors
        if (json.error) {
          errorMessage = json.error;
        } else if (json.message) {
          errorMessage = json.message;
        } else if (json.errors && Array.isArray(json.errors)) {
          // Handle validation errors
          errorMessage = json.errors.map((e: any) => e.message || e).join(', ');
        } else if (typeof json === 'string') {
          errorMessage = json;
        }
      } catch {
        // If JSON parsing fails, use status text
        errorMessage = res.statusText || `Lỗi server: ${res.status}`;
      }
      // Format error message to be user-friendly
      throw new Error(formatErrorMessage(errorMessage));
    }

    const json = await res.json();
    return json;
  } catch (error: any) {
    console.error('❌ Register API Error:', error);
    console.error('📍 Attempted URL:', url);

    // Handle network errors
    if (error.message.includes('Network request failed') || error.message.includes('Failed to fetch')) {
      const errorMsg = `Không thể kết nối đến server.\n\nVui lòng kiểm tra:\n1. Server đang chạy trên port 3000\n2. Địa chỉ IP đúng (hiện tại: ${API_URL})\n3. Cùng mạng WiFi\n4. Firewall không chặn port 3000`;
      throw new Error(errorMsg);
    }

    // If error already has a formatted message, use it
    if (error.message) {
      // Don't add prefix if message is already clear
      const formattedMessage = formatErrorMessage(error.message);
      throw new Error(formattedMessage);
    }
    throw error;
  }
}

export async function loginApi(payload: { email: string; password: string }) {
  const url = `${API_URL}/api/auth/login`;
  console.log('🔗 Login API URL:', url);
  console.log('📦 Login payload:', { email: payload.email, password: '***' });

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const json = await res.json();
    if (!res.ok) {
      const errorMessage = json.message || json.error || "Đăng nhập thất bại";
      throw new Error(formatErrorMessage(errorMessage));
    }
    return json;
  } catch (error: any) {
    if (error.message) {
      throw new Error(formatErrorMessage(error.message));
    }
    throw error;
  }
}

export async function refreshTokenApi(refreshToken: string) {
  const res = await fetch(`${API_URL}/api/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken }),
  });

  const json = await res.json();
  if (!res.ok) throw new Error(json.message || "Refresh token failed");
  return json;
}

/**
 * Firebase Login - Send Firebase idToken to backend
 * Backend verifies the token and returns internal JWT + user profile
 */
export async function firebaseLoginApi(idToken: string) {
  const url = `${API_URL}/api/auth/firebase-login`;
  console.log('🔥 Firebase Login API URL:', url);

  try {
    const res = await fetchWithTimeout(
      url,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
      },
      15000
    );

    if (!res.ok) {
      let errorMessage = "Đăng nhập Firebase thất bại";
      try {
        const json = await res.json();
        if (json.error) {
          errorMessage = json.error;
        } else if (json.message) {
          errorMessage = json.message;
        }
      } catch {
        errorMessage = res.statusText || `Lỗi server: ${res.status}`;
      }
      throw new Error(formatErrorMessage(errorMessage));
    }

    const json = await res.json();
    console.log('✅ Firebase login successful');
    return json;
  } catch (error: any) {
    console.error('❌ Firebase Login API Error:', error);

    if (error.message.includes('Network request failed') || error.message.includes('Failed to fetch')) {
      throw new Error('Không thể kết nối đến server. Vui lòng kiểm tra kết nối mạng.');
    }

    throw new Error(formatErrorMessage(error.message));
  }
}

