import { MaterialIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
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
import {
  createBankAccount,
  createCertifiedCheck,
  createCreditCard,
} from '../services/paymentMethodService';
import { colors, spacing, typography } from '../theme';

const TABS = ['Tarjeta', 'Banco', 'Cheque'];

// ─── Helpers ──────────────────────────────────────────────────────────────────
const detectMarca = (numero) => {
  const n = numero.replace(/\s/g, '');
  if (n.startsWith('4')) return 'VISA';
  if (/^5[1-5]/.test(n)) return 'MASTERCARD';
  if (/^3[47]/.test(n)) return 'AMEX';
  if (n.length > 0) return 'OTHER';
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

// ─── Error handler ────────────────────────────────────────────────────────────
const showNetworkError = (err) => {
  const status = err?.status;
  if (!status) {
    Alert.alert(
      'Sin conexión',
      'No se pudo conectar con el servidor. Verificá tu conexión y que el backend esté corriendo.'
    );
  } else if (status === 400 || status === 422) {
    Alert.alert('Datos inválidos', err?.message ?? 'Revisá los campos e intentá de nuevo.');
  } else if (status === 409) {
    Alert.alert('Ya existe', err?.message ?? 'Este método de pago ya está registrado.');
  } else {
    Alert.alert('Error', err?.message ?? 'No se pudo guardar el método de pago. Intentá de nuevo.');
  }
};

// ─── Componente principal ─────────────────────────────────────────────────────
export default function AddPaymentMethodScreen({ navigation }) {
  const [activeTab, setActiveTab] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  // Tarjeta
  const [ccTitular, setCcTitular] = useState('');
  const [ccNumero, setCcNumero]   = useState('');
  const [ccVenc, setCcVenc]       = useState('');
  const [ccCvv, setCcCvv]         = useState('');

  // Banco
  const [baTitular, setBaTitular] = useState('');
  const [baCbu, setBaCbu]         = useState('');
  const [baBanco, setBaBanco]     = useState('');
  const [baAlias, setBaAlias]     = useState('');

  // Cheque
  const [checkImage, setCheckImage] = useState(null);

  const marca = detectMarca(ccNumero);

  // ── Submit handlers ─────────────────────────────────────────────────────────
  const handleSubmit = async () => {
    if (activeTab === 0) await submitCard();
    else if (activeTab === 1) await submitBankAccount();
    else await submitCheck();
  };

  const submitCard = async () => {
    if (!ccTitular.trim()) {
      Alert.alert('Campo requerido', 'Ingresá el nombre del titular.');
      return;
    }
    const numero = ccNumero.replace(/\s/g, '');
    if (numero.length < 13) {
      Alert.alert('Campo requerido', 'El número de tarjeta es inválido.');
      return;
    }
    const venc = parseExpiry(ccVenc);
    if (!venc || venc.mes < 1 || venc.mes > 12) {
      Alert.alert('Campo requerido', 'El vencimiento debe tener el formato MM/AA.');
      return;
    }
    if (!ccCvv || ccCvv.length < 3) {
      Alert.alert('Campo requerido', 'Ingresá el código de seguridad (3 o 4 dígitos).');
      return;
    }
    setSubmitting(true);
    try {
      await createCreditCard({
        titular: ccTitular.trim(),
        numero,
        marca: marca ?? 'OTHER',
        vencimientoMes: venc.mes,
        vencimientoAnio: venc.anio,
        codigoSeguridad: ccCvv,
      });
      Alert.alert('Tarjeta agregada', 'Tu tarjeta fue guardada correctamente.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (err) {
      showNetworkError(err);
    } finally {
      setSubmitting(false);
    }
  };

  const submitBankAccount = async () => {
    if (!baTitular.trim()) {
      Alert.alert('Campo requerido', 'Ingresá el nombre del titular.');
      return;
    }
    const cbu = baCbu.replace(/\s/g, '');
    if (cbu.length !== 22) {
      Alert.alert('Campo requerido', 'El CBU debe tener exactamente 22 dígitos.');
      return;
    }
    if (!baBanco.trim()) {
      Alert.alert('Campo requerido', 'Ingresá el nombre del banco.');
      return;
    }
    setSubmitting(true);
    try {
      await createBankAccount({
        titular: baTitular.trim(),
        cbu,
        banco: baBanco.trim(),
        ...(baAlias.trim() ? { alias: baAlias.trim() } : {}),
      });
      Alert.alert('Cuenta agregada', 'Tu cuenta bancaria fue guardada correctamente.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (err) {
      showNetworkError(err);
    } finally {
      setSubmitting(false);
    }
  };

  const submitCheck = async () => {
    if (!checkImage) {
      Alert.alert('Campo requerido', 'Seleccioná una imagen del cheque.');
      return;
    }
    setSubmitting(true);
    try {
      await createCertifiedCheck({ chequeImagen: checkImage });
      Alert.alert('Cheque enviado', 'Tu cheque fue enviado para verificación.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (err) {
      showNetworkError(err);
    } finally {
      setSubmitting(false);
    }
  };

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(
        'Permiso denegado',
        'Se necesita acceso a la galería para seleccionar la imagen del cheque.'
      );
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.85,
    });
    if (!result.canceled && result.assets?.length > 0) {
      setCheckImage(result.assets[0]);
    }
  };

  // ── Card preview values ─────────────────────────────────────────────────────
  const rawDigits = ccNumero.replace(/\s/g, '');
  const cardNumDisplay = rawDigits.padEnd(16, '·').replace(/(.{4})/g, '$1 ').trim();
  const cardName    = ccTitular.trim().toUpperCase() || 'TU NOMBRE AQUÍ';
  const cardExpiry  = ccVenc || 'MM/AA';

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <MaterialIcons name="arrow-back" size={22} color={colors.primaryContainer} />
        </TouchableOpacity>
        <Text style={styles.headerLogo}>bidpi</Text>
        <View style={styles.headerSpacer} />
      </View>

      {/* ── Scroll con KeyboardAvoidingView ────────────────────────────────── */}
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
          {/* Tabs */}
          <View style={styles.tabRow}>
            {TABS.map((tab, idx) => (
              <TouchableOpacity
                key={tab}
                style={[styles.tabPill, activeTab === idx && styles.tabPillActive]}
                onPress={() => setActiveTab(idx)}
                activeOpacity={0.8}
              >
                <Text style={[styles.tabText, activeTab === idx && styles.tabTextActive]}>
                  {tab}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* ── TAB 0: Tarjeta ───────────────────────────────────────────── */}
          {activeTab === 0 && (
            <>
              {/* Visual card preview */}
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

              {/* Formulario tarjeta */}
              <View style={styles.form}>
                <FormField label="Nombre del Titular">
                  <TextInput
                    style={styles.input}
                    placeholder="Ej. Juan Pérez"
                    placeholderTextColor={colors.textMuted}
                    value={ccTitular}
                    onChangeText={setCcTitular}
                    autoCapitalize="words"
                  />
                </FormField>

                <FormField label="Número de Tarjeta">
                  <View style={styles.inputRow}>
                    <TextInput
                      style={[styles.input, styles.inputRowField]}
                      placeholder="0000 0000 0000 0000"
                      placeholderTextColor={colors.textMuted}
                      value={ccNumero}
                      onChangeText={(t) => setCcNumero(formatCardNumber(t))}
                      keyboardType="numeric"
                      maxLength={19}
                    />
                    <MaterialIcons
                      name="credit-card"
                      size={22}
                      color={colors.textMuted}
                      style={styles.inputRowIcon}
                    />
                  </View>
                </FormField>

                <View style={styles.twoCol}>
                  <View style={styles.twoColItem}>
                    <FormField label="Vencimiento">
                      <TextInput
                        style={[styles.input, styles.inputCenter]}
                        placeholder="MM/AA"
                        placeholderTextColor={colors.textMuted}
                        value={ccVenc}
                        onChangeText={(t) => setCcVenc(formatExpiry(t))}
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
                        value={ccCvv}
                        onChangeText={(t) => setCcCvv(t.replace(/\D/g, '').slice(0, 4))}
                        keyboardType="numeric"
                        secureTextEntry
                        maxLength={4}
                      />
                    </FormField>
                  </View>
                </View>
              </View>
            </>
          )}

          {/* ── TAB 1: Banco ─────────────────────────────────────────────── */}
          {activeTab === 1 && (
            <View style={styles.form}>
              <View style={styles.bankIconRow}>
                <View style={styles.bankIconBox}>
                  <MaterialIcons name="account-balance" size={32} color={colors.primaryContainer} />
                </View>
                <View>
                  <Text style={styles.bankTitle}>Cuenta Bancaria</Text>
                  <Text style={styles.bankSubtitle}>Asociá tu CBU para operar con seguridad.</Text>
                </View>
              </View>

              <FormField label="Nombre del Titular">
                <TextInput
                  style={styles.input}
                  placeholder="Ej. Juan Pérez"
                  placeholderTextColor={colors.textMuted}
                  value={baTitular}
                  onChangeText={setBaTitular}
                  autoCapitalize="words"
                />
              </FormField>

              <FormField label="CBU (22 dígitos)">
                <TextInput
                  style={styles.input}
                  placeholder="0000000000000000000000"
                  placeholderTextColor={colors.textMuted}
                  value={baCbu}
                  onChangeText={(t) => setBaCbu(t.replace(/\D/g, '').slice(0, 22))}
                  keyboardType="numeric"
                  maxLength={22}
                />
              </FormField>

              <FormField label="Banco">
                <TextInput
                  style={styles.input}
                  placeholder="Ej. Santander"
                  placeholderTextColor={colors.textMuted}
                  value={baBanco}
                  onChangeText={setBaBanco}
                  autoCapitalize="words"
                />
              </FormField>

              <FormField label="Alias (opcional)">
                <TextInput
                  style={styles.input}
                  placeholder="Ej. juan.subasta.mp"
                  placeholderTextColor={colors.textMuted}
                  value={baAlias}
                  onChangeText={setBaAlias}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </FormField>
            </View>
          )}

          {/* ── TAB 2: Cheque ────────────────────────────────────────────── */}
          {activeTab === 2 && (
            <View style={styles.form}>
              <View style={styles.bankIconRow}>
                <View style={styles.bankIconBox}>
                  <MaterialIcons name="receipt" size={32} color={colors.primaryContainer} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.bankTitle}>Cheque Certificado</Text>
                  <Text style={styles.bankSubtitle}>
                    Adjuntá una foto nítida del cheque para verificación.
                  </Text>
                </View>
              </View>

              <Text style={styles.fieldLabel}>Imagen del cheque</Text>
              <TouchableOpacity
                style={[styles.checkPicker, checkImage && styles.checkPickerFilled]}
                onPress={pickImage}
                activeOpacity={0.8}
              >
                {checkImage ? (
                  <Image
                    source={{ uri: checkImage.uri }}
                    style={styles.checkImage}
                    resizeMode="cover"
                  />
                ) : (
                  <View style={styles.checkEmpty}>
                    <MaterialIcons name="add-photo-alternate" size={44} color={colors.textMuted} />
                    <Text style={styles.checkEmptyText}>Tocar para seleccionar imagen</Text>
                    <Text style={styles.checkEmptyHint}>JPG, PNG — foto clara del cheque</Text>
                  </View>
                )}
              </TouchableOpacity>

              {checkImage && (
                <TouchableOpacity
                  style={styles.changeImgBtn}
                  onPress={pickImage}
                  activeOpacity={0.7}
                >
                  <MaterialIcons name="edit" size={15} color={colors.primaryContainer} />
                  <Text style={styles.changeImgText}>Cambiar imagen</Text>
                </TouchableOpacity>
              )}

              <View style={styles.checkNote}>
                <MaterialIcons name="info-outline" size={16} color={colors.textMuted} />
                <Text style={styles.checkNoteText}>
                  El cheque será revisado manualmente antes de activarse.
                </Text>
              </View>
            </View>
          )}

          {/* ── CTA ────────────────────────────────────────────────────────── */}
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

      <BottomNavBar navigation={navigation} activeTab="perfil" />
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

  // Visual card preview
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
  cardPreview: {
    flex: 1,
    padding: 24,
    justifyContent: 'space-between',
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  cardBrandBox: {
    width: 56,
    height: 40,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    position: 'absolute',
  },
  cardCircle1: {
    backgroundColor: 'rgba(255,255,255,0.45)',
    left: 8,
  },
  cardCircle2: {
    backgroundColor: 'rgba(255,255,255,0.22)',
    right: 8,
  },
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
  cardBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  cardFieldLabel: {
    fontSize: 9,
    fontWeight: '500',
    letterSpacing: 2,
    textTransform: 'uppercase',
    color: 'rgba(255,255,255,0.7)',
    marginBottom: 2,
  },
  cardFieldValue: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 1,
    color: '#fff',
    maxWidth: 140,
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
  inputCenter: { textAlign: 'center' },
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

  // Two-column grid
  twoCol: {
    flexDirection: 'row',
    gap: spacing.lg,
  },
  twoColItem: { flex: 1 },

  // Bank account header
  bankIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    marginBottom: spacing.xxl,
    paddingBottom: spacing.xxl,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  bankIconBox: {
    width: 60,
    height: 60,
    borderRadius: 14,
    backgroundColor: 'rgba(15,163,177,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bankTitle: {
    fontSize: typography.fontSizeLG,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.textPrimary,
    marginBottom: 4,
  },
  bankSubtitle: {
    fontSize: 12,
    color: colors.textMuted,
    lineHeight: 17,
  },

  // Certified check
  fieldLabel: {
    fontSize: 10,
    fontWeight: typography.fontWeightExtraBold,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    color: colors.textSecondary,
    marginBottom: spacing.sm,
    marginLeft: 4,
    marginTop: spacing.sm,
  },
  checkPicker: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.border,
    borderRadius: 12,
    height: 200,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: colors.inputBg,
  },
  checkPickerFilled: {
    borderStyle: 'solid',
    borderColor: colors.primaryContainer,
  },
  checkEmpty: {
    alignItems: 'center',
    gap: spacing.md,
  },
  checkEmptyText: {
    fontSize: typography.fontSizeSM,
    fontWeight: typography.fontWeightBold,
    color: colors.textSecondary,
  },
  checkEmptyHint: {
    fontSize: 12,
    color: colors.textMuted,
  },
  checkImage: {
    width: '100%',
    height: '100%',
  },
  changeImgBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.md,
    alignSelf: 'flex-end',
  },
  changeImgText: {
    fontSize: 12,
    fontWeight: typography.fontWeightBold,
    color: colors.primaryContainer,
  },
  checkNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    marginTop: spacing.xl,
    padding: spacing.lg,
    backgroundColor: 'rgba(15,163,177,0.06)',
    borderRadius: 10,
  },
  checkNoteText: {
    flex: 1,
    fontSize: 12,
    color: colors.textMuted,
    lineHeight: 17,
  },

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
});
