import React, { useEffect, useMemo, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { LookAnalysisResult, LookStep } from '../types/rouge';
import { COLORS } from '../theme/colors';
import { FONTS } from '../theme/typography';
import { useI18n } from '../i18n';
import { useRouge } from '../context/RougeContext';
import { matchLookStepWithBag } from '../utils/bagMatcher';
import {
  formatAlternativeLabel,
  selectAlternativesForLook,
  type ProductAlternative,
} from '../data/productAlternatives';
import { GradientButton } from '../components/GradientButton';

type StepFilter = 'all' | 'missing' | 'owned';

interface LookResultScreenProps {
  result: LookAnalysisResult;
  onBack: () => void;
  onAnalyzeAnother: () => void;
  onShowToast: (msg: string) => void;
}

export const LookResultScreen: React.FC<LookResultScreenProps> = ({
  result,
  onBack,
  onAnalyzeAnother,
  onShowToast,
}) => {
  const { t } = useI18n();
  const {
    bagItems,
    preferences,
    addBagItems,
    isEntrySaved,
    toggleSaveEntry,
    triggerHaptic,
  } = useRouge();
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState<StepFilter>('all');
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [result.id]);

  const saved = isEntrySaved(result.id);

  const enrichedSteps = useMemo(() => {
    const alternativePairs = selectAlternativesForLook(result);
    return result.steps.map((step, idx) => ({
      step,
      match: preferences.autoBagMatch
        ? matchLookStepWithBag(step, bagItems)
        : null,
      alternatives: alternativePairs[idx],
    }));
  }, [result, bagItems, preferences.autoBagMatch]);

  const ownedCount = enrichedSteps.filter((s) => s.match !== null).length;
  const missingCount = enrichedSteps.length - ownedCount;

  const visibleSteps = useMemo(() => {
    if (filter === 'missing') return enrichedSteps.filter((s) => s.match === null);
    if (filter === 'owned') return enrichedSteps.filter((s) => s.match !== null);
    return enrichedSteps;
  }, [enrichedSteps, filter]);

  const handleToggleSave = () => {
    const nowSaved = toggleSaveEntry(result);
    triggerHaptic(nowSaved ? 'success' : 'light');
    onShowToast(nowSaved ? t('saved_saved_toast') : t('saved_removed_toast'));
  };

  const handleAddAlternativeToBag = (step: LookStep, alt: ProductAlternative) => {
    const name = formatAlternativeLabel(alt);
    const added = addBagItems([
      {
        id: `bag_${Date.now()}_${step.id}_${Math.random().toString(36).slice(2, 5)}`,
        name,
        category: step.category,
        finish: step.finish,
        colorHex: step.colorHex,
        createdAt: new Date().toISOString(),
      },
    ]);
    if (added.length > 0) {
      triggerHaptic('success');
      onShowToast(t('bag_added_one_toast', { name: added[0].name }));
    } else {
      triggerHaptic('warning');
      onShowToast(t('bag_duplicate_toast'));
    }
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable
          onPress={onBack}
          style={styles.circleBtn}
          accessibilityLabel={t('a11y_back')}
        >
          <Ionicons name="chevron-back" size={22} color={COLORS.textPrimary} />
        </Pressable>
        <Text
          style={styles.headerTitle}
          numberOfLines={2}
          adjustsFontSizeToFit
          minimumFontScale={0.82}
        >
          {t('look_result_title')}
        </Text>
        <Pressable
          onPress={handleToggleSave}
          style={[styles.circleBtn, saved && styles.circleBtnActive]}
          accessibilityLabel={t('a11y_bookmark')}
        >
          <Ionicons
            name={saved ? 'bookmark' : 'bookmark-outline'}
            size={20}
            color={saved ? COLORS.ctaStart : COLORS.textPrimary}
          />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 22) + 18 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Card */}
        <View style={styles.heroCard}>
          <View style={styles.heroTop}>
            {result.imageUri && !imgError ? (
              <Image
                source={{ uri: result.imageUri }}
                style={styles.heroPhoto}
                onError={() => setImgError(true)}
              />
            ) : (
              <View
                style={[
                  styles.heroPlaceholder,
                  { backgroundColor: result.paletteHexes[0] ?? COLORS.archTop },
                ]}
              >
                <Ionicons name="sparkles" size={28} color={COLORS.ctaStart} />
              </View>
            )}
            <View style={styles.heroMeta}>
              {result.isSample ? (
                <View style={styles.sampleBadge}>
                  <Text style={styles.sampleText}>{t('look_sample_badge')}</Text>
                </View>
              ) : null}
              <Text style={styles.styleTitle}>
                {t(`look_style_${result.lookStyleKey}`)}
              </Text>
              <Text style={styles.metaLine}>
                {t('look_overall_finish')}:{' '}
                <Text style={styles.metaValue}>
                  {t(`finish_${result.overallFinish}`)}
                </Text>
              </Text>
              <Text style={styles.metaLine}>
                {t('look_undertone_hint')}:{' '}
                <Text style={styles.metaValue}>
                  {t(`undertone_${result.undertoneHint}`)}
                </Text>
              </Text>
            </View>
          </View>

          {/* Extracted Swatches */}
          <Text style={styles.cardSectionLabel}>
            {t('look_extracted_palette')}
          </Text>
          <View style={styles.paletteRow}>
            {result.paletteHexes.map((hex, i) => (
              <View key={`hex-${i}`} style={styles.swatchCol}>
                <View style={[styles.swatchBlock, { backgroundColor: hex }]} />
                <Text
                  style={styles.swatchHex}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.75}
                >
                  {hex}
                </Text>
              </View>
            ))}
          </View>

          {/* Owned / Missing Summary */}
          <View style={styles.summaryRow}>
            <View style={[styles.summaryBox, styles.ownedBox]}>
              <Text style={styles.ownedCount}>{ownedCount}</Text>
              <Text style={styles.ownedLabel}>{t('look_owned_label')}</Text>
            </View>
            <View style={[styles.summaryBox, styles.missingBox]}>
              <Text style={styles.missingCount}>{missingCount}</Text>
              <Text style={styles.missingLabel}>{t('look_missing_label')}</Text>
            </View>
          </View>
        </View>

        {/* Filter Pills */}
        <View style={styles.filterRow}>
          {(
            [
              { key: 'all', label: `${t('common_all')} (${enrichedSteps.length})` },
              {
                key: 'missing',
                label: `${t('look_filter_missing')} (${missingCount})`,
              },
              {
                key: 'owned',
                label: `${t('look_filter_owned')} (${ownedCount})`,
              },
            ] as const
          ).map((pill) => {
            const active = pill.key === filter;
            return (
              <Pressable
                key={pill.key}
                onPress={() => {
                  triggerHaptic('light');
                  setFilter(pill.key);
                }}
                style={[styles.filterPill, active && styles.filterPillActive]}
              >
                <Text
                  style={[
                    styles.filterText,
                    active && styles.filterTextActive,
                  ]}
                >
                  {pill.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Section Heading requested by user */}
        <Text style={styles.sectionHeading}>
          {t('look_alternatives_heading')}
        </Text>

        {visibleSteps.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>{t('look_no_filter_items')}</Text>
          </View>
        ) : (
          <View style={styles.stepsWrap}>
            {visibleSteps.map(({ step, match, alternatives }) => {
              const isOwned = match !== null;
              const [primaryAlt, secondaryAlt] = alternatives;
              return (
                <View key={step.id} style={styles.stepCard}>
                  {/* Category + Shade Header */}
                  <View style={styles.stepTop}>
                    <View
                      style={[
                        styles.stepSwatch,
                        { backgroundColor: step.colorHex },
                      ]}
                    />
                    <View style={styles.stepInfo}>
                      <Text style={styles.stepCat}>
                        {t(`cat_${step.category}`)} · {t(`finish_${step.finish}`)}
                      </Text>
                      <Text style={styles.stepName}>{t(step.shadeKey)}</Text>
                    </View>
                  </View>

                  {/* Non-squeezing Status Pill Row */}
                  <View style={styles.badgeWrap}>
                    <View
                      style={[
                        styles.statusBadge,
                        isOwned ? styles.statusOwned : styles.statusMissing,
                      ]}
                    >
                      <Ionicons
                        name={isOwned ? 'checkmark-circle' : 'bag-add-outline'}
                        size={13}
                        color={isOwned ? COLORS.ownedText : COLORS.missingText}
                      />
                      <Text
                        style={[
                          styles.statusText,
                          isOwned
                            ? styles.statusTextOwned
                            : styles.statusTextMissing,
                        ]}
                      >
                        {isOwned
                          ? t('look_status_owned')
                          : t('look_status_missing')}
                      </Text>
                    </View>
                    <View style={styles.hexPill}>
                      <Text style={styles.hexPillText}>{step.colorHex}</Text>
                    </View>
                  </View>

                  <Text style={styles.stepTip}>{t(step.tipKey)}</Text>

                  {/* Brand / Product / Shade Alternatives Box */}
                  <View style={styles.altBox}>
                    <View style={styles.altRow}>
                      <View style={styles.altDetails}>
                        <Text style={styles.altBrand}>{primaryAlt.brand}</Text>
                        <Text style={styles.altProduct}>
                          {primaryAlt.productName}
                        </Text>
                        <Text style={styles.altShade}>
                          {t('look_alt_shade_label')}:{' '}
                          <Text style={styles.altShadeValue}>
                            {primaryAlt.shade}
                          </Text>
                        </Text>
                      </View>
                      {!isOwned ? (
                        <Pressable
                          onPress={() =>
                            handleAddAlternativeToBag(step, primaryAlt)
                          }
                          style={({ pressed }) => [
                            styles.altAddChip,
                            pressed && styles.pressed,
                          ]}
                          accessibilityRole="button"
                          accessibilityLabel={t('common_add_to_bag')}
                        >
                          <Ionicons
                            name="add"
                            size={16}
                            color={COLORS.ctaStart}
                          />
                        </Pressable>
                      ) : null}
                    </View>

                    <View style={styles.altDivider} />

                    <View style={styles.altRow}>
                      <View style={styles.altDetails}>
                        <Text style={styles.altMoreLabel}>
                          {t('look_alt_more_label')}
                        </Text>
                        <Text style={styles.altSecondaryText}>
                          <Text style={styles.altSecondaryBrand}>
                            {secondaryAlt.brand}
                          </Text>{' '}
                          {secondaryAlt.productName} — {secondaryAlt.shade}
                        </Text>
                      </View>
                      {!isOwned ? (
                        <Pressable
                          onPress={() =>
                            handleAddAlternativeToBag(step, secondaryAlt)
                          }
                          style={({ pressed }) => [
                            styles.altAddChipSubtle,
                            pressed && styles.pressed,
                          ]}
                          accessibilityRole="button"
                          accessibilityLabel={t('common_add_to_bag')}
                        >
                          <Ionicons
                            name="add"
                            size={15}
                            color={COLORS.brandText}
                          />
                        </Pressable>
                      ) : null}
                    </View>
                  </View>

                  {isOwned ? (
                    <View style={styles.matchNote}>
                      <Ionicons
                        name="checkmark"
                        size={14}
                        color={COLORS.ownedText}
                      />
                      <Text style={styles.matchNoteText}>
                        {t('look_matched_with', { name: match.name })}
                      </Text>
                    </View>
                  ) : (
                    <Pressable
                      onPress={() =>
                        handleAddAlternativeToBag(step, primaryAlt)
                      }
                      style={({ pressed }) => [
                        styles.addStepBtn,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text style={styles.addStepText}>
                        {t('common_add_to_bag')}
                      </Text>
                    </Pressable>
                  )}
                </View>
              );
            })}
          </View>
        )}

        {/* Subtle Legal / Non-affiliation Disclaimer */}
        <View style={styles.disclaimerBox}>
          <Ionicons
            name="information-circle-outline"
            size={15}
            color={COLORS.textMuted}
            style={styles.disclaimerIcon}
          />
          <Text style={styles.disclaimerText}>{t('brand_disclaimer')}</Text>
        </View>

        <View style={styles.footerBtns}>
          <GradientButton
            label={saved ? t('look_unsave_btn') : t('look_save_btn')}
            onPress={handleToggleSave}
            leftIcon={
              <Ionicons
                name={saved ? 'bookmark' : 'bookmark-outline'}
                size={18}
                color={COLORS.ctaText}
              />
            }
          />
          <Pressable
            onPress={onAnalyzeAnother}
            style={({ pressed }) => [styles.secondaryBtn, pressed && styles.pressed]}
          >
            <Text style={styles.secondaryBtnText}>
              {t('look_analyze_another')}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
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
  headerTitle: {
    flex: 1,
    fontFamily: FONTS.serifSemiBold,
    fontSize: 21,
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginHorizontal: 10,
  },
  circleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.iconCircleBg,
    borderWidth: 1,
    borderColor: COLORS.iconCircleBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleBtnActive: {
    borderColor: 'rgba(240, 215, 201, 0.5)',
    backgroundColor: '#3E1625',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  heroCard: {
    backgroundColor: COLORS.cardBg,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    padding: 18,
    marginBottom: 18,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 18,
  },
  heroPhoto: {
    width: 82,
    height: 98,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.archBorder,
  },
  heroPlaceholder: {
    width: 82,
    height: 98,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.archBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroMeta: {
    flex: 1,
  },
  sampleBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(240, 215, 201, 0.14)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
    marginBottom: 6,
  },
  sampleText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10.5,
    color: COLORS.ctaStart,
  },
  styleTitle: {
    fontFamily: FONTS.serifSemiBold,
    fontSize: 22,
    color: COLORS.textPrimary,
    marginBottom: 6,
  },
  metaLine: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    color: COLORS.textSecondary,
    marginBottom: 2,
  },
  metaValue: {
    fontFamily: FONTS.sansSemiBold,
    color: COLORS.brandText,
  },
  cardSectionLabel: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10.5,
    letterSpacing: 1.3,
    color: COLORS.textSecondary,
    marginBottom: 10,
  },
  paletteRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
    marginBottom: 16,
  },
  swatchCol: {
    flex: 1,
    alignItems: 'center',
    gap: 5,
  },
  swatchBlock: {
    width: '100%',
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  swatchHex: {
    fontFamily: FONTS.sansMedium,
    fontSize: 9.5,
    color: COLORS.textMuted,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 10,
  },
  summaryBox: {
    flex: 1,
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  ownedBox: {
    backgroundColor: COLORS.ownedBg,
    borderWidth: 1,
    borderColor: COLORS.ownedBorder,
  },
  missingBox: {
    backgroundColor: COLORS.missingBg,
    borderWidth: 1,
    borderColor: COLORS.missingBorder,
  },
  ownedCount: {
    fontFamily: FONTS.serifSemiBold,
    fontSize: 24,
    color: COLORS.ownedText,
  },
  ownedLabel: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.ownedText,
    textAlign: 'center',
  },
  missingCount: {
    fontFamily: FONTS.serifSemiBold,
    fontSize: 24,
    color: COLORS.missingText,
  },
  missingLabel: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.missingText,
    textAlign: 'center',
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 18,
  },
  filterPill: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: COLORS.cardBg,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  filterPillActive: {
    backgroundColor: COLORS.segmentActiveBg,
    borderColor: COLORS.segmentActiveBg,
  },
  filterText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
    color: COLORS.textSecondary,
  },
  filterTextActive: {
    fontFamily: FONTS.sansSemiBold,
    color: COLORS.segmentActiveText,
  },
  sectionHeading: {
    fontFamily: FONTS.serifSemiBold,
    fontSize: 22,
    lineHeight: 28,
    color: COLORS.textPrimary,
    marginBottom: 12,
  },
  emptyBox: {
    backgroundColor: COLORS.cardBg,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    padding: 26,
    alignItems: 'center',
  },
  emptyText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13.5,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  stepsWrap: {
    gap: 14,
  },
  stepCard: {
    backgroundColor: COLORS.cardBg,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    padding: 16,
  },
  stepTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 10,
  },
  stepSwatch: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.24)',
    flexShrink: 0,
  },
  stepInfo: {
    flex: 1,
  },
  stepCat: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    lineHeight: 16,
    color: COLORS.textSecondary,
    marginBottom: 2,
  },
  stepName: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 15.5,
    lineHeight: 21,
    color: COLORS.textPrimary,
  },
  badgeWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  statusOwned: {
    backgroundColor: COLORS.ownedBg,
    borderWidth: 1,
    borderColor: COLORS.ownedBorder,
  },
  statusMissing: {
    backgroundColor: COLORS.missingBg,
    borderWidth: 1,
    borderColor: COLORS.missingBorder,
  },
  statusText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 11.5,
  },
  statusTextOwned: {
    color: COLORS.ownedText,
  },
  statusTextMissing: {
    color: COLORS.missingText,
  },
  hexPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  hexPillText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11,
    color: COLORS.textMuted,
  },
  stepTip: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.textSecondary,
    marginBottom: 12,
  },
  altBox: {
    backgroundColor: COLORS.inputBg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(229, 187, 173, 0.16)',
    padding: 13,
    marginBottom: 12,
  },
  altRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  altDetails: {
    flex: 1,
  },
  altBrand: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 11.5,
    letterSpacing: 0.4,
    color: COLORS.ctaMid,
    marginBottom: 2,
  },
  altProduct: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14.5,
    lineHeight: 20,
    color: COLORS.textPrimary,
  },
  altShade: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    lineHeight: 17,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  altShadeValue: {
    fontFamily: FONTS.sansMedium,
    color: COLORS.brandText,
  },
  altDivider: {
    height: 1,
    backgroundColor: COLORS.divider,
    marginVertical: 10,
  },
  altMoreLabel: {
    fontFamily: FONTS.sansMedium,
    fontSize: 10.5,
    color: COLORS.textMuted,
    marginBottom: 2,
  },
  altSecondaryText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    lineHeight: 18,
    color: COLORS.textSecondary,
  },
  altSecondaryBrand: {
    fontFamily: FONTS.sansSemiBold,
    color: COLORS.brandText,
  },
  altAddChip: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.secondaryBg,
    borderWidth: 1,
    borderColor: COLORS.secondaryBorder,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  altAddChipSubtle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.iconCircleBg,
    borderWidth: 1,
    borderColor: COLORS.iconCircleBorder,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  matchNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    backgroundColor: 'rgba(127, 209, 174, 0.08)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  matchNoteText: {
    flex: 1,
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
    lineHeight: 18,
    color: COLORS.ownedText,
  },
  addStepBtn: {
    minHeight: 42,
    borderRadius: 999,
    backgroundColor: COLORS.secondaryBg,
    borderWidth: 1,
    borderColor: COLORS.secondaryBorder,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    paddingHorizontal: 16,
  },
  addStepText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13.5,
    color: COLORS.ctaStart,
    textAlign: 'center',
  },
  disclaimerBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: 'rgba(45, 14, 24, 0.55)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(229, 187, 173, 0.12)',
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginTop: 18,
  },
  disclaimerIcon: {
    marginTop: 1,
  },
  disclaimerText: {
    flex: 1,
    fontFamily: FONTS.sansRegular,
    fontSize: 11.5,
    lineHeight: 17,
    color: COLORS.textMuted,
  },
  footerBtns: {
    gap: 12,
    marginTop: 18,
  },
  secondaryBtn: {
    minHeight: 52,
    borderRadius: 999,
    backgroundColor: COLORS.secondaryBg,
    borderWidth: 1,
    borderColor: COLORS.secondaryBorder,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 18,
  },
  secondaryBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 15,
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.78,
  },
});
