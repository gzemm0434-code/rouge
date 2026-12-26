import React, { useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { SavedEntry } from '../types/rouge';
import { COLORS } from '../theme/colors';
import { FONTS } from '../theme/typography';
import { useI18n } from '../i18n';
import { useRouge } from '../context/RougeContext';
import { matchLookStepWithBag } from '../utils/bagMatcher';
import { BrandHeader } from '../components/BrandHeader';
import { ConfirmSheetModal } from '../components/ConfirmSheetModal';

type SavedFilter = 'all' | 'look' | 'undertone';

interface SavedScreenProps {
  onOpenSettings: () => void;
  onOpenEntry: (entry: SavedEntry) => void;
  onShowToast: (msg: string) => void;
}

export const SavedScreen: React.FC<SavedScreenProps> = ({
  onOpenSettings,
  onOpenEntry,
  onShowToast,
}) => {
  const { t, formatDate } = useI18n();
  const { savedEntries, bagItems, preferences, removeSavedEntry, triggerHaptic } =
    useRouge();
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState<SavedFilter>('all');
  const [deleteTarget, setDeleteTarget] = useState<SavedEntry | null>(null);

  const filtered = useMemo(() => {
    if (filter === 'all') return savedEntries;
    return savedEntries.filter((entry) => entry.type === filter);
  }, [savedEntries, filter]);

  useEffect(() => {
    if (filter !== 'all' && savedEntries.length > 0 && filtered.length === 0) {
      setFilter('all');
    }
  }, [filter, savedEntries.length, filtered.length]);

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <BrandHeader onPressSettings={onOpenSettings} />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 12) + 92 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>{t('saved_title')}</Text>
        <Text style={styles.subtitle}>{t('saved_subtitle')}</Text>

        {savedEntries.length > 0 ? (
          <View style={styles.filterRow}>
            {(
              [
                { key: 'all', label: t('common_all') },
                { key: 'look', label: t('saved_filter_looks') },
                { key: 'undertone', label: t('saved_filter_palettes') },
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
        ) : null}

        {savedEntries.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIconWrap}>
              <Ionicons
                name="bookmark-outline"
                size={28}
                color={COLORS.textSecondary}
              />
            </View>
            <Text style={styles.emptyTitle}>{t('saved_empty_title')}</Text>
            <Text style={styles.emptySub}>{t('saved_empty_sub')}</Text>
          </View>
        ) : filtered.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptySub}>{t('common_no_results')}</Text>
          </View>
        ) : (
          <View style={styles.listWrap}>
            {filtered.map((entry) => {
              const isLook = entry.type === 'look';
              const swatches = isLook
                ? entry.paletteHexes
                : [
                    entry.skinSwatchHex,
                    ...entry.lipPalette.slice(0, 1).map((s) => s.colorHex),
                    ...entry.blushPalette.slice(0, 1).map((s) => s.colorHex),
                    ...(entry.contourPalette?.slice(0, 1).map((s) => s.colorHex) ?? []),
                    ...entry.eyeshadowPalette.slice(0, 1).map((s) => s.colorHex),
                  ];

              const title = isLook
                ? t(`look_style_${entry.lookStyleKey}`)
                : `${t(`undertone_${entry.undertone}`)} · ${t(`season_${entry.seasonKey}`)}`;

              const missingCount = isLook
                ? entry.steps.filter(
                    (step) =>
                      !preferences.autoBagMatch ||
                      matchLookStepWithBag(step, bagItems) === null
                  ).length
                : 0;

              return (
                <Pressable
                  key={entry.id}
                  onPress={() => {
                    triggerHaptic('light');
                    onOpenEntry(entry);
                  }}
                  style={({ pressed }) => [styles.card, pressed && styles.pressed]}
                  accessibilityRole="button"
                >
                  <View style={styles.cardTop}>
                    <View style={styles.typePill}>
                      <Ionicons
                        name={isLook ? 'sparkles-outline' : 'sunny-outline'}
                        size={13}
                        color={COLORS.brandText}
                      />
                      <Text style={styles.typeText}>
                        {isLook ? t('saved_type_look') : t('saved_type_palette')}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => {
                        triggerHaptic('warning');
                        setDeleteTarget(entry);
                      }}
                      hitSlop={10}
                      accessibilityLabel={t('a11y_delete')}
                    >
                      <Ionicons
                        name="bookmark"
                        size={20}
                        color={COLORS.ctaMid}
                      />
                    </Pressable>
                  </View>

                  <Text style={styles.cardTitle}>{title}</Text>

                  <View style={styles.swatchStrip}>
                    {swatches.map((hex, idx) => (
                      <View
                        key={`${entry.id}-sw-${idx}`}
                        style={[styles.swatchDot, { backgroundColor: hex }]}
                      />
                    ))}
                  </View>

                  <View style={styles.cardMetaRow}>
                    <Text style={styles.cardDate}>
                      {formatDate(entry.createdAt)}
                    </Text>
                    {isLook ? (
                      <View
                        style={[
                          styles.statusBadge,
                          missingCount === 0
                            ? styles.statusOwned
                            : styles.statusMissing,
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusText,
                            missingCount === 0
                              ? styles.statusTextOwned
                              : styles.statusTextMissing,
                          ]}
                        >
                          {missingCount === 0
                            ? t('saved_all_owned')
                            : t('saved_missing_count', { count: missingCount })}
                        </Text>
                      </View>
                    ) : (
                      <View style={styles.statusBadge}>
                        <Text style={styles.statusTextNeutral}>
                          {t(`contrast_${entry.contrast}`)}
                        </Text>
                      </View>
                    )}
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>

      <ConfirmSheetModal
        visible={deleteTarget !== null}
        title={t('saved_delete_title')}
        body={t('saved_delete_body')}
        confirmLabel={t('common_delete')}
        cancelLabel={t('common_cancel')}
        destructive
        onConfirm={() => {
          if (deleteTarget) {
            removeSavedEntry(deleteTarget.id);
            triggerHaptic('warning');
            onShowToast(t('saved_removed_toast'));
          }
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  title: {
    fontFamily: FONTS.serifSemiBold,
    fontSize: 32,
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  subtitle: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13.5,
    lineHeight: 20,
    color: COLORS.textSecondary,
    marginBottom: 22,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 18,
  },
  filterPill: {
    paddingHorizontal: 14,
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
  emptyCard: {
    backgroundColor: COLORS.cardBg,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    paddingVertical: 46,
    paddingHorizontal: 28,
    alignItems: 'center',
  },
  emptyIconWrap: {
    marginBottom: 14,
  },
  emptyTitle: {
    fontFamily: FONTS.serifSemiBold,
    fontSize: 22,
    color: COLORS.textPrimary,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySub: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13.5,
    lineHeight: 20,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  listWrap: {
    gap: 12,
  },
  card: {
    backgroundColor: COLORS.cardBg,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    padding: 18,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  typePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.iconCircleBg,
    borderWidth: 1,
    borderColor: COLORS.iconCircleBorder,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  typeText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11.5,
    color: COLORS.brandText,
  },
  cardTitle: {
    fontFamily: FONTS.serifSemiBold,
    fontSize: 21,
    color: COLORS.textPrimary,
    marginBottom: 12,
  },
  swatchStrip: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  swatchDot: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  cardMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardDate: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    color: COLORS.textMuted,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.08)',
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
  statusTextNeutral: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11.5,
    color: COLORS.brandText,
  },
  pressed: {
    opacity: 0.82,
  },
});
