import { Fonts } from '@/constants/theme';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleProp, StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native';

import { fs, hp, iconSize, spacing } from "@/constants/responsive";

// ...

interface HeaderProps {
  title?: string;
  showBack?: boolean;
  onBack?: () => void;
  rightComponent?: React.ReactNode;
  containerStyle?: StyleProp<ViewStyle>;
}

const Header = ({ title, showBack, onBack, rightComponent, containerStyle }: HeaderProps) => {
  return (
    <View style={[styles.container, containerStyle]}>
      <View style={styles.headerRow}>
        {showBack ? (
          <View style={styles.leftContainer}>
            <TouchableOpacity onPress={onBack} style={styles.backButton}>
              <Ionicons name="arrow-back" size={iconSize.lg} color="#333" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>{title || 'CookMate'}</Text>
          </View>
        ) : (
          <Text style={styles.appName}>{title || 'CookMate'}</Text>
        )}

        {rightComponent ? (
          rightComponent
        ) : (
          <View style={styles.iconContainer}>
            <TouchableOpacity style={styles.iconButton}>
              <Ionicons name="search" size={iconSize.lg} color="#333" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.iconButton}>
              <Ionicons name="notifications-outline" size={iconSize.lg} color="#333" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.iconButton}>
              <Ionicons name="chatbubble-ellipses-outline" size={iconSize.lg} color="#333" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.iconButton}>
              <Ionicons name="menu" size={iconSize.lg} color="#333" />
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.lg,
    paddingTop: hp(5), // Approximate status bar height + padding
    paddingBottom: spacing.md,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  appName: {
    fontSize: fs(24),
    fontFamily: Fonts.serif,
    fontWeight: 'bold',
    color: 'black',
  },
  iconContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  iconButton: {
    padding: spacing.xs,
  },
  leftContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  backButton: {
    padding: spacing.xs,
    marginLeft: -spacing.xs,
  },
  headerTitle: {
    fontSize: fs(20),
    fontFamily: Fonts.serif,
    fontWeight: 'bold',
    color: '#333',
  },
});

export default Header;
