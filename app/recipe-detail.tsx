import { CommentComposer } from '@/components/comments/CommentComposer';
import { CommentItem } from '@/components/comments/CommentItem';
import { useWebSocket } from '@/hooks/useWebSocket';
import { addComment, fetchComments, fetchRecipeById, likeComment, likeRecipe, unlikeComment, unlikeRecipe } from '@/services/recipes';
import { Comment } from '@/types';
import { fixImageUrl, formatDuration } from '@/utils/format';
import { Feather } from '@expo/vector-icons';
import { ResizeMode, Video } from 'expo-av';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Dimensions,
    FlatList,
    Image,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const { width, height } = Dimensions.get('window');


type Ingredient = {
    ingredientId: number;
    qtyText: string;
    ingredient: {
        name: string;
    };
};

type StepMedia = {
    media: {
        url: string;
        type?: 'IMAGE' | 'VIDEO';
    };
};

type Step = {
    id: string;
    stepNo: number;
    title: string;
    body: string;
    durationSec?: number;
    primaryMedia?: {
        url: string;
        type?: 'IMAGE' | 'VIDEO';
    };
    stepMedias?: StepMedia[];
};

type RecipeDetail = {
    id: string;
    title: string;
    description: string;
    coverMedia?: {
        url: string;
        type?: 'IMAGE' | 'VIDEO';
    };
    ingredients: Ingredient[];
    steps: Step[];
    likesCount: number;
    commentsCount: number;
    created_at: string;
    likedByMe?: boolean;
    author: {
        id: string;
        fullName: string;
        nickName: string;
        avatar?: {
            url: string;
        };
    };
};





const RecipeCover = React.memo(({ coverMedia, title }: { coverMedia?: RecipeDetail['coverMedia'], title: string }) => {
    const coverImageUrl = fixImageUrl(coverMedia?.url);

    if (!coverImageUrl) {
        return (
            <View style={styles.titleContainer}>
                <Text style={styles.recipeTitleNoImage}>{title}</Text>
            </View>
        );
    }

    return (
        <View style={styles.coverImageContainer}>
            {coverMedia?.type === 'VIDEO' ? (
                <Video
                    source={{ uri: coverImageUrl }}
                    style={styles.coverImage}
                    resizeMode={ResizeMode.COVER}
                    isLooping
                    shouldPlay
                    isMuted
                />
            ) : (
                <Image source={{ uri: coverImageUrl }} style={styles.coverImage} resizeMode="cover" />
            )}
            <LinearGradient
                colors={['transparent', 'rgba(0,0,0,0.9)']}
                style={styles.coverGradient}
                locations={[0.3, 1]}
            >
                <Text style={styles.recipeTitle}>{title}</Text>
            </LinearGradient>
        </View>
    );
}, (prevProps, nextProps) => {
    return prevProps.coverMedia?.url === nextProps.coverMedia?.url &&
        prevProps.coverMedia?.type === nextProps.coverMedia?.type &&
        prevProps.title === nextProps.title;
});
export default function RecipeDetailScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const router = useRouter();
    const { joinRoom, leaveRoom, on, off } = useWebSocket();
    const flatListRef = React.useRef<FlatList>(null);

    const [recipe, setRecipe] = useState<RecipeDetail | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [expandedDescription, setExpandedDescription] = useState(false);
    const [comments, setComments] = useState<Comment[]>([]);
    const [loadingComments, setLoadingComments] = useState(false);
    const [commentText, setCommentText] = useState('');
    const [isSubmittingComment, setIsSubmittingComment] = useState(false);
    const [isLiking, setIsLiking] = useState(false);
    const [replyingToId, setReplyingToId] = useState<string | null>(null);
    const [replyText, setReplyText] = useState('');
    const [expandedComments, setExpandedComments] = useState<Set<string>>(new Set());

    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);

    // WebSocket integration
    useEffect(() => {
        if (id) {
            joinRoom(id);

            const handleNewComment = (payload: any) => {
                console.log('[WebSocket] New comment received:', payload);

                if (payload && payload.comment) {
                    const newComment = payload.comment;

                    // Update comments - ensure no duplicates
                    setComments(prev => {
                        // Fast early check - if this exact comment ID already exists, skip update
                        const alreadyExists = prev.some(c => c.id === newComment.id);
                        if (alreadyExists) {
                            console.log('[WebSocket] Comment already exists, skipping:', newComment.id);
                            return prev; // Return same reference to prevent re-render
                        }

                        // Check for temp comments to replace
                        const tempIndex = prev.findIndex(c =>
                            c.content === newComment.content &&
                            c.userId === newComment.userId &&
                            c.id?.startsWith('temp-')
                        );

                        if (tempIndex !== -1) {
                            // Replace temp with real
                            const updated = [...prev];
                            updated[tempIndex] = newComment;
                            console.log('[WebSocket] Replaced temp comment with real:', newComment.id);
                            return updated;
                        }

                        // New comment - add it
                        console.log('[WebSocket] Adding new comment:', newComment.id);
                        return [...prev, newComment];
                    });

                    // Update the recipe comment count if provided
                    if (payload.commentsCount !== undefined) {
                        setRecipe(prev => prev ? ({
                            ...prev,
                            commentsCount: payload.commentsCount
                        }) : null);
                    }

                    // Auto-expand parent if this is a reply
                    if (newComment.parentId || newComment.rootId) {
                        const parentToExpand = newComment.rootId || newComment.parentId;
                        setExpandedComments(prev => new Set(prev).add(parentToExpand));
                    }
                }
            };

            on('new_comment', handleNewComment);

            return () => {
                leaveRoom(id);
                off('new_comment', handleNewComment);
            };
        }
    }, [id, joinRoom, leaveRoom, on, off]);

    const loadRecipe = useCallback(async () => {
        if (!id) return;

        setLoading(true);
        setError(null);

        try {
            const data = await fetchRecipeById(id);
            setRecipe(data);
        } catch (err) {
            console.error('Failed to load recipe:', err);
            setError('Failed to load recipe. Please try again.');
        } finally {
            setLoading(false);
        }
    }, [id]);

    const loadComments = useCallback(async (pageNum = 1, shouldRefresh = false) => {
        if (!id) return;

        if (pageNum === 1) {
            setLoadingComments(true);
        } else {
            setLoadingMore(true);
        }

        try {
            const response = await fetchComments(id, { page: pageNum, limit: 10 });

            // Deduplicate received comments immediately
            const commentsData = Array.from(new Map(response.map((c) => [c.id, c])).values());

            if (shouldRefresh || pageNum === 1) {
                setComments(commentsData);
            } else {
                setComments(prev => {
                    // Filter out duplicates just in case
                    const existingIds = new Set(prev.map(c => c.id));
                    const newComments = commentsData.filter((c: Comment) => !existingIds.has(c.id));
                    return [...prev, ...newComments];
                });
            }

            // Assuming API returns empty array or less than limit when no more data
            if (commentsData.length < 10) {
                setHasMore(false);
            } else {
                setHasMore(true);
            }

            setPage(pageNum);

        } catch (err) {
            console.error('Failed to load comments:', err);
        } finally {
            setLoadingComments(false);
            setLoadingMore(false);
        }
    }, [id]);

    useEffect(() => {
        loadRecipe();
        loadComments(1, true);
    }, [loadRecipe, loadComments]);

    const handleLoadMore = () => {
        if (!loadingMore && hasMore && !loadingComments) {
            loadComments(page + 1);
        }
    };

    const handleLikeToggle = async () => {
        if (!recipe || isLiking) return;

        setIsLiking(true);
        const wasLiked = recipe.likedByMe;

        // Optimistic update
        setRecipe({
            ...recipe,
            likedByMe: !wasLiked,
            likesCount: wasLiked ? recipe.likesCount - 1 : recipe.likesCount + 1,
        });

        try {
            const response = wasLiked
                ? await unlikeRecipe(recipe.id)
                : await likeRecipe(recipe.id);

            // Update with actual values from server
            setRecipe({
                ...recipe,
                likedByMe: response.liked,
                likesCount: response.likesCount,
            });
        } catch (err) {
            console.error('Failed to toggle like:', err);
            // Revert on error
            setRecipe({
                ...recipe,
                likedByMe: wasLiked,
                likesCount: recipe.likesCount,
            });
        } finally {
            setIsLiking(false);
        }
    };

    const handleAddComment = async (parentId?: string, content?: string) => {
        if (!recipe) return;
        const textToSubmit = content || (parentId ? replyText : commentText);
        if (!textToSubmit.trim() || isSubmittingComment) return;

        setIsSubmittingComment(true);
        const tempComment: Comment = {
            id: `temp-${Date.now()}`,
            content: textToSubmit.trim(),
            userId: 'temp-user',
            recipeId: recipe.id,
            parentId: parentId || null,
            rootId: parentId || null, // Simplified for optimistic update
            depth: parentId ? 1 : 0,
            path: `temp-${Date.now()}`,
            createdAt: new Date().toISOString(),
            user: {
                id: 'temp-user',
                fullName: 'You',
                nickName: 'You',
                avatar: null,
            },
        };

        // Optimistic update
        setComments([tempComment, ...comments]);
        const originalText = textToSubmit;

        // We don't need to clear state if content is passed (handled by Composer)
        if (!content) {
            if (parentId) {
                setReplyText('');
                setReplyingToId(null);
            } else {
                setCommentText('');
            }
        } else {
            // If content passed, we might still want to clear replyingToId if it was a reply
            if (parentId) {
                setReplyingToId(null);
            }
        }

        // Auto expand parent replies
        if (parentId) {
            setExpandedComments(prev => new Set(prev).add(parentId));
        }

        // Update comment count optimistically
        setRecipe(prev => prev ? ({
            ...prev,
            commentsCount: (prev.commentsCount || 0) + 1
        }) : null);

        try {
            const response = await addComment(recipe.id, {
                content: originalText,
                parentId: parentId
            });

            // Replace temp comment with actual comment from server
            setComments(prev => prev.map(c => c.id === tempComment.id ? response.comment : c));

            // Ensure the new comment is visible/expanded if it's a reply
            if (response.comment.rootId) {
                setExpandedComments(prev => new Set(prev).add(response.comment.rootId));
            }

        } catch (err) {
            console.error('Failed to add comment:', err);
            // Revert optimistic update
            setComments(prev => prev.filter(c => c.id !== tempComment.id));
            if (!content) {
                if (parentId) {
                    setReplyText(originalText);
                } else {
                    setCommentText(originalText);
                }
            }
            // Revert count
            setRecipe(prev => prev ? ({
                ...prev,
                commentsCount: (prev.commentsCount || 0) - 1
            }) : null);
        } finally {
            setIsSubmittingComment(false);
        }
    };

    // Memoized root comments for FlatList
    const rootComments = useMemo(() => {
        if (!Array.isArray(comments)) return [];

        // Ensure uniqueness of comments source
        const uniqueComments = Array.from(new Map(comments.map(c => [c.id, c])).values());

        const roots = uniqueComments.filter((c) => !c.parentId);

        // If there's an expanded comment, only show that comment or its root parent
        if (expandedComments.size > 0) {
            const expandedId = Array.from(expandedComments)[0];

            // Find the expanded comment
            const expandedComment = comments.find(c => c.id === expandedId);
            if (!expandedComment) return roots;

            // If it's a root comment, show it
            if (!expandedComment.parentId) {
                return [expandedComment];
            }

            // If it's a nested comment, find its root parent
            let current = expandedComment;
            while (current.parentId) {
                const parent = comments.find(c => c.id === current.parentId);
                if (!parent) break;
                current = parent;
            }

            // Show the root parent
            return [current];
        }

        return roots;
    }, [comments, expandedComments]);

    const handleReply = useCallback((commentId: string) => {
        setReplyingToId(commentId);
        setReplyText('');
    }, []);

    const handleToggleReplies = useCallback((commentId: string) => {
        setExpandedComments(prev => {
            // If this comment is already expanded, collapse all
            if (prev.has(commentId)) {
                return new Set();
            } else {
                // Find the comment and all its parents
                const comment = comments.find(c => c.id === commentId);
                if (!comment) return new Set([commentId]);

                const parentsToExpand = new Set<string>();
                parentsToExpand.add(commentId);

                // Traverse up to find all parents
                let current = comment;
                while (current.parentId) {
                    parentsToExpand.add(current.parentId);
                    const parent = comments.find(c => c.id === current.parentId);
                    if (!parent) break;
                    current = parent;
                }

                return parentsToExpand;
            }
        });
    }, [comments]);

    const handleCommentLike = useCallback(async (commentId: string) => {
        const commentIndex = comments.findIndex(c => c.id === commentId);
        if (commentIndex === -1) return;

        const comment = comments[commentIndex];
        const wasLiked = comment.likedByMe;
        const newLikesCount = wasLiked ? (comment.likesCount || 0) - 1 : (comment.likesCount || 0) + 1;

        // Optimistic update
        const updatedComments = [...comments];
        updatedComments[commentIndex] = {
            ...comment,
            likedByMe: !wasLiked,
            likesCount: newLikesCount
        };
        setComments(updatedComments);

        try {
            if (wasLiked) {
                await unlikeComment(commentId);
            } else {
                await likeComment(commentId);
            }
        } catch (error) {
            console.error('Failed to toggle comment like:', error);
            // Revert
            const revertedComments = [...comments];
            revertedComments[commentIndex] = comment;
            setComments(revertedComments);
        }
    }, [comments]);

    const scrollToComments = useCallback(() => {
        // Scroll to a large offset to ensure we reach comments section
        // This works even when there are no comments
        if (flatListRef.current) {
            setTimeout(() => {
                // Use scrollToOffset instead of scrollToEnd for more reliable scrolling
                flatListRef.current?.scrollToOffset({
                    offset: 10000, // Large offset to scroll past all content
                    animated: true
                });
            }, 100);
        }
    }, []);

    const renderCommentItem = useCallback(({ item: comment }: { item: Comment }) => {
        return (
            <CommentItem
                comment={comment}
                allReplies={comments} // Pass full list, component handles filtering children
                expandedSet={expandedComments}
                onReply={handleReply}
                onToggleReplies={handleToggleReplies}
                onLike={handleCommentLike}
            />
        );
    }, [comments, expandedComments, handleReply, handleToggleReplies]);

    const headerElement = useMemo(() => {
        if (!recipe) return null;
        const totalDuration = recipe.steps.reduce((acc, step) => acc + (step.durationSec || 0), 0);

        return (
            <>
                <RecipeCover coverMedia={recipe.coverMedia} title={recipe.title} />

                {/* Author Info - Only show if author has a name */}
                {recipe.author?.fullName || recipe.author?.nickName ? (
                    <TouchableOpacity
                        style={styles.authorContainer}
                        onPress={() => recipe.author?.id && router.push(`/user-profile?userId=${recipe.author.id}`)}
                        activeOpacity={0.7}
                    >
                        <Image
                            source={{ uri: fixImageUrl(recipe.author?.avatar?.url) || 'https://via.placeholder.com/150' }}
                            style={styles.authorAvatar}
                        />
                        <Text style={styles.authorName}>
                            {recipe.author.fullName || recipe.author.nickName}
                        </Text>
                    </TouchableOpacity>
                ) : null}

                {/* Stats Row */}
                <View style={styles.statsRow}>
                    <View style={styles.statItem}>
                        <Feather name="clock" size={18} color="#D95D39" />
                        <Text style={styles.statText}>{formatDuration(totalDuration)}</Text>
                    </View>

                    {/* Interactive Like Button */}
                    <TouchableOpacity
                        style={styles.statItem}
                        onPress={handleLikeToggle}
                        disabled={isLiking}
                        activeOpacity={0.7}
                    >
                        <Feather
                            name="heart"
                            size={18}
                            color={recipe.likedByMe ? "#FF6B6B" : "#333"}
                            fill={recipe.likedByMe ? "#FF6B6B" : "none"}
                        />
                        <Text style={[styles.statText, recipe.likedByMe && styles.statTextLiked]}>
                            {recipe.likesCount}
                        </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.statItem, styles.commentButton]}
                        onPress={scrollToComments}
                        activeOpacity={0.7}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    >
                        <Feather name="message-circle" size={18} color="#4ECDC4" />
                        <Text style={styles.statText}>{recipe.commentsCount || 0}</Text>
                    </TouchableOpacity>
                </View>

                {/* Description */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Description</Text>
                    <TouchableOpacity
                        activeOpacity={0.7}
                        onPress={() => setExpandedDescription(!expandedDescription)}
                    >
                        <Text
                            style={styles.description}
                            numberOfLines={expandedDescription ? undefined : 3}
                            ellipsizeMode="tail"
                        >
                            {recipe.description}
                        </Text>
                        {recipe.description && recipe.description.length > 100 && (
                            <Text style={styles.readMoreText}>
                                {expandedDescription ? 'Show less' : 'Read more'}
                            </Text>
                        )}
                    </TouchableOpacity>
                </View>

                {/* Ingredients */}
                {recipe.ingredients && recipe.ingredients.length > 0 && (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>
                            Ingredients ({recipe.ingredients.length})
                        </Text>
                        <View style={styles.ingredientsList}>
                            {recipe.ingredients.map((item, index) => (
                                <View key={item.ingredientId || `ingredient-${index}`} style={styles.ingredientItem}>
                                    <View style={styles.ingredientBullet} />
                                    <Text style={styles.ingredientText}>
                                        <Text style={styles.ingredientQty}>{item.qtyText}</Text>
                                        {' '}
                                        <Text style={styles.ingredientName}>{item.ingredient.name}</Text>
                                    </Text>
                                </View>
                            ))}
                        </View>
                    </View>
                )}

                {/* Cooking Steps */}
                {recipe.steps && recipe.steps.length > 0 && (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>
                            Cooking Steps ({recipe.steps.length})
                        </Text>
                        {recipe.steps.map((step) => (
                            <View key={step.id} style={styles.stepItem}>
                                {/* Step Number Badge */}
                                <View style={styles.stepNumber}>
                                    <Text style={styles.stepNumberText}>{step.stepNo}</Text>
                                </View>

                                {/* Step Content */}
                                <View style={styles.stepContent}>
                                    {/* Title and Duration */}
                                    <Text style={styles.stepTitle}>{step.title}</Text>
                                    {step.durationSec && step.durationSec > 0 && (
                                        <View style={styles.stepDuration}>
                                            <Feather name="clock" size={12} color="#999" />
                                            <Text style={styles.stepDurationText}>
                                                {formatDuration(step.durationSec)}
                                            </Text>
                                        </View>
                                    )}

                                    {/* Step Images (Horizontal Scroll) */}
                                    {step.stepMedias && step.stepMedias.length > 0 && (
                                        <ScrollView
                                            horizontal
                                            showsHorizontalScrollIndicator={false}
                                            style={styles.stepImagesContainer}
                                            contentContainerStyle={styles.stepImagesContent}
                                        >
                                            {step.stepMedias.map((media, index) => (
                                                media.media.type === 'VIDEO' ? (
                                                    <Video
                                                        key={index}
                                                        source={{ uri: fixImageUrl(media.media.url) }}
                                                        style={styles.stepImage}
                                                        resizeMode={ResizeMode.COVER}
                                                        useNativeControls
                                                        isLooping
                                                    />
                                                ) : (
                                                    <Image
                                                        key={index}
                                                        source={{ uri: fixImageUrl(media.media.url) }}
                                                        style={styles.stepImage}
                                                        resizeMode="cover"
                                                    />
                                                )
                                            ))}
                                        </ScrollView>
                                    )}

                                    {/* Step Description */}
                                    <Text style={styles.stepDescription}>{step.body}</Text>
                                </View>
                            </View>
                        ))}
                    </View>
                )}

                {/* Comments Section Header */}
                <View style={styles.commentsSectionHeader}>
                    {expandedComments.size > 0 ? (
                        <View style={styles.commentsHeaderWithBack}>
                            <TouchableOpacity
                                onPress={() => setExpandedComments(new Set())}
                                style={styles.backButton}
                            >
                                <Feather name="arrow-left" size={20} color="#333" />
                                <Text style={styles.backButtonText}>All Comments</Text>
                            </TouchableOpacity>
                        </View>
                    ) : (
                        <Text style={styles.sectionTitle}>Comments ({recipe.commentsCount || 0})</Text>
                    )}
                </View>
            </>
        );
    }, [recipe, isLiking, expandedDescription, expandedComments, handleLikeToggle, scrollToComments]);

    if (loading) {
        return (
            <SafeAreaView style={styles.container}>
                <ActivityIndicator size="large" color="#000" />
            </SafeAreaView>
        );
    }

    if (error || !recipe) {
        return (
            <SafeAreaView style={styles.container}>
                <Text style={styles.errorText}>{error || 'Recipe not found'}</Text>
                <TouchableOpacity style={styles.retryButton} onPress={loadRecipe}>
                    <Text style={styles.retryButtonText}>Retry</Text>
                </TouchableOpacity>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            {/* Floating Back Button */}
            <TouchableOpacity
                style={styles.backButtonFloating}
                onPress={() => router.back()}
                activeOpacity={0.7}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
                <Feather name="arrow-left" size={24} color="#FFF" />
            </TouchableOpacity>

            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                style={{ flex: 1 }}
                keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
            >
                <FlatList
                    ref={flatListRef}
                    data={rootComments}
                    renderItem={renderCommentItem}
                    keyExtractor={(item: Comment) => item.id}
                    ListHeaderComponent={headerElement}
                    ListFooterComponent={
                        loadingMore ? (
                            <View style={{ padding: 20 }}>
                                <ActivityIndicator size="small" color="#666" />
                            </View>
                        ) : (
                            <View style={{ height: 20 }} />
                        )
                    }
                    onEndReached={handleLoadMore}
                    onEndReachedThreshold={0.5}
                    contentContainerStyle={{ paddingBottom: 100 }}
                    showsVerticalScrollIndicator={false}
                />

                {/* Comment Input Area */}
                <View style={styles.commentInputContainer}>
                    {replyingToId && (
                        <View style={styles.replyingToHeader}>
                            <Text style={styles.replyingToText}>
                                Replying to {
                                    comments.find(c => c.id === replyingToId)?.user?.fullName || 'user'
                                }
                            </Text>
                            <TouchableOpacity onPress={() => {
                                setReplyingToId(null);
                            }}>
                                <Feather name="x" size={16} color="#666" />
                            </TouchableOpacity>
                        </View>
                    )}
                    <CommentComposer
                        placeholder={replyingToId ? "Write a reply..." : "Add a comment..."}
                        onSubmit={async (text) => {
                            await handleAddComment(replyingToId || undefined, text);
                        }}
                        isSubmitting={isSubmittingComment}
                        autoFocus={!!replyingToId}
                        onCancel={replyingToId ? () => setReplyingToId(null) : undefined}
                    />
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}



import { borderRadius, fs, hp, spacing, wp } from "@/constants/responsive";

// ...

const styles = StyleSheet.create({
    // Recipe Title and Stats
    titleContainer: {
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.md,
    },
    recipeTitleNoImage: {
        fontSize: fs(24),
        fontWeight: 'bold' as const,
        color: '#333',
        marginBottom: spacing.sm,
    },
    statsRow: {
        flexDirection: 'row' as const,
        justifyContent: 'space-around' as const,
        paddingVertical: spacing.md,
    },
    statText: {
        fontSize: fs(14),
        color: '#666',
    },
    statTextLiked: {
        color: '#D95D39',
    },
    backButtonFloating: {
        position: 'absolute',
        top: Platform.OS === 'ios' ? hp(6) : hp(2),
        left: spacing.lg,
        zIndex: 100,
        width: wp(11),
        height: wp(11),
        borderRadius: wp(5.5),
        backgroundColor: 'rgba(0,0,0,0.45)',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.35,
        shadowRadius: 12,
        elevation: 8,
        borderWidth: 1.5,
        borderColor: 'rgba(255,255,255,0.25)',
    },
    readMoreText: {
        color: '#D95D39',
        fontWeight: '600' as const,
        marginTop: spacing.sm,
    },
    ingredientsList: {
        paddingHorizontal: spacing.lg,
    },
    ingredientBullet: {
        width: wp(2),
        height: wp(2),
        borderRadius: wp(1),
        backgroundColor: '#D95D39',
        marginRight: spacing.sm,
    },
    ingredientQty: {
        fontWeight: 'bold' as const,
        marginRight: spacing.xs,
    },
    ingredientName: {
        flex: 1,
    },
    errorText: {
        fontSize: fs(16),
        color: '#666',
        marginBottom: spacing.md,
    },
    retryButton: {
        padding: spacing.sm,
        backgroundColor: '#D95D39',
        borderRadius: borderRadius.sm,
    },
    retryButtonText: {
        color: '#fff',
        fontWeight: 'bold' as const,
    },

    container: {
        flex: 1,
        backgroundColor: '#fff',
    },
    header: {
        position: 'absolute' as const,
        top: 0,
        left: 0,
        right: 0,
        zIndex: 100,
        flexDirection: 'row' as const,
        justifyContent: 'space-between' as const,
        alignItems: 'center' as const,
        paddingHorizontal: spacing.md,
        paddingTop: hp(5), // Approximate status bar height + padding
        height: hp(11),
    },
    headerButton: {
        width: wp(10),
        height: wp(10),
        borderRadius: wp(5),
        backgroundColor: 'rgba(255,255,255,0.9)',
        justifyContent: 'center' as const,
        alignItems: 'center' as const,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    coverImageContainer: {
        height: hp(40), // 40% of screen height
        width: '100%' as const,
        position: 'relative' as const,
    },
    coverImage: {
        width: '100%' as const,
        height: '100%' as const,
    },
    coverGradient: {
        position: 'absolute' as const,
        bottom: 0,
        left: 0,
        right: 0,
        height: hp(20),
        justifyContent: 'flex-end' as const,
        padding: spacing.lg,
    },
    recipeTitle: {
        fontSize: fs(28),
        fontWeight: 'bold' as const,
        color: '#fff',
        marginBottom: spacing.sm,
    },
    authorContainer: {
        flexDirection: 'row' as const,
        alignItems: 'center' as const,
        paddingHorizontal: spacing.lg,
        paddingBottom: spacing.sm,
    },
    authorAvatar: {
        width: wp(8),
        height: wp(8),
        borderRadius: wp(4),
        marginRight: spacing.sm,
        backgroundColor: '#f0f0f0',
    },
    authorName: {
        fontSize: fs(14),
        fontWeight: '600' as const,
        color: '#333',
    },
    contentContainer: {
        flex: 1,
        backgroundColor: '#fff',
        borderTopLeftRadius: borderRadius.xl,
        borderTopRightRadius: borderRadius.xl,
        marginTop: -spacing.xl,
        paddingTop: spacing.xl,
    },
    statsContainer: {
        flexDirection: 'row' as const,
        justifyContent: 'space-around' as const,
        paddingVertical: spacing.md,
        borderBottomWidth: 1,
        borderBottomColor: '#f0f0f0',
        marginHorizontal: spacing.lg,
    },
    statItem: {
        alignItems: 'center' as const,
        flexDirection: 'row' as const,
        gap: spacing.xs,
    },
    commentButton: {
        paddingVertical: spacing.xs,
        paddingHorizontal: spacing.sm,
    },
    statValue: {
        fontSize: fs(17),
        fontWeight: 'bold' as const,
        color: '#050505',
        marginTop: spacing.xs,
        letterSpacing: 0.1,
    },
    statLabel: {
        fontSize: fs(12),
        color: '#8E8E93',
        fontWeight: '500' as const,
    },
    section: {
        padding: spacing.lg,
        borderBottomWidth: 1,
        borderBottomColor: '#E8EAED',
    },
    sectionTitle: {
        fontSize: fs(19),
        fontWeight: 'bold' as const,
        color: '#050505',
        marginBottom: spacing.md,
        letterSpacing: 0.2,
    },
    description: {
        fontSize: fs(15),
        lineHeight: fs(23),
        color: '#2C2C2C',
        letterSpacing: 0.15,
    },
    readMore: {
        color: '#D95D39',
        fontWeight: '600' as const,
        marginTop: spacing.sm,
    },
    ingredientItem: {
        flexDirection: 'row' as const,
        alignItems: 'center' as const,
        marginBottom: spacing.sm,
        backgroundColor: '#F8F9FA',
        padding: spacing.md,
        borderRadius: borderRadius.md,
        borderWidth: 1,
        borderColor: '#E8EAED',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.03,
        shadowRadius: 2,
        elevation: 1,
    },
    ingredientDot: {
        width: wp(2),
        height: wp(2),
        borderRadius: wp(1),
        backgroundColor: '#D95D39',
        marginRight: spacing.md,
    },
    ingredientText: {
        fontSize: fs(15),
        color: '#2C2C2C',
        flex: 1,
        letterSpacing: 0.15,
    },
    stepItem: {
        flexDirection: 'row' as const,
        marginBottom: spacing.lg,
        alignItems: 'flex-start' as const,
    },
    stepNumber: {
        width: wp(8),
        height: wp(8),
        borderRadius: wp(4),
        backgroundColor: '#D95D39',
        justifyContent: 'center' as const,
        alignItems: 'center' as const,
        marginRight: spacing.md,
        marginTop: spacing.xs,
    },
    stepNumberText: {
        color: '#fff',
        fontWeight: 'bold' as const,
        fontSize: fs(15),
    },
    stepContent: {
        flex: 1,
    },
    stepTitle: {
        fontSize: fs(16),
        fontWeight: 'bold' as const,
        color: '#050505',
        marginBottom: spacing.xs,
        letterSpacing: 0.2,
    },
    stepDuration: {
        flexDirection: 'row' as const,
        alignItems: 'center' as const,
        marginBottom: spacing.md,
    },
    stepDurationText: {
        fontSize: fs(12),
        color: '#8E8E93',
        marginLeft: spacing.xs,
        fontWeight: '500' as const,
    },
    stepImagesContainer: {
        marginTop: spacing.sm,
        marginBottom: spacing.sm,
    },
    stepImagesContent: {
        gap: spacing.sm,
        paddingRight: spacing.md, // Add padding at the end
    },
    stepImage: {
        width: wp(70), // Show partial next image to encourage scrolling
        height: hp(25),
        borderRadius: borderRadius.md,
        backgroundColor: '#f0f0f0',
    },
    stepDescription: {
        fontSize: fs(15),
        lineHeight: fs(23),
        color: '#2C2C2C',
        letterSpacing: 0.15,
    },
    stepMediaScroll: {
        marginTop: spacing.sm,
    },
    commentsSectionHeader: {
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.lg,
        paddingBottom: spacing.sm,
        borderBottomWidth: 1,
        borderBottomColor: '#f0f0f0',
    },
    commentsHeaderWithBack: {
        flexDirection: 'row' as const,
        alignItems: 'center' as const,
    },
    backButton: {
        flexDirection: 'row' as const,
        alignItems: 'center' as const,
        padding: spacing.sm,
    },
    backButtonText: {
        fontSize: fs(16),
        fontWeight: '600' as const,
        color: '#333',
        marginLeft: spacing.sm,
    },
    commentInputContainer: {
        borderTopWidth: 1,
        borderTopColor: '#f0f0f0',
        padding: spacing.md,
        backgroundColor: '#fff',
    },
    replyingToHeader: {
        flexDirection: 'row' as const,
        justifyContent: 'space-between' as const,
        alignItems: 'center' as const,
        paddingBottom: spacing.sm,
        marginBottom: spacing.sm,
        borderBottomWidth: 1,
        borderBottomColor: '#f0f0f0',
    },
    replyingToText: {
        fontSize: fs(12),
        color: '#666',
    },
    inputWrapper: {
        flexDirection: 'row' as const,
        alignItems: 'flex-end' as const,
        backgroundColor: '#f5f5f5',
        borderRadius: borderRadius.lg,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
    },
    commentInput: {
        flex: 1,
        maxHeight: hp(12),
        fontSize: fs(15),
        color: '#333',
        marginRight: spacing.sm,
    },
    sendButton: {
        width: wp(8),
        height: wp(8),
        borderRadius: wp(4),
        backgroundColor: '#D95D39',
        justifyContent: 'center' as const,
        alignItems: 'center' as const,
    },
    sendButtonDisabled: {
        backgroundColor: '#ccc',
    },
});
