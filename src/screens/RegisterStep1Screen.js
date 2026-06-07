import { MaterialIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useLayoutEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import BackHeader from '../components/BackHeader';
import { registerStep1 } from '../services/authService';
import { colors, spacing, typography } from '../theme';
import { savePendingEmail, saveRegistrationStep } from '../utils/storage';

const COUNTRY_OPTIONS = [
  { label: 'Argentina', value: '54' },
  { label: 'Estados Unidos', value: '1' },
  { label: 'Chile', value: '56' },
  { label: 'Uruguay', value: '598' },
];

const getCountryLabel = (value) => {
  const country = COUNTRY_OPTIONS.find((option) => option.value === value);
  return country ? `${country.label} (+${country.value})` : '';
};

export default function RegisterStep1Screen({ navigation }) {
  useLayoutEffect(() => {
    navigation.setOptions({ headerShown: false });
  }, [navigation]);

  const [nombre, setNombre] = useState('');
  const [apellido, setApellido] = useState('');
  const [email, setEmail] = useState('');
  const [documento, setDocumento] = useState('');
  const [numeroPais, setNumeroPais] = useState('');
  const [direccion, setDireccion] = useState('');
  const [fotoFrente, setFotoFrente] = useState(null);
  const [fotoDorso, setFotoDorso] = useState(null);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [pickerTarget, setPickerTarget] = useState(null);
  const [countryPickerVisible, setCountryPickerVisible] = useState(false);

  const openPickerOptions = (target) => setPickerTarget(target);
  const closePickerOptions = () => setPickerTarget(null);

  const setPickedImage = (target, asset) => {
    if (target === 'frente') setFotoFrente(asset);
    if (target === 'dorso') setFotoDorso(asset);
  };

  const chooseCamera = () => {
    const target = pickerTarget;
    closePickerOptions();
    if (target) pickFromCamera(target);
  };

  const chooseLibrary = () => {
    const target = pickerTarget;
    closePickerOptions();
    if (target) pickFromLibrary(target);
  };

  const pickFromCamera = async (target) => {
    try {
      const { status, canAskAgain } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Camara no disponible',
          canAskAgain
            ? 'Habilita el permiso de camara para tomar fotos del documento.'
            : 'El permiso de camara esta bloqueado. Habilitalo desde la configuracion del telefono.'
        );
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: 'images',
        quality: 0.55,
        allowsEditing: true,
        aspect: [3, 2],
      });
      if (!result.canceled && result.assets?.[0]) {
        setPickedImage(target, result.assets[0]);
      }
    } catch {
      Alert.alert('Camara no disponible', 'No se pudo abrir la camara en este dispositivo.');
    }
  };

  const pickFromLibrary = async (target) => {
    try {
      const { status, canAskAgain } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Galeria no disponible',
          canAskAgain
            ? 'Habilita el acceso a tus fotos para seleccionar imagenes del documento.'
            : 'El permiso de galeria esta bloqueado. Habilitalo desde la configuracion del telefono.'
        );
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: 'images',
        quality: 0.55,
        allowsEditing: true,
        aspect: [3, 2],
      });
      if (!result.canceled && result.assets?.[0]) {
        setPickedImage(target, result.assets[0]);
      }
    } catch {
      Alert.alert('Galeria no disponible', 'No se pudo abrir la galeria en este dispositivo.');
    }
  };

  const validate = () => {
    const e = {};
    if (!nombre.trim()) e.nombre = 'Ingresá tu nombre';
    if (!apellido.trim()) e.apellido = 'Ingresá tu apellido';
    if (!email.trim()) e.email = 'Ingresá tu email';
    else if (!/\S+@\S+\.\S+/.test(email)) e.email = 'Email inválido';
    if (!documento.trim()) e.documento = 'Ingresá tu documento';
    if (!numeroPais.trim()) e.numeroPais = 'Seleccioná tu país de residencia';
    else if (isNaN(Number(numeroPais))) e.numeroPais = 'Debe ser un número';
    if (!direccion.trim()) e.direccion = 'Ingresá tu dirección';
    if (!fotoFrente) e.fotoFrente = 'Adjuntá el frente del DNI';
    if (!fotoDorso) e.fotoDorso = 'Adjuntá el dorso del DNI';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      const result = await registerStep1({
        documento,
        nombre: `${nombre.trim()} ${apellido.trim()}`,
        direccion,
        numeroPais: Number(numeroPais),
        email,
        fotoFrente,
        fotoDorso,
      });
      // El clienteId del backend es null en step1; se asigna cuando admin aprueba.
      // Lo guardamos desde RegisterStep1SuccessScreen cuando el status cambia a PENDING_PASSWORD_SETUP.
      await Promise.all([
        savePendingEmail(email),
        saveRegistrationStep('pending_validation'),
      ]);
      navigation.navigate('RegisterStep1Success', { email });
    } catch (err) {
      const msg =
        err.status === 409
          ? 'Ya existe una solicitud con ese email o documento.'
          : err.message || 'Error al enviar la solicitud. Intentá más tarde.';
      Alert.alert('Error', msg);
    } finally {
      setLoading(false);
    }
  };

  const UploadBlock = ({ label, subtitle, iconName, image, onPress, hasError }) => (
    <TouchableOpacity
      style={[styles.uploadCard, hasError && styles.uploadCardError]}
      onPress={onPress}
      activeOpacity={0.85}
    >
      {image ? (
        <Image source={{ uri: image.uri }} style={styles.uploadPreview} />
      ) : (
        <View style={styles.uploadContent}>
          <View style={styles.uploadIconCircle}>
            <MaterialIcons name={iconName} size={24} color={colors.primaryContainer} />
          </View>
          <Text style={styles.uploadTitle}>{label}</Text>
          <Text style={styles.uploadSub}>{subtitle}</Text>
        </View>
      )}
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      {/* Círculos decorativos */}
      <View style={styles.decorRight} pointerEvents="none" />
      <View style={styles.decorLeft} pointerEvents="none" />

      <BackHeader onBack={() => navigation.goBack()} />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Título */}
          <Text style={styles.title}>Datos Personales</Text>
          <Text style={styles.subtitle}>
            Ingresá tus datos tal como aparecen en tu documento de identidad para comenzar a subastar.
          </Text>

          {/* Nombre + Apellido */}
          <View style={styles.row}>
            <View style={styles.halfField}>
              <Text style={styles.fieldLabel}>Nombre</Text>
              <View style={[styles.inputWrapper, errors.nombre && styles.inputError]}>
                <TextInput
                  style={styles.input}
                  value={nombre}
                  onChangeText={setNombre}
                  placeholder="Ej. Juan"
                  placeholderTextColor="#BCC9CB"
                  autoCapitalize="words"
                />
              </View>
              {errors.nombre ? <Text style={styles.fieldError}>{errors.nombre}</Text> : null}
            </View>

            <View style={styles.halfField}>
              <Text style={styles.fieldLabel}>Apellido</Text>
              <View style={[styles.inputWrapper, errors.apellido && styles.inputError]}>
                <TextInput
                  style={styles.input}
                  value={apellido}
                  onChangeText={setApellido}
                  placeholder="Ej. Pérez"
                  placeholderTextColor="#BCC9CB"
                  autoCapitalize="words"
                />
              </View>
              {errors.apellido ? <Text style={styles.fieldError}>{errors.apellido}</Text> : null}
            </View>
          </View>

          {/* Email */}
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Email</Text>
            <View style={[styles.inputWrapper, errors.email && styles.inputError]}>
              <TextInput
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                placeholder="ejemplo@correo.com"
                placeholderTextColor="#BCC9CB"
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>
            {errors.email ? <Text style={styles.fieldError}>{errors.email}</Text> : null}
          </View>

          {/* Documento */}
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Documento de Identidad</Text>
            <View style={[styles.inputWrapper, errors.documento && styles.inputError]}>
              <TextInput
                style={styles.input}
                value={documento}
                onChangeText={setDocumento}
                placeholder="Número de DNI / Cédula"
                placeholderTextColor="#BCC9CB"
                keyboardType="numeric"
              />
            </View>
            {errors.documento ? <Text style={styles.fieldError}>{errors.documento}</Text> : null}
          </View>

          {/* País de residencia */}
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>País de Residencia</Text>
            <TouchableOpacity
              style={[styles.inputWrapper, styles.selectWrapper, errors.numeroPais && styles.inputError]}
              onPress={() => setCountryPickerVisible(true)}
              activeOpacity={0.85}
            >
              <Text style={[styles.selectText, !numeroPais && styles.selectPlaceholder]}>
                {numeroPais ? getCountryLabel(numeroPais) : 'Selecciona un pais'}
              </Text>
              <MaterialIcons name="expand-more" size={22} color="#BCC9CB" />
            </TouchableOpacity>
            {errors.numeroPais ? <Text style={styles.fieldError}>{errors.numeroPais}</Text> : null}
          </View>

          {/* Dirección */}
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Domicilio Legal</Text>
            <View style={[styles.inputWrapper, errors.direccion && styles.inputError]}>
              <TextInput
                style={styles.input}
                value={direccion}
                onChangeText={setDireccion}
                placeholder="Calle, número, departamento"
                placeholderTextColor="#BCC9CB"
                autoCapitalize="sentences"
              />
            </View>
            {errors.direccion ? <Text style={styles.fieldError}>{errors.direccion}</Text> : null}
          </View>

          {/* Validación de identidad */}
          <View style={styles.uploadSection}>
            <Text style={styles.fieldLabel}>Validación de Identidad</Text>
            <View style={styles.uploadGrid}>
              <UploadBlock
                label="Frente del DNI"
                subtitle="JPG o PNG, máx 5MB"
                iconName="credit-card"
                image={fotoFrente}
                onPress={() => openPickerOptions('frente')}
                hasError={!!errors.fotoFrente}
              />
              <UploadBlock
                label="Dorso del DNI"
                subtitle="JPG o PNG, máx 5MB"
                iconName="flip"
                image={fotoDorso}
                onPress={() => openPickerOptions('dorso')}
                hasError={!!errors.fotoDorso}
              />
            </View>
            {errors.fotoFrente ? <Text style={styles.fieldError}>{errors.fotoFrente}</Text> : null}
            {errors.fotoDorso ? <Text style={styles.fieldError}>{errors.fotoDorso}</Text> : null}
          </View>

          {/* Botón submit */}
          <View style={styles.submitArea}>
            <TouchableOpacity
              onPress={handleSubmit}
              activeOpacity={0.88}
              disabled={loading}
              style={styles.submitWrapper}
            >
              <LinearGradient
                colors={['#0FA3B1', '#81DC5A']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.submitBtn}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <>
                    <Text style={styles.submitBtnText}>Solicitar Verificación</Text>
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

            <Text style={styles.legalText}>
              Al continuar, aceptás nuestros{' '}
              <Text style={styles.legalLink}>Términos de Servicio</Text>
              {' '}y{' '}
              <Text style={styles.legalLink}>Política de Privacidad</Text>.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal
        visible={countryPickerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setCountryPickerVisible(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setCountryPickerVisible(false)}>
          <Pressable style={styles.sourceSheet}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Pais de residencia</Text>
            <Text style={styles.sheetText}>Elegi el pais que corresponde a tu documento.</Text>

            {COUNTRY_OPTIONS.map((option) => (
              <TouchableOpacity
                key={option.value}
                style={[
                  styles.sourceOption,
                  numeroPais === option.value && styles.sourceOptionSelected,
                ]}
                onPress={() => {
                  setNumeroPais(option.value);
                  setErrors((current) => ({ ...current, numeroPais: undefined }));
                  setCountryPickerVisible(false);
                }}
                activeOpacity={0.8}
              >
                <View style={styles.sourceIcon}>
                  <MaterialIcons name="public" size={22} color={colors.primaryContainer} />
                </View>
                <View style={styles.sourceTextBlock}>
                  <Text style={styles.sourceTitle}>{option.label}</Text>
                  <Text style={styles.sourceSubtitle}>Codigo +{option.value}</Text>
                </View>
                {numeroPais === option.value ? (
                  <MaterialIcons name="check" size={22} color={colors.primaryContainer} />
                ) : (
                  <MaterialIcons name="chevron-right" size={22} color={colors.textMuted} />
                )}
              </TouchableOpacity>
            ))}
          </Pressable>
        </Pressable>
      </Modal>

      <Modal
        visible={!!pickerTarget}
        transparent
        animationType="fade"
        onRequestClose={closePickerOptions}
      >
        <Pressable style={styles.modalOverlay} onPress={closePickerOptions}>
          <Pressable style={styles.sourceSheet}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Agregar foto</Text>
            <Text style={styles.sheetText}>Saca una foto ahora o elegi una imagen de tu galeria.</Text>

            <TouchableOpacity style={styles.sourceOption} onPress={chooseCamera} activeOpacity={0.8}>
              <View style={styles.sourceIcon}>
                <MaterialIcons name="photo-camera" size={22} color={colors.primaryContainer} />
              </View>
              <View style={styles.sourceTextBlock}>
                <Text style={styles.sourceTitle}>Usar camara</Text>
                <Text style={styles.sourceSubtitle}>Tomar una foto del documento</Text>
              </View>
              <MaterialIcons name="chevron-right" size={22} color={colors.textMuted} />
            </TouchableOpacity>

            <TouchableOpacity style={styles.sourceOption} onPress={chooseLibrary} activeOpacity={0.8}>
              <View style={styles.sourceIcon}>
                <MaterialIcons name="photo-library" size={22} color={colors.primaryContainer} />
              </View>
              <View style={styles.sourceTextBlock}>
                <Text style={styles.sourceTitle}>Elegir de galeria</Text>
                <Text style={styles.sourceSubtitle}>Subir imagenes del celular</Text>
              </View>
              <MaterialIcons name="chevron-right" size={22} color={colors.textMuted} />
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>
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
  decorRight: {
    position: 'absolute',
    top: 80,
    right: -80,
    width: 256,
    height: 256,
    borderRadius: 128,
    backgroundColor: 'rgba(15,163,177,0.05)',
    zIndex: 0,
  },
  decorLeft: {
    position: 'absolute',
    bottom: 40,
    left: -80,
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: 'rgba(153,246,112,0.10)',
    zIndex: 0,
  },

  // Scroll
  scroll: {
    paddingHorizontal: spacing.xxl,
    paddingBottom: spacing.huge,
  },

  // Títulos
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: -0.5,
    marginBottom: spacing.sm,
    marginTop: spacing.lg,
  },
  subtitle: {
    fontSize: typography.fontSizeSM,
    color: colors.textSecondary,
    lineHeight: 20,
    marginBottom: spacing.xxxl,
  },

  // Campos
  fieldGroup: {
    marginBottom: spacing.xl,
  },
  fieldLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.primary,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginBottom: spacing.sm,
    paddingHorizontal: 4,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    paddingHorizontal: spacing.lg,
    height: 52,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  inputError: {
    borderColor: colors.error,
    backgroundColor: colors.errorLight,
  },
  input: {
    flex: 1,
    fontSize: typography.fontSizeMD,
    color: colors.textPrimary,
    fontWeight: typography.fontWeightMedium,
  },
  selectWrapper: {
    justifyContent: 'space-between',
  },
  selectText: {
    flex: 1,
    fontSize: typography.fontSizeMD,
    color: colors.textPrimary,
    fontWeight: typography.fontWeightMedium,
  },
  selectPlaceholder: {
    color: '#BCC9CB',
  },
  fieldError: {
    fontSize: typography.fontSizeXS,
    color: colors.error,
    marginTop: spacing.xs,
    paddingHorizontal: 4,
  },

  // Fila 2 columnas
  row: {
    flexDirection: 'row',
    gap: spacing.lg,
    marginBottom: spacing.xl,
  },
  halfField: {
    flex: 1,
  },

  // Upload
  uploadSection: {
    marginBottom: spacing.xl,
  },
  uploadGrid: {
    flexDirection: 'row',
    gap: spacing.lg,
    marginTop: spacing.sm,
  },
  uploadCard: {
    flex: 1,
    backgroundColor: colors.inputBg,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'rgba(188,201,203,0.3)',
    borderStyle: 'dashed',
    minHeight: 130,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadCardError: {
    borderColor: colors.error,
  },
  uploadContent: {
    alignItems: 'center',
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.lg,
  },
  uploadIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(15,163,177,0.10)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  uploadTitle: {
    fontSize: typography.fontSizeSM,
    fontWeight: '700',
    color: colors.textPrimary,
    textAlign: 'center',
  },
  uploadSub: {
    fontSize: 10,
    color: colors.textSecondary,
    marginTop: spacing.xs,
    textAlign: 'center',
  },
  uploadPreview: {
    width: '100%',
    height: 130,
    resizeMode: 'cover',
  },

  // Submit
  submitArea: {
    marginTop: spacing.xxxl,
  },
  submitWrapper: {
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#0FA3B1',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 24,
    elevation: 6,
  },
  submitBtn: {
    height: 56,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtnText: {
    color: '#fff',
    fontSize: typography.fontSizeLG,
    fontWeight: '700',
  },
  legalText: {
    textAlign: 'center',
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: spacing.xxl,
    paddingHorizontal: spacing.lg,
    lineHeight: 18,
  },
  legalLink: {
    color: colors.primary,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(25,28,29,0.35)',
  },
  sourceSheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: spacing.xxl,
    paddingTop: spacing.md,
    paddingBottom: spacing.xxxl,
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 42,
    height: 4,
    borderRadius: 999,
    backgroundColor: '#D6DEE0',
    marginBottom: spacing.xl,
  },
  sheetTitle: {
    color: colors.textPrimary,
    fontSize: typography.fontSizeXL,
    fontWeight: typography.fontWeightExtraBold,
    marginBottom: spacing.xs,
  },
  sheetText: {
    color: colors.textMuted,
    fontSize: typography.fontSizeSM,
    lineHeight: 20,
    marginBottom: spacing.xl,
  },
  sourceOption: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 68,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: 'transparent',
    backgroundColor: colors.inputBg,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
    gap: spacing.md,
  },
  sourceOptionSelected: {
    borderColor: colors.primaryContainer,
    backgroundColor: 'rgba(15,163,177,0.08)',
  },
  sourceIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(15,163,177,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sourceTextBlock: { flex: 1 },
  sourceTitle: {
    color: colors.textPrimary,
    fontSize: typography.fontSizeSM,
    fontWeight: typography.fontWeightExtraBold,
    marginBottom: 2,
  },
  sourceSubtitle: {
    color: colors.textMuted,
    fontSize: typography.fontSizeXS,
    fontWeight: typography.fontWeightMedium,
  },
});
