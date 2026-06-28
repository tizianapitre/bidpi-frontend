import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Alert,
  Image,
  Modal,
  Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AppConfirmDialog from '../components/AppConfirmDialog';
import BottomNavBar from '../components/BottomNavBar';
import { useAuth } from '../context/AuthContext';
import { getMe } from '../services/authService';
import { colors, spacing, typography } from '../theme';
import * as ImagePicker from 'expo-image-picker';
import { getProfilePhotoUri, saveProfilePhotoUri } from '../utils/storage';

const PAIS_MAP = {
  54: 'Argentina',
  55: 'Brasil',
  56: 'Chile',
  595: 'Paraguay',
  598: 'Uruguay',
  1: 'Estados Unidos',
  34: 'España',
  52: 'México',
};

const CAT_LABELS = {
  comun:    'Socio Común',
  especial: 'Socio Especial',
  plata:    'Socio Plata',
  oro:      'Socio Oro',
  platino:  'Socio Platino',
};

const firstText = (...values) => {
  const value = values.find((item) => typeof item === 'string' && item.trim());
  return value ? value.trim() : '—';
};

const getEmailFromToken = (token) => {
  try {
    const payload = token?.split('.')?.[1];
    if (!payload || typeof atob !== 'function') return null;
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const json = decodeURIComponent(
      atob(padded)
        .split('')
        .map((char) => `%${`00${char.charCodeAt(0).toString(16)}`.slice(-2)}`)
        .join('')
    );
    return JSON.parse(json)?.sub ?? null;
  } catch {
    return null;
  }
};

export default function ProfileScreen({ navigation }) {
  const { user, token, logout, isAuthenticated } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [profileError, setProfileError] = useState(false);
  const [logoutDialogVisible, setLogoutDialogVisible] = useState(false);

  // Cambio de foto de perfil
  const [profilePhotoUri, setProfilePhotoUri] = useState(null);
  const [pickerTarget, setPickerTarget] = useState(null);

  useEffect(() => {
    if (!isAuthenticated) {
      navigation.getParent()?.navigate('Auth');
      return;
    }

    setProfileError(false);
    getMe()
      .then((data) => { setProfile(data); })
      .catch(() => setProfileError(true))
      .finally(() => setLoadingProfile(false));
  }, [isAuthenticated, navigation]);


  // Cargar foto de perfil desde almacenamiento local
  useEffect(() => {
  if (!user?.id) return;

  getProfilePhotoUri(user.id)
    .then(setProfilePhotoUri)
    .catch(() => setProfilePhotoUri(null));
  }, [user?.id]);

  const openPickerOptions = () => setPickerTarget('profilePhoto');
const closePickerOptions = () => setPickerTarget(null);

const savePickedProfilePhoto = async (asset) => {
  if (!user?.id || !asset?.uri) return;

  await saveProfilePhotoUri(user.id, asset.uri);
  setProfilePhotoUri(asset.uri);
};

const chooseCamera = () => {
  closePickerOptions();
  pickFromCamera();
};

const chooseLibrary = () => {
  closePickerOptions();
  pickFromLibrary();
};

const pickFromCamera = async () => {
  try {
    const { status, canAskAgain } = await ImagePicker.requestCameraPermissionsAsync();

    if (status !== 'granted') {
      Alert.alert(
        'Camara no disponible',
        canAskAgain
          ? 'Habilita el permiso de camara para sacar tu foto de perfil.'
          : 'El permiso de camara esta bloqueado. Habilitalo desde la configuracion del telefono.'
      );
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: 'images',
      quality: 0.55,
      allowsEditing: true,
      aspect: [1, 1],
    });

    if (!result.canceled && result.assets?.[0]) {
      await savePickedProfilePhoto(result.assets[0]);
    }
  } catch {
    Alert.alert('Camara no disponible', 'No se pudo abrir la camara en este dispositivo.');
  }
};

const pickFromLibrary = async () => {
  try {
    const { status, canAskAgain } = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (status !== 'granted') {
      Alert.alert(
        'Galeria no disponible',
        canAskAgain
          ? 'Habilita el acceso a tus fotos para elegir tu foto de perfil.'
          : 'El permiso de galeria esta bloqueado. Habilitalo desde la configuracion del telefono.'
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: 'images',
      quality: 0.55,
      allowsEditing: true,
      aspect: [1, 1],
    });

    if (!result.canceled && result.assets?.[0]) {
      await savePickedProfilePhoto(result.assets[0]);
    }
  } catch {
    Alert.alert('Galeria no disponible', 'No se pudo abrir la galeria en este dispositivo.');
  }
  };


  const handleLogout = () => {
    setLogoutDialogVisible(true);
  };

  const confirmLogout = async () => {
    setLogoutDialogVisible(false);
    await logout();
    navigation.getParent()?.reset({
      index: 0,
      routes: [{ name: 'Auth' }],
    });
  };

  if (!isAuthenticated) return null;

  const nombre    = profile?.nombre    ?? user?.nombre    ?? '—';
  const email     = firstText(profile?.email, user?.email, getEmailFromToken(token));
  const documento = profile?.documento ?? '—';
  const direccion = profile?.direccion ?? '—';
  const numeroPais = profile?.numeroPais;
  const pais      = numeroPais ? (PAIS_MAP[numeroPais] ?? `+${numeroPais}`) : '—';
  const categoria = profile?.categoria ?? user?.categoria ?? null;
  const catLabel  = categoria ? (CAT_LABELS[categoria] ?? categoria) : 'Socio';
  const inicial   = nombre.charAt(0).toUpperCase();

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      {/* Top bar */}
      <View style={styles.topBar}>
        <View style={styles.topSpacer} />
        <Text style={styles.topLogo}>bidpi</Text>
        <View style={styles.avatarSmall}>
          {profilePhotoUri ? (
            <Image source={{ uri: profilePhotoUri }} style={styles.avatarSmallImage} />
           ) : (
            <Text style={styles.avatarSmallText}>{inicial}</Text>
          )}
        </View>
      </View>

      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Héroe de perfil */}
        <View style={styles.hero}>
          <TouchableOpacity onPress={openPickerOptions} activeOpacity={0.85}>
            <LinearGradient
              colors={['#0FA3B1', '#81DC5A']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.avatarRing}
            >
              <View style={styles.avatarInner}>
                {profilePhotoUri ? (
                  <Image source={{ uri: profilePhotoUri }} style={styles.avatarImage} />
                ) : (
                  <Text style={styles.avatarInitial}>{inicial}</Text>
                )}
              </View>
            </LinearGradient>
          </TouchableOpacity>

          <Text style={styles.heroName}>{nombre}</Text>

          <View style={styles.categoryBadge}>
            <MaterialIcons name="stars" size={14} color="#267200" style={{ marginRight: 5 }} />
            <Text style={styles.categoryBadgeText}>{catLabel}</Text>
          </View>

          <TouchableOpacity onPress={openPickerOptions} activeOpacity={0.7} style={styles.changePhotoLink}>
            <Text style={styles.changePhotoLinkText}>Cambiar foto de perfil</Text>
          </TouchableOpacity>
        </View>

        

        {/* Datos del usuario */}
        {loadingProfile ? (
          <View style={styles.loadingRow}>
            <ActivityIndicator size="small" color={colors.primaryContainer} />
            <Text style={styles.loadingText}>Cargando datos...</Text>
          </View>
        ) : profileError ? (
          <View style={styles.offlineCard}>
            <MaterialIcons name="wifi-off" size={28} color={colors.textMuted} />
            <Text style={styles.offlineCardTitle}>Sin conexión</Text>
            <Text style={styles.offlineCardMessage}>No se pudieron cargar tus datos. Verificá tu conexión.</Text>
          </View>
        ) : (
          <View style={styles.dataCard}>
            <View style={styles.dataRow}>
              <Text style={styles.dataLabel}>Email</Text>
              <Text style={styles.dataValue} numberOfLines={1}>{email}</Text>
            </View>
            <View style={styles.separator} />
            <View style={styles.dataRow}>
              <Text style={styles.dataLabel}>Documento</Text>
              <Text style={styles.dataValue}>{documento}</Text>
            </View>
            <View style={styles.separator} />
            <View style={styles.dataRow}>
              <Text style={styles.dataLabel}>País</Text>
              <Text style={styles.dataValue}>{pais}</Text>
            </View>
            <View style={styles.separator} />
            <View style={styles.dataRow}>
              <Text style={styles.dataLabel}>Dirección</Text>
              <Text style={styles.dataValue} numberOfLines={1}>{direccion}</Text>
            </View>
          </View>
        )}

        {/* Botones de acción */}
        <View style={styles.actions}>
          {!profileError && (
            <>
              <TouchableOpacity
                style={styles.actionWrapper}
                onPress={() => navigation.navigate('PaymentMethods')}
                activeOpacity={0.88}
              >
                <LinearGradient
                  colors={['#0FA3B1', '#81DC5A']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.actionBtn}
                >
                  <MaterialIcons name="payment" size={20} color="#fff" style={styles.actionIcon} />
                  <Text style={styles.actionBtnText}>Mis Métodos de Pago</Text>
                </LinearGradient>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionWrapper}
                onPress={() => navigation.navigate('SaleRequestCreate')}
                activeOpacity={0.88}
              >
                <LinearGradient
                  colors={['#0FA3B1', '#81DC5A']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.actionBtn}
                >
                  <MaterialIcons name="add-box" size={20} color="#fff" style={styles.actionIcon} />
                  <Text style={styles.actionBtnText}>Solicitar publicar articulo</Text>
                </LinearGradient>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionWrapper}
                onPress={() => navigation.navigate('SaleRequests')}
                activeOpacity={0.88}
              >
                <LinearGradient
                  colors={['#0FA3B1', '#81DC5A']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.actionBtn}
                >
                  <MaterialIcons name="list-alt" size={20} color="#fff" style={styles.actionIcon} />
                  <Text style={styles.actionBtnText}>Ver mis solicitudes</Text>
                </LinearGradient>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionWrapper}
                onPress={() => navigation.navigate('Purchases')}
                activeOpacity={0.88}
              >
                <LinearGradient
                  colors={['#0FA3B1', '#81DC5A']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.actionBtn}
                >
                  <MaterialIcons name="shopping-bag" size={20} color="#fff" style={styles.actionIcon} />
                  <Text style={styles.actionBtnText}>Mis Compras</Text>
                </LinearGradient>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionWrapper}
                onPress={() => navigation.navigate('Penalties')}
                activeOpacity={0.88}
              >
                <LinearGradient
                  colors={['#0FA3B1', '#81DC5A']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.actionBtn}
                >
                  <MaterialIcons name="warning" size={20} color="#fff" style={styles.actionIcon} />
                  <Text style={styles.actionBtnText}>Pagar multas</Text>
                </LinearGradient>
              </TouchableOpacity>
            </>
          )}

          <TouchableOpacity
            style={styles.logoutBtn}
            onPress={handleLogout}
            activeOpacity={0.88}
          >
            <MaterialIcons name="logout" size={20} color="#C62828" style={styles.actionIcon} />
            <Text style={styles.logoutBtnText}>Cerrar sesión</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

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
                <Text style={styles.sourceTitle}>Camara</Text>
                <Text style={styles.sourceSubtitle}>Tomar una foto de perfil</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity style={styles.sourceOption} onPress={chooseLibrary} activeOpacity={0.8}>
              <View style={styles.sourceIcon}>
                <MaterialIcons name="photo-library" size={22} color={colors.primaryContainer} />
              </View>
              <View style={styles.sourceTextBlock}>
                <Text style={styles.sourceTitle}>Galeria</Text>
                <Text style={styles.sourceSubtitle}>Elegir una imagen existente</Text>
              </View>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>

      <AppConfirmDialog
        visible={logoutDialogVisible}
        tone="danger"
        iconName="logout"
        title="Cerrar sesion"
        message="Estas seguro de que queres cerrar tu sesion?"
        cancelLabel="Cancelar"
        confirmLabel="Cerrar sesion"
        onCancel={() => setLogoutDialogVisible(false)}
        onConfirm={confirmLogout}
      />

      <BottomNavBar navigation={navigation} activeTab="perfil" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  scroll: { paddingBottom: spacing.huge },

  // Top bar
  topBar: {
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xxl,
    backgroundColor: 'rgba(248,249,250,0.9)',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  topSpacer: { width: 40 },
  topLogo: {
    fontSize: 22,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.primaryContainer,
    letterSpacing: -0.5,
  },
  avatarSmall: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarSmallText: {
    color: '#fff',
    fontSize: typography.fontSizeMD,
    fontWeight: typography.fontWeightExtraBold,
  },

  // Hero
  hero: {
    alignItems: 'center',
    paddingTop: spacing.xxxl,
    paddingBottom: spacing.xxl,
  },
  avatarRing: {
    width: 112,
    height: 112,
    borderRadius: 56,
    padding: 3,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
    shadowColor: '#0FA3B1',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
  },
  avatarInner: {
    width: '100%',
    height: '100%',
    borderRadius: 9999,
    backgroundColor: colors.surfaceContainer,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#fff',
  },
  avatarInitial: {
    fontSize: 40,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.primaryContainer,
    letterSpacing: -1,
  },
  heroName: {
    fontSize: typography.fontSize2XL,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.textPrimary,
    letterSpacing: -0.5,
    marginBottom: spacing.md,
  },
  categoryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#99F670',
    paddingHorizontal: spacing.lg,
    paddingVertical: 6,
    borderRadius: 9999,
    shadowColor: '#267200',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 2,
  },
  categoryBadgeText: {
    fontSize: 11,
    fontWeight: typography.fontWeightExtraBold,
    color: '#267200',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },

  offlineCard: {
    alignItems: 'center',
    backgroundColor: '#fff',
    marginHorizontal: spacing.xxl,
    borderRadius: 20,
    paddingVertical: spacing.xxxl,
    paddingHorizontal: spacing.xxl,
    marginBottom: spacing.xxl,
    gap: spacing.md,
    shadowColor: '#191C1D',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  offlineCardTitle: {
    fontSize: typography.fontSizeLG,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.textPrimary,
  },
  offlineCardMessage: {
    fontSize: typography.fontSizeSM,
    color: colors.textSecondary,
    fontWeight: typography.fontWeightMedium,
    textAlign: 'center',
    lineHeight: 20,
  },

  // Loading
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xxl,
    marginHorizontal: spacing.xxl,
  },
  loadingText: {
    fontSize: typography.fontSizeSM,
    color: colors.textMuted,
    fontWeight: typography.fontWeightMedium,
  },

  // Datos
  dataCard: {
    backgroundColor: '#fff',
    marginHorizontal: spacing.xxl,
    borderRadius: 20,
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.lg,
    marginBottom: spacing.xxl,
    shadowColor: '#191C1D',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  dataRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  dataLabel: {
    fontSize: 10,
    fontWeight: typography.fontWeightBold,
    color: colors.textMuted,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  dataValue: {
    fontSize: typography.fontSizeSM,
    fontWeight: typography.fontWeightSemiBold,
    color: colors.textPrimary,
    maxWidth: '60%',
    textAlign: 'right',
  },
  separator: {
    height: 1,
    backgroundColor: 'rgba(188,201,203,0.25)',
  },

  // Botones
  actions: {
    paddingHorizontal: spacing.xxl,
    gap: spacing.md,
    marginBottom: spacing.xxl,
  },
  actionWrapper: {
    borderRadius: 14,
    overflow: 'hidden',
    shadowColor: '#0FA3B1',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 5,
  },
  actionBtn: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
  },
  actionIcon: { marginRight: spacing.sm },
  logoutBtn: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#C62828',
    backgroundColor: '#fff',
    marginTop: spacing.md,
  },
  logoutBtnText: {
    color: '#C62828',
    fontSize: typography.fontSizeSM,
    fontWeight: typography.fontWeightExtraBold,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  actionBtnText: {
    color: '#fff',
    fontSize: typography.fontSizeSM,
    fontWeight: typography.fontWeightExtraBold,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  avatarSmallImage: {
  width: '100%',
  height: '100%',
  borderRadius: 20,
},

avatarImage: {
  width: '100%',
  height: '100%',
  borderRadius: 9999,
},

// Foto de perfil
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
  paddingTop: spacing.lg,
  paddingBottom: spacing.xxxl,
},

sheetHandle: {
  width: 42,
  height: 4,
  borderRadius: 9999,
  backgroundColor: colors.border,
  alignSelf: 'center',
  marginBottom: spacing.lg,
},

sheetTitle: {
  color: colors.textPrimary,
  fontSize: typography.fontSizeXL,
  fontWeight: typography.fontWeightExtraBold,
  marginBottom: spacing.xs,
},

sheetText: {
  color: colors.textSecondary,
  fontSize: typography.fontSizeSM,
  marginBottom: spacing.xl,
},

sourceOption: {
  flexDirection: 'row',
  alignItems: 'center',
  paddingVertical: spacing.md,
},

sourceIcon: {
  width: 44,
  height: 44,
  borderRadius: 22,
  backgroundColor: colors.surfaceContainer,
  alignItems: 'center',
  justifyContent: 'center',
  marginRight: spacing.md,
},

sourceTextBlock: {
  flex: 1,
},

sourceTitle: {
  color: colors.textPrimary,
  fontSize: typography.fontSizeMD,
  fontWeight: typography.fontWeightExtraBold,
},

sourceSubtitle: {
  color: colors.textMuted,
  fontSize: typography.fontSizeSM,
  fontWeight: typography.fontWeightMedium,
},

changePhotoLink: {
  marginTop: spacing.md,
  paddingVertical: spacing.xs,
},

changePhotoLinkText: {
  color: colors.primaryContainer,
  fontSize: typography.fontSizeSM,
  fontWeight: typography.fontWeightBold,
  textDecorationLine: 'underline',
},

});
