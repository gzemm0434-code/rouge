import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { LanguageCode, LanguageMeta, TranslationDictionary, TranslationKey } from './types';
import { tr } from './locales/tr';
import { en } from './locales/en';
import { de } from './locales/de';
import { fr } from './locales/fr';
import { es } from './locales/es';
import { it } from './locales/it';
import { nl } from './locales/nl';
import { sv } from './locales/sv';
import { nb } from './locales/nb';
import { da } from './locales/da';
import { ja } from './locales/ja';
import { ko } from './locales/ko';
import { pt } from './locales/pt';

const STORAGE_KEY = '@rouge_language_v1';

export const SUPPORTED_LANGUAGES: LanguageMeta[] = [
  { code: 'en', nativeName: 'English', englishName: 'English', regionLabel: 'US / UK / CA / AU / NZ', flag: '🇺🇸', bcp47: 'en-US' },
  { code: 'tr', nativeName: 'Türkçe', englishName: 'Turkish', regionLabel: 'Türkiye', flag: '🇹🇷', bcp47: 'tr-TR' },
  { code: 'de', nativeName: 'Deutsch', englishName: 'German', regionLabel: 'DE / AT / CH', flag: '🇩🇪', bcp47: 'de-DE' },
  { code: 'fr', nativeName: 'Français', englishName: 'French', regionLabel: 'FR / CA / CH / BE', flag: '🇫🇷', bcp47: 'fr-FR' },
  { code: 'es', nativeName: 'Español', englishName: 'Spanish', regionLabel: 'ES / US', flag: '🇪🇸', bcp47: 'es-ES' },
  { code: 'it', nativeName: 'Italiano', englishName: 'Italian', regionLabel: 'Italia', flag: '🇮🇹', bcp47: 'it-IT' },
  { code: 'nl', nativeName: 'Nederlands', englishName: 'Dutch', regionLabel: 'NL / BE', flag: '🇳🇱', bcp47: 'nl-NL' },
  { code: 'sv', nativeName: 'Svenska', englishName: 'Swedish', regionLabel: 'Sverige', flag: '🇸🇪', bcp47: 'sv-SE' },
  { code: 'nb', nativeName: 'Norsk', englishName: 'Norwegian', regionLabel: 'Norge', flag: '🇳🇴', bcp47: 'nb-NO' },
  { code: 'da', nativeName: 'Dansk', englishName: 'Danish', regionLabel: 'Danmark', flag: '🇩🇰', bcp47: 'da-DK' },
  { code: 'ja', nativeName: '日本語', englishName: 'Japanese', regionLabel: '日本', flag: '🇯🇵', bcp47: 'ja-JP' },
  { code: 'ko', nativeName: '한국어', englishName: 'Korean', regionLabel: '대한민국', flag: '🇰🇷', bcp47: 'ko-KR' },
  { code: 'pt', nativeName: 'Português', englishName: 'Portuguese', regionLabel: 'PT / BR', flag: '🇵🇹', bcp47: 'pt-PT' },
];

const DICTIONARIES: Record<LanguageCode, TranslationDictionary> = {
  tr,
  en,
  de,
  fr,
  es,
  it,
  nl,
  sv,
  nb,
  da,
  ja,
  ko,
  pt,
};

export function getLanguageMeta(code: LanguageCode): LanguageMeta {
  return SUPPORTED_LANGUAGES.find((item) => item.code === code) ?? SUPPORTED_LANGUAGES[0];
}

interface I18nContextValue {
  language: LanguageCode;
  languageMeta: LanguageMeta;
  setLanguage: (code: LanguageCode) => Promise<void>;
  t: (key: TranslationKey, params?: Record<string, string | number>) => string;
  formatDate: (isoString: string) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function translateFor(
  code: LanguageCode,
  key: TranslationKey,
  params?: Record<string, string | number>
): string {
  const dict = DICTIONARIES[code] ?? en;
  const template = dict[key] ?? en[key] ?? key;
  if (!params) return template;
  return Object.entries(params).reduce(
    (acc, [paramKey, val]) => acc.replace(new RegExp(`\\{${paramKey}\\}`, 'g'), String(val)),
    template
  );
}

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<LanguageCode>('en');

  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((stored) => {
        if (!mounted || !stored) return;
        const found = SUPPORTED_LANGUAGES.find((item) => item.code === stored);
        if (found) setLanguageState(found.code);
      })
      .catch(() => undefined);
    return () => {
      mounted = false;
    };
  }, []);

  const setLanguage = useCallback(async (code: LanguageCode) => {
    setLanguageState(code);
    try {
      await AsyncStorage.setItem(STORAGE_KEY, code);
    } catch {
      // ignore storage errors
    }
  }, []);

  const languageMeta = useMemo(() => getLanguageMeta(language), [language]);

  const t = useCallback(
    (key: TranslationKey, params?: Record<string, string | number>) =>
      translateFor(language, key, params),
    [language]
  );

  const formatDate = useCallback(
    (isoString: string) => {
      const d = new Date(isoString);
      if (Number.isNaN(d.getTime())) return '';
      try {
        return new Intl.DateTimeFormat(languageMeta.bcp47, {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        }).format(d);
      } catch {
        return `${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}`;
      }
    },
    [languageMeta.bcp47]
  );

  const value = useMemo(
    () => ({ language, languageMeta, setLanguage, t, formatDate }),
    [language, languageMeta, setLanguage, t, formatDate]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider');
  return ctx;
}
