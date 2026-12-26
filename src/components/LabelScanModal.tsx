import React, { useEffect, useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BagItem, MakeupCategory, MakeupFinish } from '../types/rouge';
import { COLORS } from '../theme/colors';
import { FONTS } from '../theme/typography';
import { useI18n } from '../i18n';
import { inferColorHexFromName } from '../utils/bagMatcher';
import { GradientButton } from './GradientButton';

const CATEGORIES: MakeupCategory[] = [
  'base',
  'blush',
  'eyeshadow',
  'eye_liner_mascara',
  'lip',
  'highlighter_bronzer',
  'other',
];

const FINISHES: MakeupFinish[] = ['matte', 'satin', 'dewy', 'shimmer', 'velvet', 'glossy'];

interface LabelScanModalProps {
  visible: boolean;
  mode: 'scan' | 'edit';
  initialName?: string;
  initialCategory?: MakeupCategory;
  initialFinish?: MakeupFinish;
  initialColorHex?: string;
  initialCreatedAt?: string;
  photoUri?: string;
  existingId?: string;
  onSave: (item: BagItem) => void;
  onClose: () => void;
}

export const LabelScanModal: React.FC<LabelScanModalProps> = ({
  visible,
  mode,
  initialName = '',
  initialCategory = 'lip',
  initialFinish = 'satin',
  initialColorHex = '#A85568',
  initialCreatedAt,
  photoUri,
  existingId,
  onSave,
  onClose,
}) => {
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const [name, setName] = useState(initialName);
  const [category, setCategory] = useState<MakeupCategory>(initialCategory);
  const [finish, setFinish] = useState<MakeupFinish>(initialFinish);
  const [colorHex, setColorHex] = useState(initialColorHex);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    if (visible) {
      setName(initialName);
      setCategory(initialCategory);
      setFinish(initialFinish);
      setColorHex(initialColorHex);
      setImgError(false);
    }
  }, [visible, initialName, initialCategory, initialFinish, initialColorHex, photoUri]);

  const handleSave = () => {
    const trimmed = name.trim();
    if (trimmed.length < 2) return;
    const finalHex =
      mode === 'edit' && !photoUri ? inferColorHexFromName(trimmed, colorHex) : colorHex;
    onSave({
      id: existingId ?? `bag_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: trimmed,
      category,
      finish,
      colorHex: finalHex,
      photoUri,
      createdAt: mode === 'edit' && initialCreatedAt ? initialCreatedAt : new Date().toISOString(),
    });
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable style={styles.dismiss} onPress={onClose} />
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 22) }]}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <Text style={styles.title}>
              {mode === 'scan' ? t('modal_scan_title') : t('modal_edit_title')}
            </Text>
            <Pressable
              onPress={onClose}
              style={styles.closeBtn}
              accessibilityLabel={t('a11y_close')}
            >
              <Ionicons name="close" size={20} color={COLORS.textPrimary} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <View style={styles.previewRow}>
              {photoUri && !imgError ? (
                <Image
                  source={{ uri: photoUri }}
                  style={styles.photoPreview}
                  onError={() => setImgError(true)}
                />
              ) : (
                <View style={[styles.swatchPreview, { backgroundColor: colorHex }]} />
              )}
              <View style={styles.previewMeta}>
                <Text style={styles.sectionLabel}>{t('modal_color_label')}</Text>
                <View style={styles.hexChip}>
                  <View style={[styles.hexDot, { backgroundColor: colorHex }]} />
                  <Text style={styles.hexText}>{colorHex}</Text>
                </View>
              </View>
            </View>

            <Text style={styles.sectionLabel}>{t('modal_product_name_label')}</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder={t('modal_product_name_placeholder')}
              placeholderTextColor={COLORS.textMuted}
              style={styles.input}
              autoFocus={mode === 'scan' && !initialName}
              returnKeyType="done"
              onSubmitEditing={handleSave}
            />

            <Text style={styles.sectionLabel}>{t('modal_category_label')}</Text>
            <View style={styles.chipWrap}>
              {CATEGORIES.map((cat) => {
                const active = cat === category;
                return (
                  <Pressable
                    key={cat}
                    onPress={() => setCategory(cat)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {t(`cat_${cat}`)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.sectionLabel}>{t('modal_finish_label')}</Text>
            <View style={styles.chipWrap}>
              {FINISHES.map((fin) => {
                const active = fin === finish;
                return (
                  <Pressable
                    key={fin}
                    onPress={() => setFinish(fin)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {t(`finish_${fin}`)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <GradientButton
              label={t('modal_save_product')}
              onPress={handleSave}
              disabled={name.trim().length < 2}
              style={styles.saveBtn}
            />
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: COLORS.overlayBackdrop,
    justifyContent: 'flex-end',
  },
  dismiss: {
    flex: 1,
  },
  sheet: {
    maxHeight: '86%',
    backgroundColor: '#240B14',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    borderColor: 'rgba(229, 187, 173, 0.25)',
    paddingHorizontal: 22,
    paddingTop: 10,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(229, 187, 173, 0.3)',
    alignSelf: 'center',
    marginBottom: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  title: {
    fontFamily: FONTS.serifSemiBold,
    fontSize: 22,
    color: COLORS.textPrimary,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.iconCircleBg,
    borderWidth: 1,
    borderColor: COLORS.iconCircleBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 16,
  },
  photoPreview: {
    width: 68,
    height: 68,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.archBorder,
  },
  swatchPreview: {
    width: 68,
    height: 68,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
  },
  previewMeta: {
    flex: 1,
  },
  hexChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'flex-start',
    backgroundColor: COLORS.cardBg,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  hexDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  hexText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 13,
    color: COLORS.textPrimary,
  },
  sectionLabel: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 11,
    letterSpacing: 1.2,
    color: COLORS.textSecondary,
    marginBottom: 8,
    marginTop: 6,
  },
  input: {
    height: 50,
    backgroundColor: COLORS.inputBg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    paddingHorizontal: 16,
    fontFamily: FONTS.sansRegular,
    fontSize: 14.5,
    color: COLORS.textPrimary,
    marginBottom: 14,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: COLORS.cardBg,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  chipActive: {
    backgroundColor: COLORS.segmentActiveBg,
    borderColor: COLORS.segmentActiveBg,
  },
  chipText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
    color: COLORS.textSecondary,
  },
  chipTextActive: {
    fontFamily: FONTS.sansSemiBold,
    color: COLORS.segmentActiveText,
  },
  saveBtn: {
    marginTop: 8,
    marginBottom: 8,
  },
});
