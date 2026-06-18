# 今日やる3つ - 仕様書

## 概要
付箋をピンで留めるコルクボード風のミニマルToDoアプリ。
毎日リセットされる潔い設計で、1日のタスクに集中できる。

## コンセプト
- 1日に3つ（設定で1〜7に変更可能）のタスクに絞る
- ピンを枠に持っていくとタスク完了（剥がす体験）
- 位置で優先度を管理（上にあるものが優先）
- 整列機能で優先順位を可視化

## 実装済み機能

### 入力画面
- タスク入力欄（設定したタスク数分）
- 「今日を始める」ボタン
- 既存タスクがある場合は直接ボード画面へ

### ボード画面
- コルクボード風背景（木枠フレーム付き）
- ピン付き付箋の表示
- 付箋の自由移動（ドラッグ）
- 枠へドラッグで完了（落下アニメーション）
- 整列ボタン（Y座標順で重ねて表示）
- タスク追加モーダル
- 全完了時のメッセージ表示

### 設定画面
- タスク数（1〜7）
- リセット時刻（0〜5時）
- ご褒美機能 ON/OFF + ご褒美テキスト設定
- 効果音 ON/OFF
- 触覚フィードバック ON/OFF
- 今日のタスクをリセット

### ご褒美機能
- 設定でON/OFFを切り替え
- ご褒美の内容をテキストで設定可能
- 全タスク完了時におめでとう画面にご褒美を表示
- やる気の出るタイプの人向け機能

### データ管理
- AsyncStorageでタスク永続化
- 設定の永続化
- 日付変更時の自動リセット

## 将来の実装予定

### ウィジェット機能（優先度：高）
**目的**: ホーム画面で最優先タスクを常に確認できる

**仕様**:
- 最上位（最も優先度の高い）タスクを表示
- タップでアプリを開く
- タスク完了時に次のタスクを表示

**実装要件**:
- expo-widgets または ネイティブ実装
- App Group（iOS）/ SharedPreferences（Android）でデータ共有
- Development Build（EAS Build）が必要
- Expo Goでは動作しない

**iOS ウィジェットサイズ**:
- Small（2×2）: タスク名のみ
- Medium（4×2）: タスク名 + 残りタスク数

**Android ウィジェット**:
- 4×1 サイズ: タスク名 + 残りタスク数

### 効果音（優先度：中）
- ピンが外れる音（ペリッ）
- 落下音（くしゃっ）
- assets/sounds/ に配置

### 手書き風フォント（優先度：低）
- 日本語対応の手書きフォント
- assets/fonts/ に配置
- app.json で設定

### ダークモード対応（優先度：低）
- システム設定に連動
- コルクボードを暗めの色に

### アプリアイコン・スプラッシュ（優先度：中）
- コルクボード + ピン + 付箋のデザイン
- assets/ に配置

## 技術スタック
- Framework: Expo (React Native) + TypeScript
- Navigation: expo-router
- Animation: react-native-reanimated
- Gesture: react-native-gesture-handler
- Haptics: expo-haptics
- Storage: @react-native-async-storage/async-storage

## ファイル構成
```
three-things-today/
├── app/
│   ├── _layout.tsx      # ルートレイアウト
│   ├── index.tsx        # 入力画面
│   ├── board.tsx        # ボード画面
│   └── settings.tsx     # 設定画面
├── components/
│   ├── StickyNote.tsx   # 付箋コンポーネント
│   ├── CorkBoard.tsx    # コルクボード背景
│   └── TaskInput.tsx    # タスク入力欄
├── hooks/
│   ├── useTasks.ts      # タスク管理
│   └── useSettings.ts   # 設定管理
├── utils/
│   ├── storage.ts       # AsyncStorage操作
│   ├── sounds.ts        # 効果音・Haptics
│   └── constants.ts     # 定数定義
└── assets/
    ├── sounds/          # 効果音
    └── fonts/           # フォント
```

## ビルド・リリース

### 開発
```bash
npx expo start --clear
```

### EAS Build（本番ビルド）
```bash
# 初回セットアップ
eas build:configure

# iOSビルド
eas build --platform ios

# Androidビルド
eas build --platform android
```

### ストア申請
- iOS: App Store Connect
- Android: Google Play Console

## バージョン履歴
- v1.0.0: 初期リリース（予定）
