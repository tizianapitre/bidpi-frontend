import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import BackHeader from '../components/BackHeader';
import BottomNavBar from '../components/BottomNavBar';
import AppConfirmDialog from '../components/AppConfirmDialog';
import { useAuth } from '../context/AuthContext';
import { getAuction, getCatalog, getMyRegisteredAuctions, joinAuction } from '../services/auctionService';
import { getPaymentMethods } from '../services/paymentMethodService';
import { colors, spacing, typography } from '../theme';

const CAT_CONFIG = {
  comun:    { bg: '#6D797B', text: '#fff',    label: 'Común' },
  especial: { bg: '#9083FF', text: '#260094', label: 'Especial' },
  plata:    { bg: '#94A3B8', text: '#fff',    label: 'Plata' },
  oro:      { bg: '#F59E0B', text: '#fff',    label: 'Oro' },
  platino:  { bg: '#5948CE', text: '#fff',    label: 'Platino' },
};

const ONLINE_STATUS_LABELS = {
  en_vivo: 'En Vivo',
  programada: 'Programada',
  cerrada: 'Finalizada',
};

const getOnlineStatusKey = (auction) => {
  const status = (auction?.estadoOnline || auction?.estado || '').toString().trim().toLowerCase();
  if (status === 'en_vivo' || status === 'abierta') return 'en_vivo';
  if (status === 'programada') return 'programada';
  if (status === 'cerrada') return 'cerrada';
  return status;
};

const MOCK_ITEMS = [
  { id: 1, nombre: 'Escultura Metálica V1',        precioBase: 1200 },
  { id: 2, nombre: 'Óleo Abstracto "Horizonte"',   precioBase: 2450 },
  { id: 3, nombre: 'Boceto de Carboncillo G-3',     precioBase: 850  },
  { id: 4, nombre: 'Fotografía Urbana Limitada',    precioBase: 1100 },
  { id: 5, nombre: 'Cerámica Contemporánea',        precioBase: 3200 },
];

const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  const months = [
    'Enero','Febrero','Marzo','Abril','Mayo','Junio',
    'Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre',
  ];
  const [, m, d] = dateStr.split('-');
  return `${parseInt(d)} de ${months[parseInt(m) - 1]}`;
};

export default function AuctionDetailScreen({ navigation, route }) {
  const { auctionId, auction: preloaded } = route.params;
  const { isAuthenticated } = useAuth();

  const [auction, setAuction]     = useState(preloaded || null);
  const [items, setItems]         = useState([]);
  const [loading, setLoading]     = useState(true);
  const [offlineMode, setOfflineMode] = useState(false);
  const [paymentModalVisible, setPaymentModalVisible] = useState(false);
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [loadingPayments, setLoadingPayments] = useState(false);
  const [registeringPaymentId, setRegisteringPaymentId] = useState(null);
  const [registrationNotice, setRegistrationNotice] = useState(null);
  const [isRegistered, setIsRegistered] = useState(false);
  const [abandonedPermanently, setAbandonedPermanently] = useState(false);
  const [checkingRegistration, setCheckingRegistration] = useState(isAuthenticated);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        if (!preloaded) {
          const data = await getAuction(auctionId);
          if (!cancelled) setAuction(data);
        }
      } catch {
        // keep preloaded if available
      }

      try {
        const catalog = await getCatalog(auctionId);
        if (!cancelled) setItems(catalog.items || []);
      } catch {
        if (!cancelled) {
          setItems(MOCK_ITEMS);
          setOfflineMode(true);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => { cancelled = true; };
  }, [auctionId]);

  useEffect(() => {
    let cancelled = false;
    if (!isAuthenticated) {
      setIsRegistered(false);
      setAbandonedPermanently(false);
      setCheckingRegistration(false);
      return undefined;
    }

    setCheckingRegistration(true);
    getMyRegisteredAuctions()
      .then((registeredAuctions) => {
        if (!cancelled) {
          const registration = (Array.isArray(registeredAuctions) ? registeredAuctions : [])
            .find((registered) => Number(registered.subastaId) === Number(auctionId));
          setIsRegistered(!!registration);
          setAbandonedPermanently(registration?.abandonoDefinitivo === true);
        }
      })
      .catch(() => {
        // El backend vuelve a validar al confirmar, aunque esta consulta falle.
      })
      .finally(() => {
        if (!cancelled) setCheckingRegistration(false);
      });

    return () => { cancelled = true; };
  }, [auctionId, isAuthenticated]);

  const showRegistrationNotice = (notice) => setRegistrationNotice(notice);

  const closeRegistrationNotice = () => setRegistrationNotice(null);

  const confirmRegistrationNotice = () => {
    const action = registrationNotice?.onConfirm;
    closeRegistrationNotice();
    action?.();
  };

  const handleAuctionRegistration = async () => {
    if (!isAuthenticated) {
      showRegistrationNotice({
        title: 'Necesitás una cuenta aprobada',
        message: 'Iniciá sesión con una cuenta admitida para registrarte. Podés seguir explorando las subastas disponibles.',
        iconName: 'person-outline',
        tone: 'primary',
        confirmLabel: 'Seguir explorando',
        showCancel: false,
      });
      return;
    }

    try {
      setLoadingPayments(true);
      const methods = await getPaymentMethods();
      const verifiedMethods = (Array.isArray(methods) ? methods : [])
        .filter((method) => method.verificado === true);
      setPaymentMethods(verifiedMethods);
      setPaymentModalVisible(true);
    } catch (requestError) {
      showRegistrationNotice({
        title: 'No pudimos cargar tus medios de pago',
        message: requestError?.message || 'Intentá nuevamente en unos segundos. Podés seguir usando la aplicación.',
        iconName: 'sync-problem',
        tone: 'warning',
        confirmLabel: 'Entendido',
        showCancel: false,
      });
    } finally {
      setLoadingPayments(false);
    }
  };

  const handleRegisterWithPayment = async (paymentMethod) => {
    try {
      setRegisteringPaymentId(paymentMethod.id);
      await joinAuction(auctionId, paymentMethod.id);
      setIsRegistered(true);
      setPaymentModalVisible(false);
      showRegistrationNotice({
        title: '¡Registro confirmado!',
        message: 'Ya estás registrado en esta subasta. La vas a encontrar en Mis subastas.',
        iconName: 'check-circle',
        tone: 'success',
        cancelLabel: 'Seguir explorando',
        confirmLabel: 'Ver mis subastas',
        onConfirm: () => navigation.navigate('MyAuctions'),
      });
    } catch (requestError) {
      const errorMessage = requestError?.message || '';
      const normalizedMessage = errorMessage.toLowerCase();

      if (requestError?.status === 409 && normalizedMessage.includes('ya esta registrado')) {
        setIsRegistered(true);
        setPaymentModalVisible(false);
        showRegistrationNotice({
          title: 'Ya estás registrado',
          message: 'Tu lugar en esta subasta ya estaba confirmado. Podés verla desde Mis subastas.',
          iconName: 'check-circle',
          tone: 'success',
          cancelLabel: 'Seguir explorando',
          confirmLabel: 'Ver mis subastas',
          onConfirm: () => navigation.navigate('MyAuctions'),
        });
      } else if (requestError?.status === 403 || normalizedMessage.includes('categoria')) {
        setPaymentModalVisible(false);
        showRegistrationNotice({
          title: 'Esta subasta requiere otra categoría',
          message: `Tu categoría actual no alcanza para una subasta ${auction?.categoria || 'de este nivel'}. Esto no afecta tu cuenta: podés seguir explorando y participar en otras subastas.`,
          iconName: 'workspace-premium',
          tone: 'warning',
          confirmLabel: 'Seguir explorando',
          showCancel: false,
        });
      } else if (
        requestError?.status === 422 &&
        (normalizedMessage.includes('no alcanza') || normalizedMessage.includes('monto garantizado'))
      ) {
        showRegistrationNotice({
          title: 'Fondos insuficientes',
          message: 'El medio seleccionado no cubre el precio base mínimo de esta subasta. Podés elegir otro medio o revisar tus medios de pago.',
          iconName: 'account-balance-wallet',
          tone: 'warning',
          cancelLabel: 'Elegir otro',
          confirmLabel: 'Ver medios de pago',
          onConfirm: () => {
            setPaymentModalVisible(false);
            navigation.navigate('PaymentMethods');
          },
        });
        
        // Validacion de moneda y medio de pago
      } else if (
          requestError?.status === 422 &&
          (
            normalizedMessage.includes('moneda') ||
            normalizedMessage.includes('no opera')
          )
      ) {
        showRegistrationNotice({
          title: 'Medio de pago incompatible',
          message: 'El medio seleccionado no opera en la moneda de esta subasta. Elegí otro medio de pago para poder registrarte.',
          iconName: 'currency-exchange',
          tone: 'warning',
          cancelLabel: 'Elegir otro',
          confirmLabel: 'Ver medios de pago',
          onConfirm: () => {
            setPaymentModalVisible(false);
            navigation.navigate('PaymentMethods');
          },
        }); 
    
      } else {
        showRegistrationNotice({
          title: 'No pudimos completar el registro',
          message: errorMessage || 'Revisá los requisitos de la subasta e intentá nuevamente.',
          iconName: 'error-outline',
          tone: 'warning',
          confirmLabel: 'Entendido',
          showCancel: false,
        });
      }
    } finally {
      setRegisteringPaymentId(null);
    }
  };

  const handleLiveAction = () => {
    navigation.navigate('CurrentItem', {
      auctionId,
      auction,
      spectator: !isRegistered,
    });
  };

  const handlePrimaryAction = () => {
    if (getOnlineStatusKey(auction) === 'en_vivo') {
      handleLiveAction();
      return;
    }
    handleAuctionRegistration();
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primaryContainer} />
      </View>
    );
  }

  const cat = auction?.categoria ? CAT_CONFIG[auction.categoria] ?? CAT_CONFIG.comun : null;
  const statusKey = getOnlineStatusKey(auction);
  const statusLabel = auction ? ONLINE_STATUS_LABELS[statusKey] ?? auction.estadoOnline ?? auction.estado : null;
  const isLive = statusKey === 'en_vivo';
  const registrationLocked = abandonedPermanently || (!isLive && isRegistered);
  const primaryButtonLabel = abandonedPermanently
    ? 'Abandonaste esta subasta'
    : isLive
    ? isRegistered
      ? 'Ingresar a la subasta'
      : 'Ver como espectador'
    : isRegistered
      ? 'Ya estás registrado'
      : 'Registrarse en la Subasta';

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <BackHeader onBack={() => navigation.goBack()} />

      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero */}
        <View style={styles.hero}>
          {/* Categoria badge */}
          {cat && (
            <View style={[styles.catBadge, { backgroundColor: cat.bg }]}>
              <Text style={[styles.catBadgeText, { color: cat.text }]}>
                {cat.label.toUpperCase()}
              </Text>
            </View>
          )}

          {/* Título */}
          <Text style={styles.heroTitle}>
            Subasta #{auction?.id ?? auctionId}
          </Text>

          {/* Ubicación */}
          {auction?.ubicacion ? (
            <Text style={styles.heroSub}>{auction.ubicacion}</Text>
          ) : null}

          {/* Fecha y hora */}
          <View style={styles.metaRow}>
            <View style={styles.metaItem}>
              <MaterialIcons name="calendar-today" size={16} color={colors.primary} />
              <Text style={styles.metaText}>{formatDate(auction?.fecha)}</Text>
            </View>
            <View style={styles.metaItem}>
              <MaterialIcons name="schedule" size={16} color={colors.primary} />
              <Text style={styles.metaText}>{auction?.hora?.slice(0, 5) ?? '—'}</Text>
            </View>
            {statusLabel && (
              <View style={styles.metaItem}>
                {isLive && <View style={styles.liveDot} />}
                <Text style={[styles.metaText, isLive && { color: colors.primaryContainer }]}>
                  {statusLabel}
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Botón registrarse */}
        <TouchableOpacity
          onPress={handlePrimaryAction}
          activeOpacity={0.88}
          style={[
            styles.registerWrapper,
            (loadingPayments || checkingRegistration || registrationLocked) && styles.registerWrapperDisabled,
          ]}
          disabled={loadingPayments || checkingRegistration || registrationLocked}
        >
          <LinearGradient
            colors={abandonedPermanently
              ? [colors.textMuted, colors.textMuted]
              : registrationLocked
                ? ['#267200', '#267200']
                : ['#0FA3B1', '#81DC5A']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.registerBtn}
          >
            {loadingPayments || checkingRegistration ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <MaterialIcons
                  name={abandonedPermanently ? 'block' : registrationLocked ? 'check-circle' : 'gavel'}
                  size={20}
                  color="#fff"
                  style={{ marginRight: spacing.sm }}
                />
                <Text style={styles.registerBtnText}>{primaryButtonLabel}</Text>
              </>
            )}
          </LinearGradient>
        </TouchableOpacity>

        {/* Banner offline */}
        {offlineMode && (
          <View style={styles.offlineBanner}>
            <MaterialIcons name="wifi-off" size={14} color="#92400E" style={{ marginRight: 6 }} />
            <Text style={styles.offlineText}>Sin conexión — mostrando catálogo de ejemplo</Text>
          </View>
        )}

        {/* Catálogo */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Catálogo</Text>
          {items.length > 0 && (
            <View style={styles.lotCountBadge}>
              <Text style={styles.lotCountText}>{items.length} LOTES</Text>
            </View>
          )}
        </View>

        {/* Lista de lotes */}
        <View style={styles.lotList}>
          {items.map((item, index) => (
            <TouchableOpacity
              key={String(item.id ?? index)}
              style={styles.lotItem}
              activeOpacity={0.8}
              onPress={() =>
                navigation.navigate('AuctionItemDetail', {
                  auctionId,
                  itemId: item.id,
                  item,
                })
              }
            >
              <View style={styles.lotLeft}>
                <Text style={styles.lotNumber}>LOTE {String(index + 1).padStart(2, '0')}</Text>
                <Text style={styles.lotName} numberOfLines={1}>{item.nombre}</Text>
              </View>
              <View style={styles.lotRight}>
                <Text style={styles.lotBaseLabel}>Base</Text>
                <Text style={styles.lotPrice}>
                  ${item.precioBase?.toLocaleString('es-AR') ?? '—'}
                </Text>
              </View>
              <MaterialIcons name="chevron-right" size={20} color={colors.textMuted} style={{ marginLeft: spacing.sm }} />
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      <Modal
        visible={paymentModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setPaymentModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.paymentModal}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Elegi un medio de pago</Text>
                <Text style={styles.modalSubtitle}>Debe estar verificado para registrarte.</Text>
              </View>
              <TouchableOpacity
                style={styles.modalClose}
                onPress={() => setPaymentModalVisible(false)}
                activeOpacity={0.7}
              >
                <MaterialIcons name="close" size={20} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            {paymentMethods.length === 0 ? (
              <View style={styles.noPaymentBox}>
                <MaterialIcons name="payment" size={34} color={colors.textMuted} />
                <Text style={styles.noPaymentTitle}>No tenes medios verificados</Text>
                <Text style={styles.noPaymentText}>
                  Agrega o espera la verificacion de un medio de pago para registrarte.
                </Text>
                <TouchableOpacity
                  style={styles.goPaymentsBtn}
                  onPress={() => {
                    setPaymentModalVisible(false);
                    navigation.navigate('PaymentMethods');
                  }}
                  activeOpacity={0.85}
                >
                  <Text style={styles.goPaymentsText}>Ir a medios de pago</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.paymentList}>
                {paymentMethods.map((method) => (
                  <TouchableOpacity
                    key={method.id}
                    style={styles.paymentOption}
                    onPress={() => handleRegisterWithPayment(method)}
                    activeOpacity={0.82}
                    disabled={!!registeringPaymentId}
                  >
                    <View style={styles.paymentIconBox}>
                      <MaterialIcons name={paymentIcon(method.type)} size={22} color={colors.primaryContainer} />
                    </View>
                    <View style={styles.paymentInfo}>
                      <Text style={styles.paymentDescription} numberOfLines={2}>
                        {method.descripcion || paymentLabel(method.type)}
                      </Text>
                      <Text style={styles.paymentStatus}>Verificado</Text>
                    </View>
                    {registeringPaymentId === method.id ? (
                      <ActivityIndicator size="small" color={colors.primaryContainer} />
                    ) : (
                      <MaterialIcons name="chevron-right" size={22} color={colors.textMuted} />
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        </View>
      </Modal>

      <AppConfirmDialog
        visible={!!registrationNotice}
        title={registrationNotice?.title}
        message={registrationNotice?.message}
        iconName={registrationNotice?.iconName}
        tone={registrationNotice?.tone}
        cancelLabel={registrationNotice?.cancelLabel}
        confirmLabel={registrationNotice?.confirmLabel}
        showCancel={registrationNotice?.showCancel ?? true}
        onCancel={closeRegistrationNotice}
        onConfirm={confirmRegistrationNotice}
      />

      {/* Bottom nav */}
      <BottomNavBar navigation={navigation} />
    </SafeAreaView>
  );
}

function paymentIcon(type) {
  if (type === 'CREDIT_CARD') return 'credit-card';
  if (type === 'BANK_ACCOUNT') return 'account-balance';
  if (type === 'CERTIFIED_CHECK') return 'receipt';
  return 'payment';
}

function paymentLabel(type) {
  if (type === 'CREDIT_CARD') return 'Tarjeta de credito';
  if (type === 'BANK_ACCOUNT') return 'Cuenta bancaria';
  if (type === 'CERTIFIED_CHECK') return 'Cheque certificado';
  return 'Medio de pago';
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
  scroll: { paddingBottom: spacing.huge },

  // Hero
  hero: {
    paddingHorizontal: spacing.xxl,
    paddingTop: spacing.xxl,
    paddingBottom: spacing.xl,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  catBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: 9999,
    marginBottom: spacing.lg,
  },
  catBadgeText: {
    fontSize: 10,
    fontWeight: typography.fontWeightExtraBold,
    letterSpacing: 1.5,
  },
  heroTitle: {
    fontSize: 30,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.textPrimary,
    letterSpacing: -0.5,
    lineHeight: 36,
    marginBottom: spacing.sm,
  },
  heroSub: {
    fontSize: typography.fontSizeSM,
    color: colors.textSecondary,
    fontWeight: typography.fontWeightMedium,
    marginBottom: spacing.lg,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xl,
    marginTop: spacing.sm,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  metaText: {
    fontSize: typography.fontSizeSM,
    fontWeight: typography.fontWeightMedium,
    color: colors.textSecondary,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.primaryContainer,
  },

  // Register button
  registerWrapper: {
    marginHorizontal: spacing.xxl,
    marginVertical: spacing.xxl,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#0FA3B1',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 6,
  },
  registerWrapperDisabled: {
    opacity: 0.75,
  },
  registerBtn: {
    height: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
  },
  registerBtnText: {
    color: '#fff',
    fontSize: typography.fontSizeMD,
    fontWeight: typography.fontWeightExtraBold,
    letterSpacing: 0.2,
  },
  // Offline banner
  offlineBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFBEB',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#FDE68A',
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.sm,
    marginBottom: spacing.lg,
  },
  offlineText: { fontSize: typography.fontSizeXS, color: '#92400E' },

  // Catálogo
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xxl,
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    fontSize: typography.fontSizeXL,
    fontWeight: typography.fontWeightBold,
    color: colors.textPrimary,
  },
  lotCountBadge: {
    backgroundColor: 'rgba(15,163,177,0.1)',
    borderRadius: 8,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
  },
  lotCountText: {
    fontSize: 10,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.primaryContainer,
    letterSpacing: 1,
  },

  // Lista lotes
  lotList: {
    paddingHorizontal: spacing.xxl,
    gap: 4,
  },
  lotItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.inputBg,
    borderRadius: 14,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
  },
  lotLeft: { flex: 1 },
  lotNumber: {
    fontSize: 10,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.textMuted,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  lotName: {
    fontSize: typography.fontSizeMD,
    fontWeight: typography.fontWeightSemiBold,
    color: colors.textPrimary,
  },
  lotRight: { alignItems: 'flex-end' },
  lotBaseLabel: {
    fontSize: 10,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.textSecondary,
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  lotPrice: {
    fontSize: typography.fontSizeLG,
    fontWeight: typography.fontWeightExtraBold,
    color: '#246D00',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(25,28,29,0.45)',
    justifyContent: 'flex-end',
  },
  paymentModal: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: spacing.xxl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xxxl,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.xl,
  },
  modalTitle: {
    fontSize: typography.fontSizeLG,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.textPrimary,
  },
  modalSubtitle: {
    marginTop: 3,
    fontSize: typography.fontSizeXS,
    color: colors.textMuted,
    fontWeight: typography.fontWeightMedium,
  },
  modalClose: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.inputBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  paymentList: {
    gap: spacing.md,
  },
  paymentOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.inputBg,
    borderRadius: 14,
    padding: spacing.lg,
  },
  paymentIconBox: {
    width: 46,
    height: 46,
    borderRadius: 12,
    backgroundColor: 'rgba(15,163,177,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  paymentInfo: {
    flex: 1,
  },
  paymentDescription: {
    fontSize: typography.fontSizeSM,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.textPrimary,
  },
  paymentStatus: {
    marginTop: 3,
    fontSize: 10,
    fontWeight: typography.fontWeightExtraBold,
    color: '#267200',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  noPaymentBox: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  noPaymentTitle: {
    marginTop: spacing.md,
    fontSize: typography.fontSizeMD,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.textPrimary,
  },
  noPaymentText: {
    marginTop: spacing.xs,
    fontSize: typography.fontSizeSM,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  goPaymentsBtn: {
    marginTop: spacing.xl,
    borderRadius: 12,
    backgroundColor: colors.primaryContainer,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
  },
  goPaymentsText: {
    color: colors.white,
    fontSize: typography.fontSizeSM,
    fontWeight: typography.fontWeightExtraBold,
  },
});
