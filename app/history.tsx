import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useCurrentBoard } from '../hooks/useCurrentBoard';
import {
  HistoryEntry,
  BOARDS,
  loadHistory,
  clearHistory,
} from '../utils/storage';

const pad = (n: number) => n.toString().padStart(2, '0');

// 完了日時を「今日 / 昨日 / M月D日」のラベルに変換
const dayLabel = (date: Date): string => {
  const today = new Date();
  const start = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diffDays = Math.round((start(today) - start(date)) / 86400000);
  if (diffDays === 0) return '今日';
  if (diffDays === 1) return '昨日';
  return `${date.getMonth() + 1}月${date.getDate()}日`;
};

export default function HistoryScreen() {
  const params = useLocalSearchParams<{ board?: string }>();
  const { board, resolved, multiBoard } = useCurrentBoard(params.board);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const boardLabel = BOARDS.find(b => b.id === board)?.label ?? '';

  const refresh = useCallback(async () => {
    if (!resolved) return;
    const entries = await loadHistory(board);
    setHistory(entries);
    setLoading(false);
  }, [board, resolved]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // 日付ごとにグループ化（履歴は新しい順で保存されている）
  const grouped = useMemo(() => {
    const map = new Map<string, HistoryEntry[]>();
    for (const entry of history) {
      const d = new Date(entry.completedAt);
      const key = `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())}`;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(entry);
    }
    return Array.from(map.entries());
  }, [history]);

  const handleClear = () => {
    Alert.alert(
      '履歴を削除',
      multiBoard ? `「${boardLabel}」の完了履歴をすべて削除しますか？` : '完了履歴をすべて削除しますか？',
      [
        { text: 'キャンセル', style: 'cancel' },
        {
          text: '削除',
          style: 'destructive',
          onPress: async () => {
            await clearHistory(board);
            setHistory([]);
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.closeButton}>
          <Text style={styles.closeText}>閉じる</Text>
        </TouchableOpacity>
        <Text style={styles.title}>完了履歴{multiBoard ? `（${boardLabel}）` : ''}</Text>
        <View style={styles.placeholder} />
      </View>

      {!loading && history.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyEmoji}>📋</Text>
          <Text style={styles.emptyText}>まだ完了したタスクはありません</Text>
          <Text style={styles.emptySubText}>タスクを完了すると、ここに記録されます</Text>
        </View>
      ) : (
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {grouped.map(([dateKey, entries]) => {
            const sample = new Date(entries[0].completedAt);
            return (
              <View key={dateKey} style={styles.dateSection}>
                <View style={styles.dateHeader}>
                  <Text style={styles.dateLabel}>{dayLabel(sample)}</Text>
                  <Text style={styles.dateCount}>{entries.length}件</Text>
                </View>
                {entries.map(entry => {
                  const t = new Date(entry.completedAt);
                  return (
                    <View key={entry.id} style={styles.entryRow}>
                      <Text style={styles.entryCheck}>✓</Text>
                      <Text style={styles.entryText} numberOfLines={2}>
                        {entry.text}
                      </Text>
                      <Text style={styles.entryTime}>
                        {pad(t.getHours())}:{pad(t.getMinutes())}
                      </Text>
                    </View>
                  );
                })}
              </View>
            );
          })}

          {history.length > 0 && (
            <TouchableOpacity style={styles.clearButton} onPress={handleClear}>
              <Text style={styles.clearText}>履歴をすべて削除</Text>
            </TouchableOpacity>
          )}
          <View style={styles.bottomSpacer} />
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#D4A574',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  closeButton: {
    padding: 8,
    minWidth: 60,
  },
  closeText: {
    fontSize: 16,
    color: '#5D4037',
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#5D4037',
  },
  placeholder: {
    minWidth: 60,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  dateSection: {
    marginBottom: 20,
  },
  dateHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    marginTop: 8,
  },
  dateLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: '#8B6914',
  },
  dateCount: {
    fontSize: 13,
    color: '#A0826D',
  },
  entryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFEF0',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  entryCheck: {
    fontSize: 16,
    color: '#43A047',
    fontWeight: '700',
    marginRight: 12,
  },
  entryText: {
    flex: 1,
    fontSize: 15,
    color: '#4A4A4A',
  },
  entryTime: {
    fontSize: 13,
    color: '#A0826D',
    marginLeft: 12,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyEmoji: {
    fontSize: 56,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#5D4037',
    marginBottom: 8,
  },
  emptySubText: {
    fontSize: 14,
    color: '#8B6914',
    textAlign: 'center',
  },
  clearButton: {
    backgroundColor: '#E8D5D0',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 12,
  },
  clearText: {
    color: '#A04040',
    fontSize: 15,
    fontWeight: '500',
  },
  bottomSpacer: {
    height: 40,
  },
});
