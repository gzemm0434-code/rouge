import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  useFonts,
  PlayfairDisplay_400Regular,
  PlayfairDisplay_500Medium,
  PlayfairDisplay_600SemiBold,
  PlayfairDisplay_700Bold,
} from '@expo-google-fonts/playfair-display';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import type { ActiveRoute, AnalyzeMode, MainTab, SavedEntry } from './src/types/rouge';
import { COLORS } from './src/theme/colors';
import { I18nProvider } from './src/i18n';
import { RougeProvider, useRouge } from './src/context/RougeContext';
import { ScreenBackground } from './src/components/ScreenBackground';
import { BottomPillNav } from './src/components/BottomPillNav';
import { ToastBanner, type ToastPayload } from './src/components/ToastBanner';
import { AnalyzeScreen } from './src/screens/AnalyzeScreen';
import { BagScreen } from './src/screens/BagScreen';
import { SavedScreen } from './src/screens/SavedScreen';
import { LookResultScreen } from './src/screens/LookResultScreen';
import { UndertoneResultScreen } from './src/screens/UndertoneResultScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';

function RougeShell() {
  const { triggerHaptic } = useRouge();
  const [activeTab, setActiveTab] = useState<MainTab>('analyze');
  const [analyzeMode, setAnalyzeMode] = useState<AnalyzeMode>('look');
  const [route, setRoute] = useState<ActiveRoute>({ name: 'tabs' });
  const [toast, setToast] = useState<ToastPayload | null>(null);
  const toastIdRef = useRef(0);

  const showToast = useCallback((text: string) => {
    toastIdRef.current += 1;
    setToast({ id: toastIdRef.current, text });
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToast((prev) => (prev && prev.id === id ? null : prev));
  }, []);

  const handleReturnFromResult = useCallback(
    (returnTo: MainTab | 'settings') => {
      if (returnTo === 'settings') {
        setRoute({ name: 'settings' });
      } else {
        setActiveTab(returnTo);
        setRoute({ name: 'tabs' });
      }
    },
    []
  );

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(COLORS.bgBottom).catch(() => undefined);
  }, []);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (route.name === 'look_result' || route.name === 'undertone_result') {
        handleReturnFromResult(route.returnTo);
        return true;
      }
      if (route.name === 'settings') {
        setRoute({ name: 'tabs' });
        return true;
      }
      if (activeTab !== 'analyze') {
        setActiveTab('analyze');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [route, activeTab, handleReturnFromResult]);

  const handleOpenSavedEntry = (entry: SavedEntry) => {
    if (entry.type === 'look') {
      setRoute({ name: 'look_result', result: entry, returnTo: 'saved' });
    } else {
      setRoute({ name: 'undertone_result', result: entry, returnTo: 'saved' });
    }
  };

  return (
    <ScreenBackground>
      <StatusBar style="light" />
      <View style={styles.flex}>
        {route.name === 'settings' ? (
          <SettingsScreen
            onBack={() => setRoute({ name: 'tabs' })}
            onPreviewLook={(res) =>
              setRoute({ name: 'look_result', result: res, returnTo: 'settings' })
            }
            onPreviewPalette={(res) =>
              setRoute({ name: 'undertone_result', result: res, returnTo: 'settings' })
            }
            onShowToast={showToast}
          />
        ) : route.name === 'look_result' ? (
          <LookResultScreen
            key={route.result.id}
            result={route.result}
            onBack={() => handleReturnFromResult(route.returnTo)}
            onAnalyzeAnother={() => {
              setAnalyzeMode('look');
              setActiveTab('analyze');
              setRoute({ name: 'tabs' });
            }}
            onShowToast={showToast}
          />
        ) : route.name === 'undertone_result' ? (
          <UndertoneResultScreen
            key={route.result.id}
            result={route.result}
            onBack={() => handleReturnFromResult(route.returnTo)}
            onShowToast={showToast}
          />
        ) : (
          <>
            {activeTab === 'analyze' ? (
              <AnalyzeScreen
                mode={analyzeMode}
                onChangeMode={setAnalyzeMode}
                onOpenBag={() => setActiveTab('bag')}
                onOpenSettings={() => setRoute({ name: 'settings' })}
                onLookAnalyzed={(res) =>
                  setRoute({
                    name: 'look_result',
                    result: res,
                    returnTo: 'analyze',
                  })
                }
                onUndertoneAnalyzed={(res) =>
                  setRoute({
                    name: 'undertone_result',
                    result: res,
                    returnTo: 'analyze',
                  })
                }
              />
            ) : activeTab === 'bag' ? (
              <BagScreen
                onOpenSettings={() => setRoute({ name: 'settings' })}
                onShowToast={showToast}
              />
            ) : (
              <SavedScreen
                onOpenSettings={() => setRoute({ name: 'settings' })}
                onOpenEntry={handleOpenSavedEntry}
                onShowToast={showToast}
              />
            )}

            <BottomPillNav
              activeTab={activeTab}
              onSelectTab={(tab) => {
                triggerHaptic('light');
                setActiveTab(tab);
              }}
            />
          </>
        )}
      </View>

      <ToastBanner toast={toast} onDismiss={dismissToast} />
    </ScreenBackground>
  );
}

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    PlayfairDisplay_400Regular,
    PlayfairDisplay_500Medium,
    PlayfairDisplay_600SemiBold,
    PlayfairDisplay_700Bold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  if (!fontsLoaded && !fontError) {
    return (
      <View style={styles.splashHold}>
        <StatusBar style="light" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <I18nProvider>
        <RougeProvider>
          <RougeShell />
        </RougeProvider>
      </I18nProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  splashHold: {
    flex: 1,
    backgroundColor: COLORS.bgBottom,
  },
});
