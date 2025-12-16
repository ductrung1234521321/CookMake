import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

interface CommentBodyProps {
    content: string;
    username?: string;
}

export const CommentBody = ({ content, username }: CommentBodyProps) => {
    const [isExpanded, setIsExpanded] = useState(false);
    const [isTruncated, setIsTruncated] = useState(false);

    // Simple truncation logic based on character count for now, 
    // ideally should use onTextLayout but that requires more complex state management
    const MAX_LENGTH = 150;
    const shouldTruncate = content.length > MAX_LENGTH;

    const displayContent = !isExpanded && shouldTruncate
        ? content.slice(0, MAX_LENGTH) + '...'
        : content;

    return (
        <View style={styles.container}>
            <Text style={styles.text}>
                {username && (
                    <Text style={styles.username}>
                        {username}{' '}
                    </Text>
                )}
                {displayContent}
            </Text>
            {shouldTruncate && (
                <TouchableOpacity onPress={() => setIsExpanded(!isExpanded)}>
                    <Text style={styles.seeMore}>
                        {isExpanded ? 'See less' : 'See more'}
                    </Text>
                </TouchableOpacity>
            )}
        </View>
    );
};

import { fs } from "@/constants/responsive";

// ...

const styles = StyleSheet.create({
    container: {
        marginTop: 2,
    },
    text: {
        fontSize: fs(14), // Slightly smaller for better density
        lineHeight: fs(20),
        color: '#2C2C2C',
        letterSpacing: 0.1,
    },
    username: {
        fontWeight: '700',
        color: '#050505',
    },
    seeMore: {
        fontSize: fs(13),
        color: '#8E8E93', // More subtle see more
        fontWeight: '500' as const,
        marginTop: 2,
    },
});
