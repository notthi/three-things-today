import AsyncStorage from '@react-native-async-storage/async-storage';

const SETTINGS_KEY = 'settings';
const CURRENT_BOARD_KEY = 'current_board';
const MIGRATED_KEY = 'migrated_v2_boards';

// ボード（仕事 / プライベート）
export type BoardId = 'work' | 'private';

export const BOARDS: { id: BoardId; label: string }[] = [
  { id: 'work', label: '仕事' },
  { id: 'private', label: 'プライベート' },
];

export const DEFAULT_BOARD: BoardId = 'work';

const tasksKey = (board: BoardId) => `tasks_${board}`;
const lastDateKey = (board: BoardId) => `last_date_${board}`;

export interface Task {
  id: string;
  text: string;
  completed: boolean;
  createdAt: string;
}

export interface Settings {
  maxTasks: number;
  resetHour: number;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  rewardEnabled: boolean;
  rewardText: string;
  multiBoard: boolean;
}

export const defaultSettings: Settings = {
  maxTasks: 3,
  resetHour: 4, // 午前4時にリセット
  soundEnabled: true,
  hapticsEnabled: true,
  rewardEnabled: false,
  rewardText: '好きなお菓子を食べる',
  multiBoard: false, // 初期はシンプルな1ボード方式
};

// 完了したタスクの履歴エントリ
export interface HistoryEntry {
  id: string;
  text: string;
  completedAt: string; // ISO文字列
}

const historyKey = (board: BoardId) => `history_${board}`;
const HISTORY_LIMIT = 200; // ボードごとの保持上限

export const saveTasks = async (board: BoardId, tasks: Task[]): Promise<void> => {
  try {
    await AsyncStorage.setItem(tasksKey(board), JSON.stringify(tasks));
  } catch (error) {
    console.error('Failed to save tasks:', error);
  }
};

export const loadTasks = async (board: BoardId): Promise<Task[]> => {
  try {
    const json = await AsyncStorage.getItem(tasksKey(board));
    return json ? JSON.parse(json) : [];
  } catch (error) {
    console.error('Failed to load tasks:', error);
    return [];
  }
};

export const saveCurrentBoard = async (board: BoardId): Promise<void> => {
  try {
    await AsyncStorage.setItem(CURRENT_BOARD_KEY, board);
  } catch (error) {
    console.error('Failed to save current board:', error);
  }
};

export const loadCurrentBoard = async (): Promise<BoardId> => {
  try {
    const value = await AsyncStorage.getItem(CURRENT_BOARD_KEY);
    return value === 'work' || value === 'private' ? value : DEFAULT_BOARD;
  } catch (error) {
    console.error('Failed to load current board:', error);
    return DEFAULT_BOARD;
  }
};

// 旧バージョン（単一ボード）のデータを「仕事」ボードへ移行
export const migrateLegacyData = async (): Promise<void> => {
  try {
    const done = await AsyncStorage.getItem(MIGRATED_KEY);
    if (done) return;

    const legacyTasks = await AsyncStorage.getItem('tasks');
    if (legacyTasks !== null) {
      await AsyncStorage.setItem(tasksKey('work'), legacyTasks);
      await AsyncStorage.removeItem('tasks');
    }
    const legacyDate = await AsyncStorage.getItem('last_date');
    if (legacyDate !== null) {
      await AsyncStorage.setItem(lastDateKey('work'), legacyDate);
      await AsyncStorage.removeItem('last_date');
    }
    await AsyncStorage.setItem(MIGRATED_KEY, 'true');
  } catch (error) {
    console.error('Failed to migrate legacy data:', error);
  }
};

export const saveSettings = async (settings: Settings): Promise<void> => {
  try {
    await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (error) {
    console.error('Failed to save settings:', error);
  }
};

export const loadSettings = async (): Promise<Settings> => {
  try {
    const json = await AsyncStorage.getItem(SETTINGS_KEY);
    return json ? { ...defaultSettings, ...JSON.parse(json) } : defaultSettings;
  } catch (error) {
    console.error('Failed to load settings:', error);
    return defaultSettings;
  }
};

export const saveLastDate = async (board: BoardId, date: string): Promise<void> => {
  try {
    await AsyncStorage.setItem(lastDateKey(board), date);
  } catch (error) {
    console.error('Failed to save last date:', error);
  }
};

export const loadLastDate = async (board: BoardId): Promise<string | null> => {
  try {
    return await AsyncStorage.getItem(lastDateKey(board));
  } catch (error) {
    console.error('Failed to load last date:', error);
    return null;
  }
};

export const getToday = (resetHour: number = 4): string => {
  const now = new Date();
  // リセット時刻前なら前日として扱う
  if (now.getHours() < resetHour) {
    now.setDate(now.getDate() - 1);
  }
  return now.toISOString().split('T')[0];
};

export const shouldResetTasks = async (
  board: BoardId,
  resetHour: number
): Promise<boolean> => {
  const lastDate = await loadLastDate(board);
  const today = getToday(resetHour);
  return lastDate !== today;
};

// リセット判定込みで、いま有効なタスクを返す（ボード切替時の遷移判定用）
export const getActiveTasks = async (
  board: BoardId,
  resetHour: number
): Promise<Task[]> => {
  const needsReset = await shouldResetTasks(board, resetHour);
  if (needsReset) return [];
  return loadTasks(board);
};

// ===== 完了履歴 =====

export const loadHistory = async (board: BoardId): Promise<HistoryEntry[]> => {
  try {
    const json = await AsyncStorage.getItem(historyKey(board));
    return json ? JSON.parse(json) : [];
  } catch (error) {
    console.error('Failed to load history:', error);
    return [];
  }
};

// 履歴に追加（新しいものが先頭、上限あり）
export const addHistoryEntry = async (
  board: BoardId,
  entry: HistoryEntry
): Promise<void> => {
  try {
    const history = await loadHistory(board);
    const updated = [entry, ...history].slice(0, HISTORY_LIMIT);
    await AsyncStorage.setItem(historyKey(board), JSON.stringify(updated));
  } catch (error) {
    console.error('Failed to add history entry:', error);
  }
};

// 履歴から削除（「戻す」で完了を取り消したとき）
export const removeHistoryEntry = async (
  board: BoardId,
  id: string
): Promise<void> => {
  try {
    const history = await loadHistory(board);
    const updated = history.filter(e => e.id !== id);
    await AsyncStorage.setItem(historyKey(board), JSON.stringify(updated));
  } catch (error) {
    console.error('Failed to remove history entry:', error);
  }
};

export const clearHistory = async (board: BoardId): Promise<void> => {
  try {
    await AsyncStorage.removeItem(historyKey(board));
  } catch (error) {
    console.error('Failed to clear history:', error);
  }
};
