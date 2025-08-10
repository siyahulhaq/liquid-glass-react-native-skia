import React, { useState } from 'react';
import { View, StyleSheet, Dimensions, Text } from 'react-native';
import LiquidGlass from './LiquidGlass';
import BlurControls from './BlurControls';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

const LiquidGlassExample = () => {
  const [glassRects, setGlassRects] = useState([
    {
      x: screenWidth * 0.5,
      y: screenHeight * 0.3,
      width: 300,
      height: 160,
      cornerRadius: 24,
      tint: [0.0, 0.0, 1.0, 0.02] as [number, number, number, number],
    },
    {
      x: screenWidth * 0.3,
      y: screenHeight * 0.6,
      width: 200,
      height: 120,
      cornerRadius: 18,
      tint: [0.0, 0.0, 1.0, 0.03] as [number, number, number, number],
    },
  ]);

  // Blur control state
  const [radialBlurPx, setRadialBlurPx] = useState(1.0);
  const [backgroundBlur, setBackgroundBlur] = useState(0.0);
  const [edgeBlur, setEdgeBlur] = useState(2.0);
  const [glassBlur, setGlassBlur] = useState(1.0);
  const [blurQuality, setBlurQuality] = useState(1.0);

  return (
    <View style={styles.container}>
      <Text style={styles.instructions}>
        Drag the glass rectangles around!
      </Text>
      <View style={styles.glassContainer}>
        <LiquidGlass
          imageUri="https://images.unsplash.com/photo-1749738456487-2af715ab65ea?q=80&w=2070&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDF8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D"
          backgroundColor={[0.0, 0.0, 0.2]}
          width={screenWidth}
          height={screenHeight}
          glassRects={glassRects}
          onGlassRectsChange={(rects) => setGlassRects(rects.map(rect => ({
            ...rect,
            cornerRadius: rect.cornerRadius || 0,
            tint: rect.tint || [1, 1, 1, 0.1] as [number, number, number, number]
          })))}
          blendPx={50}
          refractStrength={5.0}
          distortFalloffPx={50.0}
          radialBlurPx={radialBlurPx}
          backgroundBlur={backgroundBlur}
          edgeBlur={edgeBlur}
          glassBlur={glassBlur}
          blurQuality={blurQuality}
          specStrength={0.8}
          lightbandStrength={0.3}
          lightbandColor={[1, 1, 1]}
        />
      </View>
      
      {/* Blur Controls */}
      <BlurControls
        radialBlurPx={radialBlurPx}
        backgroundBlur={backgroundBlur}
        edgeBlur={edgeBlur}
        glassBlur={glassBlur}
        blurQuality={blurQuality}
        onRadialBlurChange={setRadialBlurPx}
        onBackgroundBlurChange={setBackgroundBlur}
        onEdgeBlurChange={setEdgeBlur}
        onGlassBlurChange={setGlassBlur}
        onBlurQualityChange={setBlurQuality}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'black',
  },
  instructions: {
    color: 'white',
    fontSize: 18,
    textAlign: 'center',
    padding: 20,
    position: 'absolute',
    top: 50,
    left: 0,
    right: 0,
    zIndex: 1,
  },
  glassContainer: {
    flex: 1,
  },
});

export default LiquidGlassExample;
