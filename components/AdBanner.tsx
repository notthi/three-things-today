// 広告バナー（共通／Web フォールバック）。
// Web など広告非対応の環境では何も表示しない。ネイティブ実機では AdBanner.native.tsx が使われる。

export interface AdBannerProps {
  removeAds: boolean;
}

export default function AdBanner(_props: AdBannerProps) {
  return null;
}
