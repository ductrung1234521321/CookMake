import { Tabs } from 'expo-router';
import React from 'react';

import { HapticTab } from '@/components/haptic-tab';
import { MEDIA_URL } from '@/constants/api';
import { borderRadius, spacing } from '@/constants/responsive';
import { useAuthContext } from '@/context/AuthContext';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import { Image, Platform, StyleSheet, View } from 'react-native';

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const { user } = useAuthContext();

  return (
    <Tabs
      initialRouteName="home"
      screenOptions={{
        tabBarActiveTintColor: '#007AFF',
        tabBarInactiveTintColor: isDark ? '#8E8E93' : '#999',
        headerShown: false,
        tabBarButton: HapticTab,
        tabBarStyle: {
          height: Platform.OS === 'ios' ? 88 : 68, // Standard height
          paddingBottom: Platform.OS === 'ios' ? 28 : 12,
          paddingTop: 12,
          backgroundColor: isDark ? '#1C1C1E' : '#FFFFFF',
          borderTopWidth: 1,
          borderTopColor: isDark ? '#2C2C2E' : '#F0F0F0',
          elevation: 0,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -1 },
          shadowOpacity: isDark ? 0.1 : 0.02,
          shadowRadius: 2,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          marginTop: 2,
          letterSpacing: 0.3,
        },
        tabBarIconStyle: {
          marginTop: spacing.xs,
          marginBottom: 0,
        },
      }}>

      <Tabs.Screen
        name="home"
        options={{
          title: 'Home',
          tabBarIcon: ({ color, focused }) => (
            <View style={[styles.iconContainer, focused && styles.iconContainerActive]}>
              <Ionicons
                name={focused ? "home" : "home-outline"}
                size={focused ? 18 : 16}
                color={focused ? '#007AFF' : color}
              />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="upload"
        options={{
          title: 'Upload',

          tabBarIcon: ({ color, focused }) => (
            <View style={[
              styles.uploadIconContainer,
              focused && styles.uploadIconContainerActive
            ]}>
              <Ionicons
                name={focused ? "add-circle" : "add-circle-outline"}
                size={focused ? 28 : 24}
                color={focused ? '#FFFFFF' : color}
              />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          title: 'Profile',
          tabBarIcon: ({ focused }) => {
            // Support both new avatar object and legacy avatarUrl/avatarId
            const avatarUrl = user?.avatar?.url
              ? (user.avatar.url.startsWith('http') ? user.avatar.url : `${MEDIA_URL}/${user.avatar.url}`)
              : user?.avatarUrl
                ? (user.avatarUrl.startsWith('http') ? user.avatarUrl : `${MEDIA_URL}/${user.avatarUrl}`)
                : user?.avatarId
                  ? `${MEDIA_URL}/${user.avatarId}`
                  : null;

            return (
              <View style={[
                styles.avatarContainer,
                focused && styles.avatarContainerActive
              ]}>
                {avatarUrl ? (
                  <Image
                    source={{ uri: avatarUrl }}
                    style={styles.avatar}
                    resizeMode="cover"
                  />
                ) : (
                  <View style={styles.avatarPlaceholder}>
                    <Ionicons
                      name="person"
                      size={12}
                      color={focused ? '#007AFF' : '#8E8E93'}
                    />
                  </View>
                )}
              </View>
            );
          },
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  iconContainer: {
    width: 32, // Reduced to 32
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: borderRadius.md,
  },
  iconContainerActive: {
    backgroundColor: 'rgba(0, 122, 255, 0.1)',
  },
  uploadIconContainer: {
    width: 40, // Reduced to 40
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: borderRadius.full,
    backgroundColor: 'transparent',
  },
  uploadIconContainerActive: {
    backgroundColor: '#007AFF',
    shadowColor: '#007AFF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 8,
  },
  avatarContainer: {
    width: 28,
    height: 28,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 999, // Explicit value to ensure circular shape
    overflow: 'hidden',
  },
  avatarContainerActive: {
    borderWidth: 2,
    borderColor: '#007AFF',
  },
  avatar: {
    width: '100%',
    height: '100%',
  },
  avatarPlaceholder: {
    width: '100%',
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#E5E5EA',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
