import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import {
  ActivityIndicator,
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
import AppConfirmDialog from '../components/AppConfirmDialog';
import BackHeader from '../components/BackHeader';
import BottomNavBar from '../components/BottomNavBar';
import { createCreditCard } from '../services/paymentMethodService';
import { colors, spacing, typography } from '../theme';
import { clearRegistrationState } from '../utils/storage';

const TABS = ['Tarjeta', 'Banco', 'Cheque'];
const ACTIVE_TAB = 0;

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

const parseExpiry = (value) => {
  const parts = value.split('/');
  if (parts.length !== 2) return null;
  const mes = parseInt(parts[0], 10);
  let anio = parseInt(parts[1], 10);
  if (isNaN(mes) || isNaN(anio)) return null;
  if (anio < 100) anio += 2000;
  return { mes, anio };
};

export default function AddCreditCardScreen({ navigation, route }) {
  const fromRegistration = route.params?.fromRegistration ?? false;

  const [titular, setTitular] = useState('');
  const [numero, setNumero] = useState('');
  const [venc, setVenc] = useState('');
  const [cvv, setCvv] = useState('');
  const [arsChecked, setArsChecked] = useState(false);
  const [usdChecked, setUsdChecked] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [successVisible, setSuccessVisible] = useState(false);

  const marca = detectMarca(numero);

  const clearFieldError = (field) => {
    if (errors[field]) setErrors((current) => ({ ...current, [field]: undefined }));
    if (formError) setFormError('');
  };

  const handleBack = () => {
    if (fromRegistration) navigation.navigate('RegistrationPayment');
    else navigation.navigate('PaymentMethods');
  };

  const handleTabPress = (idx) => {
    if (idx === ACTIVE_TAB) return;
    if (idx === 1) navigation.navigate('AddBankAccount', { fromRegistration });
    else navigation.navigate('AddCertifiedCheck', { fromRegistration });
  };

  const validate = () => {
    const nextErrors = {};
    const numeroClean = numero.replace(/\s/g, '');
    const vencParsed = parseExpiry(venc);

    if (!titular.trim()) nextErrors.titular = 'Ingresa el nombre del titular.';
    if (!numeroClean) nextErrors.numero = 'Ingresa el numero de tarjeta.';
    else if (numeroClean.length < 13) nextErrors.numero = 'El numero de tarjeta es invalido.';
    if (!venc.trim()) nextErrors.venc = 'Ingresa el vencimiento.';
    else if (!vencParsed || vencParsed.mes < 1 || vencParsed.mes > 12) {
      nextErrors.venc = 'El vencimiento debe tener el formato MM/AA.';
    }
    if (!cvv) nextErrors.cvv = 'Ingresa el codigo de seguridad.';
    else if (cvv.length < 3) nextErrors.cvv = 'El codigo debe tener 3 o 4 digitos.';
    if (!arsChecked && !usdChecked) {
      nextErrors.moneda = 'Selecciona al menos una moneda (ARS o USD).';
    }

    setErrors(nextErrors);
    return { valid: Object.keys(nextErrors).length === 0, numeroClean, vencParsed };
  };

  const finishSuccessfully = async () => {
    setSuccessVisible(false);
    if (fromRegistration) {
      await clearRegistrationState();
      navigation.getParent()?.navigate('Main');
    } else {
      navigation.navigate('PaymentMethods');
    }
  };

  const handleSubmit = async () => {
    setFormError('');
    const { valid, numeroClean, vencParsed } = validate();
    if (!valid) return;

    setSubmitting(true);
    try {
      await createCreditCard({
        titular: titular.trim(),
        numero: numeroClean,
        marca: marca ?? 'Tarjeta',
        vencimientoMes: vencParsed.mes,
        vencimientoAnio: vencParsed.anio,
        codigoSeguridad: cvv,
        ars: arsChecked,
        usd: usdChecked,
      });
      setSuccessVisible(true);
    } catch (err) {
      const status = err?.status;
      if (!status) {
        setFormError('No se pudo conectar con el servidor. Verifica que el backend este corriendo.');
      } else if (status === 400 || status === 422) {
        setFormError(err?.message ?? 'Revisa los campos e intenta de nuevo.');
      } else if (status === 409) {
        setFormError(err?.message ?? 'Esta tarjeta ya esta registrada.');
      } else {
        setFormError(err?.message ?? 'No se pudo guardar la tarjeta. Intenta de nuevo.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const rawDigits = numero.replace(/\s/g, '');
  const cardNumDisplay = rawDigits.padEnd(16, '·').replace(/(.{4})/g, '$1 ').trim();
  const cardName = titular.trim().toUpperCase() || 'TU NOMBRE AQUI';
  const cardExpiry = venc || 'MM/AA';

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <BackHeader onBack={handleBack} />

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
          <View style={styles.tabRow}>
            {TABS.map((tab, idx) => (
              <TouchableOpacity
                key={tab}
                style={[styles.tabPill, idx === ACTIVE_TAB && styles.tabPillActive]}
                onPress={() => handleTabPress(idx)}
                activeOpacity={0.8}
              >
                <Text style={[styles.tabText, idx === ACTIVE_TAB && styles.tabTextActive]}>{tab}</Text>
              </TouchableOpacity>
            ))}
          </View>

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

          <View style={styles.form}>
            <FormField label="Nombre del Titular" error={errors.titular}>
              <TextInput
                style={[styles.input, errors.titular && styles.inputError]}
                placeholder="Ej. Juan Perez"
                placeholderTextColor={colors.textMuted}
                value={titular}
                onChangeText={(value) => {
                  setTitular(value);
                  clearFieldError('titular');
                }}
                autoCapitalize="words"
              />
            </FormField>

            <FormField label="Numero de Tarjeta" error={errors.numero}>
              <View style={[styles.inputRow, errors.numero && styles.inputError]}>
                <TextInput
                  style={[styles.input, styles.inputRowField]}
                  placeholder="0000 0000 0000 0000"
                  placeholderTextColor={colors.textMuted}
                  value={numero}
                  onChangeText={(value) => {
                    setNumero(formatCardNumber(value));
                    clearFieldError('numero');
                  }}
                  keyboardType="numeric"
                  maxLength={19}
                />
                <MaterialIcons name="credit-card" size={22} color={colors.textMuted} style={styles.inputRowIcon} />
              </View>
            </FormField>

            <View style={styles.twoCol}>
              <View style={styles.twoColItem}>
                <FormField label="Vencimiento" error={errors.venc}>
                  <TextInput
                    style={[styles.input, styles.inputCenter, errors.venc && styles.inputError]}
                    placeholder="MM/AA"
                    placeholderTextColor={colors.textMuted}
                    value={venc}
                    onChangeText={(value) => {
                      setVenc(formatExpiry(value));
                      clearFieldError('venc');
                    }}
                    keyboardType="numeric"
                    maxLength={5}
                  />
                </FormField>
              </View>
              <View style={styles.twoColItem}>
                <FormField label="CVV" error={errors.cvv}>
                  <TextInput
                    style={[styles.input, styles.inputCenter, errors.cvv && styles.inputError]}
                    placeholder="•••"
                    placeholderTextColor={colors.textMuted}
                    value={cvv}
                    onChangeText={(value) => {
                      setCvv(value.replace(/\D/g, '').slice(0, 4));
                      clearFieldError('cvv');
                    }}
                    keyboardType="numeric"
                    secureTextEntry
                    maxLength={4}
                  />
                </FormField>
              </View>
            </View>
          </View>

          <FormField label="Selecciona las monedas que correspondan" error={errors.moneda}>
            <View style={styles.checkboxGroup}>
              <TouchableOpacity
                style={[styles.checkboxRow, errors.moneda && styles.choiceError]}
                onPress={() => {
                  setArsChecked((value) => !value);
                  clearFieldError('moneda');
                }}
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
                style={[styles.checkboxRow, errors.moneda && styles.choiceError]}
                onPress={() => {
                  setUsdChecked((value) => !value);
                  clearFieldError('moneda');
                }}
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

          {!!formError && <Text style={styles.formError}>{formError}</Text>}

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
                <Text style={styles.ctaBtnText}>Agregar Metodo</Text>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      {!fromRegistration && <BottomNavBar navigation={navigation} activeTab="perfil" />}
      <AppConfirmDialog
        visible={successVisible}
        tone="success"
        title="Metodo agregado"
        message="Tu tarjeta fue vinculada correctamente."
        confirmLabel="Aceptar"
        showCancel={false}
        onConfirm={finishSuccessfully}
      />
    </SafeAreaView>
  );
}

function FormField({ label, error, children }) {
  return (
    <View style={fieldStyles.wrap}>
      <Text style={fieldStyles.label}>{label}</Text>
      {children}
      {!!error && <Text style={fieldStyles.error}>{error}</Text>}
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
  error: {
    fontSize: typography.fontSizeXS,
    color: colors.error,
    marginTop: spacing.xs,
    marginLeft: 4,
  },
});

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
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
    width: 56,
    height: 40,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardCircle: { width: 24, height: 24, borderRadius: 12, position: 'absolute' },
  cardCircle1: { backgroundColor: 'rgba(255,255,255,0.45)', left: 8 },
  cardCircle2: { backgroundColor: 'rgba(255,255,255,0.22)', right: 8 },
  cardNumberSection: { gap: 4 },
  cardNumLabel: {
    fontSize: 9,
    fontWeight: '500',
    letterSpacing: 2,
    textTransform: 'uppercase',
    color: 'rgba(255,255,255,0.7)',
  },
  cardNumText: {
    fontSize: 18,
    fontWeight: typography.fontWeightBold,
    letterSpacing: 3,
    color: '#fff',
  },
  cardBottomRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  cardFieldLabel: {
    fontSize: 9,
    fontWeight: '500',
    letterSpacing: 2,
    textTransform: 'uppercase',
    color: 'rgba(255,255,255,0.7)',
    marginBottom: 2,
  },
  cardFieldValue: { fontSize: 13, fontWeight: '600', letterSpacing: 1, color: '#fff', maxWidth: 140 },
  form: { marginBottom: spacing.lg },
  input: {
    height: 56,
    paddingHorizontal: spacing.xl,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: 'transparent',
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
    borderWidth: 1.5,
    borderColor: 'transparent',
    paddingRight: spacing.xl,
  },
  inputError: {
    borderColor: colors.error,
    backgroundColor: colors.errorLight,
  },
  inputRowField: {
    flex: 1,
    backgroundColor: 'transparent',
    borderRadius: 0,
    borderWidth: 0,
    paddingRight: spacing.sm,
  },
  inputRowIcon: { marginLeft: spacing.sm },
  twoCol: { flexDirection: 'row', gap: spacing.lg },
  twoColItem: { flex: 1 },
  checkboxGroup: { gap: spacing.sm },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: 'transparent',
    backgroundColor: colors.inputBg,
  },
  choiceError: {
    borderColor: colors.error,
    backgroundColor: colors.errorLight,
  },
  checkboxLabel: {
    fontSize: typography.fontSizeMD,
    fontWeight: typography.fontWeightMedium,
    color: colors.textPrimary,
  },
  formError: {
    color: colors.error,
    fontSize: typography.fontSizeSM,
    fontWeight: typography.fontWeightMedium,
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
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
  ctaBtn: { height: 64, alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
  ctaBtnText: {
    color: '#fff',
    fontSize: typography.fontSizeMD,
    fontWeight: typography.fontWeightExtraBold,
    letterSpacing: 0.5,
  },
});
