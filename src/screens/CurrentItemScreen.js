import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Linking,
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
import BottomNavBar from '../components/BottomNavBar';
import AppConfirmDialog from '../components/AppConfirmDialog';
import {
  abandonLiveAuction,
  checkCurrentItemEligibility,
  connectToLiveAuction,
  getAuction,
  getBidHistory,
  getCurrentItem,
  getLatestAuctionResult,
  getMyAuctionHistory,
  placeBid,
} from '../services/auctionService';
import { API_BASE_URL } from '../config';
import { colors, radii, shadows, spacing, typography } from '../theme';

const POLL_INTERVAL_MS = 3000;
const LIVE_STREAM_URL = 'https://www.youtube.com/watch?v=_3Rk2IhXk9c';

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
  const [abandonNotice, setAbandonNotice] = useState(false);
  const [error, setError] = useState(null);
  const [bidAmount, setBidAmount] = useState('');
  const [imageIndex, setImageIndex] = useState(0);
  const [outcomeNotice, setOutcomeNotice] = useState(null);
  const [bidNotice, setBidNotice] = useState(null);
  const mountedRef = useRef(true);
  const lastResultEventRef = useRef(null);
  const auctionFinishedRef = useRef(false);
  const allowLeaveRef = useRef(false);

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

  const resultNotice = useCallback((result, auctionFinished = false) => ({
    title: result.ganador ? '¡Ganaste este producto!' : 'El producto ya tiene ganador',
    message: result.ganador
      ? `Tu oferta ganadora por ${formatMoney(result.importeGanador)} quedó confirmada.${auctionFinished ? ' La subasta también finalizó.' : ' Ya comenzó el siguiente producto.'}`
      : `Esta vez no ganaste ${result.nombreItem || 'el producto'}.${auctionFinished ? ' La subasta finalizó.' : ' Ya comenzó el siguiente producto.'}`,
    iconName: result.ganador ? 'emoji-events' : 'gavel',
    tone: result.ganador ? 'success' : 'primary',
    confirmLabel: auctionFinished ? 'Ver resumen' : 'Ver siguiente',
    auctionFinished,
  }), []);

  const finalSummaryNotice = useCallback((history) => {
    const wonItems = (history?.itemsGanados || [])
      .filter((wonItem) => Number(wonItem.subastaId) === Number(auctionId));

    if (wonItems.length === 0) {
      return {
        title: 'La subasta finalizó',
        message: 'Esta vez no ganaste ningún producto. Podés revisar el resultado desde Mis subastas.',
        iconName: 'flag',
        tone: 'primary',
        confirmLabel: 'Ver Mis subastas',
        auctionFinished: true,
      };
    }

    const products = wonItems
      .map((wonItem) => `• ${wonItem.nombreItem || `Item #${wonItem.itemCatalogoId}`} — ${formatMoney(wonItem.importe)}`)
      .join('\n');
    const countLabel = wonItems.length === 1 ? '1 producto' : `${wonItems.length} productos`;

    return {
      title: `¡Ganaste ${countLabel}!`,
      message: `Estos son tus productos ganados en la subasta:\n\n${products}`,
      iconName: 'emoji-events',
      tone: 'success',
      confirmLabel: 'Ver Mis subastas',
      auctionFinished: true,
    };
  }, [auctionId]);

  const latestUnseenResult = useCallback(async () => {
    if (spectator) return null;
    try {
      const result = await getLatestAuctionResult(auctionId);
      if (!result?.eventId || result.eventId === lastResultEventRef.current) return null;
      lastResultEventRef.current = result.eventId;
      return result;
    } catch (requestError) {
      if (requestError?.status === 404) return null;
      throw requestError;
    }
  }, [auctionId, spectator]);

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
      const latestResult = await latestUnseenResult();
      if (latestResult && mountedRef.current) {
        setOutcomeNotice(resultNotice(latestResult));
      }
      setError(null);
    } catch (requestError) {
      if (!mountedRef.current) return;
      if (requestError?.status === 404) {
        setItem(null);
        setHistory([]);
        setEligibility(null);
        setError(null);
        try {
          const [latestResult, auctionState, auctionHistory] = await Promise.all([
            latestUnseenResult(),
            getAuction(auctionId),
            spectator ? Promise.resolve(null) : getMyAuctionHistory(),
          ]);
          if (!mountedRef.current) return;
          const finished = auctionState?.estadoOnline === 'CERRADA';
          const summaryNotice = finished ? finalSummaryNotice(auctionHistory) : null;
          if (latestResult && finished) {
            setOutcomeNotice({
              ...resultNotice(latestResult, true),
              auctionFinished: false,
              confirmLabel: 'Ver resumen final',
              nextNotice: summaryNotice,
            });
          } else if (latestResult) {
            setOutcomeNotice(resultNotice(latestResult));
          } else if (finished && !auctionFinishedRef.current) {
            auctionFinishedRef.current = true;
            setOutcomeNotice(summaryNotice);
          }
        } catch {
          // Se mantiene la pantalla esperando el siguiente item.
        }
        return;
      }
      setError(requestError?.message || 'No se pudo cargar el item actual');
    } finally {
      if (!mountedRef.current) return;
      setLoading(false);
      setRefreshing(false);
    }
  }, [auctionId, finalSummaryNotice, latestUnseenResult, resultNotice, spectator]);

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
    };
  }, [auctionId, loadLiveState, spectator]);

  useEffect(() => {
    if (!bidNotice) return undefined;
    const timeoutId = setTimeout(() => setBidNotice(null), 7000);
    return () => clearTimeout(timeoutId);
  }, [bidNotice]);

  const refresh = () => {
    setRefreshing(true);
    loadLiveState();
  };

  const submitBid = async () => {
    const normalized = bidAmount.replace(',', '.').trim();
    const amount = Number(normalized);

    if (!normalized || Number.isNaN(amount) || amount <= 0) {
      setBidNotice({
        kind: 'invalid',
        title: 'Importe inválido',
        message: 'Ingresá un importe numérico mayor que cero.',
      });
      return;
    }

    if (item?.pujaMinima !== null && item?.pujaMinima !== undefined && amount < Number(item.pujaMinima)) {
      setBidNotice({
        kind: 'minimum',
        title: 'La puja es demasiado baja',
        message: `Para superar la oferta actual, ingresá al menos ${formatMoney(item.pujaMinima)}.`,
        suggestedAmount: item.pujaMinima,
      });
      return;
    }

    if (item?.pujaMaxima !== null && item?.pujaMaxima !== undefined && amount > Number(item.pujaMaxima)) {
      setBidNotice({
        kind: 'maximum',
        title: 'La puja supera el máximo',
        message: `Para tu categoría, podés ofertar hasta ${formatMoney(item.pujaMaxima)}.`,
        suggestedAmount: item.pujaMaxima,
      });
      return;
    }

    try {
      setSubmitting(true);
      await placeBid(auctionId, { importe: amount });
      setBidAmount('');
      await loadLiveState();
    } catch (requestError) {
      setBidNotice({
        kind: 'error',
        title: 'No se pudo registrar la puja',
        message: requestError?.message || 'Intentá nuevamente en unos segundos.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const abandonAuction = async () => {
    try {
      setLeaving(true);
      await abandonLiveAuction(auctionId);
      allowLeaveRef.current = true;
      setAbandonNotice(false);
      navigation.goBack();
    } catch (requestError) {
      Alert.alert('No se pudo abandonar', requestError?.message || 'Intenta nuevamente.');
    } finally {
      setLeaving(false);
    }
  };

  const confirmAbandon = () => {
    setAbandonNotice(true);
  };

  const onImageScroll = (event) => {
    const nextIndex = Math.round(event.nativeEvent.contentOffset.x / imageWidth);
    setImageIndex(nextIndex);
  };

  const openLiveStream = async () => {
    try {
      await Linking.openURL(LIVE_STREAM_URL);
    } catch {
      Alert.alert('No se pudo abrir la transmisión', 'Intentá nuevamente en unos segundos.');
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
        <BidpiHeader />
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primaryContainer} />
          <Text style={styles.loadingText}>Conectando a la subasta...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <BidpiHeader />

      <TouchableOpacity
        style={styles.liveStreamButton}
        onPress={openLiveStream}
        activeOpacity={0.88}
        accessibilityRole="link"
      >
        <LinearGradient
          colors={['#0FA3B1', '#81DC5A']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.liveStreamGradient}
        >
          <MaterialIcons name="play-circle-filled" size={23} color={colors.white} />
          <Text style={styles.liveStreamButtonText}>Ver subasta en vivo</Text>
          <MaterialIcons name="open-in-new" size={18} color={colors.white} />
        </LinearGradient>
      </TouchableOpacity>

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
                <>
                  {bidNotice && (
                    <BidNoticeCard
                      notice={bidNotice}
                      onDismiss={() => setBidNotice(null)}
                      onUseAmount={(value) => {
                        setBidAmount(String(value));
                        setBidNotice(null);
                      }}
                    />
                  )}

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
                        Máximo permitido: {formatMoney(item.pujaMaxima)}
                      </Text>
                    ) : (
                      <Text style={styles.termsText}>Subasta sin máximo de puja para esta categoría.</Text>
                    )}
                  </View>
                </>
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
              <ActivityIndicator size="large" color={colors.primaryContainer} />
              <Text style={styles.noItemTitle}>Preparando el siguiente producto</Text>
              <Text style={styles.noItemText}>La subasta continuará automáticamente en unos segundos.</Text>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      <BottomNavBar navigation={navigation} activeTab="subastas" />

      <AppConfirmDialog
        visible={!!outcomeNotice}
        title={outcomeNotice?.title}
        message={outcomeNotice?.message}
        iconName={outcomeNotice?.iconName}
        tone={outcomeNotice?.tone}
        confirmLabel={outcomeNotice?.confirmLabel}
        showCancel={false}
        onCancel={() => setOutcomeNotice(null)}
        onConfirm={() => {
          const nextNotice = outcomeNotice?.nextNotice;
          const finished = outcomeNotice?.auctionFinished;
          setOutcomeNotice(nextNotice || null);
          if (nextNotice) return;
          if (finished) {
            allowLeaveRef.current = true;
            navigation.replace('MyAuctions');
          }
        }}
      />

      <AppConfirmDialog
        visible={abandonNotice}
        title="¿Estás seguro de que quieres salir?"
        message="No podrás volver a participar en esta subasta. Si ingresas nuevamente, entrarás como espectador."
        iconName="logout"
        tone="danger"
        cancelLabel="No"
        confirmLabel="Sí, salir"
        loading={leaving}
        stackActions
        onCancel={() => {
          setAbandonNotice(false);
        }}
        onConfirm={abandonAuction}
      />

    </SafeAreaView>
  );
}

const BID_NOTICE_CONFIG = {
  minimum: { label: 'Puja mínima', bg: '#ECFDF5', color: '#267200', icon: 'trending-up' },
  maximum: { label: 'Límite de puja', bg: '#EEF2FF', color: '#5948CE', icon: 'vertical-align-bottom' },
  invalid: { label: 'Revisar importe', bg: '#FFF7ED', color: '#B45309', icon: 'edit-off' },
  error: { label: 'No enviada', bg: '#FFF1F2', color: '#BE123C', icon: 'error-outline' },
};

function BidNoticeCard({ notice, onDismiss, onUseAmount }) {
  const config = BID_NOTICE_CONFIG[notice.kind] ?? BID_NOTICE_CONFIG.invalid;

  return (
    <View style={[styles.bidNoticeCard, { borderLeftColor: config.color }]}>
      <View style={styles.bidNoticeBody}>
        <View style={styles.bidNoticeTopRow}>
          <View style={[styles.bidNoticeBadge, { backgroundColor: config.bg }]}>
            <MaterialIcons name={config.icon} size={12} color={config.color} />
            <Text style={[styles.bidNoticeBadgeText, { color: config.color }]}>{config.label}</Text>
          </View>
          <TouchableOpacity
            style={styles.bidNoticeClose}
            onPress={onDismiss}
            accessibilityLabel="Cerrar aviso"
          >
            <MaterialIcons name="close" size={18} color={colors.textMuted} />
          </TouchableOpacity>
        </View>

        <Text style={styles.bidNoticeTitle}>{notice.title}</Text>
        <Text style={styles.bidNoticeMessage}>{notice.message}</Text>

        {notice.suggestedAmount !== undefined && notice.suggestedAmount !== null && (
          <TouchableOpacity
            style={[styles.bidNoticeAction, { backgroundColor: config.bg }]}
            onPress={() => onUseAmount(notice.suggestedAmount)}
            activeOpacity={0.8}
          >
            <Text style={[styles.bidNoticeActionText, { color: config.color }]}>
              Usar {formatMoney(notice.suggestedAmount)}
            </Text>
            <MaterialIcons name="arrow-forward" size={15} color={config.color} />
          </TouchableOpacity>
        )}
      </View>
    </View>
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

function BidpiHeader() {
  return (
    <View style={styles.header}>
      <View style={styles.headerSpacer} />
      <Text style={styles.headerLogo}>bidpi</Text>
      <View style={styles.headerSpacer} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: { flex: 1 },
  header: {
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xxl,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerSpacer: {
    width: 40,
    height: 40,
  },
  headerLogo: {
    fontSize: 22,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.primaryContainer,
  },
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
  liveStreamButton: {
    marginHorizontal: spacing.xxl,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
    minHeight: 52,
    borderRadius: radii.md,
    overflow: 'hidden',
    ...shadows.sm,
  },
  liveStreamGradient: {
    minHeight: 52,
    paddingHorizontal: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  liveStreamButtonText: {
    color: colors.white,
    fontSize: typography.fontSizeMD,
    fontWeight: typography.fontWeightExtraBold,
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
  bidNoticeCard: {
    marginHorizontal: spacing.xxl,
    marginBottom: spacing.md,
    borderRadius: 16,
    borderWidth: 1,
    borderLeftWidth: 4,
    borderColor: colors.border,
    backgroundColor: colors.white,
    overflow: 'hidden',
    ...shadows.sm,
  },
  bidNoticeBody: {
    padding: spacing.lg,
  },
  bidNoticeTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  bidNoticeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.sm,
  },
  bidNoticeBadgeText: {
    fontSize: 10,
    fontWeight: typography.fontWeightExtraBold,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  bidNoticeClose: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bidNoticeTitle: {
    color: colors.textPrimary,
    fontSize: typography.fontSizeMD,
    fontWeight: typography.fontWeightBold,
    marginBottom: spacing.xs,
  },
  bidNoticeMessage: {
    color: colors.textSecondary,
    fontSize: typography.fontSizeSM,
    fontWeight: typography.fontWeightMedium,
    lineHeight: 19,
  },
  bidNoticeAction: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
  },
  bidNoticeActionText: {
    fontSize: typography.fontSizeXS,
    fontWeight: typography.fontWeightExtraBold,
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
