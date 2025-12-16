import { getAvatarColor, getInitials } from '@/utils/format';
import React, { memo, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CommentActions } from './CommentActions';
import { CommentBody } from './CommentBody';
import { CommentReplies } from './CommentReplies';

interface CommentItemProps {
    comment: any;
    allReplies: any[]; // Full list of comments to find children
    expandedSet: Set<string>;
    onReply: (commentId: string) => void;
    onToggleReplies: (commentId: string) => void;
    onLike: (commentId: string) => void;
}

export const CommentItem = memo(({
    comment,
    allReplies,
    expandedSet,
    onReply,
    onToggleReplies,
    onLike
}: CommentItemProps) => {

    // Check if this comment has any children (replies)
    const directReplies = useMemo(() =>
        allReplies.filter(c => c.parentId === comment.id),
        [allReplies, comment.id]
    );

    const hasChildren = directReplies.length > 0;
    const isExpanded = expandedSet.has(comment.id);

    // Use fixed percentage relative to parent container
    // The parent container already shrinks due to nesting indentation
    // So we don't need to reduce the percentage further
    const bubbleMaxWidth = '90%';

    return (
        <View style={[
            styles.container,
            comment.depth === 0 && { paddingHorizontal: spacing.lg }
        ]}>
            {/* Avatar */}
            <View style={[styles.avatar, { backgroundColor: getAvatarColor(comment.userId) }]}>
                <Text style={styles.avatarText}>
                    {getInitials(comment.user?.fullName)}
                </Text>
            </View>

            {/* Content Column */}
            <View style={styles.contentColumn}>
                {/* Bubble (Name + Body) - Dynamic width based on depth */}
                <View style={[styles.bubble, { maxWidth: bubbleMaxWidth }]}>
                    <CommentBody
                        content={comment.content}
                        username={comment.user?.fullName || 'Anonymous'}
                    />
                </View>

                {/* Actions (Like, Reply, Time) */}
                <CommentActions
                    createdAt={comment.createdAt}
                    likesCount={comment.likesCount}
                    likedByMe={comment.likedByMe}
                    onLike={() => onLike(comment.id)}
                    onReply={() => onReply(comment.id)}
                    hasReplies={hasChildren}
                    repliesCount={directReplies.length}
                    isExpanded={isExpanded}
                    onToggleReplies={() => onToggleReplies(comment.id)}
                />

                {/* Replies Thread */}
                {hasChildren && (
                    <CommentReplies
                        replies={allReplies}
                        parentId={comment.id}
                        expandedSet={expandedSet}
                        onReply={onReply}
                        onToggleReplies={onToggleReplies}
                        onLike={onLike}
                    />
                )}
            </View>
        </View>
    );
});

import { fs, spacing, wp } from "@/constants/responsive";

// ...

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row' as const,
        marginBottom: spacing.md, // Increased from sm for better vertical separation
        gap: spacing.sm, // Increased from xs for better horizontal separation
        overflow: 'visible' as const,
        width: '100%', // Ensure container takes full width
        marginTop: spacing.sm,
    },
    avatar: {
        width: wp(7), // Reduced from 36
        height: wp(7),
        borderRadius: wp(3.5),
        justifyContent: 'center' as const,
        alignItems: 'center' as const,
        marginTop: 0,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
        elevation: 2,
    },
    avatarText: {
        fontSize: fs(12), // Reduced font size
        fontWeight: '700' as const,
        color: '#FFFFFF',
        letterSpacing: 0.5,
    },
    contentColumn: {
        flex: 1,
        flexShrink: 1,
        minWidth: 0,
    },
    bubble: {
        // Removed bubble styling for modern look
        paddingHorizontal: 0,
        paddingVertical: 0,
        marginBottom: 0,
    },
});

// Default export for compatibility if needed, but named export is preferred
export default CommentItem;
