import { Platform } from 'react-native';
import { MEDIA_URL } from '../constants/api';

// Fix image URLs for Android and prepend host if missing
export const fixImageUrl = (url?: string): string => {
    if (!url) return '';

    // If it's already a complete URL
    if (url.startsWith('http://') || url.startsWith('https://')) {
        if (Platform.OS === 'android') {
            if (url.includes('localhost')) {
                return url.replace('localhost', '192.168.1.97');
            }
        }
        return url;
    }

    // If it's a partial path, prepend MEDIA_URL
    const path = url.startsWith('/') ? url : `/${url}`;
    return `${MEDIA_URL}${path}`;
};

export const formatDuration = (seconds?: number): string => {
    if (!seconds) return '';
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);

    if (hours > 0) {
        return `${hours}h ${minutes} m`;
    }
    return `${minutes} m`;
};

export const formatCommentTime = (dateString: string): string => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diffInSeconds < 60) return 'Just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`;
    return date.toLocaleDateString();
};

export const getInitials = (name: string | undefined | null): string => {
    if (!name) return '??';
    const words = name.trim().split(' ');
    if (words.length >= 2) {
        return `${words[0][0]}${words[1][0]} `.toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
};

export const getAvatarColor = (userId: string): string => {
    const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E2'];
    // Use simple hash of userId string to get consistent color
    const hash = userId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return colors[hash % colors.length];
};
