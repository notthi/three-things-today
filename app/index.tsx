import { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useTasks } from '../hooks/useTasks';
import { useSettings } from '../hooks/useSettings';
import { useCurrentBoard } from '../hooks/useCurrentBoard';
import BoardToggle from '../components/BoardToggle';
import { hapticLight } from '../utils/sounds';

export default function InputScreen() {
  const params = useLocalSearchParams<{ board?: string }>();
  const { board, resolved, multiBoard } = useCurrentBoard(params.board);
  const { tasks, loading, addMultipleTasks, hasTasks, maxTasks } = useTasks(board);
  const { settings } = useSettings();
  const [inputs, setInputs] = useState<string[]>([]);

  // 設定されたタスク数に基づいて入力欄を初期化
  useEffect(() => {
    setInputs(Array(maxTasks).fill(''));
  }, [maxTasks]);

  // 既にタスクがある場合はボード画面に遷移
  useEffect(() => {
    if (resolved && !loading && hasTasks) {
      router.replace(`/board?board=${board}`);
    }
  }, [resolved, loading, hasTasks, board]);

  const handleInputChange = (text: string, index: number) => {
    const newInputs = [...inputs];
    newInputs[index] = text;
    setInputs(newInputs);
  };

  const handleStart = async () => {
    const filledInputs = inputs.filter(input => input.trim());
    if (filledInputs.length === 0) return;

    await hapticLight(settings.hapticsEnabled);
    await addMultipleTasks(filledInputs);
    router.replace(`/board?board=${board}`);
  };

  const hasValidInput = inputs.some(input => input.trim());

  if (!resolved || loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#8B4513" />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.content}>
        {multiBoard && (
          <View style={styles.toggleWrapper}>
            <BoardToggle
              current={board}
              resetHour={settings.resetHour}
              hapticsEnabled={settings.hapticsEnabled}
            />
          </View>
        )}
        <Text style={styles.title}>今日やる{maxTasks}つ</Text>
        <Text style={styles.subtitle}>今日やることを書いて、始めよう</Text>

        <View style={styles.inputContainer}>
          {inputs.map((input, index) => (
            <View key={index} style={styles.inputWrapper}>
              <Text style={styles.inputNumber}>{index + 1}</Text>
              <TextInput
                style={styles.input}
                value={input}
                onChangeText={(text) => handleInputChange(text, index)}
                placeholder={`やること ${index + 1}`}
                placeholderTextColor="#A0826D"
                returnKeyType={index < inputs.length - 1 ? 'next' : 'done'}
                maxLength={50}
              />
            </View>
          ))}
        </View>

        <TouchableOpacity
          style={[styles.button, !hasValidInput && styles.buttonDisabled]}
          onPress={handleStart}
          disabled={!hasValidInput}
          activeOpacity={0.8}
        >
          <Text style={styles.buttonText}>今日を始める</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.settingsButton}
          onPress={() => router.push('/settings')}
        >
          <Text style={styles.settingsText}>設定</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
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
    backgroundColor: '#D4A574',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  toggleWrapper: {
    alignItems: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 36,
    fontWeight: '700',
    color: '#5D4037',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#8B6914',
    textAlign: 'center',
    marginBottom: 40,
  },
  inputContainer: {
    marginBottom: 32,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  inputNumber: {
    fontSize: 20,
    fontWeight: '600',
    color: '#8B4513',
    width: 30,
    textAlign: 'center',
  },
  input: {
    flex: 1,
    backgroundColor: '#FFFEF0',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: '#5D4037',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  button: {
    backgroundColor: '#8B4513',
    paddingVertical: 16,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 4,
  },
  buttonDisabled: {
    backgroundColor: '#A0826D',
    shadowOpacity: 0.1,
  },
  buttonText: {
    color: '#FFFEF0',
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
  },
  settingsButton: {
    marginTop: 24,
    alignSelf: 'center',
  },
  settingsText: {
    color: '#8B6914',
    fontSize: 14,
  },
});
