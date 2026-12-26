import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { MainTab } from '../types/rouge';
import { COLORS } from '../theme/colors';
import { FONTS } from '../theme/typography';
import { useI18n } from '../i18n';

interface BottomPillNavProps {
  activeTab: MainTab;
  onSelectTab: (tab: MainTab) => void;
}

export const BottomPillNav: React.FC<BottomPillNavProps> = ({ activeTab, onSelectTab }) => {
  const insets = useSafeAreaInsets();
  const { t } = useI18n();

  const tabs: Array<{ key: MainTab; label: string }> = [
    { key: 'analyze', label: t('tab_analyze') },
    { key: 'bag', label: t('tab_bag') },
    { key: 'saved', label: t('tab_saved') },
  ];

  return (
    <View
      style={[
        styles.wrapper,
        {
          paddingBottom: Math.max(insets.bottom, 12),
        },
      ]}
      pointerEvents="box-none"
    >
      <View style={styles.dock}>
        {tabs.map((tab) => {
          const isActive = tab.key === activeTab;
          return (
            <Pressable
              key={tab.key}
              onPress={() => onSelectTab(tab.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              style={({ pressed }) => [
                styles.tabBtn,
                isActive && styles.tabBtnActive,
                pressed && !isActive && styles.pressed,
              ]}
            >
              <Text
                numberOfLines={2}
                adjustsFontSizeToFit
                minimumFontScale={0.78}
                style={[styles.tabLabel, isActive && styles.tabLabelActive]}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 20,
    paddingTop: 8,
    backgroundColor: 'transparent',
  },
  dock: {
    flexDirection: 'row',
    alignItems: 'stretch',
    backgroundColor: COLORS.navBg,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.navBorder,
    padding: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.45,
    shadowRadius: 18,
    elevation: 10,
  },
  tabBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    paddingVertical: 8,
  },
  tabBtnActive: {
    backgroundColor: COLORS.navActiveBg,
    borderWidth: 1,
    borderColor: COLORS.navActiveBorder,
  },
  tabLabel: {
    fontFamily: FONTS.sansMedium,
    fontSize: 13,
    lineHeight: 16,
    color: COLORS.navInactiveText,
    textAlign: 'center',
    includeFontPadding: false,
  },
  tabLabelActive: {
    fontFamily: FONTS.sansSemiBold,
    color: COLORS.navActiveText,
  },
  pressed: {
    opacity: 0.72,
  },
});
