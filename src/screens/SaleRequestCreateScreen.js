import { MaterialIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useMemo, useState } from 'react';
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
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AppConfirmDialog from '../components/AppConfirmDialog';
import BackHeader from '../components/BackHeader';
import BottomNavBar from '../components/BottomNavBar';
import { createSaleRequest } from '../services/saleRequestService';
import { colors, spacing, typography } from '../theme';

const MIN_PHOTOS = 6;
const MAX_PHOTOS = 12;

export default function SaleRequestCreateScreen({ navigation }) {
  const { width } = useWindowDimensions();
  const [nombreItem, setNombreItem] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [datosHistoricos, setDatosHistoricos] = useState('');
  const [fechaCreacionBien, setFechaCreacionBien] = useState('');
  const [fotos, setFotos] = useState([]);
  const [acreditacionOrigen, setAcreditacionOrigen] = useState(null);
  const [declaraPropiedad, setDeclaraPropiedad] = useState(false);
  const [origenLicitoDeclarado, setOrigenLicitoDeclarado] = useState(false);
  const [aceptaDevolucionConCargo, setAceptaDevolucionConCargo] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [pickerTarget, setPickerTarget] = useState(null);
  const [createdRequestId, setCreatedRequestId] = useState(null);
  const photoSlotSize = Math.floor((width - spacing.xxl * 2 - spacing.md * 2) / 3);

  const progress = useMemo(() => {
    let completed = 0;
    if (nombreItem.trim()) completed += 1;
    if (descripcion.trim()) completed += 1;
    if (fotos.length >= MIN_PHOTOS) completed += 1;
    if (declaraPropiedad && origenLicitoDeclarado && aceptaDevolucionConCargo) completed += 1;
    return completed / 4;
  }, [nombreItem, descripcion, fotos.length, declaraPropiedad, origenLicitoDeclarado, aceptaDevolucionConCargo]);

  const openPickerOptions = (target) => setPickerTarget(target);
  const closePickerOptions = () => setPickerTarget(null);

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
            ? 'Habilita el permiso de camara para tomar fotos del articulo.'
            : 'El permiso de camara esta bloqueado. Habilitalo desde la configuracion del telefono.'
        );
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: 'images',
        allowsEditing: false,
        quality: 0.45,
      });
      handlePickerResult(result, target);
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
            ? 'Habilita el acceso a tus fotos para seleccionar imagenes del articulo.'
            : 'El permiso de galeria esta bloqueado. Habilitalo desde la configuracion del telefono.'
        );
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: 'images',
        allowsMultipleSelection: target === 'fotos',
        selectionLimit: target === 'fotos' ? Math.max(MAX_PHOTOS - fotos.length, 1) : 1,
        quality: 0.45,
      });
      handlePickerResult(result, target);
    } catch {
      Alert.alert('Galeria no disponible', 'No se pudo abrir la galeria en este dispositivo.');
    }
  };

  const handlePickerResult = (result, target) => {
    if (result.canceled || !result.assets?.length) return;
    if (target === 'origen') {
      setAcreditacionOrigen(result.assets[0]);
      return;
    }
    setFotos((current) => [...current, ...result.assets].slice(0, MAX_PHOTOS));
  };

  const removePhoto = (index) => {
    setFotos((current) => current.filter((_, itemIndex) => itemIndex !== index));
  };

  const validate = () => {
    const nextErrors = {};
    if (!nombreItem.trim()) nextErrors.nombreItem = 'Ingresa el titulo del articulo';
    if (!descripcion.trim()) nextErrors.descripcion = 'Ingresa una descripcion';
    if (fechaCreacionBien && !/^\d{4}-\d{2}-\d{2}$/.test(fechaCreacionBien)) {
      nextErrors.fechaCreacionBien = 'Usa formato AAAA-MM-DD';
    }
    if (fotos.length < MIN_PHOTOS) nextErrors.fotos = 'Carga al menos 6 fotos';
    if (!declaraPropiedad) nextErrors.declaraPropiedad = 'Debes declarar propiedad del bien';
    if (!origenLicitoDeclarado) nextErrors.origenLicitoDeclarado = 'Debes certificar el origen licito';
    if (!aceptaDevolucionConCargo) nextErrors.aceptaDevolucionConCargo = 'Debes aceptar los costos de devolucion';
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setSubmitting(true);
    try {
      const result = await createSaleRequest({
        nombreItem: nombreItem.trim(),
        descripcion: descripcion.trim(),
        datosHistoricos: datosHistoricos.trim(),
        fechaCreacionBien: fechaCreacionBien.trim(),
        declaraPropiedad,
        origenLicitoDeclarado,
        aceptaDevolucionConCargo,
        fotos,
        acreditacionOrigen,
      });
      setCreatedRequestId(result.id);
    } catch (err) {
      Alert.alert('No se pudo enviar', err?.message || 'Revisa los datos e intenta de nuevo.');
    } finally {
      setSubmitting(false);
    }
  };

  const CheckRow = ({ checked, onPress, text, error }) => (
    <TouchableOpacity style={styles.checkRow} onPress={onPress} activeOpacity={0.75}>
      <View style={[styles.checkbox, checked && styles.checkboxOn, error && styles.checkboxError]}>
        {checked ? <MaterialIcons name="check" size={16} color="#fff" /> : null}
      </View>
      <Text style={styles.checkText}>{text}</Text>
    </TouchableOpacity>
  );

  const renderPhotoSlot = (slotIndex) => {
    const photo = fotos[slotIndex];
    const first = slotIndex === 0;
    return (
      <TouchableOpacity
        key={slotIndex}
        style={[
          styles.photoSlot,
          { width: photoSlotSize, height: photoSlotSize },
          errors.fotos && styles.photoSlotError,
        ]}
        onPress={() => openPickerOptions('fotos')}
        activeOpacity={0.82}
      >
        {photo ? (
          <>
            <Image source={{ uri: photo.uri }} style={styles.photoPreview} />
            <TouchableOpacity style={styles.removePhotoBtn} onPress={() => removePhoto(slotIndex)}>
              <MaterialIcons name="close" size={14} color="#fff" />
            </TouchableOpacity>
          </>
        ) : (
          <View style={styles.photoEmpty}>
            <MaterialIcons
              name={first ? 'add-a-photo' : 'image'}
              size={first ? 28 : 24}
              color="#AFC0C3"
            />
            {first ? <Text style={styles.photoLabel}>Frente</Text> : null}
          </View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <BackHeader onBack={() => navigation.goBack()} />

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${Math.max(progress * 100, 22)}%` }]} />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Titulo del articulo</Text>
            <View style={[styles.inputBox, errors.nombreItem && styles.inputError]}>
              <TextInput
                style={styles.input}
                value={nombreItem}
                onChangeText={setNombreItem}
                placeholder="Ej. Cronografo vintage 1970"
                placeholderTextColor="#BCC9CB"
                autoCapitalize="sentences"
              />
            </View>
            {errors.nombreItem ? <Text style={styles.errorText}>{errors.nombreItem}</Text> : null}
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Descripcion</Text>
            <View style={[styles.inputBox, styles.textAreaSmall, errors.descripcion && styles.inputError]}>
              <TextInput
                style={[styles.input, styles.textAreaInput]}
                value={descripcion}
                onChangeText={setDescripcion}
                placeholder="Estado, caracteristicas principales y detalles visibles"
                placeholderTextColor="#BCC9CB"
                multiline
                autoCapitalize="sentences"
              />
            </View>
            {errors.descripcion ? <Text style={styles.errorText}>{errors.descripcion}</Text> : null}
          </View>

          <View style={styles.sectionTitleRow}>
            <Text style={styles.label}>Fotos del bien (minimo 6)</Text>
            <View style={styles.counterPill}>
              <Text style={styles.counterText}>{fotos.length}/{MAX_PHOTOS}</Text>
            </View>
          </View>
          <View style={styles.photoGrid}>
            {Array.from({ length: MIN_PHOTOS }).map((_, index) => renderPhotoSlot(index))}
          </View>
          {errors.fotos ? <Text style={styles.errorText}>{errors.fotos}</Text> : null}
          <TouchableOpacity style={styles.addMoreBtn} onPress={() => openPickerOptions('fotos')} activeOpacity={0.75}>
            <MaterialIcons name="photo-library" size={18} color={colors.primaryContainer} />
            <Text style={styles.addMoreText}>Agregar mas fotos</Text>
          </TouchableOpacity>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Fecha estimada de creacion</Text>
            <View style={[styles.inputBox, errors.fechaCreacionBien && styles.inputError]}>
              <TextInput
                style={styles.input}
                value={fechaCreacionBien}
                onChangeText={setFechaCreacionBien}
                placeholder="AAAA-MM-DD (opcional)"
                placeholderTextColor="#BCC9CB"
                keyboardType="numbers-and-punctuation"
              />
            </View>
            {errors.fechaCreacionBien ? <Text style={styles.errorText}>{errors.fechaCreacionBien}</Text> : null}
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Datos historicos o de interes</Text>
            <View style={[styles.inputBox, styles.textAreaLarge]}>
              <TextInput
                style={[styles.input, styles.textAreaInput]}
                value={datosHistoricos}
                onChangeText={setDatosHistoricos}
                placeholder="Procedencia, dueños anteriores o historias que aumenten su valor..."
                placeholderTextColor="#BCC9CB"
                multiline
                autoCapitalize="sentences"
              />
            </View>
          </View>

          <View style={styles.originBox}>
            <View style={styles.originTextBlock}>
              <Text style={styles.originTitle}>Acreditacion de origen</Text>
              <Text style={styles.originText}>Opcional. Puede ser factura, certificado o imagen del documento.</Text>
            </View>
            <TouchableOpacity style={styles.originBtn} onPress={() => openPickerOptions('origen')} activeOpacity={0.8}>
              <MaterialIcons name={acreditacionOrigen ? 'check-circle' : 'upload-file'} size={20} color={colors.primaryContainer} />
              <Text style={styles.originBtnText}>{acreditacionOrigen ? 'Cargado' : 'Subir'}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.declarationsCard}>
            <CheckRow
              checked={declaraPropiedad}
              onPress={() => setDeclaraPropiedad((value) => !value)}
              error={errors.declaraPropiedad}
              text="Declaro que este bien me pertenece y no existen impedimentos legales para venderlo."
            />
            <CheckRow
              checked={origenLicitoDeclarado}
              onPress={() => setOrigenLicitoDeclarado((value) => !value)}
              error={errors.origenLicitoDeclarado}
              text="Certifico el origen licito del bien y entiendo que bidpi puede informar a autoridades en caso de duda."
            />
          </View>

          <View style={[styles.shippingCard, errors.aceptaDevolucionConCargo && styles.shippingCardError]}>
            <View style={styles.shippingTitleRow}>
              <MaterialIcons name="info" size={20} color={colors.primary} />
              <Text style={styles.shippingTitle}>Inspeccion y envio</Text>
            </View>
            <Text style={styles.shippingText}>
              Acepto enviar el articulo para inspeccion si la empresa lo solicita. Si no es aceptado, acepto los costos de devolucion.
            </Text>
            <TouchableOpacity
              style={[styles.termsBtn, aceptaDevolucionConCargo && styles.termsBtnOn]}
              onPress={() => setAceptaDevolucionConCargo((value) => !value)}
              activeOpacity={0.8}
            >
              <Text style={[styles.termsBtnText, aceptaDevolucionConCargo && styles.termsBtnTextOn]}>
                {aceptaDevolucionConCargo ? 'Terminos aceptados' : 'Aceptar terminos'}
              </Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            onPress={handleSubmit}
            activeOpacity={0.9}
            disabled={submitting}
            style={[styles.submitWrapper, submitting && { opacity: 0.75 }]}
          >
            <LinearGradient
              colors={['#0FA3B1', '#81DC5A']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.submitBtn}
            >
              {submitting ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Text style={styles.submitText}>Enviar a revision</Text>
                  <MaterialIcons name="send" size={22} color="#fff" />
                </>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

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
                <Text style={styles.sourceSubtitle}>Tomar una foto del articulo</Text>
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

      <AppConfirmDialog
        visible={!!createdRequestId}
        tone="success"
        title="Solicitud enviada"
        message="Tu articulo quedo pendiente de revision."
        confirmLabel="Ver solicitud"
        showCancel={false}
        onConfirm={() => navigation.replace('SaleRequests', { highlightId: createdRequestId })}
      />

      <BottomNavBar navigation={navigation} activeTab="perfil" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  scroll: {
    paddingHorizontal: spacing.xxl,
    paddingTop: spacing.md,
    paddingBottom: spacing.huge,
  },
  progressTrack: {
    height: 8,
    borderRadius: 999,
    backgroundColor: '#E8EEEE',
    overflow: 'hidden',
    marginBottom: spacing.xxxl,
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: colors.primaryContainer,
  },
  fieldGroup: { marginBottom: spacing.xxl },
  label: {
    fontSize: 12,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.textMuted,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    marginBottom: spacing.sm,
    marginLeft: 4,
  },
  inputBox: {
    minHeight: 60,
    borderRadius: 14,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: 'rgba(225,227,228,0.75)',
    paddingHorizontal: spacing.xl,
    justifyContent: 'center',
    shadowColor: '#191C1D',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 1,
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
  textAreaSmall: {
    minHeight: 76,
    paddingVertical: spacing.md,
  },
  textAreaLarge: {
    minHeight: 116,
    paddingVertical: spacing.md,
  },
  textAreaInput: {
    textAlignVertical: 'top',
    lineHeight: 22,
  },
  errorText: {
    color: colors.error,
    fontSize: typography.fontSizeXS,
    fontWeight: typography.fontWeightMedium,
    marginTop: spacing.xs,
    marginLeft: 4,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
  },
  counterPill: {
    minWidth: 46,
    height: 24,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(15,163,177,0.12)',
    marginBottom: spacing.sm,
  },
  counterText: {
    color: colors.primary,
    fontSize: typography.fontSizeXS,
    fontWeight: typography.fontWeightExtraBold,
  },
  photoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginBottom: spacing.sm,
  },
  photoSlot: {
    width: '30.9%',
    aspectRatio: 1,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#C9D7DA',
    borderStyle: 'dashed',
    backgroundColor: colors.surfaceContainer,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoSlotError: {
    borderColor: colors.error,
  },
  photoPreview: {
    width: '100%',
    height: '100%',
  },
  removePhotoBtn: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoEmpty: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  photoLabel: {
    color: colors.textMuted,
    fontSize: typography.fontSizeXS,
    fontWeight: typography.fontWeightExtraBold,
    textTransform: 'uppercase',
  },
  addMoreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    alignSelf: 'flex-start',
    marginBottom: spacing.xxl,
    paddingVertical: spacing.sm,
  },
  addMoreText: {
    color: colors.primaryContainer,
    fontSize: typography.fontSizeSM,
    fontWeight: typography.fontWeightBold,
  },
  originBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: spacing.lg,
    marginBottom: spacing.xxl,
    borderWidth: 1,
    borderColor: 'rgba(225,227,228,0.75)',
  },
  originTextBlock: { flex: 1 },
  originTitle: {
    fontSize: typography.fontSizeSM,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.textPrimary,
    marginBottom: 3,
  },
  originText: {
    fontSize: typography.fontSizeXS,
    color: colors.textMuted,
    lineHeight: 17,
  },
  originBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.md,
    height: 38,
    borderRadius: 999,
    backgroundColor: 'rgba(15,163,177,0.1)',
  },
  originBtnText: {
    fontSize: typography.fontSizeXS,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.primaryContainer,
  },
  declarationsCard: {
    backgroundColor: colors.surfaceContainer,
    borderRadius: 18,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.lg,
    gap: spacing.lg,
    marginBottom: spacing.xxl,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: '#B8C8CB',
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  checkboxOn: {
    borderColor: colors.primaryContainer,
    backgroundColor: colors.primaryContainer,
  },
  checkboxError: {
    borderColor: colors.error,
  },
  checkText: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: typography.fontSizeSM,
    lineHeight: 21,
    fontWeight: typography.fontWeightMedium,
  },
  shippingCard: {
    backgroundColor: '#EAF3F5',
    borderRadius: 18,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: '#CFE2E6',
    marginBottom: spacing.xxxl,
  },
  shippingCardError: {
    borderColor: colors.error,
  },
  shippingTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  shippingTitle: {
    color: colors.primary,
    fontSize: typography.fontSizeSM,
    fontWeight: typography.fontWeightExtraBold,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  shippingText: {
    color: colors.textSecondary,
    fontSize: typography.fontSizeSM,
    lineHeight: 21,
    marginBottom: spacing.xl,
  },
  termsBtn: {
    height: 46,
    borderRadius: 10,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  termsBtnOn: {
    backgroundColor: colors.primaryContainer,
  },
  termsBtnText: {
    color: colors.primary,
    fontSize: typography.fontSizeSM,
    fontWeight: typography.fontWeightExtraBold,
    textTransform: 'uppercase',
  },
  termsBtnTextOn: {
    color: '#fff',
  },
  submitWrapper: {
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#0FA3B1',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.22,
    shadowRadius: 22,
    elevation: 8,
    marginBottom: spacing.xxxl,
  },
  submitBtn: {
    height: 66,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  submitText: {
    color: '#fff',
    fontSize: typography.fontSizeLG,
    fontWeight: typography.fontWeightExtraBold,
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
    backgroundColor: colors.inputBg,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
    gap: spacing.md,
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
