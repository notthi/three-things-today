import { useState, useEffect, useCallback } from 'react';
import {
  Task,
  BoardId,
  DEFAULT_BOARD,
  saveTasks,
  loadTasks,
  saveLastDate,
  getToday,
  shouldResetTasks,
  addHistoryEntry,
  removeHistoryEntry,
} from '../utils/storage';
import { useSettings } from './useSettings';

export const useTasks = (board: BoardId = DEFAULT_BOARD) => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  // 直前に完了したタスク（「戻す」用に一時保持）
  const [lastCompleted, setLastCompleted] = useState<Task | null>(null);
  const { settings } = useSettings();

  // タスクの読み込みとリセットチェック（ボードごとに独立）
  useEffect(() => {
    let cancelled = false;
    const initTasks = async () => {
      setLoading(true);
      setLastCompleted(null);
      const needsReset = await shouldResetTasks(board, settings.resetHour);

      if (needsReset) {
        // 日付が変わっていたらリセット
        if (!cancelled) setTasks([]);
        await saveTasks(board, []);
        await saveLastDate(board, getToday(settings.resetHour));
      } else {
        // そのまま読み込み
        const loadedTasks = await loadTasks(board);
        if (!cancelled) setTasks(loadedTasks);
      }
      if (!cancelled) setLoading(false);
    };

    initTasks();
    return () => {
      cancelled = true;
    };
  }, [board, settings.resetHour]);

  // タスクを追加
  const addTask = useCallback(async (text: string) => {
    if (!text.trim()) return;

    const newTask: Task = {
      id: Date.now().toString(),
      text: text.trim(),
      completed: false,
      createdAt: new Date().toISOString(),
    };

    const updatedTasks = [...tasks, newTask];
    setTasks(updatedTasks);
    await saveTasks(board, updatedTasks);
    await saveLastDate(board, getToday(settings.resetHour));
  }, [board, tasks, settings.resetHour]);

  // 複数タスクを一括追加
  const addMultipleTasks = useCallback(async (texts: string[]) => {
    const newTasks: Task[] = texts
      .filter(text => text.trim())
      .map((text, index) => ({
        id: (Date.now() + index).toString(),
        text: text.trim(),
        completed: false,
        createdAt: new Date().toISOString(),
      }));

    if (newTasks.length === 0) return;

    const updatedTasks = [...tasks, ...newTasks];
    setTasks(updatedTasks);
    await saveTasks(board, updatedTasks);
    await saveLastDate(board, getToday(settings.resetHour));
  }, [board, tasks, settings.resetHour]);

  // タスクを完了（削除＋履歴に記録）
  const completeTask = useCallback(async (id: string) => {
    const completed = tasks.find(task => task.id === id) ?? null;
    const updatedTasks = tasks.filter(task => task.id !== id);
    setTasks(updatedTasks);
    setLastCompleted(completed);
    await saveTasks(board, updatedTasks);
    if (completed) {
      await addHistoryEntry(board, {
        id: completed.id,
        text: completed.text,
        completedAt: new Date().toISOString(),
      });
    }
  }, [board, tasks]);

  // 直前の完了を取り消して復活（履歴からも削除）
  const undoLastComplete = useCallback(async () => {
    if (!lastCompleted) return;
    const updatedTasks = [...tasks, lastCompleted];
    setTasks(updatedTasks);
    await removeHistoryEntry(board, lastCompleted.id);
    setLastCompleted(null);
    await saveTasks(board, updatedTasks);
    await saveLastDate(board, getToday(settings.resetHour));
  }, [board, lastCompleted, tasks, settings.resetHour]);

  // 「戻す」の表示を消す（復活せずに確定）
  const clearLastCompleted = useCallback(() => {
    setLastCompleted(null);
  }, []);

  // すべてのタスクをリセット
  const resetAllTasks = useCallback(async () => {
    setTasks([]);
    setLastCompleted(null);
    await saveTasks(board, []);
    await saveLastDate(board, getToday(settings.resetHour));
  }, [board, settings.resetHour]);

  // タスク数の空き
  const remainingSlots = settings.maxTasks - tasks.length;
  const hasRemainingSlots = remainingSlots > 0;
  const hasTasks = tasks.length > 0;

  return {
    tasks,
    loading,
    addTask,
    addMultipleTasks,
    completeTask,
    lastCompleted,
    undoLastComplete,
    clearLastCompleted,
    resetAllTasks,
    remainingSlots,
    hasRemainingSlots,
    hasTasks,
    maxTasks: settings.maxTasks,
  };
};
