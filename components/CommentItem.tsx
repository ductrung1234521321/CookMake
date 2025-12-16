import { formatCommentTime, getAvatarColor, getInitials } from '@/utils/format';
import { Feather } from '@expo/vector-icons';
import React, { memo, useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

// Define Comment interface locally if not available globally yet, 
// but ideally should import. For now I'll assume it's passed or I'll define a compatible interface.
// Based on recipe-detail.tsx usage:
interface CommentItemProps {
    comment: any; // Using any for now to avoid type errors if types file isn't ready, but should be Comment
    replies: any[];
    expandedSet: Set<string>;
    onReply: (commentId: string) => void;
    onToggleReplies: (commentId: string) => void;
}

interface ReplyItemProps {
    comment: any;
    allReplies: any[];
    expandedSet: Set<string>;
    onReply: (commentId: string) => void;
    onToggleReplies: (commentId: string) => void;
}

const ReplyItem = memo(({ comment, allReplies, expandedSet, onReply, onToggleReplies }: ReplyItemProps) => {
    // Find direct children of this reply
    const children = useMemo(() =>
        allReplies.filter(c => c.parentId === comment.id),
        [allReplies, comment.id]
    );

    const isExpanded = expandedSet.has(comment.id);

    return (
        <View style={styles.replyItem}>
            <View style={styles.replyContentWrapper}>
                <View
                    style={[
                        styles.commentAvatar,
                        styles.replyAvatar,
                        { backgroundColor: getAvatarColor(comment.userId) }
                    ]}
                >
                    <Text style={styles.commentAvatarText}>
                        {getInitials(comment.user?.fullName)}
                    </Text>
                </View>
                <View style={styles.commentContent}>
                    <View style={styles.commentHeader}>
                        <Text style={styles.commentUsername}>
                            {comment.user?.fullName || 'Anonymous'}
                        </Text>
                        <Text style={styles.commentTime}>
                            {formatCommentTime(comment.createdAt)}
                        </Text>
                    </View>
                    <Text style={styles.commentBody}>{comment.content}</Text>

                    <View style={styles.commentActions}>
                        {/* Reply to Reply Button */}
                        <TouchableOpacity
                            style={styles.replyButton}
                            onPress={() => onReply(comment.id)}
                        >
                            <Text style={styles.replyButtonText}>Reply</Text>
                        </TouchableOpacity>

                        {/* View Nested Replies Button */}
                        {children.length > 0 && (
                            <TouchableOpacity
                                style={styles.viewRepliesButton}
                                onPress={() => onToggleReplies(comment.id)}
                            >
                                <Feather
                                    name={isExpanded ? "chevron-up" : "chevron-down"}
                                    size={14}
                                    color="#666"
                                />
                                <Text style={styles.viewRepliesText}>
                                    {isExpanded
                                        ? 'Hide replies'
                                        : `View ${children.length} ${children.length === 1 ? 'reply' : 'replies'}`
                                    }
                                </Text>
                            </TouchableOpacity>
                        )}
                    </View>
                </View>
            </View>

            {/* Nested Replies */}
            {children.length > 0 && isExpanded && (
                <View style={[
                    styles.nestedRepliesContainer,
                    // Apply indentation only if depth is less than 4 (or whatever limit)
                    // Since we are nesting, we just add a fixed margin for the container
                    {
                        marginLeft: comment.depth < 3 ? 16 : 0,
                        borderLeftWidth: comment.depth < 3 ? 2 : 0,
                        paddingLeft: comment.depth < 3 ? 12 : 0,
                        borderColor: '#E0E0E0'
                    }
                ]}>
                    {children.map((child) => (
                        <ReplyItem
                            key={child.id}
                            comment={child}
                            allReplies={allReplies}
                            expandedSet={expandedSet}
                            onReply={onReply}
                            onToggleReplies={onToggleReplies}
                        />
                    ))}
                </View>
            )}
        </View>
    );
});

const CommentItem = memo(({ comment, replies, expandedSet, onReply, onToggleReplies }: CommentItemProps) => {
    // Direct children of the root comment
    const directChildren = useMemo(() =>
        replies.filter(c => c.parentId === comment.id),
        [replies, comment.id]
    );

    const isExpanded = expandedSet.has(comment.id);

    return (
        <View>
            {/* Parent Comment */}
            <View style={styles.commentItem}>
                <View
                    style={[
                        styles.commentAvatar,
                        { backgroundColor: getAvatarColor(comment.userId) }
                    ]}
                >
                    <Text style={styles.commentAvatarText}>
                        {getInitials(comment.user?.fullName)}
                    </Text>
                </View>
                <View style={styles.commentContent}>
                    <View style={styles.commentHeader}>
                        <Text style={styles.commentUsername}>
                            {comment.user?.fullName || 'Anonymous'}
                        </Text>
                        <Text style={styles.commentTime}>
                            {formatCommentTime(comment.createdAt)}
                        </Text>
                    </View>
                    <Text style={styles.commentBody}>{comment.content}</Text>

                    <View style={styles.commentActions}>
                        {/* Reply Button */}
                        <TouchableOpacity
                            style={styles.replyButton}
                            onPress={() => onReply(comment.id)}
                        >
                            <Text style={styles.replyButtonText}>Reply</Text>
                        </TouchableOpacity>

                        {/* View Replies Button */}
                        {directChildren.length > 0 && (
                            <TouchableOpacity
                                style={styles.viewRepliesButton}
                                onPress={() => onToggleReplies(comment.id)}
                            >
                                <Feather
                                    name={isExpanded ? "chevron-up" : "chevron-down"}
                                    size={14}
                                    color="#666"
                                />
                                <Text style={styles.viewRepliesText}>
                                    {isExpanded
                                        ? 'Hide replies'
                                        : `View ${directChildren.length} ${directChildren.length === 1 ? 'reply' : 'replies'}`
                                    }
                                </Text>
                            </TouchableOpacity>
                        )}
                    </View>
                </View>
            </View>

            {/* Direct Replies - Only show if expanded */}
            {directChildren.length > 0 && isExpanded && (
                <View style={styles.repliesContainer}>
                    {directChildren.map((reply) => (
                        <ReplyItem
                            key={reply.id}
                            comment={reply}
                            allReplies={replies}
                            expandedSet={expandedSet}
                            onReply={onReply}
                            onToggleReplies={onToggleReplies}
                        />
                    ))}
                </View>
            )}
        </View>
    );
});

const styles = StyleSheet.create({
    commentItem: {
        flexDirection: 'row',
        gap: 12,
        backgroundColor: '#FFFFFF',
        padding: 12,
        borderRadius: 12,
        shadowColor: '#000',
        shadowOpacity: 0.05,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 2 },
        elevation: 2,
    },
    commentAvatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
    },
    commentAvatarText: {
        fontSize: 14,
        fontWeight: '700',
        color: '#FFFFFF',
    },
    commentContent: {
        flex: 1,
    },
    commentHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 4,
    },
    commentUsername: {
        fontSize: 14,
        fontWeight: '700',
        color: '#2C3E50',
    },
    commentTime: {
        fontSize: 12,
        color: '#999',
    },
    commentBody: {
        fontSize: 14,
        lineHeight: 20,
        color: '#555',
    },
    commentActions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
        marginTop: 6,
    },
    replyButton: {
        marginTop: 6,
        paddingVertical: 2,
        alignSelf: 'flex-start',
    },
    replyButtonText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#666',
    },
    viewRepliesButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingVertical: 2,
    },
    viewRepliesText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#666',
    },
    repliesContainer: {
        marginLeft: 32,
        marginTop: 8,
        borderLeftWidth: 2,
        borderLeftColor: '#E0E0E0',
        paddingLeft: 12,
    },
    replyItem: {
        marginBottom: 12,
    },
    replyContentWrapper: {
        flexDirection: 'row',
        gap: 12,
    },
    replyAvatar: {
        width: 32,
        height: 32,
        borderRadius: 16,
    },
    nestedRepliesContainer: {
        marginTop: 8,
        // Indentation is now handled inline based on depth
    }
});

export default CommentItem;

