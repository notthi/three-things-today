// 広告削除の状態を扱うフック（共通／Web フォールバック）。
// Web など広告非対応の環境では広告を出さないので removeAds=true（＝広告なし）として扱う。
// ネイティブ実機では useRemoveAds.native.ts が使われ、RevenueCat と連携する。

export interface RemoveAdsState {
  removeAds: boolean;
  loading: boolean;
  canPurchase: boolean;
  purchaseRemoveAds: () => Promise<void>;
  restorePurchases: () => Promise<void>;
}

export const useRemoveAds = (): RemoveAdsState => ({
  removeAds: true,
  loading: false,
  canPurchase: false,
  purchaseRemoveAds: async () => {},
  restorePurchases: async () => {},
});
