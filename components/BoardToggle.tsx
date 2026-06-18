import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { BoardId, BOARDS, getActiveTasks, saveCurrentBoard } from '../utils/storage';
import { hapticLight } from '../utils/sounds';

interface BoardToggleProps {
  current: BoardId;
  resetHour: number;
  hapticsEnabled: boolean;
}

// 「仕事 / プライベート」の切替。
// 切替先にタスクがあればボード画面へ、無ければ入力画面へ遷移する。
export default function BoardToggle({ current, resetHour, hapticsEnabled }: BoardToggleProps) {
  const handleSelect = async (target: BoardId) => {
    if (target === current) return;
    await hapticLight(hapticsEnabled);
    await saveCurrentBoard(target);
    const active = await getActiveTasks(target, resetHour);
    if (active.length > 0) {
      router.replace(`/board?board=${target}`);
    } else {
      router.replace(`/?board=${target}`);
    }
  };

  return (
    <View style={styles.container}>
      {BOARDS.map(b => {
        const selected = b.id === current;
        return (
          <TouchableOpacity
            key={b.id}
            style={[styles.segment, selected && styles.segmentSelected]}
            onPress={() => handleSelect(b.id)}
            activeOpacity={0.8}
          >
            <Text style={[styles.label, selected && styles.labelSelected]}>{b.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: 'rgba(93, 64, 55, 0.15)',
    borderRadius: 14,
    padding: 3,
  },
  segment: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 11,
  },
  segmentSelected: {
    backgroundColor: '#FFFEF0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
    elevation: 2,
  },
  label: {
    fontSize: 14,
    color: '#8B6914',
    fontWeight: '500',
  },
  labelSelected: {
    color: '#5D4037',
    fontWeight: '700',
  },
});
