import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS } from '../theme/colors';
import { FONTS } from '../theme/typography';

interface ConfirmSheetModalProps {
  visible: boolean;
  title: string;
  body: string;
  confirmLabel: string;
  cancelLabel: string;
  secondaryActionLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onSecondaryAction?: () => void;
  onCancel: () => void;
}

export const ConfirmSheetModal: React.FC<ConfirmSheetModalProps> = ({
  visible,
  title,
  body,
  confirmLabel,
  cancelLabel,
  secondaryActionLabel,
  destructive = false,
  onConfirm,
  onSecondaryAction,
  onCancel,
}) => {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable style={styles.backdrop} onPress={onCancel}>
        <Pressable style={styles.card} onPress={() => undefined}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.body}>{body}</Text>

          <View style={styles.actions}>
            {destructive ? (
              <Pressable
                onPress={onConfirm}
                style={({ pressed }) => [styles.dangerBtn, pressed && styles.pressed]}
                accessibilityRole="button"
              >
                <Text style={styles.dangerText}>{confirmLabel}</Text>
              </Pressable>
            ) : (
              <Pressable
                onPress={onConfirm}
                style={({ pressed }) => [styles.primaryWrap, pressed && styles.pressed]}
                accessibilityRole="button"
              >
                <LinearGradient
                  colors={[COLORS.ctaStart, COLORS.ctaMid, COLORS.ctaEnd]}
                  start={{ x: 0, y: 0.5 }}
                  end={{ x: 1, y: 0.5 }}
                  style={styles.primaryGrad}
                >
                  <Text style={styles.primaryText}>{confirmLabel}</Text>
                </LinearGradient>
              </Pressable>
            )}

            {secondaryActionLabel && onSecondaryAction ? (
              <Pressable
                onPress={onSecondaryAction}
                style={({ pressed }) => [styles.secondaryBtn, pressed && styles.pressed]}
                accessibilityRole="button"
              >
                <Text style={styles.secondaryText}>{secondaryActionLabel}</Text>
              </Pressable>
            ) : null}

            <Pressable
              onPress={onCancel}
              style={({ pressed }) => [styles.cancelBtn, pressed && styles.pressed]}
              accessibilityRole="button"
            >
              <Text style={styles.cancelText}>{cancelLabel}</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: COLORS.overlayBackdrop,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#2E101B',
    borderRadius: 26,
    borderWidth: 1,
    borderColor: 'rgba(229, 187, 173, 0.28)',
    padding: 24,
  },
  title: {
    fontFamily: FONTS.serifSemiBold,
    fontSize: 22,
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginBottom: 10,
  },
  body: {
    fontFamily: FONTS.sansRegular,
    fontSize: 14,
    lineHeight: 20,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: 22,
  },
  actions: {
    gap: 10,
  },
  primaryWrap: {
    borderRadius: 999,
    overflow: 'hidden',
  },
  primaryGrad: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  primaryText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14.5,
    color: COLORS.ctaText,
    textAlign: 'center',
  },
  dangerBtn: {
    minHeight: 48,
    borderRadius: 999,
    backgroundColor: COLORS.dangerBg,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  dangerText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14.5,
    color: COLORS.dangerText,
    textAlign: 'center',
  },
  secondaryBtn: {
    minHeight: 46,
    borderRadius: 999,
    backgroundColor: COLORS.secondaryBg,
    borderWidth: 1,
    borderColor: COLORS.secondaryBorder,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    paddingVertical: 11,
  },
  secondaryText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 14,
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  cancelBtn: {
    minHeight: 44,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  cancelText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.78,
  },
});
