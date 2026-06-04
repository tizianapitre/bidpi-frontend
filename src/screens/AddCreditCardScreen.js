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
import { createCreditCard } from '../services/paymentMethodService';
import { colors, spacing, typography } from '../theme';
import { clearRegistrationState } from '../utils/storage';

const TABS = ['Tarjeta', 'Banco', 'Cheque'];
const ACTIVE_TAB = 0;

// ─── Helpers ──────────────────────────────────────────────────────────────────
const detectMarca = (numero) => {
  const n = numero.replace(/\s/g, '');
  if (n.startsWith('4')) return 'VISA';
  if (/^5[1-5]/.test(n)) return 'MASTERCARD';
  if (/^3[47]/.test(n)) return 'AMEX';
  if (n.length > 0) return 'Tarjeta';
  return null;
};

const formatCardNumber = (text) =>
  text.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim();

const formatExpiry = (text) => {
  const clean = text.replace(/\D/g, '').slice(0, 4);
  return clean.length >= 3 ? `${clean.slice(0, 2)}/${clean.slice(2)}` : clean;
};

const parseExpiry = (v) => {
  const parts = v.split('/');
  if (parts.length !== 2) return null;
  const mes = parseInt(parts[0], 10);
  let anio = parseInt(parts[1], 10);
  if (isNaN(mes) || isNaN(anio)) return null;
  if (anio < 100) anio += 2000;
  return { mes, anio };
};

// ─── Componente ───────────────────────────────────────────────────────────────
export default function AddCreditCardScreen({ navigation, route }) {
  const fromRegistration = route.params?.fromRegistration ?? false;

  const [titular, setTitular] = useState('');
  const [numero, setNumero]   = useState('');
  const [venc, setVenc]       = useState('');
  const [cvv, setCvv]         = useState('');
  const [arsChecked, setArsChecked] = useState(false);
  const [usdChecked, setUsdChecked] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const marca = detectMarca(numero);

  const handleBack = () => {
    if (fromRegistration) navigation.navigate('RegistrationPayment');
    else navigation.navigate('PaymentMethods');
  };

  const handleTabPress = (idx) => {
    if (idx === ACTIVE_TAB) return;
    if (idx === 1) navigation.navigate('AddBankAccount', { fromRegistration });
    else navigation.navigate('AddCertifiedCheck', { fromRegistration });
  };

  const handleSubmit = async () => {
    if (!titular.trim()) {
      Alert.alert('Campo requerido', 'Ingresá el nombre del titular.');
      return;
    }
    const numeroClean = numero.replace(/\s/g, '');
    if (numeroClean.length < 13) {
      Alert.alert('Campo requerido', 'El número de tarjeta es inválido.');
      return;
    }
    const vencParsed = parseExpiry(venc);
    if (!vencParsed || vencParsed.mes < 1 || vencParsed.mes > 12) {
      Alert.alert('Campo requerido', 'El vencimiento debe tener el formato MM/AA.');
      return;
    }
    if (!cvv || cvv.length < 3) {
      Alert.alert('Campo requerido', 'Ingresá el código de seguridad (3 o 4 dígitos).');
      return;
    }
    if (!arsChecked && !usdChecked) {
      Alert.alert('Moneda requerida', 'Seleccioná al menos una moneda (ARS o USD).');
      return;
    }

    // ARS sola → esInternacional false. USD (sola o junto a ARS) → true.
    const esInternacional = usdChecked;

    setSubmitting(true);
    try {
      await createCreditCard({
        titular: titular.trim(),
        numero: numeroClean,
        marca: marca ?? 'Tarjeta',
        vencimientoMes: vencParsed.mes,
        vencimientoAnio: vencParsed.anio,
        codigoSeguridad: cvv,
        esInternacional,
      });
      Alert.alert('Tarjeta agregada', 'Tu tarjeta fue guardada correctamente.', [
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
        Alert.alert('Sin conexión', 'No se pudo conectar con el servidor. Verificá que el backend esté corriendo.');
      } else if (status === 400 || status === 422) {
        Alert.alert('Datos inválidos', err?.message ?? 'Revisá los campos e intentá de nuevo.');
      } else if (status === 409) {
        Alert.alert('Ya existe', err?.message ?? 'Esta tarjeta ya está registrada.');
      } else {
        Alert.alert('Error', err?.message ?? 'No se pudo guardar la tarjeta. Intentá de nuevo.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const rawDigits = numero.replace(/\s/g, '');
  const cardNumDisplay = rawDigits.padEnd(16, '·').replace(/(.{4})/g, '$1 ').trim();
  const cardName   = titular.trim().toUpperCase() || 'TU NOMBRE AQUÍ';
  const cardExpiry = venc || 'MM/AA';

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
          {/* ── Tabs ─────────────────────────────────────────────────── */}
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

          {/* ── Preview de tarjeta ───────────────────────────────────── */}
          <View style={styles.cardPreviewWrapper}>
            <LinearGradient
              colors={['#0FA3B1', '#81DC5A']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.cardPreview}
            >
              <View style={styles.cardTopRow}>
                <MaterialIcons name="contactless" size={36} color="rgba(255,255,255,0.85)" />
                <View style={styles.cardBrandBox}>
                  <View style={[styles.cardCircle, styles.cardCircle1]} />
                  <View style={[styles.cardCircle, styles.cardCircle2]} />
                </View>
              </View>
              <View style={styles.cardNumberSection}>
                <Text style={styles.cardNumLabel}>Card Number</Text>
                <Text style={styles.cardNumText}>{cardNumDisplay}</Text>
              </View>
              <View style={styles.cardBottomRow}>
                <View>
                  <Text style={styles.cardFieldLabel}>Card Holder</Text>
                  <Text style={styles.cardFieldValue} numberOfLines={1}>{cardName}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.cardFieldLabel}>Expires</Text>
                  <Text style={styles.cardFieldValue}>{cardExpiry}</Text>
                </View>
              </View>
            </LinearGradient>
          </View>

          {/* ── Formulario ──────────────────────────────────────────── */}
          <View style={styles.form}>
            <FormField label="Nombre del Titular">
              <TextInput
                style={styles.input}
                placeholder="Ej. Juan Pérez"
                placeholderTextColor={colors.textMuted}
                value={titular}
                onChangeText={setTitular}
                autoCapitalize="words"
              />
            </FormField>

            <FormField label="Número de Tarjeta">
              <View style={styles.inputRow}>
                <TextInput
                  style={[styles.input, styles.inputRowField]}
                  placeholder="0000 0000 0000 0000"
                  placeholderTextColor={colors.textMuted}
                  value={numero}
                  onChangeText={(t) => setNumero(formatCardNumber(t))}
                  keyboardType="numeric"
                  maxLength={19}
                />
                <MaterialIcons name="credit-card" size={22} color={colors.textMuted} style={styles.inputRowIcon} />
              </View>
            </FormField>

            <View style={styles.twoCol}>
              <View style={styles.twoColItem}>
                <FormField label="Vencimiento">
                  <TextInput
                    style={[styles.input, styles.inputCenter]}
                    placeholder="MM/AA"
                    placeholderTextColor={colors.textMuted}
                    value={venc}
                    onChangeText={(t) => setVenc(formatExpiry(t))}
                    keyboardType="numeric"
                    maxLength={5}
                  />
                </FormField>
              </View>
              <View style={styles.twoColItem}>
                <FormField label="CVV">
                  <TextInput
                    style={[styles.input, styles.inputCenter]}
                    placeholder="•••"
                    placeholderTextColor={colors.textMuted}
                    value={cvv}
                    onChangeText={(t) => setCvv(t.replace(/\D/g, '').slice(0, 4))}
                    keyboardType="numeric"
                    secureTextEntry
                    maxLength={4}
                  />
                </FormField>
              </View>
            </View>
          </View>

          {/* ── Monedas ─────────────────────────────────────────────── */}
          <FormField label="Seleccioná las monedas que correspondan">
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
          </FormField>

          {/* ── CTA ─────────────────────────────────────────────────── */}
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
                <Text style={styles.ctaBtnText}>Agregar Método</Text>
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
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerLogo: {
    fontSize: 22,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.primaryContainer,
    letterSpacing: -0.5,
  },
  headerSpacer: { width: 40 },

  scroll: {
    flexGrow: 1,
    paddingHorizontal: spacing.xxl,
    paddingTop: spacing.xxl,
    paddingBottom: spacing.xl,
  },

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
  tabPillActive: { backgroundColor: colors.primaryContainer },
  tabText: {
    fontSize: typography.fontSizeSM,
    fontWeight: typography.fontWeightMedium,
    color: colors.textSecondary,
  },
  tabTextActive: { fontWeight: typography.fontWeightBold, color: '#fff' },

  cardPreviewWrapper: {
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
  cardPreview: { flex: 1, padding: 24, justifyContent: 'space-between' },
  cardTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  cardBrandBox: {
    width: 56, height: 40,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 8,
    alignItems: 'center', justifyContent: 'center',
  },
  cardCircle: { width: 24, height: 24, borderRadius: 12, position: 'absolute' },
  cardCircle1: { backgroundColor: 'rgba(255,255,255,0.45)', left: 8 },
  cardCircle2: { backgroundColor: 'rgba(255,255,255,0.22)', right: 8 },
  cardNumberSection: { gap: 4 },
  cardNumLabel: {
    fontSize: 9, fontWeight: '500', letterSpacing: 2,
    textTransform: 'uppercase', color: 'rgba(255,255,255,0.7)',
  },
  cardNumText: {
    fontSize: 18, fontWeight: typography.fontWeightBold,
    letterSpacing: 3, color: '#fff',
  },
  cardBottomRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  cardFieldLabel: {
    fontSize: 9, fontWeight: '500', letterSpacing: 2,
    textTransform: 'uppercase', color: 'rgba(255,255,255,0.7)', marginBottom: 2,
  },
  cardFieldValue: { fontSize: 13, fontWeight: '600', letterSpacing: 1, color: '#fff', maxWidth: 140 },

  form: { marginBottom: spacing.lg },
  input: {
    height: 56,
    paddingHorizontal: spacing.xl,
    borderRadius: 12,
    backgroundColor: colors.inputBg,
    fontSize: typography.fontSizeMD,
    fontWeight: typography.fontWeightMedium,
    color: colors.textPrimary,
  },
  inputCenter: { textAlign: 'center' },
  inputRow: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.inputBg,
    borderRadius: 12,
    paddingRight: spacing.xl,
  },
  inputRowField: { flex: 1, backgroundColor: 'transparent', borderRadius: 0, paddingRight: spacing.sm },
  inputRowIcon: { marginLeft: spacing.sm },
  twoCol: { flexDirection: 'row', gap: spacing.lg },
  twoColItem: { flex: 1 },

  ctaWrapper: {
    borderRadius: 12, overflow: 'hidden', marginTop: spacing.xxl,
    shadowColor: '#0FA3B1', shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2, shadowRadius: 16, elevation: 6,
  },
  ctaBtn: { height: 64, alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
  ctaBtnText: {
    color: '#fff', fontSize: typography.fontSizeMD,
    fontWeight: typography.fontWeightExtraBold, letterSpacing: 0.5,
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
