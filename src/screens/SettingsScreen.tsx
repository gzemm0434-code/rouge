import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type {
  LookAnalysisResult,
  UndertoneAnalysisResult,
} from '../types/rouge';
import { COLORS } from '../theme/colors';
import { FONTS } from '../theme/typography';
import { translateFor, useI18n } from '../i18n';
import pkg from '../../package.json';
import { useRouge } from '../context/RougeContext';
import {
  buildSampleLookAnalysis,
  buildSampleUndertoneAnalysis,
} from '../utils/colorAnalysis';
import { LanguagePickerModal } from '../components/LanguagePickerModal';
import { ConfirmSheetModal } from '../components/ConfirmSheetModal';

interface SettingsScreenProps {
  onBack: () => void;
  onPreviewLook: (result: LookAnalysisResult) => void;
  onPreviewPalette: (result: UndertoneAnalysisResult) => void;
  onShowToast: (msg: string) => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  onBack,
  onPreviewLook,
  onPreviewPalette,
  onShowToast,
}) => {
  const { t, languageMeta, setLanguage } = useI18n();
  const {
    bagItems,
    savedEntries,
    preferences,
    updatePreferences,
    clearBag,
    clearSaved,
    triggerHaptic,
  } = useRouge();
  const insets = useSafeAreaInsets();
  const [langModalVisible, setLangModalVisible] = useState(false);
  const [confirmKind, setConfirmKind] = useState<'bag' | 'saved' | null>(null);

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable
          onPress={onBack}
          style={styles.backBtn}
          accessibilityLabel={t('a11y_back')}
        >
          <Ionicons name="chevron-back" size={22} color={COLORS.textPrimary} />
        </Pressable>
        <Text style={styles.headerTitle}>{t('settings_title')}</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 24) + 12 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Language Section */}
        <Text style={styles.sectionLabel}>{t('settings_language_section')}</Text>
        <Pressable
          onPress={() => {
            triggerHaptic('light');
            setLangModalVisible(true);
          }}
          style={({ pressed }) => [styles.cardRow, pressed && styles.pressed]}
          accessibilityRole="button"
        >
          <View style={styles.iconCircle}>
            <Ionicons name="globe-outline" size={20} color={COLORS.brandText} />
          </View>
          <View style={styles.rowBody}>
            <Text style={styles.rowTitle}>{t('settings_language_label')}</Text>
            <Text style={styles.rowSub}>
              {languageMeta.flag}  {languageMeta.nativeName} · {languageMeta.regionLabel}
            </Text>
          </View>
          <Ionicons
            name="chevron-forward"
            size={18}
            color={COLORS.textSecondary}
          />
        </Pressable>

        {/* Preferences Section */}
        <Text style={styles.sectionLabel}>{t('settings_prefs_section')}</Text>
        <View style={styles.groupCard}>
          <View style={styles.switchRow}>
            <View style={styles.rowBody}>
              <Text style={styles.rowTitle}>{t('settings_haptics_label')}</Text>
              <Text style={styles.rowSub}>{t('settings_haptics_sub')}</Text>
            </View>
            <Switch
              value={preferences.hapticsEnabled}
              onValueChange={(val) => updatePreferences({ hapticsEnabled: val })}
              trackColor={{ false: '#3E1C28', true: COLORS.ctaEnd }}
              ios_backgroundColor="#3E1C28"
              thumbColor="#FAF2EE"
            />
          </View>
          <View style={styles.rowDivider} />
          <View style={styles.switchRow}>
            <View style={styles.rowBody}>
              <Text style={styles.rowTitle}>
                {t('settings_automatch_label')}
              </Text>
              <Text style={styles.rowSub}>{t('settings_automatch_sub')}</Text>
            </View>
            <Switch
              value={preferences.autoBagMatch}
              onValueChange={(val) => {
                triggerHaptic('light');
                updatePreferences({ autoBagMatch: val });
              }}
              trackColor={{ false: '#3E1C28', true: COLORS.ctaEnd }}
              ios_backgroundColor="#3E1C28"
              thumbColor="#FAF2EE"
            />
          </View>
        </View>

        {/* Quick Preview Section */}
        <Text style={styles.sectionLabel}>{t('settings_preview_section')}</Text>
        <View style={styles.groupCard}>
          <Pressable
            onPress={() => {
              triggerHaptic('light');
              onPreviewLook(buildSampleLookAnalysis());
            }}
            style={({ pressed }) => [styles.innerRow, pressed && styles.pressed]}
          >
            <View style={styles.iconCircle}>
              <Ionicons
                name="sparkles-outline"
                size={19}
                color={COLORS.brandText}
              />
            </View>
            <View style={styles.rowBody}>
              <Text style={styles.rowTitle}>{t('settings_preview_look')}</Text>
              <Text style={styles.rowSub}>
                {t('settings_preview_look_sub')}
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={COLORS.textSecondary}
            />
          </Pressable>
          <View style={styles.rowDivider} />
          <Pressable
            onPress={() => {
              triggerHaptic('light');
              onPreviewPalette(buildSampleUndertoneAnalysis());
            }}
            style={({ pressed }) => [styles.innerRow, pressed && styles.pressed]}
          >
            <View style={styles.iconCircle}>
              <Ionicons name="sunny-outline" size={19} color={COLORS.brandText} />
            </View>
            <View style={styles.rowBody}>
              <Text style={styles.rowTitle}>
                {t('settings_preview_palette')}
              </Text>
              <Text style={styles.rowSub}>
                {t('settings_preview_palette_sub')}
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={COLORS.textSecondary}
            />
          </Pressable>
        </View>

        {/* Data Management */}
        <Text style={styles.sectionLabel}>{t('settings_data_section')}</Text>
        <View style={styles.groupCard}>
          <Pressable
            onPress={() => {
              if (bagItems.length === 0) return;
              triggerHaptic('warning');
              setConfirmKind('bag');
            }}
            disabled={bagItems.length === 0}
            style={({ pressed }) => [
              styles.innerRow,
              bagItems.length === 0 && styles.disabledRow,
              pressed && styles.pressed,
            ]}
          >
            <View style={[styles.iconCircle, styles.dangerIconCircle]}>
              <Ionicons
                name="trash-outline"
                size={18}
                color={COLORS.dangerText}
              />
            </View>
            <View style={styles.rowBody}>
              <Text style={[styles.rowTitle, styles.dangerTitle]}>
                {t('settings_clear_bag')}
              </Text>
              <Text style={styles.rowSub}>
                {t('settings_clear_bag_sub', { count: bagItems.length })}
              </Text>
            </View>
          </Pressable>
          <View style={styles.rowDivider} />
          <Pressable
            onPress={() => {
              if (savedEntries.length === 0) return;
              triggerHaptic('warning');
              setConfirmKind('saved');
            }}
            disabled={savedEntries.length === 0}
            style={({ pressed }) => [
              styles.innerRow,
              savedEntries.length === 0 && styles.disabledRow,
              pressed && styles.pressed,
            ]}
          >
            <View style={[styles.iconCircle, styles.dangerIconCircle]}>
              <Ionicons
                name="bookmark-outline"
                size={18}
                color={COLORS.dangerText}
              />
            </View>
            <View style={styles.rowBody}>
              <Text style={[styles.rowTitle, styles.dangerTitle]}>
                {t('settings_clear_saved')}
              </Text>
              <Text style={styles.rowSub}>
                {t('settings_clear_saved_sub', { count: savedEntries.length })}
              </Text>
            </View>
          </Pressable>
        </View>

        {/* About & Privacy */}
        <Text style={styles.sectionLabel}>{t('settings_about_section')}</Text>
        <View style={styles.aboutCard}>
          <Text style={styles.aboutBrand}>R  O  U  G  E</Text>
          <Text style={styles.aboutPrivacy}>{t('settings_privacy_note')}</Text>
          <View style={styles.versionRow}>
            <Text style={styles.versionLabel}>
              {t('settings_version_label')}
            </Text>
            <Text style={styles.versionValue}>{pkg.version}</Text>
          </View>
        </View>
      </ScrollView>

      <LanguagePickerModal
        visible={langModalVisible}
        onClose={() => setLangModalVisible(false)}
        onSelect={async (code, meta) => {
          await setLanguage(code);
          triggerHaptic('success');
          onShowToast(
            translateFor(code, 'settings_language_changed_toast', {
              lang: `${meta.flag} ${meta.nativeName}`,
            })
          );
        }}
      />

      <ConfirmSheetModal
        visible={confirmKind !== null}
        title={
          confirmKind === 'bag'
            ? t('settings_clear_bag_confirm_title')
            : t('settings_clear_saved_confirm_title')
        }
        body={
          confirmKind === 'bag'
            ? t('settings_clear_bag_confirm_body')
            : t('settings_clear_saved_confirm_body')
        }
        confirmLabel={t('common_clear')}
        cancelLabel={t('common_cancel')}
        destructive
        onConfirm={() => {
          if (confirmKind === 'bag') clearBag();
          if (confirmKind === 'saved') clearSaved();
          triggerHaptic('warning');
          setConfirmKind(null);
          onShowToast(t('settings_cleared_toast'));
        }}
        onCancel={() => setConfirmKind(null)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.iconCircleBg,
    borderWidth: 1,
    borderColor: COLORS.iconCircleBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: FONTS.serifSemiBold,
    fontSize: 22,
    color: COLORS.textPrimary,
  },
  headerSpacer: {
    width: 40,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 6,
  },
  sectionLabel: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 11,
    letterSpacing: 1.4,
    color: COLORS.textSecondary,
    marginTop: 18,
    marginBottom: 10,
    marginLeft: 4,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: COLORS.cardBg,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    paddingHorizontal: 16,
    paddingVertical: 15,
  },
  groupCard: {
    backgroundColor: COLORS.cardBg,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    overflow: 'hidden',
  },
  innerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 16,
    paddingVertical: 15,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  rowDivider: {
    height: 1,
    backgroundColor: COLORS.divider,
    marginHorizontal: 16,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.iconCircleBg,
    borderWidth: 1,
    borderColor: COLORS.iconCircleBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dangerIconCircle: {
    backgroundColor: COLORS.dangerBg,
    borderColor: COLORS.dangerBorder,
  },
  rowBody: {
    flex: 1,
  },
  rowTitle: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14.5,
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  dangerTitle: {
    color: COLORS.dangerText,
  },
  rowSub: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    lineHeight: 17,
    color: COLORS.textSecondary,
  },
  disabledRow: {
    opacity: 0.45,
  },
  aboutCard: {
    backgroundColor: COLORS.cardBg,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    padding: 20,
    alignItems: 'center',
  },
  aboutBrand: {
    fontFamily: FONTS.serifRegular,
    fontSize: 18,
    letterSpacing: 6,
    color: COLORS.brandText,
    marginBottom: 10,
  },
  aboutPrivacy: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    lineHeight: 19,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: 10,
  },
  aboutDisclaimer: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11.5,
    lineHeight: 17,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginBottom: 14,
  },
  versionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  versionLabel: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    color: COLORS.textMuted,
  },
  versionValue: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.brandText,
  },
  pressed: {
    opacity: 0.78,
  },
});
