import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';

interface BlurControlsProps {
  radialBlurPx: number;
  backgroundBlur: number;
  edgeBlur: number;
  glassBlur: number;
  blurQuality: number;
  onRadialBlurChange: (value: number) => void;
  onBackgroundBlurChange: (value: number) => void;
  onEdgeBlurChange: (value: number) => void;
  onGlassBlurChange: (value: number) => void;
  onBlurQualityChange: (value: number) => void;
  initiallyCollapsed?: boolean;
}

const SimpleSlider: React.FC<{
  value: number;
  min: number;
  max: number;
  step: number;
  onValueChange: (value: number) => void;
  color: string;
}> = ({ value, min, max, step, onValueChange, color }) => {
  const percentage = ((value - min) / (max - min)) * 100;
  
  return (
    <View style={styles.sliderContainer}>
      <TouchableOpacity 
        style={styles.decreaseButton}
        onPress={() => onValueChange(Math.max(min, value - step))}
      >
        <Text style={styles.buttonText}>-</Text>
      </TouchableOpacity>
      
      <View style={styles.sliderTrack}>
        <View style={[styles.sliderFill, { width: `${percentage}%`, backgroundColor: color }]} />
        <View style={[styles.sliderThumb, { left: `${percentage}%` }]} />
      </View>
      
      <TouchableOpacity 
        style={styles.increaseButton}
        onPress={() => onValueChange(Math.min(max, value + step))}
      >
        <Text style={styles.buttonText}>+</Text>
      </TouchableOpacity>
    </View>
  );
};

const BlurControls: React.FC<BlurControlsProps> = ({
  radialBlurPx,
  backgroundBlur,
  edgeBlur,
  glassBlur,
  blurQuality,
  onRadialBlurChange,
  onBackgroundBlurChange,
  onEdgeBlurChange,
  onGlassBlurChange,
  onBlurQualityChange,
  initiallyCollapsed = false,
}) => {
  const [collapsed, setCollapsed] = useState<boolean>(initiallyCollapsed);
  return (
    <View style={[styles.container, collapsed && styles.containerCollapsed]}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>🌟 Blur Controls</Text>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={collapsed ? 'Expand blur controls' : 'Collapse blur controls'}
          onPress={() => setCollapsed(!collapsed)}
          style={styles.toggleButton}
        >
          <Text style={styles.toggleText}>{collapsed ? 'Expand' : 'Hide'}</Text>
        </TouchableOpacity>
      </View>
      {collapsed ? null : (
        <>
      
      <View style={styles.controlGroup}>
        <Text style={styles.label}>Radial Blur: {radialBlurPx.toFixed(1)}px</Text>
        <SimpleSlider
          value={radialBlurPx}
          min={0}
          max={10}
          step={0.5}
          onValueChange={onRadialBlurChange}
          color="#4A90E2"
        />
      </View>

      <View style={styles.controlGroup}>
        <Text style={styles.label}>Background Blur: {backgroundBlur.toFixed(1)}px</Text>
        <SimpleSlider
          value={backgroundBlur}
          min={0}
          max={8}
          step={0.5}
          onValueChange={onBackgroundBlurChange}
          color="#50C878"
        />
      </View>

      <View style={styles.controlGroup}>
        <Text style={styles.label}>Edge Blur: {edgeBlur.toFixed(1)}px</Text>
        <SimpleSlider
          value={edgeBlur}
          min={0}
          max={6}
          step={0.5}
          onValueChange={onEdgeBlurChange}
          color="#FF6B6B"
        />
      </View>

      <View style={styles.controlGroup}>
        <Text style={styles.label}>Glass Blur: {glassBlur.toFixed(1)}px</Text>
        <SimpleSlider
          value={glassBlur}
          min={0}
          max={5}
          step={0.5}
          onValueChange={onGlassBlurChange}
          color="#FFD93D"
        />
      </View>

      <View style={styles.controlGroup}>
        <Text style={styles.label}>Blur Quality: {blurQuality.toFixed(1)}x</Text>
        <SimpleSlider
          value={blurQuality}
          min={0.5}
          max={2.0}
          step={0.1}
          onValueChange={onBlurQualityChange}
          color="#9B59B6"
        />
      </View>
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 100,
    right: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    borderRadius: 12,
    padding: 16,
    minWidth: 280,
    zIndex: 10,
  },
  containerCollapsed: {
    paddingVertical: 8,
    paddingHorizontal: 10,
    minWidth: undefined,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  title: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'left',
    marginBottom: 0,
  },
  toggleButton: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    marginLeft: 12,
  },
  toggleText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  controlGroup: {
    marginBottom: 12,
  },
  label: {
    color: 'white',
    fontSize: 14,
    marginBottom: 8,
    fontWeight: '500',
  },
  sliderContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 40,
  },
  decreaseButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  increaseButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 10,
  },
  buttonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  sliderTrack: {
    flex: 1,
    height: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 3,
    position: 'relative',
  },
  sliderFill: {
    height: '100%',
    borderRadius: 3,
  },
  sliderThumb: {
    position: 'absolute',
    top: -7,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'white',
    marginLeft: -10,
  },
});

export default BlurControls;
