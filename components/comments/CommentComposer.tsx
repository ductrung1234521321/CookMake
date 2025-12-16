import { Feather } from '@expo/vector-icons';
import React, { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

interface CommentComposerProps {
    placeholder?: string;
    initialValue?: string;
    onSubmit: (text: string) => Promise<void>;
    isSubmitting?: boolean;
    autoFocus?: boolean;
    onCancel?: () => void;
}

export const CommentComposer = ({
    placeholder = "Write a comment...",
    initialValue = "",
    onSubmit,
    isSubmitting = false,
    autoFocus = false,
    onCancel
}: CommentComposerProps) => {
    const [text, setText] = useState(initialValue);
    const [height, setHeight] = useState(40);

    const handleSubmit = async () => {
        if (!text.trim()) return;
        await onSubmit(text);
        setText("");
        setHeight(40);
    };

    return (
        <View style={styles.container}>
            <View style={styles.inputWrapper}>
                <TextInput
                    style={[styles.input, { height: Math.max(40, height) }]}
                    placeholder={placeholder}
                    value={text}
                    onChangeText={setText}
                    multiline
                    onContentSizeChange={(e) =>
                        setHeight(Math.min(100, e.nativeEvent.contentSize.height))
                    }
                    autoFocus={autoFocus}
                    editable={!isSubmitting}
                />
                <TouchableOpacity
                    style={[styles.sendButton, !text.trim() && styles.sendButtonDisabled]}
                    onPress={handleSubmit}
                    disabled={!text.trim() || isSubmitting}
                >
                    {isSubmitting ? (
                        <ActivityIndicator size="small" color="#D95D39" />
                    ) : (
                        <Feather name="send" size={20} color={text.trim() ? "#D95D39" : "#CCC"} />
                    )}
                </TouchableOpacity>
            </View>
            {onCancel && (
                <TouchableOpacity onPress={onCancel} style={styles.cancelButton}>
                    <Text style={styles.cancelText}>Cancel</Text>
                </TouchableOpacity>
            )}
        </View>
    );
};

import { borderRadius, fs, spacing } from "@/constants/responsive";

// ...

const styles = StyleSheet.create({
    container: {
        flexDirection: 'column' as const,
        gap: spacing.sm,
    },
    inputWrapper: {
        flexDirection: 'row' as const,
        alignItems: 'flex-end' as const,
        backgroundColor: '#F8F9FA',
        borderRadius: borderRadius.lg,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        gap: spacing.sm,
        borderWidth: 1,
        borderColor: '#E8EAED',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.03,
        shadowRadius: 2,
        elevation: 1,
    },
    input: {
        flex: 1,
        fontSize: fs(15),
        maxHeight: 100,
        paddingTop: 6,
        paddingBottom: 6,
        color: '#2C2C2C',
        letterSpacing: 0.15,
    },
    sendButton: {
        paddingBottom: 6,
    },
    sendButtonDisabled: {
        opacity: 0.4,
    },
    cancelButton: {
        alignSelf: 'flex-end' as const,
        paddingHorizontal: spacing.sm,
        paddingVertical: spacing.xs,
    },
    cancelText: {
        fontSize: fs(13),
        color: '#8E8E93',
        fontWeight: '600' as const,
    },
});
