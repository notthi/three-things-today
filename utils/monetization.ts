import { Platform } from 'react-native';

// ===== 収益化の設定値 =====
// ⚠️ TODO: リリース前に各IDを本番のものへ差し替えること。
//   - AdMob: app.json の react-native-google-mobile-ads プラグイン（androidAppId / iosAppId）も本番IDに
//   - RevenueCat: 下の API キーをダッシュボードのものに
//   - ストア: 「広告削除」の非消費型アイテムを Google Play / App Store に登録し、
//     RevenueCat の Entitlement( remove_ads ) に紐付ける

// RevenueCat の公開APIキー（プラットフォーム別）。未設定なら課金機能は無効化される。
export const REVENUECAT_API_KEY: string =
  Platform.select({
    ios: '', // TODO: appl_xxx
    android: '', // TODO: goog_xxx
    default: '',
  }) ?? '';

// 「広告を消す」エンタイトルメント識別子（RevenueCat 側で設定する名前と一致させる）
export const REMOVE_ADS_ENTITLEMENT = 'remove_ads';

// RevenueCat の課金は設定済みか
export const isPurchasesConfigured = REVENUECAT_API_KEY.length > 0;
