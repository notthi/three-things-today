import * as Haptics from 'expo-haptics';

// 効果音を初期化（将来の拡張用）
export const initializeSounds = async (): Promise<void> => {
  // 効果音ファイルを追加する場合はここで初期化
};

// 剥がす音を再生
export const playPeelSound = async (enabled: boolean): Promise<void> => {
  if (!enabled) return;

  try {
    // Hapticsでフィードバック
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  } catch (error) {
    console.log('Peel feedback skipped:', error);
  }
};

// くしゃっとなる音を再生
export const playCrumpleSound = async (enabled: boolean): Promise<void> => {
  if (!enabled) return;

  try {
    // Hapticsでフィードバック
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  } catch (error) {
    console.log('Crumple feedback skipped:', error);
  }
};

// 触覚フィードバック - 軽いタップ
export const hapticLight = async (enabled: boolean): Promise<void> => {
  if (!enabled) return;
  try {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  } catch (error) {
    console.log('Haptic skipped:', error);
  }
};

// 触覚フィードバック - 中程度
export const hapticMedium = async (enabled: boolean): Promise<void> => {
  if (!enabled) return;
  try {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  } catch (error) {
    console.log('Haptic skipped:', error);
  }
};

// 触覚フィードバック - 強い
export const hapticHeavy = async (enabled: boolean): Promise<void> => {
  if (!enabled) return;
  try {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
  } catch (error) {
    console.log('Haptic skipped:', error);
  }
};

// リソースをクリーンアップ
export const cleanupSounds = async (): Promise<void> => {
  // 将来の効果音リソースクリーンアップ用
};
