// 画面サイズに依存しない静的な寸法

// コルクボードのフレーム幅（これが完了判定エリアになる）
export const FRAME_WIDTH = 20;

// 付箋のサイズ
export const NOTE_HEIGHT = 100;
export const PIN_SIZE = 24;

// 付箋の左右マージンと最大幅（広い画面でも大きくなりすぎないように上限）
export const NOTE_SIDE_MARGIN = 40;
export const MAX_NOTE_WIDTH = 600;

// ヘッダーの高さ
export const HEADER_HEIGHT = 100;

// ボタンエリアの高さ
export const BOTTOM_AREA_HEIGHT = 100;

// 現在のウィンドウ幅から付箋の幅を計算する（ウィンドウ幅に追従）
export const getNoteWidth = (screenWidth: number): number =>
  Math.min(screenWidth - NOTE_SIDE_MARGIN * 2, MAX_NOTE_WIDTH);
