import React, { useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type {
  AnalyzeMode,
  LookAnalysisResult,
  UndertoneAnalysisResult,
} from '../types/rouge';
import { COLORS } from '../theme/colors';
import { FONTS } from '../theme/typography';
import { useI18n } from '../i18n';
import { useRouge } from '../context/RougeContext';
import {
  analyzeLookFromUri,
  analyzeUndertoneFromUri,
  buildSampleLookAnalysis,
  buildSampleUndertoneAnalysis,
} from '../utils/colorAnalysis';
import { BrandHeader } from '../components/BrandHeader';
import { ArchMirrorCard } from '../components/ArchMirrorCard';
import { GradientButton } from '../components/GradientButton';
import { ConfirmSheetModal } from '../components/ConfirmSheetModal';

interface AnalyzeScreenProps {
  mode: AnalyzeMode;
  onChangeMode: (mode: AnalyzeMode) => void;
  onOpenBag: () => void;
  onOpenSettings: () => void;
  onLookAnalyzed: (result: LookAnalysisResult) => void;
  onUndertoneAnalyzed: (result: UndertoneAnalysisResult) => void;
}

export const AnalyzeScreen: React.FC<AnalyzeScreenProps> = ({
  mode,
  onChangeMode,
  onOpenBag,
  onOpenSettings,
  onLookAnalyzed,
  onUndertoneAnalyzed,
}) => {
  const { t } = useI18n();
  const { bagItems, triggerHaptic } = useRouge();
  const insets = useSafeAreaInsets();
  const [analyzing, setAnalyzing] = useState(false);
  const [modalState, setModalState] = useState<{
    visible: boolean;
    title: string;
    body: string;
    allowGallery: boolean;
    canOpenSettings: boolean;
  }>({ visible: false, title: '', body: '', allowGallery: false, canOpenSettings: false });

  const processImage = async (uri: string) => {
    setAnalyzing(true);
    try {
      if (mode === 'look') {
        const result = await analyzeLookFromUri(uri);
        triggerHaptic('success');
        onLookAnalyzed(result);
      } else {
        const result = await analyzeUndertoneFromUri(uri);
        triggerHaptic('success');
        onUndertoneAnalyzed(result);
      }
    } catch {
      triggerHaptic('warning');
      setModalState({
        visible: true,
        title: t('analysis_error_title'),
        body: t('analysis_error_body'),
        allowGallery: true,
        canOpenSettings: false,
      });
    } finally {
      setAnalyzing(false);
    }
  };

  const openSample = () => {
    setModalState((prev) => ({ ...prev, visible: false }));
    triggerHaptic('light');
    if (mode === 'look') {
      onLookAnalyzed(buildSampleLookAnalysis());
    } else {
      onUndertoneAnalyzed(buildSampleUndertoneAnalysis());
    }
  };

  const handleOpenDeviceSettings = () => {
    setModalState((prev) => ({ ...prev, visible: false }));
    Linking.openSettings().catch(() => undefined);
  };

  const handlePickGallery = async () => {
    triggerHaptic('light');
    setModalState((prev) => ({ ...prev, visible: false }));
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        setModalState({
          visible: true,
          title: t('perm_gallery_title'),
          body: t('perm_gallery_body'),
          allowGallery: false,
          canOpenSettings: perm.canAskAgain === false,
        });
        return;
      }
      const picked = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 0.85,
      });
      if (!picked.canceled && picked.assets[0]?.uri) {
        await processImage(picked.assets[0].uri);
      }
    } catch {
      setModalState({
        visible: true,
        title: t('perm_gallery_title'),
        body: t('perm_gallery_body'),
        allowGallery: false,
        canOpenSettings: false,
      });
    }
  };

  const handleTakePhoto = async () => {
    triggerHaptic('light');
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        setModalState({
          visible: true,
          title: t('perm_camera_title'),
          body: t('perm_camera_body'),
          allowGallery: true,
          canOpenSettings: perm.canAskAgain === false,
        });
        return;
      }
      const captured = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        cameraType:
          mode === 'undertone'
            ? ImagePicker.CameraType.front
            : ImagePicker.CameraType.back,
        quality: 0.85,
      });
      if (!captured.canceled && captured.assets[0]?.uri) {
        await processImage(captured.assets[0].uri);
      }
    } catch {
      setModalState({
        visible: true,
        title: t('perm_camera_title'),
        body: t('perm_camera_body'),
        allowGallery: true,
        canOpenSettings: false,
      });
    }
  };

  const isLook = mode === 'look';

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <BrandHeader onPressSettings={onOpenSettings} />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 12) + 86 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.heroTitle}>
          {isLook ? t('analyze_look_title') : t('analyze_undertone_title')}
        </Text>

        {/* Segmented Control */}
        <View style={styles.segmentTrack}>
          <Pressable
            onPress={() => {
              triggerHaptic('light');
              onChangeMode('look');
            }}
            style={[styles.segmentBtn, isLook && styles.segmentBtnActive]}
            accessibilityRole="button"
          >
            <Text
              numberOfLines={2}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
              style={[styles.segmentText, isLook && styles.segmentTextActive]}
            >
              {t('analyze_seg_look')}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              triggerHaptic('light');
              onChangeMode('undertone');
            }}
            style={[styles.segmentBtn, !isLook && styles.segmentBtnActive]}
            accessibilityRole="button"
          >
            <Text
              numberOfLines={2}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
              style={[styles.segmentText, !isLook && styles.segmentTextActive]}
            >
              {t('analyze_seg_undertone')}
            </Text>
          </Pressable>
        </View>

        {/* Vanity Arch Card */}
        <View style={styles.archWrap}>
          <ArchMirrorCard>
            {!isLook ? (
              <View style={styles.sunIconWrap}>
                <Ionicons name="sunny-outline" size={28} color={COLORS.brandText} />
              </View>
            ) : null}

            <Text style={styles.archTitle}>
              {isLook
                ? t('analyze_look_arch_title')
                : t('analyze_undertone_arch_title')}
            </Text>
            <Text style={styles.archSub}>
              {isLook
                ? t('analyze_look_arch_sub')
                : t('analyze_undertone_arch_sub')}
            </Text>

            {analyzing ? (
              <View style={styles.loadingBox}>
                <ActivityIndicator size="large" color={COLORS.ctaMid} />
                <Text style={styles.loadingText}>
                  {isLook
                    ? t('analyze_loading_look')
                    : t('analyze_loading_undertone')}
                </Text>
              </View>
            ) : (
              <View style={styles.archButtons}>
                <GradientButton
                  label={t('analyze_pick_gallery')}
                  onPress={handlePickGallery}
                />
                <Pressable
                  onPress={handleTakePhoto}
                  style={({ pressed }) => [
                    styles.secondaryBtn,
                    pressed && styles.pressed,
                  ]}
                  accessibilityRole="button"
                >
                  <Text style={styles.secondaryBtnText}>
                    {isLook
                      ? t('analyze_take_photo')
                      : t('analyze_take_selfie')}
                  </Text>
                </Pressable>
              </View>
            )}
          </ArchMirrorCard>
        </View>

        {/* Compact Bag Status Card (shown in look mode, matching screenshot 1) */}
        {isLook ? (
          <Pressable
            onPress={() => {
              triggerHaptic('light');
              onOpenBag();
            }}
            style={({ pressed }) => [styles.bagCard, pressed && styles.pressed]}
            accessibilityRole="button"
          >
            <View style={styles.bagIconCircle}>
              <Ionicons
                name="bag-outline"
                size={20}
                color={COLORS.brandText}
              />
            </View>
            <View style={styles.bagTextWrap}>
              <Text style={styles.bagTitle}>
                {bagItems.length === 0
                  ? t('analyze_bag_empty_title')
                  : t('analyze_bag_count_title', { count: bagItems.length })}
              </Text>
              <Text style={styles.bagSub}>
                {bagItems.length === 0
                  ? t('analyze_bag_empty_sub')
                  : t('analyze_bag_count_sub')}
              </Text>
            </View>
            <Text style={styles.bagAction}>
              {bagItems.length === 0
                ? t('common_add_short')
                : t('analyze_bag_manage')}
            </Text>
          </Pressable>
        ) : null}
      </ScrollView>

      <ConfirmSheetModal
        visible={modalState.visible}
        title={modalState.title}
        body={modalState.body}
        confirmLabel={t('common_preview_sample')}
        secondaryActionLabel={
          modalState.canOpenSettings
            ? t('common_open_settings')
            : modalState.allowGallery
            ? t('common_try_gallery')
            : undefined
        }
        cancelLabel={t('common_cancel')}
        onConfirm={openSample}
        onSecondaryAction={
          modalState.canOpenSettings
            ? handleOpenDeviceSettings
            : modalState.allowGallery
            ? handlePickGallery
            : undefined
        }
        onCancel={() => setModalState((prev) => ({ ...prev, visible: false }))}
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
  heroTitle: {
    fontFamily: FONTS.serifSemiBold,
    fontSize: 30,
    lineHeight: 37,
    color: COLORS.textPrimary,
    marginBottom: 22,
    letterSpacing: -0.2,
  },
  segmentTrack: {
    flexDirection: 'row',
    alignItems: 'stretch',
    backgroundColor: COLORS.segmentTrack,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.segmentBorder,
    padding: 4,
    marginBottom: 24,
  },
  segmentBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  segmentBtnActive: {
    backgroundColor: COLORS.segmentActiveBg,
  },
  segmentText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 13,
    lineHeight: 17,
    color: COLORS.segmentInactiveText,
    textAlign: 'center',
    includeFontPadding: false,
  },
  segmentTextActive: {
    fontFamily: FONTS.sansSemiBold,
    color: COLORS.segmentActiveText,
  },
  archWrap: {
    marginBottom: 20,
  },
  sunIconWrap: {
    marginBottom: 14,
  },
  archTitle: {
    fontFamily: FONTS.serifSemiBold,
    fontSize: 27,
    lineHeight: 34,
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginBottom: 12,
  },
  archSub: {
    fontFamily: FONTS.sansRegular,
    fontSize: 13.5,
    lineHeight: 20,
    color: COLORS.textSecondary,
    textAlign: 'center',
    paddingHorizontal: 6,
    marginBottom: 28,
  },
  archButtons: {
    width: '100%',
    gap: 12,
  },
  secondaryBtn: {
    width: '100%',
    minHeight: 54,
    borderRadius: 999,
    backgroundColor: COLORS.secondaryBg,
    borderWidth: 1,
    borderColor: COLORS.secondaryBorder,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  secondaryBtnText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 15,
    lineHeight: 20,
    color: COLORS.secondaryText,
    textAlign: 'center',
    includeFontPadding: false,
  },
  loadingBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 30,
    gap: 14,
  },
  loadingText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 14,
    color: COLORS.brandText,
    textAlign: 'center',
  },
  bagCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.cardBg,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    paddingHorizontal: 16,
    paddingVertical: 16,
    gap: 14,
  },
  bagIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.iconCircleBg,
    borderWidth: 1,
    borderColor: COLORS.iconCircleBorder,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  bagTextWrap: {
    flex: 1,
  },
  bagTitle: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14.5,
    lineHeight: 19,
    color: COLORS.textPrimary,
    marginBottom: 3,
  },
  bagSub: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12.5,
    color: COLORS.textSecondary,
    lineHeight: 17,
  },
  bagAction: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.ctaStart,
    maxWidth: 108,
    textAlign: 'right',
    flexShrink: 0,
  },
  pressed: {
    opacity: 0.78,
  },
});
