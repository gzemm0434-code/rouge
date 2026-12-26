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
import type { PaletteSwatch, UndertoneAnalysisResult } from '../types/rouge';
import { COLORS } from '../theme/colors';
import { FONTS } from '../theme/typography';
import { useI18n } from '../i18n';
import { useRouge } from '../context/RougeContext';
import { computeBagHarmony } from '../utils/bagMatcher';
import { GradientButton } from '../components/GradientButton';

interface UndertoneResultScreenProps {
  result: UndertoneAnalysisResult;
  onBack: () => void;
  onShowToast: (msg: string) => void;
}

type PaletteFilter = 'all' | 'lip' | 'blush' | 'contour' | 'eyeshadow';

export const UndertoneResultScreen: React.FC<UndertoneResultScreenProps> = ({
  result,
  onBack,
  onShowToast,
}) => {
  const { t } = useI18n();
  const { bagItems, addBagItems, isEntrySaved, toggleSaveEntry, triggerHaptic } =
    useRouge();
  const insets = useSafeAreaInsets();
  const contourPalette = result.contourPalette ?? [];
  const [selectedSwatch, setSelectedSwatch] = useState<PaletteSwatch | null>(
    result.lipPalette[0] ?? null
  );
  const [paletteFilter, setPaletteFilter] = useState<PaletteFilter>('all');
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setSelectedSwatch(result.lipPalette[0] ?? null);
    setPaletteFilter('all');
    setImgError(false);
  }, [result.id]);

  const saved = isEntrySaved(result.id);

  const harmony = useMemo(
    () => computeBagHarmony(result.undertone, bagItems),
    [result.undertone, bagItems]
  );

  const handleToggleSave = () => {
    const nowSaved = toggleSaveEntry(result);
    triggerHaptic(nowSaved ? 'success' : 'light');
    onShowToast(nowSaved ? t('saved_saved_toast') : t('saved_removed_toast'));
  };

  const handleAddSwatch = (swatch: PaletteSwatch) => {
    const name = t(swatch.shadeKey);
    const added = addBagItems([
      {
        id: `bag_${Date.now()}_${swatch.id}`,
        name,
        category: swatch.category,
        finish: swatch.finish,
        colorHex: swatch.colorHex,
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

  const categoryFilters: Array<{ key: PaletteFilter; label: string }> = [
    { key: 'all', label: t('common_all') },
    { key: 'lip', label: t('palette_lips') },
    { key: 'blush', label: t('palette_blush') },
    ...(contourPalette.length > 0
      ? [{ key: 'contour' as const, label: t('palette_contour') }]
      : []),
    { key: 'eyeshadow', label: t('palette_eyeshadow') },
  ];

  const renderPaletteGroup = (title: string, items: PaletteSwatch[]) => (
    <View style={styles.groupCard}>
      <Text style={styles.groupTitle}>{title}</Text>
      <View style={styles.swatchRow}>
        {items.map((sw) => {
          const active = selectedSwatch?.id === sw.id;
          return (
            <Pressable
              key={sw.id}
              onPress={() => {
                triggerHaptic('light');
                setSelectedSwatch(sw);
              }}
              style={[styles.swatchTile, active && styles.swatchTileActive]}
            >
              <View
                style={[styles.swatchColor, { backgroundColor: sw.colorHex }]}
              />
              <Text style={styles.swatchTileName}>
                {t(sw.shadeKey)}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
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
          {t('undertone_result_title')}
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
          { paddingBottom: Math.max(insets.bottom, 22) + 16 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Undertone Card */}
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
                  styles.skinCircle,
                  { backgroundColor: result.skinSwatchHex },
                ]}
              />
            )}
            <View style={styles.heroInfo}>
              {result.isSample ? (
                <View style={styles.sampleBadge}>
                  <Text style={styles.sampleText}>{t('look_sample_badge')}</Text>
                </View>
              ) : null}
              <Text style={styles.seasonTitle}>
                {t(`season_${result.seasonKey}`)}
              </Text>
              <View style={styles.statChips}>
                <View style={styles.statChip}>
                  <Text style={styles.statChipLabel}>{t('undertone_label')}</Text>
                  <Text
                    style={styles.statChipValue}
                    numberOfLines={2}
                    adjustsFontSizeToFit
                    minimumFontScale={0.8}
                  >
                    {t(`undertone_${result.undertone}`)}
                  </Text>
                </View>
                <View style={styles.statChip}>
                  <Text style={styles.statChipLabel}>{t('contrast_label')}</Text>
                  <Text
                    style={styles.statChipValue}
                    numberOfLines={2}
                    adjustsFontSizeToFit
                    minimumFontScale={0.8}
                  >
                    {t(`contrast_${result.contrast}`)}
                  </Text>
                </View>
              </View>
            </View>
          </View>

          <Text style={styles.subLabel}>{t('best_metals_label')}</Text>
          <View style={styles.tagWrap}>
            {result.bestMetals.map((metal) => (
              <View key={metal} style={styles.metalChip}>
                <Text style={styles.metalText}>{t(`metal_${metal}`)}</Text>
              </View>
            ))}
          </View>

          <Text style={[styles.subLabel, { marginTop: 14 }]}>
            {t('avoid_shades_label')}
          </Text>
          <View style={styles.tagWrap}>
            {result.avoidKeys.map((avoid) => (
              <View key={avoid} style={styles.avoidChip}>
                <Text style={styles.avoidText}>{t(avoid)}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Bag Harmony Card */}
        <View style={styles.harmonyCard}>
          <Ionicons name="bag-check-outline" size={22} color={COLORS.ctaStart} />
          <View style={styles.harmonyTextWrap}>
            <Text style={styles.harmonyTitle}>{t('bag_harmony_title')}</Text>
            <Text style={styles.harmonySub}>
              {harmony.total === 0
                ? t('bag_harmony_empty')
                : t('bag_harmony_sub', {
                    matched: harmony.matched,
                    total: harmony.total,
                  })}
            </Text>
          </View>
        </View>

        {/* Interactive Selected Swatch Detail */}
        <Text style={styles.tapHint}>{t('palette_tap_hint')}</Text>
        {selectedSwatch ? (
          <View style={styles.detailCard}>
            <View
              style={[
                styles.detailColor,
                { backgroundColor: selectedSwatch.colorHex },
              ]}
            />
            <View style={styles.detailBody}>
              <Text style={styles.detailName}>
                {t(selectedSwatch.shadeKey)}
              </Text>
              <Text style={styles.detailMeta}>
                {t(`cat_${selectedSwatch.category}`)} ·{' '}
                {t(`finish_${selectedSwatch.finish}`)} ·{' '}
                {selectedSwatch.colorHex}
              </Text>
              <Text style={styles.detailTip}>{t(selectedSwatch.tipKey)}</Text>
              <Pressable
                onPress={() => handleAddSwatch(selectedSwatch)}
                style={({ pressed }) => [
                  styles.quickAddBtn,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.quickAddText}>
                  {t('common_add_to_bag')}
                </Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        {/* Palette Category Filter Pills */}
        <View style={styles.filterRow}>
          {categoryFilters.map((pill) => {
            const active = paletteFilter === pill.key;
            return (
              <Pressable
                key={pill.key}
                onPress={() => {
                  triggerHaptic('light');
                  setPaletteFilter(pill.key);
                }}
                style={[styles.filterPill, active && styles.filterPillActive]}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <Text
                  style={[
                    styles.filterPillText,
                    active && styles.filterPillTextActive,
                  ]}
                >
                  {pill.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {paletteFilter === 'all' || paletteFilter === 'lip'
          ? renderPaletteGroup(t('palette_lips'), result.lipPalette)
          : null}
        {paletteFilter === 'all' || paletteFilter === 'blush'
          ? renderPaletteGroup(t('palette_blush'), result.blushPalette)
          : null}
        {contourPalette.length > 0 &&
        (paletteFilter === 'all' || paletteFilter === 'contour')
          ? renderPaletteGroup(t('palette_contour'), contourPalette)
          : null}
        {paletteFilter === 'all' || paletteFilter === 'eyeshadow'
          ? renderPaletteGroup(t('palette_eyeshadow'), result.eyeshadowPalette)
          : null}

        <View style={styles.footer}>
          <GradientButton
            label={saved ? t('palette_unsave_btn') : t('palette_save_btn')}
            onPress={handleToggleSave}
            leftIcon={
              <Ionicons
                name={saved ? 'bookmark' : 'bookmark-outline'}
                size={18}
                color={COLORS.ctaText}
              />
            }
          />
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
    marginBottom: 14,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 18,
  },
  heroPhoto: {
    width: 78,
    height: 78,
    borderRadius: 39,
    borderWidth: 2,
    borderColor: COLORS.archBorder,
  },
  skinCircle: {
    width: 78,
    height: 78,
    borderRadius: 39,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.28)',
  },
  heroInfo: {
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
  seasonTitle: {
    fontFamily: FONTS.serifSemiBold,
    fontSize: 23,
    color: COLORS.textPrimary,
    marginBottom: 10,
  },
  statChips: {
    flexDirection: 'row',
    gap: 8,
  },
  statChip: {
    flex: 1,
    backgroundColor: COLORS.inputBg,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  statChipLabel: {
    fontFamily: FONTS.sansRegular,
    fontSize: 10.5,
    color: COLORS.textMuted,
  },
  statChipValue: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.brandText,
    marginTop: 2,
  },
  subLabel: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10.5,
    letterSpacing: 1.3,
    color: COLORS.textSecondary,
    marginBottom: 8,
  },
  tagWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  metalChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(240, 215, 201, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(240, 215, 201, 0.25)',
  },
  metalText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.brandText,
  },
  avoidChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: COLORS.dangerBg,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
  },
  avoidText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.dangerText,
  },
  harmonyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: COLORS.cardBg,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    padding: 16,
    marginBottom: 16,
  },
  harmonyTextWrap: {
    flex: 1,
  },
  harmonyTitle: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14.5,
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  harmonySub: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
  tapHint: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    color: COLORS.textSecondary,
    marginBottom: 10,
  },
  detailCard: {
    flexDirection: 'row',
    gap: 14,
    backgroundColor: '#35121F',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(240, 215, 201, 0.3)',
    padding: 16,
    marginBottom: 16,
  },
  detailColor: {
    width: 58,
    height: 58,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
  },
  detailBody: {
    flex: 1,
  },
  detailName: {
    fontFamily: FONTS.serifSemiBold,
    fontSize: 19,
    color: COLORS.textPrimary,
    marginBottom: 3,
  },
  detailMeta: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11.5,
    color: COLORS.brandText,
    marginBottom: 6,
  },
  detailTip: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    lineHeight: 18,
    color: COLORS.textSecondary,
    marginBottom: 10,
  },
  quickAddBtn: {
    alignSelf: 'flex-start',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: COLORS.secondaryBg,
    borderWidth: 1,
    borderColor: COLORS.secondaryBorder,
  },
  quickAddText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.ctaStart,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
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
  filterPillText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
    color: COLORS.textSecondary,
  },
  filterPillTextActive: {
    fontFamily: FONTS.sansSemiBold,
    color: COLORS.segmentActiveText,
  },
  groupCard: {
    backgroundColor: COLORS.cardBg,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    padding: 16,
    marginBottom: 14,
  },
  groupTitle: {
    fontFamily: FONTS.serifSemiBold,
    fontSize: 19,
    color: COLORS.textPrimary,
    marginBottom: 12,
  },
  swatchRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
  },
  swatchTile: {
    width: '48.2%',
    alignItems: 'center',
    padding: 8,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(229, 187, 173, 0.1)',
    backgroundColor: COLORS.inputBg,
  },
  swatchTileActive: {
    backgroundColor: 'rgba(240, 215, 201, 0.12)',
    borderColor: 'rgba(240, 215, 201, 0.5)',
  },
  swatchColor: {
    width: '100%',
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    marginBottom: 8,
  },
  swatchTileName: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    lineHeight: 16,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  footer: {
    marginTop: 10,
  },
  pressed: {
    opacity: 0.78,
  },
});
