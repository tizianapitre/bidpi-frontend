// DEPRECATED — Reemplazado por PasswordCreationScreen + VerificationCodeScreen.
// Este archivo ya no está registrado en ningún navigator. No borrar hasta confirmar
// que el flujo nuevo funciona end-to-end en producción.
import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Button from '../components/Button';
import Input from '../components/Input';
import { registerStep2 } from '../services/authService';
import { colors, spacing, typography } from '../theme';

export default function RegisterStep2Screen({ navigation, route }) {
  const prefillClienteId = route.params?.clienteId;
  const [clienteId, setClienteId] = useState(prefillClienteId ? String(prefillClienteId) : '');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const e = {};
    if (!clienteId.trim()) e.clienteId = 'Ingresá tu código de cliente';
    else if (isNaN(Number(clienteId))) e.clienteId = 'El código debe ser numérico';
    if (!password) e.password = 'Ingresá una contraseña';
    else if (password.length < 6) e.password = 'Mínimo 6 caracteres';
    if (password !== confirm) e.confirm = 'Las contraseñas no coinciden';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      await registerStep2(Number(clienteId), password);
      Alert.alert(
        '¡Registro completado!',
        'Ya podés iniciar sesión con tu email y contraseña.',
        [{ text: 'Ir al login', onPress: () => navigation.navigate('Login') }]
      );
    } catch (err) {
      const msg = err.status === 404
        ? 'Código de cliente no encontrado. Verificá el número.'
        : err.message || 'Error al completar el registro.';
      Alert.alert('Error', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.stepIndicator}>
            <View style={styles.step}>
              <Text style={[styles.stepText, { color: colors.textMuted }]}>1</Text>
            </View>
            <View style={[styles.stepLine, { backgroundColor: colors.primary }]} />
            <View style={[styles.step, styles.stepActive]}>
              <Text style={styles.stepText}>2</Text>
            </View>
          </View>
          <Text style={styles.title}>Creá tu contraseña</Text>
          <Text style={styles.subtitle}>
            Ingresá el código de cliente que recibiste y elegí una contraseña
          </Text>
        </View>

        <Input
          label="Código de cliente"
          value={clienteId}
          onChangeText={setClienteId}
          placeholder="Ej: 45"
          keyboardType="numeric"
          error={errors.clienteId}
          editable={!prefillClienteId}
        />
        <Input
          label="Nueva contraseña"
          value={password}
          onChangeText={setPassword}
          placeholder="Mínimo 6 caracteres"
          secureTextEntry
          error={errors.password}
        />
        <Input
          label="Confirmar contraseña"
          value={confirm}
          onChangeText={setConfirm}
          placeholder="Repetí la contraseña"
          secureTextEntry
          error={errors.confirm}
        />

        <Button title="Completar registro" onPress={handleSubmit} loading={loading} style={styles.btn} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.white },
  container: { padding: spacing.xxl, paddingBottom: spacing.huge },
  header: { alignItems: 'center', marginBottom: spacing.xxxl, paddingTop: spacing.xxl },
  stepIndicator: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.lg },
  step: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: colors.border,
    alignItems: 'center', justifyContent: 'center',
  },
  stepActive: { backgroundColor: colors.primary },
  stepText: { fontSize: typography.fontSizeSM, fontWeight: typography.fontWeightBold, color: colors.white },
  stepLine: { width: 48, height: 2, backgroundColor: colors.border, marginHorizontal: spacing.sm },
  title: {
    fontSize: typography.fontSize2XL,
    fontWeight: typography.fontWeightBold,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  subtitle: {
    fontSize: typography.fontSizeSM,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  btn: { marginTop: spacing.sm },
});
