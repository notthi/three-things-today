import { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Switch, ScrollView, TextInput, Platform } from 'react-native';
import { router } from 'expo-router';
import { useSettings } from '../hooks/useSettings';
import { useTasks } from '../hooks/useTasks';
import { useCurrentBoard } from '../hooks/useCurrentBoard';
import { useRemoveAds } from '../hooks/useRemoveAds';
import { BOARDS } from '../utils/storage';
import { hapticLight } from '../utils/sounds';

export default function SettingsScreen() {
  const { settings, updateSettings } = useSettings();
  const { board, resolved } = useCurrentBoard();
  const { resetAllTasks } = useTasks(board);
  const { removeAds, canPurchase, purchaseRemoveAds, restorePurchases } = useRemoveAds();
  const [rewardText, setRewardText] = useState(settings.rewardText);
  const boardLabel = BOARDS.find(b => b.id === board)?.label ?? '';

  const handleMaxTasksChange = async (value: number) => {
    await hapticLight(settings.hapticsEnabled);
    await updateSettings({ maxTasks: value });
  };

  const handleResetHourChange = async (value: number) => {
    await hapticLight(settings.hapticsEnabled);
    await updateSettings({ resetHour: value });
  };

  const handleRewardTextSave = async () => {
    if (rewardText.trim()) {
      await updateSettings({ rewardText: rewardText.trim() });
    }
  };

  const handleReset = async () => {
    if (!resolved) return;
    await hapticLight(settings.hapticsEnabled);
    await resetAllTasks();
    router.replace(`/?board=${board}`);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.closeButton}>
          <Text style={styles.closeText}>閉じる</Text>
        </TouchableOpacity>
        <Text style={styles.title}>設定</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* タスク数設定 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>タスク数</Text>
          <Text style={styles.sectionDescription}>1日に設定するタスクの数</Text>
          <View style={styles.optionRow}>
            {[1, 2, 3, 4, 5, 6, 7].map((num) => (
              <TouchableOpacity
                key={num}
                style={[
                  styles.numberButton,
                  settings.maxTasks === num && styles.numberButtonActive,
                ]}
                onPress={() => handleMaxTasksChange(num)}
              >
                <Text
                  style={[
                    styles.numberText,
                    settings.maxTasks === num && styles.numberTextActive,
                  ]}
                >
                  {num}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* リセット時刻設定 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>リセット時刻</Text>
          <Text style={styles.sectionDescription}>この時刻にタスクが自動リセットされます</Text>
          <View style={styles.optionRow}>
            {[0, 1, 2, 3, 4, 5].map((hour) => (
              <TouchableOpacity
                key={hour}
                style={[
                  styles.timeButton,
                  settings.resetHour === hour && styles.timeButtonActive,
                ]}
                onPress={() => handleResetHourChange(hour)}
              >
                <Text
                  style={[
                    styles.timeText,
                    settings.resetHour === hour && styles.timeTextActive,
                  ]}
                >
                  {hour}時
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* ボード分け設定 */}
        <View style={styles.section}>
          <View style={styles.switchRow}>
            <View style={styles.switchLabel}>
              <Text style={styles.sectionTitle}>仕事 / プライベートで分ける</Text>
              <Text style={styles.sectionDescription}>2つのボードを切り替えて使えます</Text>
            </View>
            <Switch
              value={settings.multiBoard}
              onValueChange={(value) => updateSettings({ multiBoard: value })}
              trackColor={{ false: '#D4C4B0', true: '#8B4513' }}
              thumbColor="#FFFEF0"
            />
          </View>
        </View>

        {/* ご褒美設定 */}
        <View style={styles.section}>
          <View style={styles.switchRow}>
            <View style={styles.switchLabel}>
              <Text style={styles.sectionTitle}>ご褒美機能</Text>
              <Text style={styles.sectionDescription}>全タスク完了時にご褒美を表示</Text>
            </View>
            <Switch
              value={settings.rewardEnabled}
              onValueChange={(value) => updateSettings({ rewardEnabled: value })}
              trackColor={{ false: '#D4C4B0', true: '#8B4513' }}
              thumbColor="#FFFEF0"
            />
          </View>
          {settings.rewardEnabled && (
            <View style={styles.rewardInputContainer}>
              <Text style={styles.rewardLabel}>今日のご褒美</Text>
              <TextInput
                style={styles.rewardInput}
                value={rewardText}
                onChangeText={setRewardText}
                onBlur={handleRewardTextSave}
                placeholder="例：好きなお菓子を食べる"
                placeholderTextColor="#A0826D"
                maxLength={50}
              />
            </View>
          )}
        </View>

        {/* サウンド設定 */}
        <View style={styles.section}>
          <View style={styles.switchRow}>
            <View style={styles.switchLabel}>
              <Text style={styles.sectionTitle}>効果音</Text>
              <Text style={styles.sectionDescription}>付箋を剥がすときの音</Text>
            </View>
            <Switch
              value={settings.soundEnabled}
              onValueChange={(value) => updateSettings({ soundEnabled: value })}
              trackColor={{ false: '#D4C4B0', true: '#8B4513' }}
              thumbColor="#FFFEF0"
            />
          </View>
        </View>

        {/* Haptics設定 */}
        <View style={styles.section}>
          <View style={styles.switchRow}>
            <View style={styles.switchLabel}>
              <Text style={styles.sectionTitle}>触覚フィードバック</Text>
              <Text style={styles.sectionDescription}>操作時の振動</Text>
            </View>
            <Switch
              value={settings.hapticsEnabled}
              onValueChange={(value) => updateSettings({ hapticsEnabled: value })}
              trackColor={{ false: '#D4C4B0', true: '#8B4513' }}
              thumbColor="#FFFEF0"
            />
          </View>
        </View>

        {/* 広告（ネイティブのみ） */}
        {Platform.OS !== 'web' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>広告</Text>
            {removeAds ? (
              <Text style={styles.sectionDescription}>広告を非表示にしています（購入済み）🎉</Text>
            ) : (
              <>
                <TouchableOpacity
                  style={[styles.linkRow, !canPurchase && styles.linkRowDisabled]}
                  onPress={purchaseRemoveAds}
                  disabled={!canPurchase}
                >
                  <Text style={styles.linkText}>広告を消す（買い切り）</Text>
                  <Text style={styles.linkChevron}>›</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={restorePurchases} style={styles.restoreButton}>
                  <Text style={styles.restoreText}>購入を復元</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        )}

        {/* 完了履歴 */}
        <View style={styles.section}>
          <TouchableOpacity
            style={styles.linkRow}
            onPress={() => router.push(`/history?board=${board}`)}
          >
            <Text style={styles.linkText}>完了したタスクの履歴</Text>
            <Text style={styles.linkChevron}>›</Text>
          </TouchableOpacity>
        </View>

        {/* リセットボタン */}
        <View style={styles.section}>
          <TouchableOpacity style={styles.resetButton} onPress={handleReset}>
            <Text style={styles.resetText}>
              {settings.multiBoard
                ? `「${boardLabel}」の今日のタスクをリセット`
                : '今日のタスクをリセット'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* バージョン情報 */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>今日やる3つ v1.0.0</Text>
          <Text style={styles.footerSubText}>by notthi</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFEF0',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E0D5C5',
  },
  closeButton: {
    padding: 8,
  },
  closeText: {
    color: '#8B4513',
    fontSize: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#5D4037',
  },
  placeholder: {
    width: 60,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#5D4037',
    marginBottom: 4,
  },
  sectionDescription: {
    fontSize: 13,
    color: '#8B6914',
    marginBottom: 12,
  },
  optionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  numberButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F5F0E0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  numberButtonActive: {
    backgroundColor: '#8B4513',
  },
  numberText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#8B6914',
  },
  numberTextActive: {
    color: '#FFFEF0',
  },
  timeButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: '#F5F0E0',
  },
  timeButtonActive: {
    backgroundColor: '#8B4513',
  },
  timeText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#8B6914',
  },
  timeTextActive: {
    color: '#FFFEF0',
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  switchLabel: {
    flex: 1,
  },
  rewardInputContainer: {
    marginTop: 16,
  },
  rewardLabel: {
    fontSize: 14,
    color: '#5D4037',
    marginBottom: 8,
  },
  rewardInput: {
    backgroundColor: '#F5F0E0',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
    color: '#5D4037',
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFEF0',
    paddingVertical: 16,
    paddingHorizontal: 18,
    borderRadius: 12,
  },
  linkRowDisabled: {
    opacity: 0.5,
  },
  linkText: {
    fontSize: 16,
    color: '#5D4037',
    fontWeight: '500',
  },
  restoreButton: {
    marginTop: 12,
    alignItems: 'center',
  },
  restoreText: {
    fontSize: 14,
    color: '#8B6914',
  },
  linkChevron: {
    fontSize: 22,
    color: '#A0826D',
  },
  resetButton: {
    backgroundColor: '#E8D5D0',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  resetText: {
    color: '#A04040',
    fontSize: 15,
    fontWeight: '500',
  },
  footer: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  footerText: {
    fontSize: 13,
    color: '#A0826D',
    marginBottom: 4,
  },
  footerSubText: {
    fontSize: 12,
    color: '#C4B0A0',
  },
});
