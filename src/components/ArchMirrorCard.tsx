import React from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS } from '../theme/colors';

interface ArchMirrorCardProps {
  children: React.ReactNode;
}

export const ArchMirrorCard: React.FC<ArchMirrorCardProps> = ({ children }) => {
  const { width } = useWindowDimensions();
  const cardWidth = Math.min(width - 40, 400);
  const archRadius = Math.round(cardWidth / 2);

  return (
    <View
      style={[
        styles.outer,
        {
          borderTopLeftRadius: archRadius,
          borderTopRightRadius: archRadius,
        },
      ]}
    >
      <LinearGradient
        colors={[COLORS.archTop, COLORS.archMid, COLORS.archBottom]}
        locations={[0, 0.45, 1]}
        style={[
          styles.inner,
          {
            borderTopLeftRadius: archRadius,
            borderTopRightRadius: archRadius,
            paddingTop: Math.max(54, Math.round(cardWidth * 0.19)),
          },
        ]}
      >
        {children}
      </LinearGradient>
    </View>
  );
};

const styles = StyleSheet.create({
  outer: {
    borderWidth: 1,
    borderColor: COLORS.archBorder,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
    overflow: 'hidden',
    backgroundColor: COLORS.archBottom,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.35,
    shadowRadius: 24,
    elevation: 6,
  },
  inner: {
    paddingHorizontal: 24,
    paddingBottom: 32,
    alignItems: 'center',
  },
});
