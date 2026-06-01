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
import { colors, spacing, typography } from '../theme';

export default function LoginScreen({ navigation }) {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const validate = () => {
    const e = {};
    if (!email.trim()) e.email = 'Ingresá tu email';
    else if (!/\S+@\S+\.\S+/.test(email)) e.email = 'Email inválido';
    if (!password) e.password = 'Ingresá tu contraseña';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleLogin = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      await login(email.trim(), password);
      navigation.replace('Main');
    } catch (err) {
      const isNetworkIssue =
        !err.status &&
        (err.raw?.code === 'ECONNABORTED' ||
          err.message?.toLowerCase().includes('timeout') ||
          err.message?.toLowerCase().includes('network error'));

      const msg =
        err.status === 401
          ? 'Email o contraseña incorrectos.'
          : isNetworkIssue
          ? 'No se pudo conectar con el servidor. Verificá que el backend esté corriendo y que el celular esté en la misma red WiFi.'
          : err.message || 'Error al iniciar sesión. Intentá de nuevo.';

      Alert.alert('Error', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      {/* Círculos decorativos de fondo */}
      <View style={StyleSheet.absoluteFillObject} pointerEvents="none">
        <View style={styles.decorLeft} />
        <View style={styles.decorRight} />
      </View>

      {/* Top nav fijo */}
      <View style={styles.topNav}>
        <Text style={styles.navLogo}>bidpi</Text>
        <View style={styles.helpBtn}>
          <MaterialIcons name="help-outline" size={22} color={colors.textMuted} />
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Headline editorial */}
          <View style={styles.headline}>
            <Text style={styles.headlineTitle}>
              Bienvenido a <Text style={styles.headlineBrand}>bidpi</Text>
            </Text>
            <Text style={styles.headlineSub}>
              Accede a las mejores subastas en tiempo real.
            </Text>
          </View>

          {/* Card glassmorphism */}
          <View style={styles.card}>
            {/* Email / Documento */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Email / Documento</Text>
              <View style={[styles.inputRow, errors.email && styles.inputRowError]}>
                <MaterialIcons
                  name="mail-outline"
                  size={20}
                  color={colors.textMuted}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.textInput}
                  value={email}
                  onChangeText={setEmail}
                  placeholder="tu@email.com"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>
              {errors.email ? <Text style={styles.fieldError}>{errors.email}</Text> : null}
            </View>

            {/* Contraseña */}
            <View style={styles.inputGroup}>
              <View style={styles.labelRow}>
                <Text style={[styles.inputLabel, { marginBottom: 0 }]}>Contraseña</Text>
                <TouchableOpacity>
                  <Text style={styles.forgotLink}>¿Olvidaste?</Text>
                </TouchableOpacity>
              </View>
              <View style={[styles.inputRow, errors.password && styles.inputRowError]}>
                <MaterialIcons
                  name="lock-outline"
                  size={20}
                  color={colors.textMuted}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.textInput}
                  value={password}
                  onChangeText={setPassword}
                  placeholder="••••••••"
                  placeholderTextColor={colors.textMuted}
                  secureTextEntry={!passwordVisible}
                />
                <TouchableOpacity
                  onPress={() => setPasswordVisible((v) => !v)}
                  style={styles.visibilityBtn}
                >
                  <MaterialIcons
                    name={passwordVisible ? 'visibility-off' : 'visibility'}
                    size={20}
                    color={colors.textMuted}
                  />
                </TouchableOpacity>
              </View>
              {errors.password ? <Text style={styles.fieldError}>{errors.password}</Text> : null}
            </View>

            {/* CTA con gradiente */}
            <TouchableOpacity
              onPress={handleLogin}
              activeOpacity={0.88}
              disabled={loading}
              style={styles.ctaWrapper}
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
                  <>
                    <Text style={styles.ctaBtnText}>Login</Text>
                    <MaterialIcons
                      name="arrow-forward"
                      size={20}
                      color="#fff"
                      style={{ marginLeft: spacing.sm }}
                    />
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </View>

          {/* Sección de registro */}
          <View style={styles.registerSection}>
            <Text style={styles.registerLabel}>¿No tienes una cuenta?</Text>
            <TouchableOpacity
              style={styles.registerBtn}
              onPress={() => navigation.navigate('RegisterStep1')}
              activeOpacity={0.88}
            >
              <Text style={styles.registerBtnText}>Crea una cuenta ahora</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: { flex: 1 },

  // Decorativos
  decorLeft: {
    position: 'absolute',
    bottom: -96,
    left: -96,
    width: 256,
    height: 256,
    borderRadius: 128,
    backgroundColor: '#0FA3B1',
    opacity: 0.08,
  },
  decorRight: {
    position: 'absolute',
    top: 96,
    right: -96,
    width: 192,
    height: 192,
    borderRadius: 96,
    backgroundColor: '#99F670',
    opacity: 0.15,
  },

  // Top nav
  topNav: {
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xxl,
    backgroundColor: colors.background,
  },
  navLogo: {
    fontSize: 22,
    fontWeight: typography.fontWeightBold,
    color: colors.primaryContainer,
    letterSpacing: -0.5,
  },
  helpBtn: {
    position: 'absolute',
    right: spacing.xxl,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surfaceContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Scroll
  scroll: {
    paddingHorizontal: spacing.xxl,
    paddingBottom: spacing.huge,
  },

  // Headline
  headline: {
    marginTop: spacing.xxl,
    marginBottom: spacing.xxxl,
    alignItems: 'center',
  },
  headlineTitle: {
    fontSize: 40,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.textPrimary,
    letterSpacing: -1,
    lineHeight: 48,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  headlineBrand: {
    color: colors.primaryContainer,
  },
  headlineSub: {
    fontSize: typography.fontSizeMD,
    color: colors.textSecondary,
    fontWeight: typography.fontWeightMedium,
    textAlign: 'center',
  },

  // Card
  card: {
    backgroundColor: 'rgba(255,255,255,0.85)',
    borderRadius: 32,
    padding: spacing.xxxl,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
    shadowColor: '#191C1D',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.04,
    shadowRadius: 24,
    elevation: 4,
    marginBottom: spacing.xxl,
  },

  // Inputs
  inputGroup: {
    marginBottom: spacing.xl,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  inputLabel: {
    fontSize: 10,
    fontWeight: typography.fontWeightBold,
    color: colors.textSecondary,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginBottom: spacing.sm,
  },
  forgotLink: {
    fontSize: 10,
    fontWeight: typography.fontWeightBold,
    color: colors.primaryContainer,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginBottom: 0,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.inputBg,
    borderRadius: 12,
    height: 56,
    paddingHorizontal: spacing.lg,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  inputRowError: {
    borderColor: colors.error,
    backgroundColor: colors.errorLight,
  },
  inputIcon: {
    marginRight: spacing.md,
  },
  textInput: {
    flex: 1,
    fontSize: typography.fontSizeMD,
    fontWeight: typography.fontWeightMedium,
    color: colors.textPrimary,
  },
  visibilityBtn: {
    padding: spacing.sm,
  },
  fieldError: {
    fontSize: typography.fontSizeXS,
    color: colors.error,
    marginTop: spacing.xs,
  },

  // CTA
  ctaWrapper: {
    marginTop: spacing.md,
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#0FA3B1',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 6,
  },
  ctaBtn: {
    height: 56,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaBtnText: {
    color: '#fff',
    fontSize: typography.fontSizeLG,
    fontWeight: typography.fontWeightExtraBold,
  },

  // Registro
  registerSection: {
    alignItems: 'center',
    marginTop: spacing.huge - spacing.sm,
  },
  registerLabel: {
    fontSize: typography.fontSizeMD,
    color: colors.textSecondary,
    fontWeight: typography.fontWeightMedium,
    marginBottom: spacing.lg,
  },
  registerBtn: {
    width: '100%',
    height: 56,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  registerBtnText: {
    fontSize: typography.fontSizeLG,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.primaryContainer,
  },
});
