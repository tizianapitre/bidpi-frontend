import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Button from '../components/Button';
import { colors, spacing, typography } from '../theme';

export default function RegisterStep1SuccessScreen({ navigation, route }) {
  const { clienteId } = route.params || {};

  return (
    <View style={styles.container}>
      <View style={styles.iconWrapper}>
        <View style={styles.successCircle} />
      </View>
      <Text style={styles.title}>¡Solicitud enviada!</Text>
      <Text style={styles.body}>
        Tu solicitud de registro fue recibida correctamente.{'\n\n'}
        Un agente de Bidpi revisará tu documentación y, si es aprobada, recibirás un email con tu código de cliente para completar el registro.
      </Text>
      {clienteId && (
        <View style={styles.idBox}>
          <Text style={styles.idLabel}>Tu código de cliente</Text>
          <Text style={styles.idValue}>#{clienteId}</Text>
          <Text style={styles.idHint}>Guardalo — lo vas a necesitar en el paso 2</Text>
        </View>
      )}
      <Button
        title="Completar registro (paso 2)"
        onPress={() => navigation.navigate('RegisterStep2', { clienteId })}
        style={styles.btn}
      />
      <Button
        title="Volver al inicio"
        variant="outline"
        onPress={() => navigation.navigate('Login')}
        style={styles.btn}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xxl,
  },
  iconWrapper: { marginBottom: spacing.xxl },
  successCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.primary,
  },
  title: {
    fontSize: typography.fontSize2XL,
    fontWeight: typography.fontWeightBold,
    color: colors.textPrimary,
    marginBottom: spacing.lg,
    textAlign: 'center',
  },
  body: {
    fontSize: typography.fontSizeSM,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: spacing.xxl,
  },
  idBox: {
    backgroundColor: colors.background,
    borderRadius: 12,
    padding: spacing.lg,
    alignItems: 'center',
    marginBottom: spacing.xxl,
    width: '100%',
  },
  idLabel: {
    fontSize: typography.fontSizeXS,
    color: colors.textMuted,
    fontWeight: typography.fontWeightMedium,
    marginBottom: spacing.xs,
  },
  idValue: {
    fontSize: typography.fontSize3XL,
    fontWeight: typography.fontWeightBold,
    color: colors.primary,
  },
  idHint: {
    fontSize: typography.fontSizeXS,
    color: colors.textMuted,
    marginTop: spacing.xs,
  },
  btn: { width: '100%', marginBottom: spacing.md },
});
