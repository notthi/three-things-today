import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StyleSheet } from 'react-native';
import { migrateLegacyData } from '../utils/storage';
import { SettingsProvider } from '../hooks/useSettings';

export default function RootLayout() {
  // 旧バージョンの単一ボードデータを「仕事」ボードへ一度だけ移行
  useEffect(() => {
    migrateLegacyData();
  }, []);

  return (
    <GestureHandlerRootView style={styles.container}>
      <SettingsProvider>
        <Stack />
      </SettingsProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#D4A574',
  },
});
