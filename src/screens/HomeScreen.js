import { MaterialIcons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AuctionCard from '../components/AuctionCard';
import BottomNavBar from '../components/BottomNavBar';
import { useAuth } from '../context/AuthContext';
import { listAuctions } from '../services/auctionService';
import { getNotifications } from '../services/notificationService';
import { colors, spacing, typography } from '../theme';

const TABS = [
  { label: 'Próximas', value: 'PROGRAMADA' },
  { label: 'En Vivo', value: 'EN_VIVO' },
];

const getOnlineStatus = (auction) => {
  const status = (auction.estadoOnline || auction.estado || '').toString().trim().toUpperCase();
  if (status === 'ABIERTA') return 'EN_VIVO';
  return status;
};

const filterByOnlineStatus = (items, status) =>
  items.filter((auction) => getOnlineStatus(auction) === status);

const MOCK_AUCTIONS = [
  {
    id: 1,
    fecha: '2026-06-10',
    hora: '18:00:00',
    estado: 'abierta',
    estadoOnline: 'EN_VIVO',
    categoria: 'oro',
    moneda: 'ARS',
    ubicacion: 'Salón Central, CABA',
    subastador: { id: 1, nombre: 'Carlos Méndez' },
  },
  {
    id: 2,
    fecha: '2026-06-15',
    hora: '20:00:00',
    estado: 'abierta',
    estadoOnline: 'PROGRAMADA',
    categoria: 'platino',
    moneda: 'USD',
    ubicacion: 'Hotel Alvear, CABA',
    subastador: { id: 2, nombre: 'Ana Rodríguez' },
  },
  {
    id: 3,
    fecha: '2026-06-20',
    hora: '19:00:00',
    estado: 'abierta',
    estadoOnline: 'PROGRAMADA',
    categoria: 'especial',
    moneda: 'ARS',
    ubicacion: 'Palais de Glace, CABA',
    subastador: { id: 4, nombre: 'María García' },
  },
  {
    id: 4,
    fecha: '2026-06-10',
    hora: '21:00:00',
    estado: 'abierta',
    estadoOnline: 'EN_VIVO',
    categoria: 'plata',
    moneda: 'ARS',
    ubicacion: 'Centro de Arte, Córdoba',
    subastador: { id: 3, nombre: 'Luis Martínez' },
  },
];

export default function HomeScreen({ navigation }) {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('PROGRAMADA');
  const [auctions, setAuctions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [offlineMode, setOfflineMode] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchAuctions = useCallback(async (estadoOnline) => {
    try {
      setOfflineMode(false);
      const data = await listAuctions({ size: 100 });
      setAuctions(filterByOnlineStatus(data.content || data, estadoOnline));
    } catch {
      setAuctions(filterByOnlineStatus(MOCK_AUCTIONS, estadoOnline));
      setOfflineMode(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    fetchAuctions(activeTab);
  }, [activeTab, fetchAuctions]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchAuctions(activeTab);
  };

  // Refresca el contador de no leídas cada vez que HomeScreen gana foco
  useFocusEffect(
    useCallback(() => {
      getNotifications()
        .then((data) => {
          const list = Array.isArray(data) ? data : (data?.content ?? []);
          setUnreadCount(list.filter((n) => n.leida === false).length);
        })
        .catch(() => setUnreadCount(0));
    }, [])
  );

  const firstName = user?.nombre?.split(' ')[0] ?? 'Bienvenido';

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.headerIconBtn}
          activeOpacity={0.7}
          onPress={() => navigation.navigate('Notifications')}
        >
          <MaterialIcons name="notifications-none" size={22} color={colors.textMuted} />
          {unreadCount > 0 && (
            <View style={styles.notifBadge}>
              <Text style={styles.notifBadgeText}>
                {unreadCount > 9 ? '9+' : String(unreadCount)}
              </Text>
            </View>
          )}
        </TouchableOpacity>
        <Text style={styles.headerLogo}>bidpi</Text>
        <TouchableOpacity style={styles.headerIconBtn} activeOpacity={0.7}>
          <MaterialIcons name="search" size={22} color={colors.textMuted} />
        </TouchableOpacity>
      </View>

      <View style={styles.greeting}>
        <Text style={styles.greetingTitle}>Hola, {firstName}</Text>
        <Text style={styles.greetingSub}>Explorá las subastas disponibles</Text>
      </View>

      <View style={styles.tabRow}>
        {TABS.map((tab) => {
          const active = activeTab === tab.value;
          return (
            <TouchableOpacity
              key={tab.value}
              style={[styles.tabBtn, active ? styles.tabBtnActive : styles.tabBtnInactive]}
              onPress={() => setActiveTab(tab.value)}
              activeOpacity={0.85}
            >
              {active ? (
                <LinearGradient
                  colors={['#0FA3B1', '#81DC5A']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.tabGradient}
                >
                  <Text style={styles.tabLabelActive}>{tab.label}</Text>
                </LinearGradient>
              ) : (
                <Text style={styles.tabLabelInactive}>{tab.label}</Text>
              )}
            </TouchableOpacity>
          );
        })}
      </View>

      {offlineMode && (
        <View style={styles.offlineBanner}>
          <MaterialIcons name="wifi-off" size={14} color="#92400E" style={styles.offlineIcon} />
          <Text style={styles.offlineText}>Sin conexión - mostrando datos de ejemplo</Text>
        </View>
      )}

      <View style={styles.contentArea}>
        {loading ? (
          <View style={styles.loadingState}>
            <ActivityIndicator size="large" color={colors.primaryContainer} />
          </View>
        ) : auctions.length === 0 ? (
          <View style={styles.empty}>
            <MaterialIcons name="gavel" size={48} color={colors.border} />
            <Text style={styles.emptyText}>No hay subastas en este momento</Text>
          </View>
        ) : (
          <FlatList
            data={auctions}
            keyExtractor={(item) => String(item.id)}
            renderItem={({ item }) => (
              <AuctionCard
                auction={item}
                onPress={() => navigation.navigate('AuctionDetail', { auctionId: item.id, auction: item })}
              />
            )}
            contentContainerStyle={styles.list}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor={colors.primaryContainer}
              />
            }
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>

      <BottomNavBar navigation={navigation} activeTab="home" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xxl,
    backgroundColor: '#fff',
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
  notifBadge: {
    position: 'absolute',
    top: 1,
    right: 1,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.error,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
    borderWidth: 1.5,
    borderColor: '#fff',
  },
  notifBadgeText: {
    color: '#fff',
    fontSize: 9,
    fontWeight: typography.fontWeightExtraBold,
    letterSpacing: 0.2,
    lineHeight: 11,
  },
  headerLogo: {
    fontSize: 22,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.primaryContainer,
    letterSpacing: -0.5,
  },
  greeting: {
    paddingHorizontal: spacing.xxl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.lg,
    backgroundColor: '#fff',
  },
  greetingTitle: {
    fontSize: 24,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.textPrimary,
    letterSpacing: -0.5,
  },
  greetingSub: {
    fontSize: typography.fontSizeSM,
    color: colors.textSecondary,
    fontWeight: typography.fontWeightMedium,
    marginTop: 2,
  },
  tabRow: {
    flexDirection: 'row',
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.lg,
    gap: spacing.md,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tabBtn: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  tabBtnActive: {
    backgroundColor: 'transparent',
    borderColor: 'transparent',
  },
  tabBtnInactive: {
    backgroundColor: colors.inputBg,
    borderColor: colors.border,
  },
  tabGradient: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabelActive: {
    fontSize: typography.fontSizeMD,
    fontWeight: typography.fontWeightExtraBold,
    color: '#fff',
  },
  tabLabelInactive: {
    fontSize: typography.fontSizeMD,
    fontWeight: typography.fontWeightBold,
    color: colors.textSecondary,
  },
  offlineBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFBEB',
    borderBottomWidth: 1,
    borderBottomColor: '#FDE68A',
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.sm,
  },
  offlineIcon: { marginRight: spacing.xs },
  offlineText: {
    fontSize: typography.fontSizeXS,
    color: '#92400E',
  },
  contentArea: {
    flex: 1,
  },
  loadingState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
  },
  emptyText: {
    fontSize: typography.fontSizeMD,
    color: colors.textSecondary,
    fontWeight: typography.fontWeightMedium,
  },
  list: {
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
  },
});
