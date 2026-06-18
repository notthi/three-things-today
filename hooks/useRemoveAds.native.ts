import { useState, useEffect, useCallback } from 'react';
import { Alert } from 'react-native';
import Purchases, { CustomerInfo } from 'react-native-purchases';
import {
  REVENUECAT_API_KEY,
  REMOVE_ADS_ENTITLEMENT,
  isPurchasesConfigured,
} from '../utils/monetization';
import type { RemoveAdsState } from './useRemoveAds';

let configured = false;
const ensureConfigured = () => {
  if (configured || !isPurchasesConfigured) return;
  Purchases.configure({ apiKey: REVENUECAT_API_KEY });
  configured = true;
};

const hasRemoveAds = (info: CustomerInfo) =>
  info.entitlements.active[REMOVE_ADS_ENTITLEMENT] !== undefined;

export const useRemoveAds = (): RemoveAdsState => {
  const [removeAds, setRemoveAds] = useState(false);
  const [loading, setLoading] = useState(isPurchasesConfigured);

  useEffect(() => {
    if (!isPurchasesConfigured) {
      setLoading(false);
      return;
    }
    ensureConfigured();
    let cancelled = false;

    (async () => {
      try {
        const info = await Purchases.getCustomerInfo();
        if (!cancelled) setRemoveAds(hasRemoveAds(info));
      } catch {
        // 取得失敗時は広告ありのまま
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    const listener = (info: CustomerInfo) => setRemoveAds(hasRemoveAds(info));
    Purchases.addCustomerInfoUpdateListener(listener);
    return () => {
      cancelled = true;
      Purchases.removeCustomerInfoUpdateListener(listener);
    };
  }, []);

  const purchaseRemoveAds = useCallback(async () => {
    if (!isPurchasesConfigured) {
      Alert.alert('準備中', '購入は現在ご利用いただけません');
      return;
    }
    try {
      const offerings = await Purchases.getOfferings();
      const pkg = offerings.current?.availablePackages?.[0];
      if (!pkg) {
        Alert.alert('エラー', '商品が見つかりませんでした');
        return;
      }
      const { customerInfo } = await Purchases.purchasePackage(pkg);
      setRemoveAds(hasRemoveAds(customerInfo));
    } catch (e: any) {
      if (!e?.userCancelled) {
        Alert.alert('購入できませんでした', e?.message ?? '時間をおいて再度お試しください');
      }
    }
  }, []);

  const restorePurchases = useCallback(async () => {
    if (!isPurchasesConfigured) return;
    try {
      const info = await Purchases.restorePurchases();
      const restored = hasRemoveAds(info);
      setRemoveAds(restored);
      Alert.alert(
        restored ? '復元しました' : '購入が見つかりません',
        restored ? '広告を非表示にしました' : '復元できる購入はありませんでした'
      );
    } catch (e: any) {
      Alert.alert('復元できませんでした', e?.message ?? '');
    }
  }, []);

  return {
    removeAds,
    loading,
    canPurchase: isPurchasesConfigured,
    purchaseRemoveAds,
    restorePurchases,
  };
};
