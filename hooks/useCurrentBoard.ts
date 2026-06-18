import { useState, useEffect, useCallback } from 'react';
import {
  BoardId,
  DEFAULT_BOARD,
  loadCurrentBoard,
  saveCurrentBoard,
} from '../utils/storage';
import { useSettings } from './useSettings';

// 表示中のボードを解決する。
// - multiBoard が無効なら常に既定ボード（1ボード方式）。
// - 有効ならルートパラメータ（board）を優先し、無ければ永続化された選択を読み込む。
export const useCurrentBoard = (paramBoard?: string) => {
  const { settings, loading: settingsLoading } = useSettings();
  const validParam: BoardId | null =
    paramBoard === 'work' || paramBoard === 'private' ? paramBoard : null;
  const [persisted, setPersisted] = useState<BoardId | null>(validParam);

  useEffect(() => {
    if (validParam) {
      setPersisted(validParam);
      return;
    }
    let cancelled = false;
    loadCurrentBoard().then(b => {
      if (!cancelled) setPersisted(b);
    });
    return () => {
      cancelled = true;
    };
  }, [validParam]);

  const multiBoard = settings.multiBoard;
  const board: BoardId = multiBoard ? persisted ?? DEFAULT_BOARD : DEFAULT_BOARD;
  const resolved = !settingsLoading && (!multiBoard || persisted !== null);

  const setBoard = useCallback((b: BoardId) => {
    setPersisted(b);
    saveCurrentBoard(b);
  }, []);

  return { board, resolved, multiBoard, setBoard };
};
