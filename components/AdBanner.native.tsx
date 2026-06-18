import { useEffect } from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import mobileAds, {
  BannerAd,
  BannerAdSize,
  TestIds,
} from 'react-native-google-mobile-ads';
import type { AdBannerProps } from './AdBanner';

// ⚠️ TODO: 本番のバナー広告ユニットIDに差し替える（AdMob管理画面で作成）
const BANNER_UNIT_ID = __DEV__
  ? TestIds.BANNER
  : Platform.select({
      ios: 'ca-app-pub-0000000000000000/0000000000',
      android: 'ca-app-pub-0000000000000000/0000000000',
      default: TestIds.BANNER,
    })!;

let adsInitialized = false;

export default function AdBanner({ removeAds }: AdBannerProps) {
  useEffect(() => {
    if (!adsInitialized) {
      adsInitialized = true;
      mobileAds().initialize();
    }
  }, []);

  if (removeAds) return null;

  return (
    <View style={styles.container} pointerEvents="box-none">
      <BannerAd unitId={BANNER_UNIT_ID} size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 50,
  },
});
