import { API_URL } from "@/constants/api";
import { getTokens } from "./token";

/**
 * Get user profile by ID
 * If ID matches current user, returns full profile
 * If different user, returns public profile
 */
export async function getUserProfile(userId: string) {
    const tokens = await getTokens();
    const url = `${API_URL}/api/user/${userId}`;

    console.log('🔍 getUserProfile called with:', { userId, url, hasToken: !!tokens?.accessToken });

    try {
        const res = await fetch(url, {
            method: "GET",
            headers: {
                "Content-Type": "application/json",
                "Authorization": tokens?.accessToken ? `Bearer ${tokens.accessToken}` : "",
            },
        });

        console.log('📡 Response status:', res.status);

        if (!res.ok) {
            const json = await res.json();
            console.error('❌ API Error Response:', json);
            throw new Error(json.message || "Failed to fetch user profile");
        }

        const data = await res.json();
        console.log('✅ User profile loaded:', data.id, data.fullName || data.nickName);
        return data;
    } catch (error: any) {
        console.error('❌ Get User Profile Error:', error);
        throw error;
    }
}

/**
 * Update current user's profile
 */
export async function updateUserProfile(data: {
    fullName?: string | null;
    nickName?: string | null;
    dob?: string | null;
    address?: string | null;
    phone?: string | null;
}) {
    const tokens = await getTokens();
    const url = `${API_URL}/api/user`;

    try {
        const res = await fetch(url, {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json",
                "Authorization": tokens?.accessToken ? `Bearer ${tokens.accessToken}` : "",
            },
            body: JSON.stringify(data),
        });

        if (!res.ok) {
            const json = await res.json();
            throw new Error(json.message || "Failed to update profile");
        }

        return await res.json();
    } catch (error: any) {
        console.error('❌ Update Profile Error:', error);
        throw error;
    }
}

export async function updateUserAvatar(avatarId: string) {
    const tokens = await getTokens();
    const url = `${API_URL}/api/user/avatar`;

    try {
        const res = await fetch(url, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
                "Authorization": tokens?.accessToken ? `Bearer ${tokens.accessToken}` : "",
            },
            body: JSON.stringify({ avatarId }),
        });

        if (!res.ok) {
            const json = await res.json();
            throw new Error(json.message || "Failed to update avatar");
        }

        const json = await res.json();
        return json;
    } catch (error: any) {
        console.error('❌ Update Avatar Error:', error);
        throw error;
    }
}

// --- Follow / Unfollow ---

export async function followUser(userId: string) {
    const tokens = await getTokens();
    const url = `${API_URL}/api/user/${userId}/follow`;

    try {
        const res = await fetch(url, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": tokens?.accessToken ? `Bearer ${tokens.accessToken}` : "",
            },
        });

        if (!res.ok) {
            const json = await res.json();
            throw new Error(json.message || "Failed to follow user");
        }

        return await res.json();
    } catch (error: any) {
        console.error('❌ Follow User Error:', error);
        throw error;
    }
}

export async function unfollowUser(userId: string) {
    const tokens = await getTokens();
    const url = `${API_URL}/api/user/${userId}/follow`;

    try {
        const res = await fetch(url, {
            method: "DELETE",
            headers: {
                "Content-Type": "application/json",
                "Authorization": tokens?.accessToken ? `Bearer ${tokens.accessToken}` : "",
            },
        });

        if (!res.ok) {
            const json = await res.json();
            throw new Error(json.message || "Failed to unfollow user");
        }

        return await res.json();
    } catch (error: any) {
        console.error('❌ Unfollow User Error:', error);
        throw error;
    }
}

export async function getFollowers(userId: string, page = 1, limit = 10) {
    const tokens = await getTokens();
    const url = `${API_URL}/api/user/${userId}/followers?page=${page}&limit=${limit}`;

    try {
        const res = await fetch(url, {
            method: "GET",
            headers: {
                "Content-Type": "application/json",
                "Authorization": tokens?.accessToken ? `Bearer ${tokens.accessToken}` : "",
            },
        });

        if (!res.ok) {
            const json = await res.json();
            throw new Error(json.message || "Failed to fetch followers");
        }

        return await res.json();
    } catch (error: any) {
        console.error('❌ Get Followers Error:', error);
        throw error;
    }
}

export async function getFollowing(userId: string, page = 1, limit = 10) {
    const tokens = await getTokens();
    const url = `${API_URL}/api/user/${userId}/following?page=${page}&limit=${limit}`;

    try {
        const res = await fetch(url, {
            method: "GET",
            headers: {
                "Content-Type": "application/json",
                "Authorization": tokens?.accessToken ? `Bearer ${tokens.accessToken}` : "",
            },
        });

        if (!res.ok) {
            const json = await res.json();
            throw new Error(json.message || "Failed to fetch following");
        }

        return await res.json();
    } catch (error: any) {
        console.error('❌ Get Following Error:', error);
        throw error;
    }
}
