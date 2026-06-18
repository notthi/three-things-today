import { useMemo } from 'react';
import { View, StyleSheet, useWindowDimensions } from 'react-native';
import { FRAME_WIDTH } from '../utils/constants';

// コルクのテクスチャ模様を生成（現在のウィンドウサイズに合わせて散らす）
const generateCorkPattern = (screenWidth: number, screenHeight: number) => {
  const dots = [];
  const count = 80;

  for (let i = 0; i < count; i++) {
    dots.push({
      id: i,
      left: FRAME_WIDTH + Math.random() * (screenWidth - FRAME_WIDTH * 2),
      top: FRAME_WIDTH + Math.random() * (screenHeight - FRAME_WIDTH * 2),
      size: 1 + Math.random() * 4,
      opacity: 0.08 + Math.random() * 0.12,
      color: Math.random() > 0.5 ? '#8B6914' : '#A0826D',
    });
  }
  return dots;
};

export default function CorkBoard() {
  const { width, height } = useWindowDimensions();
  const corkDots = useMemo(
    () => generateCorkPattern(width, height),
    [width, height]
  );

  return (
    <View style={styles.container}>
      {/* ベースのコルク色 */}
      <View style={styles.base} />

      {/* コルクのテクスチャ */}
      {corkDots.map((dot) => (
        <View
          key={dot.id}
          style={[
            styles.dot,
            {
              left: dot.left,
              top: dot.top,
              width: dot.size,
              height: dot.size,
              opacity: dot.opacity,
              backgroundColor: dot.color,
            },
          ]}
        />
      ))}

      {/* フレーム（縁）- 木目調 */}
      <View style={[styles.frameTop, { height: FRAME_WIDTH }]} />
      <View style={[styles.frameBottom, { height: FRAME_WIDTH }]} />
      <View style={[styles.frameLeft, { width: FRAME_WIDTH }]} />
      <View style={[styles.frameRight, { width: FRAME_WIDTH }]} />

      {/* フレームの内側のシャドウ */}
      <View style={[styles.innerShadowTop, { top: FRAME_WIDTH }]} />
      <View style={[styles.innerShadowLeft, { left: FRAME_WIDTH }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
  },
  base: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#C4956A',
  },
  dot: {
    position: 'absolute',
    borderRadius: 50,
  },
  frameTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: '#5D4037',
    borderBottomWidth: 2,
    borderBottomColor: '#3E2723',
  },
  frameBottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#5D4037',
    borderTopWidth: 2,
    borderTopColor: '#8D6E63',
  },
  frameLeft: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    backgroundColor: '#5D4037',
    borderRightWidth: 2,
    borderRightColor: '#3E2723',
  },
  frameRight: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#5D4037',
    borderLeftWidth: 2,
    borderLeftColor: '#8D6E63',
  },
  innerShadowTop: {
    position: 'absolute',
    left: FRAME_WIDTH,
    right: FRAME_WIDTH,
    height: 4,
    backgroundColor: 'rgba(0,0,0,0.15)',
  },
  innerShadowLeft: {
    position: 'absolute',
    top: FRAME_WIDTH,
    bottom: FRAME_WIDTH,
    width: 4,
    backgroundColor: 'rgba(0,0,0,0.1)',
  },
});
