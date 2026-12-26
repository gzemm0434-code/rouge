import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BagItem, MakeupCategory, MakeupFinish } from '../types/rouge';
import { COLORS } from '../theme/colors';
import { FONTS } from '../theme/typography';
import { useI18n } from '../i18n';
import { useRouge } from '../context/RougeContext';
import { parseCommaSeparatedProducts } from '../utils/bagMatcher';
import { analyzeProductPhotoFromUri } from '../utils/colorAnalysis';
import { BrandHeader } from '../components/BrandHeader';
import { LabelScanModal } from '../components/LabelScanModal';
import { ConfirmSheetModal } from '../components/ConfirmSheetModal';

const FILTER_CATEGORIES: Array<'all' | MakeupCategory> = [
  'all',
  'base',
  'blush',
  'eyeshadow',
  'eye_liner_mascara',
  'lip',
  'highlighter_bronzer',
  'other',
];

interface BagScreenProps {
  onOpenSettings: () => void;
  onShowToast: (msg: string) => void;
}

export const BagScreen: React.FC<BagScreenProps> = ({
  onOpenSettings,
  onShowToast,
}) => {
  const { t } = useI18n();
  const { bagItems, addBagItems, updateBagItem, removeBagItem, triggerHaptic } = useRouge();
  const insets = useSafeAreaInsets();
  const [inputText, setInputText] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | MakeupCategory>('all');
  const [scanning, setScanning] = useState(false);
  const [failedPhotos, setFailedPhotos] = useState<Record<string, true>>({});

  const [scanModal, setScanModal] = useState<{
    visible: boolean;
    mode: 'scan' | 'edit';
    existingId?: string;
    initialCreatedAt?: string;
    initialName: string;
    initialCategory: MakeupCategory;
    initialFinish: MakeupFinish;
    initialColorHex: string;
    photoUri?: string;
  }>({
    visible: false,
    mode: 'scan',
    initialName: '',
    initialCategory: 'lip',
    initialFinish: 'satin',
    initialColorHex: '#A85568',
  });

  const [deleteTarget, setDeleteTarget] = useState<BagItem | null>(null);
  const [cameraModalState, setCameraModalState] = useState<{
    visible: boolean;
    canOpenSettings: boolean;
  }>({ visible: false, canOpenSettings: false });
  const [galleryModalState, setGalleryModalState] = useState<{
    visible: boolean;
    canOpenSettings: boolean;
  }>({ visible: false, canOpenSettings: false });

  const availableCategories = useMemo(() => {
    const present = new Set<MakeupCategory>(bagItems.map((item) => item.category));
    return FILTER_CATEGORIES.filter((cat) => cat === 'all' || present.has(cat));
  }, [bagItems]);

  useEffect(() => {
    if (activeFilter !== 'all' && !availableCategories.includes(activeFilter)) {
      setActiveFilter('all');
    }
  }, [activeFilter, availableCategories]);

  const filteredItems = useMemo(() => {
    if (activeFilter === 'all') return bagItems;
    return bagItems.filter((item) => item.category === activeFilter);
  }, [bagItems, activeFilter]);

  const handleAddTyped = () => {
    const trimmed = inputText.trim();
    if (!trimmed) {
      triggerHaptic('warning');
      onShowToast(t('bag_input_empty_toast'));
      return;
    }
    const parsed = parseCommaSeparatedProducts(trimmed);
    if (parsed.length === 0) {
      triggerHaptic('warning');
      onShowToast(t('bag_input_empty_toast'));
      return;
    }
    const addedItems = addBagItems(parsed);
    Keyboard.dismiss();
    if (addedItems.length === 0) {
      triggerHaptic('warning');
      onShowToast(t('bag_duplicate_toast'));
      return;
    }
    triggerHaptic('success');
    setInputText('');
    if (addedItems.length === 1) {
      onShowToast(t('bag_added_one_toast', { name: addedItems[0].name }));
    } else {
      onShowToast(t('bag_added_toast', { count: addedItems.length }));
    }
  };

  const openPhotoForScan = async (uri: string) => {
    setScanning(true);
    try {
      const detected = await analyzeProductPhotoFromUri(uri);
      setScanModal({
        visible: true,
        mode: 'scan',
        initialName: '',
        initialCategory: detected.category,
        initialFinish: detected.finish,
        initialColorHex: detected.colorHex,
        photoUri: uri,
      });
    } finally {
      setScanning(false);
    }
  };

  const handleScanCamera = async () => {
    triggerHaptic('light');
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        setCameraModalState({ visible: true, canOpenSettings: perm.canAskAgain === false });
        return;
      }
      const res = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        quality: 0.85,
      });
      if (!res.canceled && res.assets[0]?.uri) {
        await openPhotoForScan(res.assets[0].uri);
      }
    } catch {
      setCameraModalState({ visible: true, canOpenSettings: false });
    }
  };

  const handleScanGallery = async () => {
    triggerHaptic('light');
    setCameraModalState({ visible: false, canOpenSettings: false });
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        setGalleryModalState({ visible: true, canOpenSettings: perm.canAskAgain === false });
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.85,
      });
      if (!res.canceled && res.assets[0]?.uri) {
        await openPhotoForScan(res.assets[0].uri);
      }
    } catch {
      setGalleryModalState({ visible: true, canOpenSettings: false });
    }
  };

  const handleSaveModal = (item: BagItem) => {
    if (scanModal.mode === 'edit') {
      updateBagItem(item);
      triggerHaptic('success');
      onShowToast(t('bag_updated_toast'));
    } else {
      const addedItems = addBagItems([item]);
      if (addedItems.length === 0) {
        triggerHaptic('warning');
        onShowToast(t('bag_duplicate_toast'));
      } else {
        triggerHaptic('success');
        onShowToast(t('bag_added_one_toast', { name: addedItems[0].name }));
      }
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.root, { paddingTop: insets.top }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <BrandHeader onPressSettings={onOpenSettings} />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 12) + 92 },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>{t('bag_title')}</Text>
        <Text style={styles.subtitle}>{t('bag_subtitle')}</Text>

        {/* Input Card */}
        <View style={styles.inputCard}>
          <View style={styles.scanRow}>
            <Pressable
              onPress={handleScanCamera}
              disabled={scanning}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.scanTileWrap,
                pressed && !scanning && styles.pressed,
                scanning && styles.disabledTile,
              ]}
            >
              <LinearGradient
                colors={[COLORS.ctaStart, COLORS.ctaMid, COLORS.ctaEnd]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.scanTilePrimary}
              >
                {scanning ? (
                  <ActivityIndicator size="small" color={COLORS.ctaText} />
                ) : (
                  <Ionicons name="camera-outline" size={22} color={COLORS.ctaText} />
                )}
                <Text style={styles.scanTilePrimaryText}>
                  {scanning ? t('bag_scan_loading') : t('bag_scan_btn')}
                </Text>
              </LinearGradient>
            </Pressable>

            <Pressable
              onPress={handleScanGallery}
              disabled={scanning}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.scanTileWrap,
                styles.scanTileSecondary,
                pressed && !scanning && styles.pressed,
                scanning && styles.disabledTile,
              ]}
            >
              <Ionicons name="images-outline" size={22} color={COLORS.textPrimary} />
              <Text style={styles.scanTileSecondaryText}>
                {t('bag_gallery_btn')}
              </Text>
            </Pressable>
          </View>

          <View style={styles.orRow}>
            <View style={styles.orLine} />
            <Text style={styles.orText}>{t('bag_or_type')}</Text>
            <View style={styles.orLine} />
          </View>

          <TextInput
            value={inputText}
            onChangeText={setInputText}
            placeholder={t('bag_input_placeholder')}
            placeholderTextColor={COLORS.textMuted}
            style={styles.textInput}
            multiline
            submitBehavior="blurAndSubmit"
            returnKeyType="done"
            onSubmitEditing={handleAddTyped}
          />

          <Pressable
            onPress={handleAddTyped}
            style={({ pressed }) => [styles.addBtn, pressed && styles.pressed]}
            accessibilityRole="button"
          >
            <Text style={styles.addBtnText}>{t('bag_add_btn')}</Text>
          </Pressable>
        </View>

        {/* Saved Products Header */}
        <Text style={styles.sectionHeader}>
          {t('bag_saved_header', { count: bagItems.length })}
        </Text>

        {/* Category Filter Pills when bag is populated */}
        {bagItems.length > 0 && availableCategories.length > 2 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}
          >
            {availableCategories.map((cat) => {
              const active = cat === activeFilter;
              return (
                <Pressable
                  key={cat}
                  onPress={() => {
                    triggerHaptic('light');
                    setActiveFilter(cat);
                  }}
                  style={[styles.filterPill, active && styles.filterPillActive]}
                >
                  <Text
                    style={[
                      styles.filterPillText,
                      active && styles.filterPillTextActive,
                    ]}
                  >
                    {cat === 'all' ? t('common_all') : t(`cat_${cat}`)}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        ) : null}

        {bagItems.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIconWrap}>
              <Ionicons name="bag-outline" size={28} color={COLORS.textSecondary} />
            </View>
            <Text style={styles.emptyTitle}>{t('bag_empty_title')}</Text>
            <Text style={styles.emptySub}>{t('bag_empty_sub')}</Text>
          </View>
        ) : filteredItems.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptySub}>{t('common_no_results')}</Text>
          </View>
        ) : (
          <View style={styles.listWrap}>
            {filteredItems.map((item) => (
              <View key={item.id} style={styles.itemCard}>
                {item.photoUri && !failedPhotos[item.id] ? (
                  <Image
                    source={{ uri: item.photoUri }}
                    style={styles.itemThumb}
                    onError={() =>
                      setFailedPhotos((prev) =>
                        prev[item.id] ? prev : { ...prev, [item.id]: true }
                      )
                    }
                  />
                ) : (
                  <View
                    style={[styles.itemSwatch, { backgroundColor: item.colorHex }]}
                  />
                )}
                <View style={styles.itemBody}>
                  <Text style={styles.itemName}>
                    {item.name}
                  </Text>
                  <View style={styles.badgeRow}>
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>{t(`cat_${item.category}`)}</Text>
                    </View>
                    <View style={styles.badgeSubtle}>
                      <Text style={styles.badgeTextSubtle}>
                        {t(`finish_${item.finish}`)}
                      </Text>
                    </View>
                    {item.photoUri ? (
                      <View style={styles.badgeSubtle}>
                        <Text style={styles.badgeTextSubtle}>
                          {t('bag_photo_badge')}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                </View>

                <View style={styles.itemActions}>
                  <Pressable
                    onPress={() => {
                      triggerHaptic('light');
                      setScanModal({
                        visible: true,
                        mode: 'edit',
                        existingId: item.id,
                        initialCreatedAt: item.createdAt,
                        initialName: item.name,
                        initialCategory: item.category,
                        initialFinish: item.finish,
                        initialColorHex: item.colorHex,
                        photoUri: item.photoUri,
                      });
                    }}
                    style={styles.iconAction}
                    hitSlop={6}
                    accessibilityLabel={t('a11y_edit')}
                  >
                    <Ionicons
                      name="create-outline"
                      size={18}
                      color={COLORS.brandText}
                    />
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      triggerHaptic('warning');
                      setDeleteTarget(item);
                    }}
                    style={styles.iconAction}
                    hitSlop={6}
                    accessibilityLabel={t('a11y_delete')}
                  >
                    <Ionicons
                      name="trash-outline"
                      size={18}
                      color={COLORS.dangerText}
                    />
                  </Pressable>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      <LabelScanModal
        visible={scanModal.visible}
        mode={scanModal.mode}
        existingId={scanModal.existingId}
        initialCreatedAt={scanModal.initialCreatedAt}
        initialName={scanModal.initialName}
        initialCategory={scanModal.initialCategory}
        initialFinish={scanModal.initialFinish}
        initialColorHex={scanModal.initialColorHex}
        photoUri={scanModal.photoUri}
        onSave={handleSaveModal}
        onClose={() => setScanModal((prev) => ({ ...prev, visible: false }))}
      />

      <ConfirmSheetModal
        visible={deleteTarget !== null}
        title={t('bag_delete_title')}
        body={t('bag_delete_body', { name: deleteTarget?.name ?? '' })}
        confirmLabel={t('common_delete')}
        cancelLabel={t('common_cancel')}
        destructive
        onConfirm={() => {
          if (deleteTarget) {
            removeBagItem(deleteTarget.id);
            triggerHaptic('warning');
            onShowToast(t('bag_deleted_toast'));
          }
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmSheetModal
        visible={cameraModalState.visible}
        title={t('perm_camera_title')}
        body={t('perm_camera_body')}
        confirmLabel={t('common_try_gallery')}
        secondaryActionLabel={
          cameraModalState.canOpenSettings
            ? t('common_open_settings')
            : t('common_add_short')
        }
        cancelLabel={t('common_cancel')}
        onConfirm={handleScanGallery}
        onSecondaryAction={() => {
          if (cameraModalState.canOpenSettings) {
            setCameraModalState({ visible: false, canOpenSettings: false });
            Linking.openSettings().catch(() => undefined);
          } else {
            setCameraModalState({ visible: false, canOpenSettings: false });
            setScanModal({
              visible: true,
              mode: 'scan',
              initialName: '',
              initialCategory: 'lip',
              initialFinish: 'velvet',
              initialColorHex: '#8E2D45',
            });
          }
        }}
        onCancel={() => setCameraModalState({ visible: false, canOpenSettings: false })}
      />

      <ConfirmSheetModal
        visible={galleryModalState.visible}
        title={t('perm_gallery_title')}
        body={t('perm_gallery_body')}
        confirmLabel={
          galleryModalState.canOpenSettings
            ? t('common_open_settings')
            : t('common_add_short')
        }
        cancelLabel={t('common_cancel')}
        onConfirm={() => {
          const openSettings = galleryModalState.canOpenSettings;
          setGalleryModalState({ visible: false, canOpenSettings: false });
          if (openSettings) {
            Linking.openSettings().catch(() => undefined);
          } else {
            setScanModal({
              visible: true,
              mode: 'scan',
              initialName: '',
              initialCategory: 'blush',
              initialFinish: 'satin',
              initialColorHex: '#D08180',
            });
          }
        }}
        onCancel={() => setGalleryModalState({ visible: false, canOpenSettings: false })}
      />
    </KeyboardAvoidingView>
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
  inputCard: {
    backgroundColor: COLORS.cardBg,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    padding: 20,
    marginBottom: 26,
  },
  scanRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 10,
  },
  scanTileWrap: {
    flex: 1,
    borderRadius: 20,
    overflow: 'hidden',
  },
  scanTilePrimary: {
    flex: 1,
    minHeight: 82,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 10,
    gap: 6,
  },
  scanTilePrimaryText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    lineHeight: 17,
    color: COLORS.ctaText,
    textAlign: 'center',
  },
  scanTileSecondary: {
    minHeight: 82,
    backgroundColor: COLORS.secondaryBg,
    borderWidth: 1,
    borderColor: COLORS.secondaryBorder,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 10,
    gap: 6,
  },
  scanTileSecondaryText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    lineHeight: 17,
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  disabledTile: {
    opacity: 0.72,
  },
  orRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 18,
  },
  orLine: {
    flex: 1,
    height: 1,
    backgroundColor: COLORS.divider,
  },
  orText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    color: COLORS.textSecondary,
  },
  textInput: {
    minHeight: 54,
    borderRadius: 16,
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontFamily: FONTS.sansRegular,
    fontSize: 14,
    lineHeight: 20,
    color: COLORS.textPrimary,
    textAlignVertical: 'center',
    marginBottom: 14,
  },
  addBtn: {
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
  addBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 15,
    lineHeight: 20,
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  sectionHeader: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 11.5,
    letterSpacing: 1.4,
    color: COLORS.textSecondary,
    marginBottom: 14,
  },
  filterRow: {
    gap: 8,
    paddingBottom: 14,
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
  filterPillText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
    color: COLORS.textSecondary,
  },
  filterPillTextActive: {
    fontFamily: FONTS.sansSemiBold,
    color: COLORS.segmentActiveText,
  },
  emptyCard: {
    backgroundColor: COLORS.cardBg,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    paddingVertical: 40,
    paddingHorizontal: 26,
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
    gap: 10,
  },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.cardBg,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    padding: 14,
    gap: 12,
  },
  itemThumb: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.archBorder,
  },
  itemSwatch: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  itemBody: {
    flex: 1,
  },
  itemName: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14.5,
    color: COLORS.textPrimary,
    marginBottom: 6,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  badge: {
    backgroundColor: 'rgba(240, 215, 201, 0.12)',
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  badgeText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11,
    color: COLORS.brandText,
  },
  badgeSubtle: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  badgeTextSubtle: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  itemActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  iconAction: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.iconCircleBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.78,
  },
});
