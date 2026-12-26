import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../theme/colors';
import { FONTS } from '../theme/typography';

export interface ToastPayload {
  id: number;
  text: string;
}

interface ToastBannerProps {
  toast: ToastPayload | null;
  onDismiss: (id: number) => void;
}

export const ToastBanner: React.FC<ToastBannerProps> = ({ toast, onDismiss }) => {
  const insets = useSafeAreaInsets();
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(-16)).current;

  useEffect(() => {
    if (!toast) return;

    opacity.stopAnimation();
    translateY.stopAnimation();
    opacity.setValue(0);
    translateY.setValue(-16);

    const enterAnim = Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: 0, duration: 180, useNativeDriver: true }),
    ]);
    enterAnim.start();

    let exitAnim: Animated.CompositeAnimation | null = null;
    const timer = setTimeout(() => {
      exitAnim = Animated.parallel([
        Animated.timing(opacity, { toValue: 0, duration: 220, useNativeDriver: true }),
        Animated.timing(translateY, { toValue: -12, duration: 220, useNativeDriver: true }),
      ]);
      exitAnim.start(({ finished }) => {
        if (finished) onDismiss(toast.id);
      });
    }, 2400);

    return () => {
      clearTimeout(timer);
      enterAnim.stop();
      exitAnim?.stop();
    };
  }, [toast, onDismiss, opacity, translateY]);

  if (!toast) return null;

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.container,
        {
          top: insets.top + 10,
          opacity,
          transform: [{ translateY }],
        },
      ]}
    >
      <Ionicons name="checkmark-circle" size={18} color={COLORS.ctaMid} />
      <Text style={styles.text} numberOfLines={2}>
        {toast.text}
      </Text>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 20,
    right: 20,
    zIndex: 999,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#3A1423',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(240, 215, 201, 0.34)',
    paddingHorizontal: 16,
    paddingVertical: 11,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 12,
  },
  text: {
    flex: 1,
    fontFamily: FONTS.sansMedium,
    fontSize: 13.5,
    color: COLORS.textPrimary,
  },
});
