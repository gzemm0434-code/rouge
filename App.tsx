import React, { useCallback, useEffect, useState } from 'react';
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
import { ToastBanner } from './src/components/ToastBanner';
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
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  const dismissToast = useCallback(() => {
    setToast(null);
  }, []);

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(COLORS.bgBottom).catch(() => undefined);
  }, []);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (route.name === 'look_result' || route.name === 'undertone_result') {
        setActiveTab(route.returnTab);
        setRoute({ name: 'tabs' });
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
  }, [route, activeTab]);

  const handleOpenSavedEntry = (entry: SavedEntry) => {
    if (entry.type === 'look') {
      setRoute({ name: 'look_result', result: entry, returnTab: 'saved' });
    } else {
      setRoute({ name: 'undertone_result', result: entry, returnTab: 'saved' });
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
              setRoute({ name: 'look_result', result: res, returnTab: activeTab })
            }
            onPreviewPalette={(res) =>
              setRoute({ name: 'undertone_result', result: res, returnTab: activeTab })
            }
            onShowToast={showToast}
          />
        ) : route.name === 'look_result' ? (
          <LookResultScreen
            result={route.result}
            onBack={() => {
              setActiveTab(route.returnTab);
              setRoute({ name: 'tabs' });
            }}
            onAnalyzeAnother={() => {
              setAnalyzeMode('look');
              setActiveTab('analyze');
              setRoute({ name: 'tabs' });
            }}
            onShowToast={showToast}
          />
        ) : route.name === 'undertone_result' ? (
          <UndertoneResultScreen
            result={route.result}
            onBack={() => {
              setActiveTab(route.returnTab);
              setRoute({ name: 'tabs' });
            }}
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
                    returnTab: 'analyze',
                  })
                }
                onUndertoneAnalyzed={(res) =>
                  setRoute({
                    name: 'undertone_result',
                    result: res,
                    returnTab: 'analyze',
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

      <ToastBanner message={toast} onDismiss={dismissToast} />
    </ScreenBackground>
  );
}

export default function App() {
  useFonts({
    PlayfairDisplay_400Regular,
    PlayfairDisplay_500Medium,
    PlayfairDisplay_600SemiBold,
    PlayfairDisplay_700Bold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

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
});
