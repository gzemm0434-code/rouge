import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import type {
  AppPreferences,
  BagItem,
  SavedEntry,
} from '../types/rouge';

const BAG_STORAGE_KEY = '@rouge_bag_v1';
const SAVED_STORAGE_KEY = '@rouge_saved_v1';
const PREFS_STORAGE_KEY = '@rouge_prefs_v1';

const DEFAULT_PREFS: AppPreferences = {
  hapticsEnabled: true,
  autoBagMatch: true,
};

interface RougeContextValue {
  isHydrated: boolean;
  bagItems: BagItem[];
  savedEntries: SavedEntry[];
  preferences: AppPreferences;
  addBagItems: (items: BagItem[]) => number;
  updateBagItem: (item: BagItem) => void;
  removeBagItem: (id: string) => void;
  clearBag: () => void;
  isEntrySaved: (id: string) => boolean;
  toggleSaveEntry: (entry: SavedEntry) => boolean;
  removeSavedEntry: (id: string) => void;
  clearSaved: () => void;
  updatePreferences: (patch: Partial<AppPreferences>) => void;
  triggerHaptic: (type?: 'light' | 'success' | 'warning') => void;
}

const RougeContext = createContext<RougeContextValue | null>(null);

export const RougeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isHydrated, setIsHydrated] = useState(false);
  const [bagItems, setBagItems] = useState<BagItem[]>([]);
  const [savedEntries, setSavedEntries] = useState<SavedEntry[]>([]);
  const [preferences, setPreferences] = useState<AppPreferences>(DEFAULT_PREFS);

  useEffect(() => {
    let mounted = true;
    Promise.all([
      AsyncStorage.getItem(BAG_STORAGE_KEY),
      AsyncStorage.getItem(SAVED_STORAGE_KEY),
      AsyncStorage.getItem(PREFS_STORAGE_KEY),
    ])
      .then(([rawBag, rawSaved, rawPrefs]) => {
        if (!mounted) return;
        if (rawBag) {
          const parsed = JSON.parse(rawBag);
          if (Array.isArray(parsed)) setBagItems(parsed);
        }
        if (rawSaved) {
          const parsed = JSON.parse(rawSaved);
          if (Array.isArray(parsed)) setSavedEntries(parsed);
        }
        if (rawPrefs) {
          const parsed = JSON.parse(rawPrefs);
          if (parsed && typeof parsed === 'object') {
            setPreferences({ ...DEFAULT_PREFS, ...parsed });
          }
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (mounted) setIsHydrated(true);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const persist = useCallback((key: string, value: unknown) => {
    AsyncStorage.setItem(key, JSON.stringify(value)).catch(() => undefined);
  }, []);

  const triggerHaptic = useCallback(
    (type: 'light' | 'success' | 'warning' = 'light') => {
      if (!preferences.hapticsEnabled) return;
      try {
        if (type === 'success') {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
        } else if (type === 'warning') {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => undefined);
        } else {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
        }
      } catch {
        // ignore unsupported platform haptic errors
      }
    },
    [preferences.hapticsEnabled]
  );

  const addBagItems = useCallback(
    (incoming: BagItem[]): number => {
      const existingNames = new Set(bagItems.map((item) => item.name.trim().toLocaleLowerCase()));
      const unique: BagItem[] = [];
      for (const item of incoming) {
        const key = item.name.trim().toLocaleLowerCase();
        if (!key || existingNames.has(key)) continue;
        existingNames.add(key);
        unique.push(item);
      }
      if (unique.length === 0) return 0;
      const next = [...unique, ...bagItems];
      setBagItems(next);
      persist(BAG_STORAGE_KEY, next);
      return unique.length;
    },
    [bagItems, persist]
  );

  const updateBagItem = useCallback(
    (updated: BagItem) => {
      setBagItems((prev) => {
        const next = prev.map((item) => (item.id === updated.id ? updated : item));
        persist(BAG_STORAGE_KEY, next);
        return next;
      });
    },
    [persist]
  );

  const removeBagItem = useCallback(
    (id: string) => {
      setBagItems((prev) => {
        const next = prev.filter((item) => item.id !== id);
        persist(BAG_STORAGE_KEY, next);
        return next;
      });
    },
    [persist]
  );

  const clearBag = useCallback(() => {
    setBagItems([]);
    persist(BAG_STORAGE_KEY, []);
  }, [persist]);

  const isEntrySaved = useCallback(
    (id: string) => savedEntries.some((entry) => entry.id === id),
    [savedEntries]
  );

  const toggleSaveEntry = useCallback(
    (entry: SavedEntry): boolean => {
      const exists = savedEntries.some((item) => item.id === entry.id);
      const next = exists ? savedEntries.filter((item) => item.id !== entry.id) : [entry, ...savedEntries];
      setSavedEntries(next);
      persist(SAVED_STORAGE_KEY, next);
      return !exists;
    },
    [savedEntries, persist]
  );

  const removeSavedEntry = useCallback(
    (id: string) => {
      setSavedEntries((prev) => {
        const next = prev.filter((item) => item.id !== id);
        persist(SAVED_STORAGE_KEY, next);
        return next;
      });
    },
    [persist]
  );

  const clearSaved = useCallback(() => {
    setSavedEntries([]);
    persist(SAVED_STORAGE_KEY, []);
  }, [persist]);

  const updatePreferences = useCallback(
    (patch: Partial<AppPreferences>) => {
      setPreferences((prev) => {
        const next = { ...prev, ...patch };
        persist(PREFS_STORAGE_KEY, next);
        return next;
      });
    },
    [persist]
  );

  const value = useMemo(
    () => ({
      isHydrated,
      bagItems,
      savedEntries,
      preferences,
      addBagItems,
      updateBagItem,
      removeBagItem,
      clearBag,
      isEntrySaved,
      toggleSaveEntry,
      removeSavedEntry,
      clearSaved,
      updatePreferences,
      triggerHaptic,
    }),
    [
      isHydrated,
      bagItems,
      savedEntries,
      preferences,
      addBagItems,
      updateBagItem,
      removeBagItem,
      clearBag,
      isEntrySaved,
      toggleSaveEntry,
      removeSavedEntry,
      clearSaved,
      updatePreferences,
      triggerHaptic,
    ]
  );

  return <RougeContext.Provider value={value}>{children}</RougeContext.Provider>;
};

export function useRouge(): RougeContextValue {
  const ctx = useContext(RougeContext);
  if (!ctx) throw new Error('useRouge must be used inside RougeProvider');
  return ctx;
}
