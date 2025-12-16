import { Fonts } from '@/constants/theme';
import AntDesign from '@expo/vector-icons/AntDesign';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Toast from 'react-native-toast-message';

import { borderRadius, fs, hp, iconSize, spacing, wp } from "@/constants/responsive";

// ...

const toastConfig = {
  success: ({ text1, text2 }: any) => (
    <View style={[styles.toastContainer, styles.successContainer]}>
      <View style={styles.iconContainer}>
        <View style={[styles.iconCircle, styles.successIconCircle]}>
          <AntDesign name="check-circle" size={iconSize.lg} color="#10B981" />
        </View>
      </View>
      <View style={styles.textContainer}>
        <Text style={[styles.text1, styles.successText1]}>{text1}</Text>
        {text2 && <Text style={[styles.text2, styles.successText2]}>{text2}</Text>}
      </View>
    </View>
  ),
  error: ({ text1, text2 }: any) => (
    <View style={[styles.toastContainer, styles.errorContainer]}>
      <View style={styles.iconContainer}>
        <View style={[styles.iconCircle, styles.errorIconCircle]}>
          <AntDesign name="close-circle" size={iconSize.lg} color="#EF4444" />
        </View>
      </View>
      <View style={styles.textContainer}>
        <Text style={[styles.text1, styles.errorText1]}>{text1}</Text>
        {text2 && <Text style={[styles.text2, styles.errorText2]}>{text2}</Text>}
      </View>
    </View>
  ),
  info: ({ text1, text2 }: any) => (
    <View style={[styles.toastContainer, styles.infoContainer]}>
      <View style={styles.iconContainer}>
        <View style={[styles.iconCircle, styles.infoIconCircle]}>
          <AntDesign name="info-circle" size={iconSize.lg} color="#3B82F6" />
        </View>
      </View>
      <View style={styles.textContainer}>
        <Text style={[styles.text1, styles.infoText1]}>{text1}</Text>
        {text2 && <Text style={[styles.text2, styles.infoText2]}>{text2}</Text>}
      </View>
    </View>
  ),
};

const ToastProvider = () => {
  return (
    <Toast
      config={toastConfig}
      topOffset={hp(7.5)}
      visibilityTime={3000}
      autoHide={true}
    />
  );
};

export const useToast = () => {
  const showToast = (type: 'success' | 'error' | 'info', text1: string, text2?: string) => {
    Toast.show({
      type,
      text1,
      text2,
    });
  };

  return { showToast };
};

const styles = StyleSheet.create({
  toastContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: hp(9),
    width: wp(90),
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    marginHorizontal: spacing.lg,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  successContainer: {
    backgroundColor: '#FFFFFF',
    borderLeftWidth: wp(1),
    borderLeftColor: '#10B981',
  },
  errorContainer: {
    backgroundColor: '#FFFFFF',
    borderLeftWidth: wp(1),
    borderLeftColor: '#EF4444',
  },
  infoContainer: {
    backgroundColor: '#FFFFFF',
    borderLeftWidth: wp(1),
    borderLeftColor: '#3B82F6',
  },
  iconContainer: {
    marginRight: spacing.md,
  },
  iconCircle: {
    width: wp(10),
    height: wp(10),
    borderRadius: wp(5),
    justifyContent: 'center',
    alignItems: 'center',
  },
  successIconCircle: {
    backgroundColor: '#D1FAE5',
  },
  errorIconCircle: {
    backgroundColor: '#FEE2E2',
  },
  infoIconCircle: {
    backgroundColor: '#DBEAFE',
  },
  textContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  text1: {
    fontSize: fs(16),
    fontWeight: '600',
    marginBottom: spacing.xs,
    fontFamily: Fonts.serif,
  },
  text2: {
    fontSize: fs(14),
    fontFamily: Fonts.sans,
    lineHeight: fs(20),
  },
  successText1: {
    color: '#065F46',
  },
  successText2: {
    color: '#047857',
  },
  errorText1: {
    color: '#991B1B',
  },
  errorText2: {
    color: '#DC2626',
  },
  infoText1: {
    color: '#1E40AF',
  },
  infoText2: {
    color: '#2563EB',
  },
});

export default ToastProvider;
