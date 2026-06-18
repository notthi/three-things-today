import { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  Modal,
  useWindowDimensions,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useTasks } from '../hooks/useTasks';
import { useSettings } from '../hooks/useSettings';
import { useCurrentBoard } from '../hooks/useCurrentBoard';
import StickyNote from '../components/StickyNote';
import CorkBoard from '../components/CorkBoard';
import BoardToggle from '../components/BoardToggle';
import AdBanner from '../components/AdBanner';
import { useRemoveAds } from '../hooks/useRemoveAds';
import { hapticLight } from '../utils/sounds';
import {
  FRAME_WIDTH,
  NOTE_HEIGHT,
  HEADER_HEIGHT,
  BOTTOM_AREA_HEIGHT,
  getNoteWidth,
} from '../utils/constants';

interface NotePosition {
  x: number;
  y: number;
  rotation: number;
}

interface TargetPosition {
  x: number;
  y: number;
  zIndex?: number;
}

export default function BoardScreen() {
  const params = useLocalSearchParams<{ board?: string }>();
  const { board, resolved, multiBoard } = useCurrentBoard(params.board);
  const {
    tasks,
    loading,
    hasTasks,
    addTask,
    completeTask,
    lastCompleted,
    undoLastComplete,
    clearLastCompleted,
    hasRemainingSlots,
  } = useTasks(board);
  const { settings } = useSettings();
  const { removeAds } = useRemoveAds();
  const adsVisible = !removeAds;
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const noteWidth = getNoteWidth(screenWidth);
  const [positions, setPositions] = useState<Map<string, NotePosition>>(new Map());
  const [targetPositions, setTargetPositions] = useState<Map<string, TargetPosition>>(new Map());
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTaskText, setNewTaskText] = useState('');
  const [showComplete, setShowComplete] = useState(false);
  const [hasShownComplete, setHasShownComplete] = useState(false);
  // 完了したタスクの位置を一時保持（「戻す」で元の場所に復活させるため）
  const lastPositionsRef = useRef<Map<string, NotePosition>>(new Map());
  // 直前のウィンドウサイズ（リサイズ時に配置を再計算するため）
  const prevDimsRef = useRef({ width: screenWidth, height: screenHeight });

  // タスクが全て完了したら完了画面を表示
  useEffect(() => {
    if (!loading && !hasTasks && !hasShownComplete) {
      setShowComplete(true);
      setHasShownComplete(true);
    }
  }, [loading, hasTasks]);

  // 付箋の初期位置を設定（ウィンドウサイズの変化にも追従）
  useEffect(() => {
    const dimsChanged =
      prevDimsRef.current.width !== screenWidth ||
      prevDimsRef.current.height !== screenHeight;
    prevDimsRef.current = { width: screenWidth, height: screenHeight };

    const newPositions = new Map<string, NotePosition>();
    const topPadding = FRAME_WIDTH + HEADER_HEIGHT;
    const bottomPadding = FRAME_WIDTH + BOTTOM_AREA_HEIGHT;
    const availableHeight = screenHeight - topPadding - bottomPadding;
    const centerX = (screenWidth - noteWidth) / 2;

    tasks.forEach((task, index) => {
      if (!dimsChanged && positions.has(task.id)) {
        // 既存の位置を維持（タスク追加時などに並びを崩さない）
        newPositions.set(task.id, positions.get(task.id)!);
      } else if (!dimsChanged && lastPositionsRef.current.has(task.id)) {
        // 「戻す」で復活したタスクは元の位置に戻す
        newPositions.set(task.id, lastPositionsRef.current.get(task.id)!);
        lastPositionsRef.current.delete(task.id);
      } else {
        // 縦に等間隔で中央寄せに配置（リサイズ時はここで再計算）
        const spacing = Math.min(NOTE_HEIGHT + 20, availableHeight / Math.max(tasks.length, 1));
        const y = topPadding + spacing * index + (Math.random() - 0.5) * 10;
        const x = centerX + (Math.random() - 0.5) * 20;
        const rotation = (Math.random() - 0.5) * 8;

        newPositions.set(task.id, { x, y, rotation });
      }
    });

    setPositions(newPositions);
  }, [tasks.length, screenWidth, screenHeight]);

  const handleNoteComplete = useCallback(async (id: string) => {
    // 「戻す」で元の位置に復活できるよう、完了直前の位置を保存
    const pos = positions.get(id);
    if (pos) {
      lastPositionsRef.current.set(id, pos);
    }
    await completeTask(id);
    // 完了したら目標位置をクリア
    setTargetPositions(prev => {
      const newTargets = new Map(prev);
      newTargets.delete(id);
      return newTargets;
    });
  }, [completeTask, positions]);

  // 完了スナックバーを5秒で自動的に閉じる
  useEffect(() => {
    if (!lastCompleted) return;
    const timer = setTimeout(() => {
      clearLastCompleted();
    }, 5000);
    return () => clearTimeout(timer);
  }, [lastCompleted, clearLastCompleted]);

  const handleUndo = useCallback(async () => {
    await undoLastComplete();
    // 全完了画面が出ていたら閉じて、再度出せるようにする
    setShowComplete(false);
    setHasShownComplete(false);
  }, [undoLastComplete]);

  const handlePositionChange = useCallback((id: string, x: number, y: number) => {
    setPositions(prev => {
      const newPositions = new Map(prev);
      const current = newPositions.get(id);
      if (current) {
        newPositions.set(id, { ...current, x, y });
      }
      return newPositions;
    });
    // 位置が変更されたら目標位置をクリア
    setTargetPositions(prev => {
      const newTargets = new Map(prev);
      newTargets.delete(id);
      return newTargets;
    });
  }, []);

  // 整列機能：現在のY座標順（上にあるものが優先）で並べる
  const handleAlign = useCallback(() => {
    hapticLight(settings.hapticsEnabled);

    // 現在のY座標でソート（上にあるものが先）
    const sortedTasks = [...tasks].sort((a, b) => {
      const posA = positions.get(a.id);
      const posB = positions.get(b.id);
      const yA = posA?.y ?? 0;
      const yB = posB?.y ?? 0;
      return yA - yB;
    });

    const newTargets = new Map<string, TargetPosition>();
    const newPositions = new Map(positions);
    const topY = FRAME_WIDTH + HEADER_HEIGHT + 20;
    const overlap = 30; // 重なり具合（小さいほど重なる）
    const centerX = (screenWidth - noteWidth) / 2;

    // ソート順で上から下に配置
    sortedTasks.forEach((task, index) => {
      const y = topY + (index * overlap);
      newTargets.set(task.id, { x: centerX, y, zIndex: sortedTasks.length - index });

      // positionsも更新（次回の整列時に正しい位置を取得するため）
      const current = newPositions.get(task.id);
      if (current) {
        newPositions.set(task.id, { ...current, x: centerX, y, rotation: 0 });
      }
    });

    setTargetPositions(newTargets);
    setPositions(newPositions);
  }, [tasks, positions, settings.hapticsEnabled, screenWidth, noteWidth]);

  const handleAddTask = async () => {
    if (!newTaskText.trim()) return;
    await hapticLight(settings.hapticsEnabled);
    await addTask(newTaskText);
    setNewTaskText('');
    setShowAddModal(false);
  };

  if (!resolved || loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#8B4513" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CorkBoard />

      {/* ヘッダー */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.settingsButton}
          onPress={() => router.push('/settings')}
        >
          <Text style={styles.settingsIcon}>⚙️</Text>
        </TouchableOpacity>
        {multiBoard ? (
          <BoardToggle
            current={board}
            resetHour={settings.resetHour}
            hapticsEnabled={settings.hapticsEnabled}
          />
        ) : (
          <Text style={styles.title}>今日やること</Text>
        )}
        <TouchableOpacity
          style={styles.alignButton}
          onPress={handleAlign}
        >
          <Text style={styles.alignButtonText}>整列</Text>
        </TouchableOpacity>
      </View>

      {/* 付箋 */}
      {tasks.map((task) => {
        const position = positions.get(task.id);
        const target = targetPositions.get(task.id);
        if (!position) return null;

        return (
          <StickyNote
            key={`${task.id}-${screenWidth}x${screenHeight}`}
            id={task.id}
            text={task.text}
            initialX={position.x}
            initialY={position.y}
            rotation={position.rotation}
            screenWidth={screenWidth}
            screenHeight={screenHeight}
            noteWidth={noteWidth}
            targetX={target?.x}
            targetY={target?.y}
            targetZIndex={target?.zIndex}
            onComplete={handleNoteComplete}
            onPositionChange={handlePositionChange}
            soundEnabled={settings.soundEnabled}
            hapticsEnabled={settings.hapticsEnabled}
          />
        );
      })}

      {/* 追加ボタン（広告表示中は広告の上に持ち上げる） */}
      {hasRemainingSlots && (
        <TouchableOpacity
          style={[styles.addButton, adsVisible && styles.bottomLiftedForAd]}
          onPress={() => setShowAddModal(true)}
          activeOpacity={0.8}
        >
          <Text style={styles.addButtonText}>+ 追加</Text>
        </TouchableOpacity>
      )}

      {/* 完了直後の「戻す」スナックバー */}
      {lastCompleted && (
        <View
          style={[styles.snackbar, adsVisible && styles.bottomLiftedForAd]}
          pointerEvents="box-none"
        >
          <View style={styles.snackbarInner}>
            <Text style={styles.snackbarText} numberOfLines={1}>
              ✅ 「{lastCompleted.text}」を完了
            </Text>
            <TouchableOpacity
              style={styles.snackbarButton}
              onPress={handleUndo}
              activeOpacity={0.7}
            >
              <Text style={styles.snackbarButtonText}>戻す</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* 広告バナー（ネイティブのみ・未購入時のみ表示） */}
      <AdBanner removeAds={removeAds} />

      {/* 完了メッセージ */}
      {showComplete && (
        <View style={styles.completeOverlay}>
          <View style={styles.completeMessage}>
            <Text style={styles.completeEmoji}>🎉</Text>
            <Text style={styles.completeText}>今日のタスク完了！</Text>
            <Text style={styles.completeSubText}>お疲れさまでした</Text>
            {settings.rewardEnabled && settings.rewardText && (
              <View style={styles.rewardContainer}>
                <Text style={styles.rewardLabel}>🎁 今日のご褒美</Text>
                <Text style={styles.rewardText}>{settings.rewardText}</Text>
              </View>
            )}
            <TouchableOpacity
              style={styles.completeButton}
              onPress={() => {
                setShowComplete(false);
                router.replace(`/?board=${board}`);
              }}
            >
              <Text style={styles.completeButtonText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* タスク追加モーダル */}
      <Modal
        visible={showAddModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowAddModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>タスクを追加</Text>
            <TextInput
              style={styles.modalInput}
              value={newTaskText}
              onChangeText={setNewTaskText}
              placeholder="やること"
              placeholderTextColor="#A0826D"
              autoFocus
              maxLength={50}
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalCancelButton}
                onPress={() => {
                  setNewTaskText('');
                  setShowAddModal(false);
                }}
              >
                <Text style={styles.modalCancelText}>キャンセル</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalAddButton, !newTaskText.trim() && styles.modalAddButtonDisabled]}
                onPress={handleAddTask}
                disabled={!newTaskText.trim()}
              >
                <Text style={styles.modalAddText}>追加</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#D4A574',
  },
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 8,
    zIndex: 10,
  },
  settingsButton: {
    padding: 8,
  },
  settingsIcon: {
    fontSize: 24,
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: '#5D4037',
  },
  alignButton: {
    backgroundColor: 'rgba(93, 64, 55, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  alignButtonText: {
    fontSize: 14,
    color: '#5D4037',
    fontWeight: '500',
  },
  addButton: {
    position: 'absolute',
    bottom: 40,
    alignSelf: 'center',
    backgroundColor: '#8B4513',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 4,
    zIndex: 10,
  },
  addButtonText: {
    color: '#FFFEF0',
    fontSize: 16,
    fontWeight: '600',
  },
  snackbar: {
    position: 'absolute',
    bottom: 40,
    left: 20,
    right: 20,
    alignItems: 'center',
    zIndex: 300,
  },
  // 広告バナー表示中に下部UIを持ち上げる量
  bottomLiftedForAd: {
    bottom: 110,
  },
  snackbarInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#3E2723',
    paddingLeft: 20,
    paddingRight: 8,
    paddingVertical: 8,
    borderRadius: 28,
    maxWidth: 400,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  snackbarText: {
    flex: 1,
    color: '#FFFEF0',
    fontSize: 14,
    marginRight: 8,
  },
  snackbarButton: {
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#8B4513',
  },
  snackbarButtonText: {
    color: '#FFFEF0',
    fontSize: 14,
    fontWeight: '700',
  },
  completeOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(212, 165, 116, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 200,
  },
  completeMessage: {
    alignItems: 'center',
    padding: 32,
  },
  completeEmoji: {
    fontSize: 64,
    marginBottom: 16,
  },
  completeText: {
    fontSize: 24,
    fontWeight: '700',
    color: '#5D4037',
    marginBottom: 8,
  },
  completeSubText: {
    fontSize: 16,
    color: '#8B6914',
  },
  rewardContainer: {
    marginTop: 32,
    backgroundColor: '#FFFEF0',
    paddingHorizontal: 24,
    paddingVertical: 20,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  rewardLabel: {
    fontSize: 14,
    color: '#8B6914',
    marginBottom: 8,
  },
  rewardText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#5D4037',
    textAlign: 'center',
  },
  completeButton: {
    marginTop: 32,
    backgroundColor: '#8B4513',
    paddingHorizontal: 48,
    paddingVertical: 14,
    borderRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 4,
  },
  completeButtonText: {
    color: '#FFFEF0',
    fontSize: 18,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  modalContent: {
    backgroundColor: '#FFFEF0',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 320,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#5D4037',
    marginBottom: 16,
    textAlign: 'center',
  },
  modalInput: {
    backgroundColor: '#F5F0E0',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: '#5D4037',
    marginBottom: 20,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  modalCancelButton: {
    flex: 1,
    paddingVertical: 12,
    marginRight: 8,
    borderRadius: 12,
    backgroundColor: '#E0D5C5',
  },
  modalCancelText: {
    color: '#8B6914',
    fontSize: 16,
    fontWeight: '500',
    textAlign: 'center',
  },
  modalAddButton: {
    flex: 1,
    paddingVertical: 12,
    marginLeft: 8,
    borderRadius: 12,
    backgroundColor: '#8B4513',
  },
  modalAddButtonDisabled: {
    backgroundColor: '#A0826D',
  },
  modalAddText: {
    color: '#FFFEF0',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
});
