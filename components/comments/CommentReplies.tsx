import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { CommentItem } from './CommentItem';
// We will import CommentItem recursively.
// To avoid circular dependency issues in some bundlers, we might need to pass the component as a prop or use require.
// But in React Native/Metro it usually handles it fine. 
// Let's assume CommentItem is the default export from index or we import it directly.
// Wait, I haven't created CommentItem yet. I'll define the interface for now or import it after.

// We will import CommentItem recursively.
// Since CommentItem is not yet created, I will use a placeholder or assume it will be there.
// Better yet, I will define CommentReplies and export it, and CommentItem will import it.
// Inside CommentReplies, I will lazy import CommentItem or use a passed render prop if needed.
// But standard import usually works.

// Let's define the props first.
interface CommentRepliesProps {
    replies: any[]; // List of all replies (flat list of descendants)
    parentId: string; // The ID of the comment these replies belong to
    expandedSet: Set<string>;
    onReply: (commentId: string) => void;
    onToggleReplies: (commentId: string) => void;
    onLike: (commentId: string) => void;
}

// We need to import CommentItem to render children. 
// I'll use a deferred import or just import it. 
// Since I am creating files sequentially, CommentItem doesn't exist yet.
// I will create CommentReplies without the import first, then update it, OR
// I will create CommentItem first? No, CommentItem needs CommentReplies.
// It's a classic recursive component. 
// I will create a separate file `RecursiveCommentItem.tsx` or just handle it in `CommentItem.tsx` 
// and `CommentReplies` will just be the container logic.
// Actually, `CommentReplies` is responsible for the "View more replies" logic.

// Let's try to implement `CommentReplies` assuming `CommentItem` will be available.
// I will use `require` inside the component to avoid top-level circular dependency if needed, 
// but let's try standard import.


export const CommentReplies = ({
    replies,
    parentId,
    expandedSet,
    onReply,
    onToggleReplies,
    onLike
}: CommentRepliesProps) => {
    // Deduplicate replies by ID first (in case state has duplicates during update)
    const uniqueReplies = React.useMemo(() => {
        const seen = new Map();
        replies.forEach(r => seen.set(r.id, r));
        return Array.from(seen.values());
    }, [replies]);

    // Filter direct children of this parent
    const directChildren = uniqueReplies.filter(c => c.parentId === parentId);

    // State for local pagination (lazy render)
    // Facebook loads a few, then "View more".
    // Since we have all replies in `replies` (passed from root), we just slice them.
    const [visibleCount, setVisibleCount] = useState(3); // Show 3 initially? Or 0?
    // User request: "Collapse / Expand replies (lazy load)"
    // Usually hidden by default.

    const isExpanded = expandedSet.has(parentId);

    if (!isExpanded || directChildren.length === 0) return null;

    const visibleChildren = directChildren.slice(0, visibleCount);
    const hasMore = visibleChildren.length < directChildren.length;
    const remaining = directChildren.length - visibleChildren.length;

    const handleViewMore = () => {
        setVisibleCount(prev => prev + 5); // Load 5 more
    };

    return (
        <View style={styles.container}>
            {visibleChildren.map((child, index) => {
                const isLast = index === visibleChildren.length - 1 && !hasMore;
                return (
                    <View key={child.id} style={styles.childWrapper}>
                        <View style={styles.treeNode}>
                            {/* Vertical line: Full height usually, but stops at curve for last item? 
                                Actually, if it's the last item, the vertical line should only go from top to the curve.
                            */}
                            <View style={[
                                styles.verticalLine,
                                isLast ? styles.verticalLineLast : {}
                            ]} />
                            {/* Curve */}
                            <View style={styles.curve} />
                        </View>

                        <View style={styles.childContent}>
                            <CommentItem
                                comment={child}
                                allReplies={replies}
                                expandedSet={expandedSet}
                                onReply={onReply}
                                onToggleReplies={onToggleReplies}
                                onLike={onLike}
                            />
                        </View>
                    </View>
                );
            })}

            {hasMore && (
                <View style={styles.childWrapper}>
                    <View style={styles.treeNode}>
                        <View style={[styles.verticalLine, styles.verticalLineLast]} />
                        <View style={styles.curve} />
                    </View>
                    <TouchableOpacity onPress={handleViewMore} style={styles.viewMoreButton}>
                        <Text style={styles.viewMoreText}>
                            View {remaining} more {remaining === 1 ? 'reply' : 'replies'}
                        </Text>
                    </TouchableOpacity>
                </View>
            )}
        </View>
    );
};

import { fs, spacing, wp } from "@/constants/responsive";

// ...

const styles = StyleSheet.create({
    container: {
        marginTop: spacing.sm,
    },
    childWrapper: {
        flexDirection: 'row' as const,
        marginBottom: spacing.xs,
    },
    childContent: {
        flex: 1,
    },
    treeNode: {
        width: wp(4), // Reduced indentation
        position: 'relative' as const,
    },
    verticalLine: {
        position: 'absolute' as const,
        top: 0,
        bottom: 0,
        left: -(spacing.xs + wp(3.5)), // Align with center of parent avatar
        width: 2,
        backgroundColor: '#DADCE0',
        zIndex: 1,
    },
    verticalLineLast: {
        bottom: '50%',
    },
    curve: {
        position: 'absolute' as const,
        top: 0,
        left: -(spacing.xs + wp(3.5)),
        width: (spacing.xs + wp(3.5)) + wp(4), // Reach into the treeNode
        height: 22,
        borderBottomLeftRadius: 20,
        borderBottomWidth: 2,
        borderLeftWidth: 2,
        borderColor: '#DADCE0',
        zIndex: 2,
    },
    viewMoreButton: {
        paddingVertical: spacing.sm,
        justifyContent: 'center' as const,
    },
    viewMoreText: {
        fontSize: fs(13),
        fontWeight: '600' as const,
        color: '#D95D39',
        letterSpacing: 0.2,
    },
});

