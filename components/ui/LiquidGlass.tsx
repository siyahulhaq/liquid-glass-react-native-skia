import {
  Canvas,
  Image,
  ImageShader,
  Rect,
  Shader,
  Skia,
  useImage,
} from '@shopify/react-native-skia';
import React, { useMemo } from 'react';
import { Dimensions, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import {
  runOnJS,
  useDerivedValue,
  useSharedValue,
  useWorkletCallback,
} from 'react-native-reanimated';
import { liquidGlassFrag } from './shaders/liquid-glass';

interface LiquidGlassProps {
  imageUri: string;
  backgroundColor?: [number, number, number];
  width?: number;
  height?: number;
  glassRects?: {
    x: number;
    y: number;
    width: number;
    height: number;
    cornerRadius?: number;
    tint?: [number, number, number, number];
  }[];
  onGlassRectsChange?: (rects: {
    x: number;
    y: number;
    width: number;
    height: number;
    cornerRadius?: number;
    tint?: [number, number, number, number];
  }[]) => void;
  blendPx?: number;
  refractStrength?: number;
  distortFalloffPx?: number;
  distortExponent?: number;
  radialBlurPx?: number;
  // Additional blur controls
  backgroundBlur?: number;
  edgeBlur?: number;
  glassBlur?: number;
  blurQuality?: number;
  specAngle?: number;
  specStrength?: number;
  specPower?: number;
  specWidthPx?: number;
  lightbandOffsetPx?: number;
  lightbandWidthPx?: number;
  lightbandStrength?: number;
  lightbandColor?: [number, number, number];
}

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

const LiquidGlass: React.FC<LiquidGlassProps> = ({
  imageUri,
  backgroundColor = [0.2, 0.4, 0.8],
  width = screenWidth,
  height = screenHeight,
  glassRects: initialGlassRects = [
    {
      x: width * 0.5,
      y: height * 0.5,
      width: 200,
      height: 120,
      cornerRadius: 18,
      tint: [1.0, 1.0, 1.0, 0.08],
    },
  ],
  onGlassRectsChange,
  blendPx = 6,
  refractStrength = 6.0,
  distortFalloffPx = 20.0,
  distortExponent = 1.2,
  radialBlurPx = 1.5,
  // Additional blur controls with defaults
  backgroundBlur = 0.0,
  edgeBlur = 2.0,
  glassBlur = 1.0,
  blurQuality = 1.0,
  specAngle = 0.3,
  specStrength = 0.6,
  specPower = 20.0,
  specWidthPx = 8.0,
  lightbandOffsetPx = 0.0,
  lightbandWidthPx = 12.0,
  lightbandStrength = 0.4,
  lightbandColor = [1, 1, 1] as [number, number, number],
}) => {
  const image = useImage(imageUri);

  // Shared value for up to 4 rects (UI thread)
  const rects = useSharedValue(
    initialGlassRects.slice(0, 4).map(r => ({
      x: r.x,
      y: r.y,
      width: r.width,
      height: r.height,
      cornerRadius: r.cornerRadius || 0,
      tint: (r.tint || [0, 0, 0, 0]) as [number, number, number, number],
    }))
  );

  // Active rect index on UI thread
  const activeIdx = useSharedValue(-1);

  // Hit-test worklet
  const isPointInRect = useWorkletCallback((x: number, y: number, cx: number, cy: number, w: number, h: number) => {
    'worklet';
    return x >= cx - w / 2 && x <= cx + w / 2 && y >= cy - h / 2 && y <= cy + h / 2;
  }, []);

  // Pan gesture on UI thread
  const pan = useMemo(() => Gesture.Pan()
    .onBegin((e) => {
      // find topmost rect under pointer
      activeIdx.value = -1;
      const n = Math.min(rects.value.length, 4);
      for (let i = n - 1; i >= 0; i--) {
        const rr = rects.value[i];
        if (isPointInRect(e.x, e.y, rr.x, rr.y, rr.width, rr.height)) {
          activeIdx.value = i;
          break;
        }
      }
    })
    .onUpdate((e) => {
      if (activeIdx.value >= 0) {
        const i = activeIdx.value;
        const arr = rects.value.slice();
        arr[i] = { ...arr[i], x: e.x, y: e.y };
        rects.value = arr;
      }
    })
    .onEnd(() => {
      if (activeIdx.value >= 0 && onGlassRectsChange) {
        // Notify JS thread once on end to avoid jank
        const out = rects.value.map(r => ({
          x: r.x,
          y: r.y,
          width: r.width,
          height: r.height,
          cornerRadius: r.cornerRadius,
          tint: r.tint,
        }));
        runOnJS(onGlassRectsChange)(out);
      }
      activeIdx.value = -1;
    })
  , [rects, onGlassRectsChange, isPointInRect, activeIdx]);
  
  // Always render; image nodes are guarded to avoid conditional hooks

  // For now, let's use a simpler approach without image shader
  // The refraction will work with the background image rendered separately

  // Create the runtime effect from the liquid glass shader
  const effect = Skia.RuntimeEffect.Make(liquidGlassFrag);
  
 

  // Using gradient background instead of texture for now

  // Build uniforms on UI thread; Skia accepts Reanimated SharedValue for uniforms
  const uniforms = useDerivedValue(() => {
    const r = rects.value;
    const n = Math.min(r.length, 4);
    const base: any = {
      u_size: [width, height],
      uBounds: [0, 0, width, height],
      uBlendPx: blendPx,
      uRefractStrength: refractStrength,
      uDistortFalloffPx: distortFalloffPx,
      uDistortExponent: distortExponent,
      uRadialBlurPx: radialBlurPx,
      uBackgroundBlur: backgroundBlur,
      uEdgeBlur: edgeBlur,
      uGlassBlur: glassBlur,
      uBlurQuality: blurQuality,
      uSpecAngle: specAngle,
      uSpecStrength: specStrength,
      uSpecPower: specPower,
      uSpecWidthPx: specWidthPx,
      uLightbandOffsetPx: lightbandOffsetPx,
      uLightbandWidthPx: lightbandWidthPx,
      uLightbandStrength: lightbandStrength,
      uLightbandColor: lightbandColor,
      uAAPx: 1.0,
      uRectCount: n,
      uBackgroundColor: backgroundColor,
      uRect0: [0,0,0,0], uCorner0: 0, uTintColor0: [0,0,0,0],
      uRect1: [0,0,0,0], uCorner1: 0, uTintColor1: [0,0,0,0],
      uRect2: [0,0,0,0], uCorner2: 0, uTintColor2: [0,0,0,0],
      uRect3: [0,0,0,0], uCorner3: 0, uTintColor3: [0,0,0,0],
    };
    for (let i = 0; i < n; i++) {
      const keyRect = `uRect${i}` as const;
      const keyCorner = `uCorner${i}` as const;
      const keyTint = `uTintColor${i}` as const;
      const rr = r[i];
      base[keyRect] = [rr.x, rr.y, rr.width, rr.height];
      base[keyCorner] = rr.cornerRadius;
      base[keyTint] = rr.tint;
    }
    return base;
  }, [width, height, blendPx, refractStrength, distortFalloffPx, distortExponent, radialBlurPx, backgroundBlur, edgeBlur, glassBlur, blurQuality, specAngle, specStrength, specPower, specWidthPx, lightbandOffsetPx, lightbandWidthPx, lightbandStrength, lightbandColor, backgroundColor, rects]);
  
  if (!effect) {
    console.error("Couldn't compile the test shader");
    return <View style={[styles.container, { width, height }]} />;
  }

  return (
    <GestureDetector gesture={pan}>
      <View style={[styles.container, { width, height }]}>
        <Canvas style={{ width, height }}>
          {image && (
            <Image image={image} x={0} y={0} width={width} height={height} fit="cover" />
          )}
          {/* Liquid glass effect overlay. Bind image as uTex to the shader. */}
          <Rect x={0} y={0} width={width} height={height}>
            <Shader source={effect} uniforms={uniforms}>
              {image && (
                <ImageShader image={image} x={0} y={0} width={width} height={height} fit="cover" />
              )}
            </Shader>
          </Rect>
        </Canvas>
      </View>
    </GestureDetector>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'transparent',
  },
});

export default LiquidGlass;