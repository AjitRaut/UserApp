import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { colors } from '@/theme/colors';

interface StatCardProps {
  label: string;
  value: string | number;
  color?: string;
  icon?: React.ReactNode;
  style?: ViewStyle;
}

export function StatCard({
  label,
  value,
  color = colors.primary,
  icon,
  style,
}: StatCardProps) {
  return (
    <View style={[styles.card, { borderLeftColor: color }, style]}>
      <View style={styles.valueRow}>
        {icon ? <Text style={styles.icon}>{icon}</Text> : null}
        <Text style={[styles.value, { color }]}>{value}</Text>
      </View>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: 16,
    borderLeftWidth: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  icon: {
    fontSize: 18,
    marginRight: 6,
  },
  value: {
    fontSize: 24,
    fontWeight: '700',
    lineHeight: 30,
  },
  label: {
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 18,
  },
});
