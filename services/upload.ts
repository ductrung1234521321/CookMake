import { API_URL } from "@/constants/api";
import { getTokens } from "./token";

export async function uploadImage(uri: string, accessToken?: string) {
  const url = `${API_URL}/api/upload/image`;
  console.log('📤 Upload Image URL:', url);

  try {
    const uriParts = uri.split(".");
    const fileType = uriParts[uriParts.length - 1].toLowerCase();

    let mimeType = 'image/jpeg';
    let type = 'IMAGE';

    if (['mp4', 'mov', 'avi', 'mkv'].includes(fileType)) {
      mimeType = `video/${fileType === 'mov' ? 'quicktime' : fileType}`;
      type = 'VIDEO';
    } else if (fileType === 'png') {
      mimeType = 'image/png';
    }

    const formData = new FormData();
    // React Native expects an object with uri, name, type for file uploads
    formData.append("file", {
      uri: uri,
      name: `upload.${fileType}`,
      type: mimeType,
    } as any);
    formData.append("type", type);

    // Prepare headers
    const headers: HeadersInit = {};
    const tokens = accessToken ? null : await getTokens();
    const token = accessToken || tokens?.accessToken;

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
      console.log('🔐 Upload with authentication token');
    }
    // Do NOT set Content-Type header, let fetch handle it with boundary

    const res = await fetch(url, {
      method: "POST",
      headers,
      body: formData,
    });

    if (!res.ok) {
      // ... existing error handling ...
      if (res.status === 404) {
        console.warn('⚠️ Upload endpoint not found (404). Trying alternative endpoints...');
        // Try alternative endpoints
        const alternatives = [
          `${API_URL}/upload`,
          `${API_URL}/api/upload/image`,
          `${API_URL}/api/upload`,
        ];

        for (const altUrl of alternatives) {
          try {
            console.log('🔄 Trying alternative:', altUrl);
            const altRes = await fetch(altUrl, {
              method: "POST",
              headers: accessToken ? { 'Authorization': `Bearer ${accessToken}` } : {},
              body: formData,
            });

            if (altRes.ok) {
              const json = await altRes.json();
              console.log('✅ Upload successful with alternative endpoint');
              return json;
            }
          } catch {
            continue;
          }
        }

        throw new Error(`Upload endpoint not found. Tried: ${url} and alternatives. Please check your backend API.`);
      }

      let errorMessage = "Upload failed";
      try {
        const json = await res.json();
        errorMessage = json.message || json.error || errorMessage;
      } catch {
        errorMessage = res.statusText || `Server error: ${res.status}`;
      }
      throw new Error(errorMessage);
    }

    const json = await res.json();
    console.log('✅ Upload successful');
    return json;
  } catch (error: any) {
    console.error('❌ Upload Image Error:', error);
    console.error('📍 Attempted URL:', url);
    throw error;
  }
}
