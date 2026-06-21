import { MaterialIcons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import BottomNavBar from '../components/BottomNavBar';
import { getMyAuctionHistory, getMyRegisteredAuctions } from '../services/auctionService';
import { colors, radii, shadows, spacing, typography } from '../theme';

const STATUS_LABELS = {
  EN_VIVO: 'En Vivo',
  PROGRAMADA: 'Programada',
  CERRADA: 'Finalizada',
};

const getStatus = (auction) => {
  const raw = (auction?.estadoOnline || auction?.estado || '').toString().trim().toUpperCase();
  if (raw === 'ABIERTA') return 'EN_VIVO';
  return raw;
};

const isAbandonedAuction = (auction) => auction?.abandonoDefinitivo === true;
const hasLiveStatus = (auction) => getStatus(auction) === 'EN_VIVO';
const isLiveAuction = (auction) => hasLiveStatus(auction) && !isAbandonedAuction(auction);

const formatDate = (value) => {
  if (!value) return '--';
  const [year, month, day] = value.split('-');
  if (!year || !month || !day) return value;
  return `${day}/${month}/${year}`;
};

const formatTime = (value) => {
  if (!value) return '--:--';
  return value.slice(0, 5);
};

const formatCategory = (value) => {
  if (!value) return 'Categoria';
  return value.charAt(0).toUpperCase() + value.slice(1);
};

const formatMoney = (value) => {
  if (value === null || value === undefined) return '$ --';
  const number = Number(value);
  if (Number.isNaN(number)) return `$ ${value}`;
  return `$ ${number.toLocaleString('es-AR')}`;
};

export default function MyAuctionsScreen({ navigation }) {
  const [registeredAuctions, setRegisteredAuctions] = useState([]);
  const [history, setHistory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const loadData = useCallback(async () => {
    try {
      setError(null);
      const [registeredData, historyData] = await Promise.all([
        getMyRegisteredAuctions(),
        getMyAuctionHistory(),
      ]);
      setRegisteredAuctions(Array.isArray(registeredData) ? registeredData : []);
      setHistory(historyData || null);
    } catch (requestError) {
      setError(requestError?.message || 'No se pudieron cargar tus subastas');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const orderedAuctions = useMemo(
    () => [...registeredAuctions].sort((a, b) => Number(hasLiveStatus(b)) - Number(hasLiveStatus(a))),
    [registeredAuctions]
  );

  const liveCount = orderedAuctions.filter(isLiveAuction).length;
  const wonItems = history?.itemsGanados || [];

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const handleJoin = (auction) => {
    if (!hasLiveStatus(auction)) return;
    navigation.navigate('CurrentItem', {
      auctionId: auction.subastaId,
      auction,
      spectator: isAbandonedAuction(auction),
    });
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primaryContainer} />
        </View>
        <BottomNavBar navigation={navigation} activeTab="subastas" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <View style={styles.headerSpacer} />
        <Text style={styles.headerLogo}>bidpi</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primaryContainer}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.titleBlock}>
          <Text style={styles.title}>Mis Subastas</Text>
          <Text style={styles.subtitle}>Tus registros activos e historial reciente</Text>
        </View>

        {error && (
          <View style={styles.errorBox}>
            <MaterialIcons name="error-outline" size={18} color={colors.error} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        <View style={styles.metricsRow}>
          <MetricCard
            label="Participaciones"
            value={history?.cantidadAsistidas ?? 0}
            icon="confirmation-number"
            color={colors.primaryContainer}
          />
          <MetricCard
            label="Victorias"
            value={history?.cantidadGanadas ?? 0}
            icon="emoji-events"
            color="#246D00"
          />
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Subastas Registradas</Text>
          {liveCount > 0 && (
            <View style={styles.livePill}>
              <View style={styles.liveDot} />
              <Text style={styles.livePillText}>{liveCount} en vivo</Text>
            </View>
          )}
        </View>

        {orderedAuctions.length === 0 ? (
          <EmptyState
            icon="event-busy"
            title="No tenes subastas registradas"
            message="Cuando te registres a una subasta, va a aparecer aca."
          />
        ) : (
          <View style={styles.auctionList}>
            {orderedAuctions.map((auction) => (
              <RegisteredAuctionCard
                key={`${auction.subastaId}-${auction.asistenciaId}`}
                auction={auction}
                onJoin={() => handleJoin(auction)}
              />
            ))}
          </View>
        )}

        <View style={[styles.sectionHeader, styles.historyHeader]}>
          <Text style={styles.sectionTitle}>Items Ganados</Text>
        </View>

        {wonItems.length === 0 ? (
          <EmptyState
            icon="history"
            title="Todavia no ganaste items"
            message="Cuando ganes un item en una subasta, va a aparecer aca."
          />
        ) : (
          <View style={styles.historyBox}>
            {wonItems.map((item, index) => (
              <HistoryRow
                key={`${item.subastaId}-${item.itemCatalogoId}-${index}`}
                item={item}
                isLast={index === wonItems.length - 1}
              />
            ))}
          </View>
        )}
      </ScrollView>

      <BottomNavBar navigation={navigation} activeTab="subastas" />
    </SafeAreaView>
  );
}

function MetricCard({ label, value, icon, color }) {
  return (
    <View style={styles.metricCard}>
      <View style={[styles.metricIcon, { backgroundColor: `${color}18` }]}>
        <MaterialIcons name={icon} size={20} color={color} />
      </View>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={[styles.metricValue, { color }]}>{value}</Text>
    </View>
  );
}

function RegisteredAuctionCard({ auction, onJoin }) {
  const status = getStatus(auction);
  const abandoned = isAbandonedAuction(auction);
  const liveStatus = status === 'EN_VIVO';
  const live = liveStatus && !abandoned;
  const statusLabel = abandoned
    ? 'Abandonada'
    : STATUS_LABELS[status] || auction.estadoOnline || auction.estado || 'Registrada';
  const actionLabel = abandoned && liveStatus ? 'Ver como espectador' : live ? 'Unirse' : 'Registrada';

  return (
    <View style={[styles.auctionCard, live && styles.liveAuctionCard]}>
      <View style={styles.auctionCardTop}>
        <View style={styles.auctionIconBox}>
          <MaterialIcons name="gavel" size={26} color={live ? colors.error : colors.primaryContainer} />
          {live && <View style={styles.auctionLiveDot} />}
        </View>

        <View style={styles.auctionInfo}>
          <View style={styles.auctionTitleRow}>
            <Text style={styles.auctionTitle} numberOfLines={1}>
              Subasta #{auction.subastaId}
            </Text>
            <View style={[styles.statusBadge, live && styles.statusBadgeLive]}>
              <Text style={[styles.statusText, live && styles.statusTextLive]}>{statusLabel}</Text>
            </View>
          </View>
          <Text style={styles.auctionLocation} numberOfLines={1}>
            {auction.ubicacion || 'Ubicacion no especificada'}
          </Text>
        </View>
      </View>

      <View style={styles.auctionMetaRow}>
        <Meta label="Fecha" value={formatDate(auction.fecha)} />
        <Meta label="Hora" value={formatTime(auction.hora)} />
        <Meta label="Postor" value={auction.numeroPostor ? `#${auction.numeroPostor}` : '--'} />
      </View>

      <View style={styles.auctionFooter}>
        <View>
          <Text style={styles.footerLabel}>Categoria</Text>
          <Text style={styles.footerValue}>{formatCategory(auction.categoria)}</Text>
        </View>
        <TouchableOpacity
          style={[styles.joinBtn, !liveStatus && styles.joinBtnDisabled]}
          onPress={onJoin}
          disabled={!liveStatus}
          activeOpacity={0.85}
        >
          <Text style={[styles.joinBtnText, !liveStatus && styles.joinBtnTextDisabled]}>
            {actionLabel}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

function Meta({ label, value }) {
  return (
    <View style={styles.metaItem}>
      <Text style={styles.metaLabel}>{label}</Text>
      <Text style={styles.metaValue}>{value}</Text>
    </View>
  );
}

function HistoryRow({ item, isLast }) {
  return (
    <View style={[styles.historyRow, isLast && styles.historyRowLast]}>
      <View style={styles.historyIcon}>
        <MaterialIcons name="emoji-events" size={20} color={colors.primaryContainer} />
      </View>
      <View style={styles.historyInfo}>
        <Text style={styles.historyTitle} numberOfLines={1}>
          {item.nombreItem || `Item #${item.itemCatalogoId}`}
        </Text>
        <Text style={styles.historyResult}>
          Subasta #{item.subastaId} - {formatMoney(item.importe)}
        </Text>
      </View>
      <Text style={styles.historyDate}>{formatDate(item.fecha)}</Text>
    </View>
  );
}

function EmptyState({ icon, title, message }) {
  return (
    <View style={styles.emptyState}>
      <MaterialIcons name={icon} size={34} color={colors.textMuted} />
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyMessage}>{message}</Text>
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
  },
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
  headerIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surfaceContainer,
    alignItems: 'center',
    justifyContent: 'center',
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
  scroll: {
    paddingBottom: spacing.huge,
  },
  titleBlock: {
    paddingHorizontal: spacing.xxl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.lg,
    backgroundColor: colors.white,
  },
  title: {
    fontSize: typography.fontSize2XL,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.textPrimary,
  },
  subtitle: {
    marginTop: 3,
    fontSize: typography.fontSizeSM,
    color: colors.textSecondary,
    fontWeight: typography.fontWeightMedium,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: spacing.xxl,
    marginTop: spacing.lg,
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.errorLight,
    borderWidth: 1,
    borderColor: colors.errorBorder,
  },
  errorText: {
    flex: 1,
    color: colors.error,
    fontSize: typography.fontSizeSM,
    fontWeight: typography.fontWeightMedium,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingHorizontal: spacing.xxl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
  },
  metricCard: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    padding: spacing.lg,
    borderBottomWidth: 2,
    borderBottomColor: 'rgba(15,163,177,0.18)',
    ...shadows.sm,
  },
  metricIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  metricLabel: {
    fontSize: 10,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  metricValue: {
    marginTop: 2,
    fontSize: typography.fontSize2XL,
    fontWeight: typography.fontWeightExtraBold,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xxl,
    marginBottom: spacing.md,
  },
  historyHeader: {
    marginTop: spacing.xxl,
  },
  sectionTitle: {
    fontSize: typography.fontSizeLG,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.textPrimary,
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: radii.full,
    backgroundColor: 'rgba(186,26,26,0.08)',
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.error,
  },
  livePillText: {
    fontSize: 10,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.error,
    textTransform: 'uppercase',
  },
  auctionList: {
    gap: spacing.md,
    paddingHorizontal: spacing.xxl,
  },
  auctionCard: {
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  liveAuctionCard: {
    borderColor: 'rgba(15,163,177,0.35)',
  },
  auctionCardTop: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  auctionIconBox: {
    width: 52,
    height: 52,
    borderRadius: radii.md,
    backgroundColor: colors.inputBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  auctionLiveDot: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.error,
  },
  auctionInfo: {
    flex: 1,
  },
  auctionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  auctionTitle: {
    flex: 1,
    fontSize: typography.fontSizeLG,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.textPrimary,
  },
  statusBadge: {
    borderRadius: radii.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    backgroundColor: colors.inputBg,
  },
  statusBadgeLive: {
    backgroundColor: 'rgba(186,26,26,0.08)',
  },
  statusText: {
    fontSize: 10,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.textMuted,
    textTransform: 'uppercase',
  },
  statusTextLive: {
    color: colors.error,
  },
  auctionLocation: {
    marginTop: spacing.xs,
    fontSize: typography.fontSizeSM,
    color: colors.textSecondary,
  },
  auctionMetaRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  metaItem: {
    flex: 1,
  },
  metaLabel: {
    fontSize: 10,
    color: colors.textMuted,
    fontWeight: typography.fontWeightBold,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  metaValue: {
    fontSize: typography.fontSizeSM,
    color: colors.textPrimary,
    fontWeight: typography.fontWeightSemiBold,
  },
  auctionFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.lg,
  },
  footerLabel: {
    fontSize: 10,
    color: colors.textMuted,
    fontWeight: typography.fontWeightBold,
    textTransform: 'uppercase',
  },
  footerValue: {
    marginTop: 2,
    fontSize: typography.fontSizeSM,
    color: colors.textPrimary,
    fontWeight: typography.fontWeightExtraBold,
  },
  joinBtn: {
    minWidth: 152,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
    backgroundColor: '#246D00',
    paddingHorizontal: spacing.md,
  },
  joinBtnDisabled: {
    backgroundColor: colors.surfaceContainer,
  },
  joinBtnText: {
    color: colors.white,
    fontSize: typography.fontSizeXS,
    fontWeight: typography.fontWeightExtraBold,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  joinBtnTextDisabled: {
    color: colors.textMuted,
  },
  historyBox: {
    marginHorizontal: spacing.xxl,
    borderRadius: radii.lg,
    backgroundColor: colors.white,
    paddingHorizontal: spacing.lg,
    ...shadows.sm,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  historyRowLast: {
    borderBottomWidth: 0,
  },
  historyIcon: {
    width: 42,
    height: 42,
    borderRadius: radii.md,
    backgroundColor: 'rgba(15,163,177,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  historyInfo: {
    flex: 1,
  },
  historyTitle: {
    fontSize: typography.fontSizeSM,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.textPrimary,
  },
  historyResult: {
    marginTop: 2,
    fontSize: 10,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.primaryContainer,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  historyDate: {
    fontSize: typography.fontSizeXS,
    color: colors.textMuted,
    fontWeight: typography.fontWeightMedium,
  },
  emptyState: {
    marginHorizontal: spacing.xxl,
    padding: spacing.xl,
    borderRadius: radii.lg,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  emptyTitle: {
    marginTop: spacing.md,
    fontSize: typography.fontSizeMD,
    color: colors.textPrimary,
    fontWeight: typography.fontWeightExtraBold,
    textAlign: 'center',
  },
  emptyMessage: {
    marginTop: spacing.xs,
    fontSize: typography.fontSizeSM,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
});
