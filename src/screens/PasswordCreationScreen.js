// ═══════════════════════════════════════════════════════════════════════════════
// PLACEHOLDER — PANTALLA DE CREACIÓN DE CONTRASEÑA
// ═══════════════════════════════════════════════════════════════════════════════
//
// La lógica de negocio (handleSubmit) está completa y conectada al backend real.
// Cuando recibas el código Stitch, solo tenés que reemplazar el bloque visual
// marcado como "INICIO PLACEHOLDER VISUAL" / "FIN PLACEHOLDER VISUAL".
//
// ── CÓMO INTEGRAR EL STITCH ──────────────────────────────────────────────────
//
// 1. Reemplazá el bloque visual por el JSX del Stitch.
//
// 2. El Stitch debe llamar a handleSubmit(password) cuando el usuario confirma.
//    'password' es la contraseña en texto plano ya validada (mín. 6 caracteres,
//    coincide con la confirmación).
//
// 3. El Stitch puede usar 'loading' para mostrar un spinner en el botón de submit.
//
// 4. No necesitás tocar handleSubmit ni los imports — la lógica de backend está
//    cerrada.
//
// ── QUÉ HACE handleSubmit ────────────────────────────────────────────────────
// a) Lee email de AsyncStorage (@bidpi_pending_email)
// b) Llama POST /api/auth/register-step2 con { email, codigo, password }
//    El 'codigo' llega validado desde VerificationCodeScreen (ya fue aceptado
//    por POST /api/auth/validate-code antes de navegar a esta pantalla).
// c) Hace login automático: POST /api/auth/login → guarda el JWT en AuthContext
// d) Limpia el estado temporal de registro
// e) Navega a RegistrationPayment
// ═══════════════════════════════════════════════════════════════════════════════

import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { registerStep2 } from '../services/authService';
import { colors, spacing, typography } from '../theme';
import {
  getPendingEmail,
  saveRegistrationStep,
} from '../utils/storage';

export default function PasswordCreationScreen({ navigation, route }) {
  const { login } = useAuth();
  const codigoFromParams = route.params?.codigo ?? '';

  const [password, setPassword]   = useState('');
  const [confirm, setConfirm]     = useState('');
  const [showPass, setShowPass]   = useState(false);
  const [showConf, setShowConf]   = useState(false);
  const [loading, setLoading]     = useState(false);
  const [errors, setErrors]       = useState({});

  // ── Lógica de negocio — NO modificar al integrar el Stitch ──────────────────
  const handleSubmit = async (passwordToSet) => {
    setLoading(true);
    try {
      const email = await getPendingEmail();
      if (!email) {
        Alert.alert('Error', 'No se encontró el email de registro. Volvé al inicio.');
        return;
      }
      await registerStep2(email, codigoFromParams, passwordToSet);
      await login(email, passwordToSet);
      await saveRegistrationStep('payment_methods');
      navigation.navigate('RegistrationPayment');
    } catch (err) {
      const status = err?.status ?? err?.response?.status;
      if (status === 400) {
        Alert.alert(
          'Código inválido',
          'El código de verificación no es correcto. Revisá el código que recibiste por email.',
          [{ text: 'Volver al código', onPress: () => navigation.goBack() }]
        );
      } else if (status === 409) {
        Alert.alert('Ya registrado', err?.message ?? 'Este registro ya fue completado. Podés iniciar sesión.');
      } else if (status === 404) {
        Alert.alert('Error', 'Solicitud de registro no encontrada. Revisá tu email o intentá de nuevo.');
      } else {
        Alert.alert('Error', err?.message ?? 'No se pudo completar el registro. Intentá de nuevo.');
      }
    } finally {
      setLoading(false);
    }
  };

  // ── Validación del formulario placeholder ────────────────────────────────────
  const handlePressContinue = () => {
    const e = {};
    if (!password) e.password = 'Ingresá una contraseña';
    else if (password.length < 6) e.password = 'Mínimo 6 caracteres';
    if (password !== confirm) e.confirm = 'Las contraseñas no coinciden';
    setErrors(e);
    if (Object.keys(e).length > 0) return;
    handleSubmit(password);
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <View style={styles.decorRight} pointerEvents="none" />
      <View style={styles.decorLeft} pointerEvents="none" />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerSpacer} />
        <Text style={styles.headerLogo}>bidpi</Text>
        <View style={styles.headerSpacer} />
      </View>

      {/* ── INICIO PLACEHOLDER VISUAL ─────────────────────────────────────────
          Reemplazar todo este bloque por el JSX del componente Stitch.
          El botón de submit del Stitch debe llamar a handleSubmit(password).
          ──────────────────────────────────────────────────────────────────── */}
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.iconWrapper}>
            <LinearGradient
              colors={['#0FA3B1', '#81DC5A']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.iconCircle}
            >
              <MaterialIcons name="lock" size={36} color="#fff" />
            </LinearGradient>
          </View>

          <Text style={styles.title}>Creá tu contraseña</Text>
          <Text style={styles.subtitle}>
            Elegí una contraseña segura para acceder a tu cuenta Bidpi.
          </Text>

          {/* Campo contraseña */}
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Nueva contraseña</Text>
            <View style={[styles.inputWrapper, errors.password && styles.inputError]}>
              <TextInput
                style={styles.input}
                value={password}
                onChangeText={(t) => { setPassword(t); setErrors((e) => ({ ...e, password: undefined })); }}
                placeholder="Mínimo 6 caracteres"
                placeholderTextColor="#BCC9CB"
                secureTextEntry={!showPass}
                autoCapitalize="none"
              />
              <TouchableOpacity onPress={() => setShowPass((v) => !v)} activeOpacity={0.7}>
                <MaterialIcons name={showPass ? 'visibility-off' : 'visibility'} size={20} color="#BCC9CB" />
              </TouchableOpacity>
            </View>
            {errors.password ? <Text style={styles.fieldError}>{errors.password}</Text> : null}
          </View>

          {/* Campo confirmar */}
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Confirmá la contraseña</Text>
            <View style={[styles.inputWrapper, errors.confirm && styles.inputError]}>
              <TextInput
                style={styles.input}
                value={confirm}
                onChangeText={(t) => { setConfirm(t); setErrors((e) => ({ ...e, confirm: undefined })); }}
                placeholder="Repetí la contraseña"
                placeholderTextColor="#BCC9CB"
                secureTextEntry={!showConf}
                autoCapitalize="none"
              />
              <TouchableOpacity onPress={() => setShowConf((v) => !v)} activeOpacity={0.7}>
                <MaterialIcons name={showConf ? 'visibility-off' : 'visibility'} size={20} color="#BCC9CB" />
              </TouchableOpacity>
            </View>
            {errors.confirm ? <Text style={styles.fieldError}>{errors.confirm}</Text> : null}
          </View>

          <TouchableOpacity
            onPress={handlePressContinue}
            activeOpacity={0.88}
            disabled={loading}
            style={[styles.ctaWrapper, loading && { opacity: 0.7 }]}
          >
            <LinearGradient
              colors={['#0FA3B1', '#81DC5A']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.ctaBtn}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.ctaBtnText}>Crear contraseña</Text>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
      {/* ── FIN PLACEHOLDER VISUAL ─────────────────────────────────────────── */}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  decorRight: {
    position: 'absolute', top: 80, right: -80,
    width: 256, height: 256, borderRadius: 128,
    backgroundColor: 'rgba(15,163,177,0.05)', zIndex: 0,
  },
  decorLeft: {
    position: 'absolute', bottom: 40, left: -80,
    width: 320, height: 320, borderRadius: 160,
    backgroundColor: 'rgba(153,246,112,0.10)', zIndex: 0,
  },
  header: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xxl,
  },
  headerLogo: {
    fontSize: 22, fontWeight: '900', letterSpacing: -0.5, color: colors.primary,
  },
  headerSpacer: { width: 40 },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: spacing.xxl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.huge,
    alignItems: 'center',
  },
  iconWrapper: {
    marginBottom: spacing.xxxl,
    shadowColor: '#0FA3B1',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 24,
    elevation: 8,
  },
  iconCircle: {
    width: 72, height: 72, borderRadius: 36,
    alignItems: 'center', justifyContent: 'center',
  },
  title: {
    fontSize: 28, fontWeight: typography.fontWeightExtraBold,
    color: colors.textPrimary, letterSpacing: -0.5,
    textAlign: 'center', marginBottom: spacing.md,
  },
  subtitle: {
    fontSize: typography.fontSizeSM, color: colors.textSecondary,
    fontWeight: typography.fontWeightMedium, textAlign: 'center',
    lineHeight: 20, marginBottom: spacing.xxxl,
  },
  fieldGroup: { width: '100%', marginBottom: spacing.xl },
  fieldLabel: {
    fontSize: 10, fontWeight: '700', color: colors.primary,
    letterSpacing: 0.5, textTransform: 'uppercase',
    marginBottom: spacing.sm, paddingHorizontal: 4,
  },
  inputWrapper: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#fff', borderRadius: 12,
    paddingHorizontal: spacing.lg, height: 52,
    borderWidth: 1.5, borderColor: 'transparent',
  },
  inputError: { borderColor: colors.error, backgroundColor: colors.errorLight },
  input: {
    flex: 1, fontSize: typography.fontSizeMD,
    color: colors.textPrimary, fontWeight: typography.fontWeightMedium,
  },
  fieldError: {
    fontSize: typography.fontSizeXS, color: colors.error,
    marginTop: spacing.xs, paddingHorizontal: 4,
  },
  ctaWrapper: {
    width: '100%', borderRadius: 12, overflow: 'hidden',
    marginTop: spacing.xl,
    shadowColor: '#0FA3B1', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2, shadowRadius: 12, elevation: 6,
  },
  ctaBtn: {
    height: 56, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center',
  },
  ctaBtnText: {
    color: '#fff', fontSize: typography.fontSizeLG,
    fontWeight: typography.fontWeightExtraBold,
  },
});
