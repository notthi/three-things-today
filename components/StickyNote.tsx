import { useEffect } from 'react';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  runOnJS,
} from 'react-native-reanimated';
import { hapticMedium, hapticHeavy } from '../utils/sounds';
import {
  FRAME_WIDTH,
  NOTE_HEIGHT,
  PIN_SIZE,
  HEADER_HEIGHT,
  BOTTOM_AREA_HEIGHT,
} from '../utils/constants';

interface StickyNoteProps {
  id: string;
  text: string;
  initialX: number;
  initialY: number;
  rotation: number;
  screenWidth: number;
  screenHeight: number;
  noteWidth: number;
  targetX?: number;  // 整列時の目標位置
  targetY?: number;
  targetZIndex?: number;  // 整列時のzIndex
  onComplete: (id: string) => void;
  onPositionChange?: (id: string, x: number, y: number) => void;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
}

// 付箋の色パレット
const NOTE_COLORS = [
  '#FFFACD', // レモンシフォン
  '#FFE4B5', // モカシン
  '#FFDAB9', // ピーチパフ
  '#E6E6FA', // ラベンダー
  '#B0E0E6', // パウダーブルー
  '#98FB98', // ペールグリーン
  '#FFB6C1', // ライトピンク
];

// ピンの色
const PIN_COLORS = [
  '#E53935', // 赤
  '#1E88E5', // 青
  '#43A047', // 緑
  '#FB8C00', // オレンジ
  '#8E24AA', // 紫
];

export default function StickyNote({
  id,
  text,
  initialX,
  initialY,
  rotation,
  screenWidth,
  screenHeight,
  noteWidth,
  targetX,
  targetY,
  targetZIndex,
  onComplete,
  onPositionChange,
  soundEnabled,
  hapticsEnabled,
}: StickyNoteProps) {
  const colorIndex = parseInt(id) % NOTE_COLORS.length;
  const noteColor = NOTE_COLORS[colorIndex];
  const pinColor = PIN_COLORS[parseInt(id) % PIN_COLORS.length];

  // 位置の共有値
  const positionX = useSharedValue(initialX);
  const positionY = useSharedValue(initialY);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);
  const scale = useSharedValue(1);
  const isLifted = useSharedValue(0);
  const opacity = useSharedValue(1);
  const pinScale = useSharedValue(1);
  const rotationValue = useSharedValue(rotation);
  const zIndexValue = useSharedValue(1);

  // 外部から位置が指定された場合、アニメーションで移動
  useEffect(() => {
    if (targetX !== undefined && targetY !== undefined) {
      positionX.value = withSpring(targetX, { damping: 12, stiffness: 100 });
      positionY.value = withSpring(targetY, { damping: 12, stiffness: 100 });
      rotationValue.value = withSpring(0, { damping: 15 }); // 整列時は回転をリセット
      if (targetZIndex !== undefined) {
        zIndexValue.value = targetZIndex;
      }
    }
  }, [targetX, targetY, targetZIndex]);

  const handleComplete = () => {
    onComplete(id);
  };

  const handlePositionChange = (x: number, y: number) => {
    onPositionChange?.(id, x, y);
  };

  const triggerLiftFeedback = () => {
    hapticMedium(hapticsEnabled);
  };

  const triggerCompleteFeedback = () => {
    hapticHeavy(hapticsEnabled);
  };

  // ピンがフレーム（枠）に触れたかチェック
  const isOnFrame = (x: number, y: number): boolean => {
    'worklet';
    const pinX = x + noteWidth / 2;
    const pinY = y;

    const innerLeft = FRAME_WIDTH + PIN_SIZE;
    const innerRight = screenWidth - FRAME_WIDTH - PIN_SIZE;
    const innerTop = FRAME_WIDTH + PIN_SIZE;
    const innerBottom = screenHeight - FRAME_WIDTH - PIN_SIZE;

    return (
      pinX < innerLeft ||
      pinX > innerRight ||
      pinY < innerTop ||
      pinY > innerBottom
    );
  };

  const panGesture = Gesture.Pan()
    .onStart(() => {
      startX.value = positionX.value;
      startY.value = positionY.value;
      isLifted.value = 1;
      scale.value = withSpring(1.05, { damping: 15 });
      runOnJS(triggerLiftFeedback)();
    })
    .onUpdate((event) => {
      positionX.value = startX.value + event.translationX;
      positionY.value = startY.value + event.translationY;

      if (isOnFrame(positionX.value, positionY.value)) {
        pinScale.value = withSpring(1.4, { damping: 8 });
      } else {
        pinScale.value = withSpring(1, { damping: 15 });
      }
    })
    .onEnd(() => {
      if (isOnFrame(positionX.value, positionY.value)) {
        runOnJS(triggerCompleteFeedback)();

        positionY.value = withTiming(screenHeight + 100, { duration: 400 });
        scale.value = withTiming(0.5, { duration: 400 });
        opacity.value = withTiming(0, { duration: 400 }, (finished) => {
          if (finished) {
            runOnJS(handleComplete)();
          }
        });
      } else {
        const minX = FRAME_WIDTH + 10;
        const maxX = screenWidth - noteWidth - FRAME_WIDTH - 10;
        const minY = FRAME_WIDTH + HEADER_HEIGHT;
        const maxY = screenHeight - NOTE_HEIGHT - FRAME_WIDTH - BOTTOM_AREA_HEIGHT;

        const clampedX = Math.max(minX, Math.min(maxX, positionX.value));
        const clampedY = Math.max(minY, Math.min(maxY, positionY.value));

        positionX.value = withSpring(clampedX, { damping: 15 });
        positionY.value = withSpring(clampedY, { damping: 15 });
        scale.value = withSpring(1, { damping: 15 });
        isLifted.value = 0;
        pinScale.value = withSpring(1, { damping: 15 });

        runOnJS(handlePositionChange)(clampedX, clampedY);
      }
    });

  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [
        { translateX: positionX.value },
        { translateY: positionY.value },
        { rotate: `${rotationValue.value}deg` },
        { scale: scale.value },
      ],
      opacity: opacity.value,
      zIndex: isLifted.value === 1 ? 100 : zIndexValue.value,
    };
  });

  const pinAnimatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: pinScale.value }],
    };
  });

  const shadowStyle = useAnimatedStyle(() => {
    return {
      shadowOpacity: isLifted.value === 1 ? 0.35 : 0.2,
      elevation: isLifted.value === 1 ? 12 : 4,
    };
  });

  return (
    <GestureDetector gesture={panGesture}>
      <Animated.View
        style={[
          {
            position: 'absolute',
            left: 0,
            top: 0,
            width: noteWidth,
            minHeight: NOTE_HEIGHT,
            backgroundColor: noteColor,
            borderRadius: 2,
            padding: 16,
            paddingTop: 24,
            shadowColor: '#000',
            shadowOffset: { width: 2, height: 4 },
            shadowRadius: 8,
          },
          animatedStyle,
          shadowStyle,
        ]}
      >
        {/* ピン */}
        <Animated.View
          style={[
            {
              position: 'absolute',
              top: -PIN_SIZE / 3,
              left: '50%',
              marginLeft: -PIN_SIZE / 2,
              width: PIN_SIZE,
              height: PIN_SIZE,
              borderRadius: PIN_SIZE / 2,
              backgroundColor: pinColor,
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.3,
              shadowRadius: 2,
              elevation: 4,
              justifyContent: 'center',
              alignItems: 'center',
            },
            pinAnimatedStyle,
          ]}
        >
          <Animated.View
            style={{
              width: PIN_SIZE * 0.4,
              height: PIN_SIZE * 0.4,
              borderRadius: PIN_SIZE * 0.2,
              backgroundColor: 'rgba(255,255,255,0.4)',
              position: 'absolute',
              top: 3,
              left: 3,
            }}
          />
        </Animated.View>

        {/* タスクテキスト */}
        <Animated.Text
          style={{
            fontSize: 16,
            color: '#4A4A4A',
            lineHeight: 24,
          }}
          numberOfLines={3}
        >
          {text}
        </Animated.Text>

        {/* ヒント */}
        <Animated.Text
          style={{
            fontSize: 10,
            color: 'rgba(100, 100, 100, 0.4)',
            marginTop: 8,
            textAlign: 'right',
          }}
        >
          枠へドラッグ → 完了
        </Animated.Text>
      </Animated.View>
    </GestureDetector>
  );
}
