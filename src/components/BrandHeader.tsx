import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../theme/colors';
import { FONTS } from '../theme/typography';
import { useI18n } from '../i18n';

interface BrandHeaderProps {
  onPressSettings: () => void;
}

export const BrandHeader: React.FC<BrandHeaderProps> = ({ onPressSettings }) => {
  const { t, languageMeta } = useI18n();

  return (
    <View style={styles.row}>
      <Text style={styles.wordmark} accessibilityRole="header">
        ROUGE
      </Text>
      <View style={styles.actions}>
        <Pressable
          onPress={onPressSettings}
          accessibilityRole="button"
          accessibilityLabel={t('a11y_settings')}
          style={({ pressed }) => [styles.settingsBtn, pressed && styles.pressed]}
          hitSlop={8}
        >
          <Text style={styles.flagHint}>{languageMeta.flag}</Text>
          <Ionicons name="settings-outline" size={18} color={COLORS.brandText} />
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 22,
    paddingTop: 10,
    paddingBottom: 8,
  },
  wordmark: {
    fontFamily: FONTS.serifRegular,
    fontSize: 19,
    letterSpacing: 11,
    color: COLORS.brandText,
    includeFontPadding: false,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  settingsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 36,
    paddingHorizontal: 11,
    borderRadius: 18,
    backgroundColor: COLORS.iconCircleBg,
    borderWidth: 1,
    borderColor: COLORS.iconCircleBorder,
  },
  flagHint: {
    fontSize: 13,
  },
  pressed: {
    opacity: 0.72,
    transform: [{ scale: 0.96 }],
  },
});
