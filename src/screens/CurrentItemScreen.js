import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Button from '../components/Button';
import { colors, spacing, typography } from '../theme';

// Placeholder — el endpoint POST /api/auctions/{id}/bid no está implementado en el backend todavía.
export default function CurrentItemScreen({ navigation }) {
  return (
    <View style={styles.container}>
<Text style={styles.title}>Sala de pujas</Text>
      <Text style={styles.body}>
        Esta funcionalidad estará disponible cuando el backend implemente el endpoint{' '}
        <Text style={{ fontWeight: '700' }}>POST /api/auctions/:id/bid</Text>.
      </Text>
      <Button
        title="Volver"
        variant="outline"
        onPress={() => navigation.goBack()}
        style={{ marginTop: spacing.xxl, width: 160 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xxl,
  },
  title: {
    fontSize: typography.fontSize2XL,
    fontWeight: typography.fontWeightBold,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  body: {
    fontSize: typography.fontSizeSM,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
});
