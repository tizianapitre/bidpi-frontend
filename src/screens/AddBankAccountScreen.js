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
import BottomNavBar from '../components/BottomNavBar';
import { createBankAccount } from '../services/paymentMethodService';
import { colors, spacing, typography } from '../theme';
import { clearRegistrationState } from '../utils/storage';

const TABS = ['Tarjeta', 'Banco', 'Cheque'];
const ACTIVE_TAB = 1;

export default function AddBankAccountScreen({ navigation, route }) {
  const fromRegistration = route.params?.fromRegistration ?? false;

  const [titular, setTitular] = useState('');
  const [banco, setBanco]     = useState('');
  const [cbu, setCbu]         = useState('');
  const [arsChecked, setArsChecked] = useState(false);
  const [usdChecked, setUsdChecked] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleBack = () => {
    if (fromRegistration) navigation.navigate('RegistrationPayment');
    else navigation.navigate('PaymentMethods');
  };

  const handleTabPress = (idx) => {
    if (idx === ACTIVE_TAB) return;
    if (idx === 0) navigation.navigate('AddCreditCard', { fromRegistration });
    else navigation.navigate('AddCertifiedCheck', { fromRegistration });
  };

  const handleSubmit = async () => {
    if (!titular.trim()) {
      Alert.alert('Campo requerido', 'Ingresá el nombre del titular.');
      return;
    }
    if (!banco.trim()) {
      Alert.alert('Campo requerido', 'Ingresá el nombre del banco.');
      return;
    }
    const cbuClean = cbu.replace(/\s/g, '');
    if (!cbuClean) {
      Alert.alert('Campo requerido', 'Ingresá el CBU.');
      return;
    }
    if (!/^\d+$/.test(cbuClean)) {
      Alert.alert('CBU inválido', 'El CBU debe contener solo números.');
      return;
    }
    if (cbuClean.length !== 22) {
      Alert.alert('CBU inválido', 'El CBU debe tener exactamente 22 dígitos.');
      return;
    }
    if (!arsChecked && !usdChecked) {
      Alert.alert('Moneda requerida', 'Seleccioná la moneda de la cuenta (ARS o USD).');
      return;
    }
    if (arsChecked && usdChecked) {
      Alert.alert('Una sola moneda', 'Una cuenta bancaria solo admite una moneda. Seleccioná ARS o USD.');
      return;
    }

    const moneda = arsChecked ? 'ARS' : 'USD';

    setSubmitting(true);
    try {
      await createBankAccount({
        titular: titular.trim(),
        cbu: cbuClean,
        banco: banco.trim(),
        moneda,
      });
      Alert.alert('Cuenta vinculada', 'Tu cuenta bancaria fue guardada correctamente.', [
        {
          text: 'OK',
          onPress: async () => {
            if (fromRegistration) {
              await clearRegistrationState();
              navigation.getParent()?.navigate('Main');
            } else {
              navigation.navigate('PaymentMethods');
            }
          },
        },
      ]);
    } catch (err) {
      const status = err?.status;
      if (!status) {
        Alert.alert(
          'Sin conexión',
          'No se pudo conectar con el servidor. Verificá que el backend esté corriendo.'
        );
      } else if (status === 400) {
        Alert.alert('Datos inválidos', 'Revisá los datos ingresados.');
      } else if (status === 409) {
        Alert.alert('Ya registrada', 'Este medio de pago ya está registrado.');
      } else if (status === 422) {
        Alert.alert('Datos inválidos', 'Los datos ingresados no son válidos.');
      } else {
        Alert.alert('Error', err?.message ?? 'No se pudo guardar la cuenta. Intentá de nuevo.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      {/* ── Header ─────────────────────────────────────────────────────── */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={handleBack}
          activeOpacity={0.7}
        >
          <MaterialIcons name="arrow-back" size={22} color={colors.primaryContainer} />
        </TouchableOpacity>
        <Text style={styles.headerLogo}>bidpi</Text>
        <View style={styles.headerSpacer} />
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={64}
      >
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* ── Tabs ─────────────────────────────────────────────────────── */}
          <View style={styles.tabRow}>
            {TABS.map((tab, idx) => (
              <TouchableOpacity
                key={tab}
                style={[styles.tabPill, idx === ACTIVE_TAB && styles.tabPillActive]}
                onPress={() => handleTabPress(idx)}
                activeOpacity={0.8}
              >
                <Text style={[styles.tabText, idx === ACTIVE_TAB && styles.tabTextActive]}>
                  {tab}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* ── Ilustración bancaria ───────────────────────────────────── */}
          <View style={styles.illustrationWrapper}>
            <LinearGradient
              colors={['#0FA3B1', '#81DC5A']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.illustration}
            >
              <MaterialIcons name="account-balance" size={64} color="rgba(255,255,255,0.92)" />
              <Text style={styles.illustrationTitle}>Transferencia Bancaria</Text>
              <Text style={styles.illustrationSubtitle}>
                Vinculá tu cuenta para retiros y depósitos rápidos
              </Text>
            </LinearGradient>
          </View>

          {/* ── Formulario ───────────────────────────────────────────────── */}
          <View style={styles.form}>
            <FormField label="Titular de la Cuenta">
              <TextInput
                style={styles.input}
                placeholder="Ej. Juan Pérez"
                placeholderTextColor={colors.textMuted}
                value={titular}
                onChangeText={setTitular}
                autoCapitalize="words"
              />
            </FormField>

            <FormField label="Nombre del Banco">
              <TextInput
                style={styles.input}
                placeholder="Ej. BBVA, Santander..."
                placeholderTextColor={colors.textMuted}
                value={banco}
                onChangeText={setBanco}
                autoCapitalize="words"
              />
            </FormField>

            <FormField label="CBU / Número de Cuenta">
              <View style={styles.inputRow}>
                <TextInput
                  style={[styles.input, styles.inputRowField]}
                  placeholder="22 dígitos"
                  placeholderTextColor={colors.textMuted}
                  value={cbu}
                  onChangeText={(t) => setCbu(t.replace(/\D/g, '').slice(0, 22))}
                  keyboardType="numeric"
                  maxLength={22}
                />
                <MaterialIcons
                  name="account-balance-wallet"
                  size={22}
                  color={colors.textMuted}
                  style={styles.inputRowIcon}
                />
              </View>
            </FormField>

          </View>

          {/* ── Monedas ──────────────────────────────────────────────────── */}
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Seleccioná las monedas que correspondan</Text>
            <View style={styles.checkboxGroup}>
              <TouchableOpacity
                style={styles.checkboxRow}
                onPress={() => setArsChecked((v) => !v)}
                activeOpacity={0.7}
              >
                <MaterialIcons
                  name={arsChecked ? 'check-box' : 'check-box-outline-blank'}
                  size={24}
                  color={arsChecked ? colors.primaryContainer : colors.textMuted}
                />
                <Text style={styles.checkboxLabel}>ARS</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.checkboxRow}
                onPress={() => setUsdChecked((v) => !v)}
                activeOpacity={0.7}
              >
                <MaterialIcons
                  name={usdChecked ? 'check-box' : 'check-box-outline-blank'}
                  size={24}
                  color={usdChecked ? colors.primaryContainer : colors.textMuted}
                />
                <Text style={styles.checkboxLabel}>USD</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* ── CTA ─────────────────────────────────────────────────────── */}
          <TouchableOpacity
            onPress={handleSubmit}
            activeOpacity={0.88}
            disabled={submitting}
            style={[styles.ctaWrapper, submitting && { opacity: 0.7 }]}
          >
            <LinearGradient
              colors={['#0FA3B1', '#81DC5A']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.ctaBtn}
            >
              {submitting ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.ctaBtnText}>Vincular Banco</Text>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      {!fromRegistration && <BottomNavBar navigation={navigation} activeTab="perfil" />}
    </SafeAreaView>
  );
}

// ─── FormField ────────────────────────────────────────────────────────────────
function FormField({ label, children }) {
  return (
    <View style={fieldStyles.wrap}>
      <Text style={fieldStyles.label}>{label}</Text>
      {children}
    </View>
  );
}

const fieldStyles = StyleSheet.create({
  wrap: { marginBottom: spacing.xl },
  label: {
    fontSize: 10,
    fontWeight: typography.fontWeightExtraBold,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    color: colors.textSecondary,
    marginBottom: spacing.sm,
    marginLeft: 4,
  },
});

// ─── Estilos ──────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },

  // Header
  header: {
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    backgroundColor: 'rgba(248,249,250,0.9)',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerLogo: {
    fontSize: 22,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.primaryContainer,
    letterSpacing: -0.5,
  },
  headerSpacer: { width: 40 },

  // Scroll
  scroll: {
    flexGrow: 1,
    paddingHorizontal: spacing.xxl,
    paddingTop: spacing.xxl,
    paddingBottom: spacing.xl,
  },

  // Tabs
  tabRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.sm,
    marginBottom: spacing.huge,
  },
  tabPill: {
    paddingHorizontal: spacing.xxl,
    paddingVertical: 10,
    borderRadius: 9999,
    backgroundColor: colors.surfaceContainer,
  },
  tabPillActive: {
    backgroundColor: colors.primaryContainer,
  },
  tabText: {
    fontSize: typography.fontSizeSM,
    fontWeight: typography.fontWeightMedium,
    color: colors.textSecondary,
  },
  tabTextActive: {
    fontWeight: typography.fontWeightBold,
    color: '#fff',
  },

  // Ilustración
  illustrationWrapper: {
    aspectRatio: 1.586,
    width: '100%',
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: spacing.huge,
    shadowColor: '#0FA3B1',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 8,
  },
  illustration: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xxl,
    gap: spacing.md,
  },
  illustrationTitle: {
    fontSize: typography.fontSizeXL,
    fontWeight: typography.fontWeightExtraBold,
    color: '#fff',
    textAlign: 'center',
  },
  illustrationSubtitle: {
    fontSize: typography.fontSizeSM,
    color: 'rgba(255,255,255,0.82)',
    textAlign: 'center',
    lineHeight: 20,
  },

  // Form
  form: { marginBottom: spacing.lg },

  // Inputs
  input: {
    height: 56,
    paddingHorizontal: spacing.xl,
    borderRadius: 12,
    backgroundColor: colors.inputBg,
    fontSize: typography.fontSizeMD,
    fontWeight: typography.fontWeightMedium,
    color: colors.textPrimary,
  },
  inputRow: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.inputBg,
    borderRadius: 12,
    paddingRight: spacing.xl,
  },
  inputRowField: {
    flex: 1,
    backgroundColor: 'transparent',
    borderRadius: 0,
    paddingRight: spacing.sm,
  },
  inputRowIcon: { marginLeft: spacing.sm },

  // CTA
  ctaWrapper: {
    borderRadius: 12,
    overflow: 'hidden',
    marginTop: spacing.xxl,
    shadowColor: '#0FA3B1',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 6,
  },
  ctaBtn: {
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
  ctaBtnText: {
    color: '#fff',
    fontSize: typography.fontSizeMD,
    fontWeight: typography.fontWeightExtraBold,
    letterSpacing: 0.5,
  },
  // Monedas
  fieldGroup: {
    marginBottom: spacing.xl,
  },
  fieldLabel: {
    fontSize: 10,
    fontWeight: typography.fontWeightExtraBold,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    color: colors.textSecondary,
    marginBottom: spacing.sm,
    marginLeft: 4,
  },
  checkboxGroup: {
    gap: spacing.sm,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: 10,
    backgroundColor: colors.inputBg,
  },
  checkboxLabel: {
    fontSize: typography.fontSizeMD,
    fontWeight: typography.fontWeightMedium,
    color: colors.textPrimary,
  },
});
