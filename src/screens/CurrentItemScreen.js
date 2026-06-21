import { MaterialIcons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import BackHeader from '../components/BackHeader';
import BottomNavBar from '../components/BottomNavBar';
import {
  checkCurrentItemEligibility,
  connectToLiveAuction,
  disconnectFromLiveAuction,
  getBidHistory,
  getCurrentItem,
  placeBid,
} from '../services/auctionService';
import { API_BASE_URL } from '../config';
import { colors, radii, shadows, spacing, typography } from '../theme';

const POLL_INTERVAL_MS = 3000;

const formatMoney = (value) => {
  if (value === null || value === undefined) return '$ --';
  const number = Number(value);
  if (Number.isNaN(number)) return `$ ${value}`;
  return `$ ${number.toLocaleString('es-AR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

const formatDateTime = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
};

const initials = (name) => {
  if (!name) return 'P';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
};

const absoluteImageUrl = (path) => {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
};

const secondsRemaining = (history, closeSeconds) => {
  if (!history.length || !closeSeconds) return null;
  const latest = history[0]?.fechaHora;
  if (!latest) return null;
  const latestDate = new Date(latest);
  if (Number.isNaN(latestDate.getTime())) return null;
  const elapsed = Math.floor((Date.now() - latestDate.getTime()) / 1000);
  return Math.max(0, closeSeconds - elapsed);
};

export default function CurrentItemScreen({ navigation, route }) {
  const auctionId = route.params?.auctionId;
  const spectator = route.params?.spectator === true;
  const { width } = useWindowDimensions();
  const [item, setItem] = useState(null);
  const [history, setHistory] = useState([]);
  const [eligibility, setEligibility] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [error, setError] = useState(null);
  const [bidAmount, setBidAmount] = useState('');
  const [imageIndex, setImageIndex] = useState(0);
  const mountedRef = useRef(true);

  const imageWidth = Math.max(width - spacing.xxl * 2, 280);

  const sortedHistory = useMemo(
    () => [...history].sort((a, b) => new Date(b.fechaHora) - new Date(a.fechaHora)),
    [history]
  );

  const images = useMemo(
    () => (item?.imagenes || []).map(absoluteImageUrl).filter(Boolean),
    [item]
  );

  const remainingSeconds = secondsRemaining(sortedHistory, item?.segundosSinPujasParaCierre);
  const canBid = !spectator && !!item && !error && !submitting;

  const loadLiveState = useCallback(async ({ showLoader = false } = {}) => {
    if (!auctionId) {
      setError('No se encontro la subasta');
      setLoading(false);
      return;
    }

    try {
      if (showLoader) setLoading(true);
      const current = await getCurrentItem(auctionId);
      if (!mountedRef.current) return;
      setItem(current);
      setImageIndex(0);

      if (!spectator) {
        const currentEligibility = await checkCurrentItemEligibility(auctionId);
        if (!mountedRef.current) return;
        setEligibility(currentEligibility || null);
      } else {
        setEligibility(null);
      }

      const bids = current?.itemCatalogoId
        ? await getBidHistory(auctionId, current.itemCatalogoId)
        : [];
      if (!mountedRef.current) return;
      setHistory(Array.isArray(bids) ? bids : []);
      setError(null);
    } catch (requestError) {
      if (!mountedRef.current) return;
      if (requestError?.status === 404) {
        setItem(null);
        setHistory([]);
        setEligibility(null);
        setError(null);
        return;
      }
      setError(requestError?.message || 'No se pudo cargar el item actual');
    } finally {
      if (!mountedRef.current) return;
      setLoading(false);
      setRefreshing(false);
    }
  }, [auctionId, spectator]);

  useEffect(() => {
    mountedRef.current = true;

    const boot = async () => {
      try {
        setLoading(true);
        if (!spectator) {
          const session = await connectToLiveAuction(auctionId);
          if (!mountedRef.current) return;
          setEligibility(session?.currentItemEligibility || null);
        }
        await loadLiveState();
      } catch (requestError) {
        if (!mountedRef.current) return;
        setError(requestError?.message || 'No pudiste acceder a la subasta');
        setLoading(false);
      }
    };

    boot();

    const intervalId = setInterval(() => {
      loadLiveState();
    }, POLL_INTERVAL_MS);

    return () => {
      mountedRef.current = false;
      clearInterval(intervalId);
      if (auctionId && !spectator) {
        disconnectFromLiveAuction(auctionId).catch(() => {});
      }
    };
  }, [auctionId, loadLiveState, spectator]);

  const refresh = () => {
    setRefreshing(true);
    loadLiveState();
  };

  const submitBid = async () => {
    const normalized = bidAmount.replace(',', '.').trim();
    const amount = Number(normalized);

    if (!normalized || Number.isNaN(amount) || amount <= 0) {
      Alert.alert('Puja invalida', 'Ingresa un importe valido para pujar.');
      return;
    }

    if (item?.pujaMinima !== null && item?.pujaMinima !== undefined && amount < Number(item.pujaMinima)) {
      Alert.alert('Puja insuficiente', `La puja minima es ${formatMoney(item.pujaMinima)}.`);
      return;
    }

    if (item?.pujaMaxima !== null && item?.pujaMaxima !== undefined && amount > Number(item.pujaMaxima)) {
      Alert.alert('Puja demasiado alta', `La puja maxima es ${formatMoney(item.pujaMaxima)}.`);
      return;
    }

    try {
      setSubmitting(true);
      await placeBid(auctionId, { importe: amount });
      setBidAmount('');
      await loadLiveState();
    } catch (requestError) {
      Alert.alert('No se pudo pujar', requestError?.message || 'Intenta nuevamente en unos segundos.');
    } finally {
      setSubmitting(false);
    }
  };

  const abandonAuction = async () => {
    try {
      setLeaving(true);
      await disconnectFromLiveAuction(auctionId);
      navigation.goBack();
    } catch (requestError) {
      Alert.alert('No se pudo abandonar', requestError?.message || 'Intenta nuevamente.');
    } finally {
      setLeaving(false);
    }
  };

  const confirmAbandon = () => {
    Alert.alert(
      'Abandonar subasta',
      'Vas a salir de la sala de pujas en vivo.',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Abandonar', style: 'destructive', onPress: abandonAuction },
      ]
    );
  };

  const onImageScroll = (event) => {
    const nextIndex = Math.round(event.nativeEvent.contentOffset.x / imageWidth);
    setImageIndex(nextIndex);
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
        <BackHeader onBack={() => navigation.goBack()} />
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primaryContainer} />
          <Text style={styles.loadingText}>Conectando a la subasta...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <BackHeader onBack={() => navigation.goBack()} />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scroll}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={refresh}
              tintColor={colors.primaryContainer}
            />
          }
          showsVerticalScrollIndicator={false}
        >
          {error ? (
            <View style={styles.errorBox}>
              <MaterialIcons name="error-outline" size={22} color={colors.error} />
              <Text style={styles.errorText}>{error}</Text>
              <TouchableOpacity style={styles.retryBtn} onPress={() => loadLiveState({ showLoader: true })}>
                <Text style={styles.retryText}>Reintentar</Text>
              </TouchableOpacity>
            </View>
          ) : null}

          {item ? (
            <>
              {spectator && (
                <View style={styles.spectatorNotice}>
                  <MaterialIcons name="visibility" size={18} color={colors.primaryContainer} />
                  <Text style={styles.spectatorNoticeText}>
                    Estas viendo la subasta como espectador. Registrate para poder pujar.
                  </Text>
                </View>
              )}

              <View style={styles.heroSection}>
                <View style={[styles.imageFrame, { width: imageWidth }]}>
                  {images.length > 0 ? (
                    <ScrollView
                      horizontal
                      pagingEnabled
                      showsHorizontalScrollIndicator={false}
                      onMomentumScrollEnd={onImageScroll}
                    >
                      {images.map((uri, index) => (
                        <Image
                          key={`${uri}-${index}`}
                          source={{ uri }}
                          style={[styles.heroImage, { width: imageWidth }]}
                          resizeMode="cover"
                        />
                      ))}
                    </ScrollView>
                  ) : (
                    <View style={styles.imagePlaceholder}>
                      <MaterialIcons name="image-not-supported" size={42} color={colors.textMuted} />
                    </View>
                  )}

                  <View style={styles.timerBadge}>
                    <MaterialIcons name="timer" size={15} color={colors.error} />
                    <Text style={styles.timerText}>
                      {remainingSeconds === null ? '60s sin pujas' : `${remainingSeconds}s`}
                    </Text>
                  </View>
                </View>

                {images.length > 1 && (
                  <View style={styles.dots}>
                    {images.map((_, index) => (
                      <View
                        key={index}
                        style={[styles.dot, index === imageIndex && styles.dotActive]}
                      />
                    ))}
                  </View>
                )}

                <Text style={styles.itemTitle}>{item.nombreItem || `Item #${item.itemCatalogoId}`}</Text>
                <Text style={styles.itemDescription} numberOfLines={3}>
                  {item.descripcion || 'Sin descripcion disponible'}
                </Text>
              </View>

              <View style={styles.priceCard}>
                <View>
                  <Text style={styles.priceLabel}>Base</Text>
                  <Text style={styles.basePrice}>{formatMoney(item.precioBase)}</Text>
                </View>
                <View style={styles.currentPriceBox}>
                  <View style={styles.liveLeaderRow}>
                    <View style={styles.pulseDot} />
                    <Text style={styles.leaderText}>
                      Actual: {item.lider?.nombreVisible || 'Sin pujas'}
                    </Text>
                  </View>
                  <Text style={styles.currentPrice}>{formatMoney(item.ofertaActual)}</Text>
                </View>
              </View>

              {!spectator && (
                <View style={styles.bidBox}>
                  <View style={styles.bidInputRow}>
                    <View style={styles.inputWrapper}>
                      <Text style={styles.currencySymbol}>$</Text>
                      <TextInput
                        value={bidAmount}
                        onChangeText={setBidAmount}
                        placeholder="Tu puja"
                        keyboardType="decimal-pad"
                        style={styles.bidInput}
                        editable={canBid}
                        placeholderTextColor={colors.textMuted}
                      />
                      <View style={styles.minBadge}>
                        <Text style={styles.minText}>Min: {formatMoney(item.pujaMinima)}</Text>
                      </View>
                    </View>

                    <TouchableOpacity
                      style={[styles.bidBtn, (!canBid || submitting) && styles.bidBtnDisabled]}
                      onPress={submitBid}
                      disabled={!canBid || submitting}
                      activeOpacity={0.86}
                    >
                      {submitting ? (
                        <ActivityIndicator color={colors.white} />
                      ) : (
                        <Text style={styles.bidBtnText}>Pujar</Text>
                      )}
                    </TouchableOpacity>
                  </View>

                  {item.pujaMaxima ? (
                    <Text style={styles.termsText}>
                      Maximo permitido: {formatMoney(item.pujaMaxima)}
                    </Text>
                  ) : (
                    <Text style={styles.termsText}>Subasta sin maximo de puja para esta categoria.</Text>
                  )}
                </View>
              )}

              {eligibility?.montoDisponible !== undefined && eligibility?.montoDisponible !== null && (
                <View style={styles.eligibilityBox}>
                  <MaterialIcons name="verified" size={16} color={colors.primaryContainer} />
                  <Text style={styles.eligibilityText}>
                    Medio verificado para el item actual. Disponible inicial: {formatMoney(eligibility.montoDisponible)}
                  </Text>
                </View>
              )}

              <View style={styles.historyHeader}>
                <Text style={styles.historyTitle}>Historial de Pujas</Text>
                <View style={styles.liveFeedPill}>
                  <View style={styles.feedDot} />
                  <Text style={styles.liveFeedText}>En vivo</Text>
                </View>
              </View>

              {sortedHistory.length === 0 ? (
                <View style={styles.emptyHistory}>
                  <MaterialIcons name="gavel" size={30} color={colors.textMuted} />
                  <Text style={styles.emptyHistoryText}>Todavia no hay pujas para este item.</Text>
                </View>
              ) : (
                <View style={styles.historyList}>
                  {sortedHistory.slice(0, 8).map((bid, index) => (
                    <BidRow key={bid.pujoId} bid={bid} active={index === 0} />
                  ))}
                </View>
              )}

              {!spectator && (
                <TouchableOpacity
                  style={styles.leaveBtn}
                  onPress={confirmAbandon}
                  activeOpacity={0.8}
                  disabled={leaving}
                >
                  <MaterialIcons name="logout" size={16} color={colors.error} />
                  <Text style={styles.leaveText}>{leaving ? 'Saliendo...' : 'Abandonar Subasta'}</Text>
                </TouchableOpacity>
              )}
            </>
          ) : (
            <View style={styles.noItemBox}>
              <MaterialIcons name="hourglass-empty" size={40} color={colors.textMuted} />
              <Text style={styles.noItemTitle}>No hay item activo</Text>
              <Text style={styles.noItemText}>Cuando el subastador inicie un item, va a aparecer aca.</Text>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      <BottomNavBar navigation={navigation} activeTab="subastas" />
    </SafeAreaView>
  );
}

function BidRow({ bid, active }) {
  const name = bid.postor?.nombreVisible || `Postor #${bid.asistenciaId}`;

  return (
    <View style={[styles.bidRow, active ? styles.bidRowActive : styles.bidRowInactive]}>
      <View style={styles.bidLeft}>
        <View style={[styles.bidAvatar, active && styles.bidAvatarActive]}>
          <Text style={[styles.bidAvatarText, active && styles.bidAvatarTextActive]}>
            {initials(name)}
          </Text>
        </View>
        <View>
          <Text style={styles.bidUser}>{name}</Text>
          <Text style={styles.bidTime}>{formatDateTime(bid.fechaHora)}</Text>
        </View>
      </View>
      <Text style={[styles.bidAmount, active && styles.bidAmountActive]}>
        {formatMoney(bid.importe)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: { flex: 1 },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xxl,
  },
  loadingText: {
    marginTop: spacing.md,
    color: colors.textSecondary,
    fontSize: typography.fontSizeSM,
    fontWeight: typography.fontWeightMedium,
  },
  scroll: {
    paddingBottom: spacing.huge,
  },
  errorBox: {
    margin: spacing.xxl,
    padding: spacing.lg,
    borderRadius: radii.lg,
    backgroundColor: colors.errorLight,
    borderWidth: 1,
    borderColor: colors.errorBorder,
    alignItems: 'center',
    gap: spacing.sm,
  },
  errorText: {
    color: colors.error,
    textAlign: 'center',
    fontSize: typography.fontSizeSM,
    fontWeight: typography.fontWeightMedium,
  },
  retryBtn: {
    marginTop: spacing.xs,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radii.full,
    backgroundColor: colors.white,
  },
  retryText: {
    color: colors.error,
    fontWeight: typography.fontWeightExtraBold,
    fontSize: typography.fontSizeXS,
    textTransform: 'uppercase',
  },
  spectatorNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: spacing.xxl,
    marginTop: spacing.lg,
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: 'rgba(15,163,177,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(15,163,177,0.18)',
  },
  spectatorNoticeText: {
    flex: 1,
    color: colors.textSecondary,
    fontSize: typography.fontSizeXS,
    fontWeight: typography.fontWeightMedium,
    lineHeight: 18,
  },
  heroSection: {
    padding: spacing.xxl,
    paddingBottom: spacing.lg,
  },
  imageFrame: {
    height: 198,
    borderRadius: radii.lg,
    overflow: 'hidden',
    backgroundColor: colors.surfaceContainer,
    ...shadows.md,
  },
  heroImage: {
    height: 198,
  },
  imagePlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerBadge: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: radii.md,
    backgroundColor: 'rgba(248,249,250,0.92)',
  },
  timerText: {
    color: colors.error,
    fontSize: typography.fontSizeXS,
    fontWeight: typography.fontWeightExtraBold,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.xs,
    marginTop: spacing.md,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.border,
  },
  dotActive: {
    width: 18,
    backgroundColor: colors.primaryContainer,
  },
  itemTitle: {
    marginTop: spacing.lg,
    fontSize: typography.fontSizeLG,
    color: colors.textPrimary,
    fontWeight: typography.fontWeightExtraBold,
  },
  itemDescription: {
    marginTop: spacing.xs,
    color: colors.textSecondary,
    fontSize: typography.fontSizeSM,
    lineHeight: 20,
  },
  priceCard: {
    marginHorizontal: spacing.xxl,
    padding: spacing.lg,
    borderRadius: radii.lg,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    ...shadows.sm,
  },
  priceLabel: {
    fontSize: 10,
    color: colors.textMuted,
    fontWeight: typography.fontWeightExtraBold,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  basePrice: {
    marginTop: spacing.xs,
    color: colors.textSecondary,
    fontSize: typography.fontSizeMD,
    fontWeight: typography.fontWeightBold,
  },
  currentPriceBox: {
    alignItems: 'flex-end',
  },
  liveLeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: 2,
  },
  pulseDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#246D00',
  },
  leaderText: {
    color: '#246D00',
    fontSize: 10,
    fontWeight: typography.fontWeightExtraBold,
    textTransform: 'uppercase',
  },
  currentPrice: {
    fontSize: typography.fontSize2XL,
    color: colors.textPrimary,
    fontWeight: typography.fontWeightExtraBold,
  },
  bidBox: {
    marginHorizontal: spacing.xxl,
    marginTop: spacing.md,
    padding: spacing.lg,
    borderRadius: radii.lg,
    backgroundColor: colors.inputBg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  bidInputRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  inputWrapper: {
    flex: 1,
    height: 50,
    borderRadius: radii.md,
    backgroundColor: colors.white,
    justifyContent: 'center',
  },
  currencySymbol: {
    position: 'absolute',
    left: spacing.md,
    color: colors.textSecondary,
    fontWeight: typography.fontWeightExtraBold,
    zIndex: 1,
  },
  bidInput: {
    flex: 1,
    paddingLeft: spacing.xxl,
    paddingRight: 92,
    color: colors.textPrimary,
    fontSize: typography.fontSizeMD,
    fontWeight: typography.fontWeightExtraBold,
  },
  minBadge: {
    position: 'absolute',
    right: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceContainer,
  },
  minText: {
    color: colors.textMuted,
    fontSize: 9,
    fontWeight: typography.fontWeightExtraBold,
  },
  bidBtn: {
    minWidth: 94,
    height: 50,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primaryContainer,
  },
  bidBtnDisabled: {
    opacity: 0.55,
  },
  bidBtnText: {
    color: colors.white,
    fontSize: typography.fontSizeMD,
    fontWeight: typography.fontWeightExtraBold,
  },
  termsText: {
    marginTop: spacing.sm,
    textAlign: 'center',
    color: colors.textMuted,
    fontSize: 10,
    fontWeight: typography.fontWeightMedium,
  },
  eligibilityBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: spacing.xxl,
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: 'rgba(15,163,177,0.08)',
  },
  eligibilityText: {
    flex: 1,
    color: colors.textSecondary,
    fontSize: typography.fontSizeXS,
    fontWeight: typography.fontWeightMedium,
  },
  historyHeader: {
    marginTop: spacing.xxl,
    marginHorizontal: spacing.xxl,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  historyTitle: {
    fontSize: typography.fontSizeLG,
    color: colors.textPrimary,
    fontWeight: typography.fontWeightExtraBold,
  },
  liveFeedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  feedDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#246D00',
  },
  liveFeedText: {
    color: '#246D00',
    fontSize: 10,
    fontWeight: typography.fontWeightExtraBold,
    textTransform: 'uppercase',
  },
  emptyHistory: {
    marginHorizontal: spacing.xxl,
    marginTop: spacing.md,
    padding: spacing.xl,
    borderRadius: radii.lg,
    backgroundColor: colors.white,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  emptyHistoryText: {
    marginTop: spacing.sm,
    color: colors.textSecondary,
    fontSize: typography.fontSizeSM,
    textAlign: 'center',
  },
  historyList: {
    marginHorizontal: spacing.xxl,
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  bidRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.white,
    borderLeftWidth: 4,
  },
  bidRowActive: {
    borderLeftColor: '#246D00',
    ...shadows.sm,
  },
  bidRowInactive: {
    borderLeftColor: colors.surfaceContainer,
    opacity: 0.82,
  },
  bidLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flex: 1,
  },
  bidAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.surfaceContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bidAvatarActive: {
    backgroundColor: 'rgba(36,109,0,0.12)',
  },
  bidAvatarText: {
    color: colors.textMuted,
    fontSize: typography.fontSizeXS,
    fontWeight: typography.fontWeightExtraBold,
  },
  bidAvatarTextActive: {
    color: '#246D00',
  },
  bidUser: {
    color: colors.textPrimary,
    fontSize: typography.fontSizeSM,
    fontWeight: typography.fontWeightExtraBold,
  },
  bidTime: {
    marginTop: 2,
    color: colors.textMuted,
    fontSize: 10,
    fontWeight: typography.fontWeightMedium,
  },
  bidAmount: {
    color: colors.textSecondary,
    fontSize: typography.fontSizeSM,
    fontWeight: typography.fontWeightExtraBold,
  },
  bidAmountActive: {
    color: '#246D00',
  },
  leaveBtn: {
    marginHorizontal: spacing.xxl,
    marginTop: spacing.lg,
    height: 42,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: 'rgba(186,26,26,0.25)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  leaveText: {
    color: colors.error,
    fontSize: typography.fontSizeXS,
    fontWeight: typography.fontWeightExtraBold,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  noItemBox: {
    margin: spacing.xxl,
    padding: spacing.xxl,
    borderRadius: radii.lg,
    backgroundColor: colors.white,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  noItemTitle: {
    marginTop: spacing.md,
    color: colors.textPrimary,
    fontSize: typography.fontSizeLG,
    fontWeight: typography.fontWeightExtraBold,
  },
  noItemText: {
    marginTop: spacing.xs,
    color: colors.textSecondary,
    fontSize: typography.fontSizeSM,
    textAlign: 'center',
    lineHeight: 20,
  },
});
