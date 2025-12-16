import { formatCommentTime } from '@/utils/format';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

interface CommentActionsProps {
    createdAt: string;
    likesCount?: number;
    likedByMe?: boolean;
    onLike?: () => void;
    onReply: () => void;
    hasReplies?: boolean;
    repliesCount?: number;
    isExpanded?: boolean;
    onToggleReplies?: () => void;
}

export const CommentActions = ({
    createdAt,
    likesCount = 0,
    likedByMe = false,
    onLike,
    onReply,
    hasReplies = false,
    repliesCount = 0,
    isExpanded = false,
    onToggleReplies
}: CommentActionsProps) => {
    return (
        <View style={styles.container}>
            <Text style={styles.timeText}>
                {formatCommentTime(createdAt)}
            </Text>

            <TouchableOpacity
                style={styles.actionButton}
                onPress={onLike}
                activeOpacity={0.7}
            >
                <Text style={[
                    styles.actionText,
                    likedByMe && styles.likedText
                ]}>
                    {likedByMe ? 'Liked' : 'Like'}
                </Text>
                {likesCount > 0 && (
                    <Text style={[
                        styles.likesCountText,
                        likedByMe && styles.likedText
                    ]}>
                        {' '}{likesCount}
                    </Text>
                )}
            </TouchableOpacity>

            <TouchableOpacity
                style={styles.actionButton}
                onPress={onReply}
                activeOpacity={0.7}
            >
                <Text style={styles.actionText}>Reply</Text>
            </TouchableOpacity>

            {/* Show reply count if has replies */}
            {hasReplies && onToggleReplies && (
                <TouchableOpacity
                    style={styles.actionButton}
                    onPress={onToggleReplies}
                    activeOpacity={0.7}
                >
                    <Text style={styles.repliesText}>
                        {isExpanded ? 'Hide replies' : `View ${repliesCount} ${repliesCount === 1 ? 'reply' : 'replies'}`}
                    </Text>
                </TouchableOpacity>
            )}
        </View>
    );
};

import { fs, spacing } from "@/constants/responsive";

// ...

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row' as const,
        alignItems: 'center' as const,
        marginTop: spacing.sm,
        gap: spacing.lg, // Increased gap between actions
        flexWrap: 'wrap' as const,
    },
    timeText: {
        fontSize: fs(12),
        color: '#8E8E93',
        fontWeight: '500' as const,
    },
    actionButton: {
        paddingVertical: 2,
        flexDirection: 'row',
        alignItems: 'center',
    },
    actionText: {
        fontSize: fs(12),
        fontWeight: '600' as const,
        color: '#8E8E93',
    },
    likedText: {
        color: '#D95D39',
    },
    repliesText: {
        fontSize: fs(12),
        fontWeight: '600' as const,
        color: '#8E8E93',
        marginTop: 4, // Add some space if it wraps
    },
    likesCountText: {
        fontSize: fs(12),
        color: '#8E8E93',
        fontWeight: '600' as const,
    },
});
