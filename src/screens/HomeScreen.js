import { MaterialIcons } from '@expo/vector-icons';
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
import { useAuth } from '../context/AuthContext';
import { listAuctions } from '../services/auctionService';
import { colors, spacing, typography } from '../theme';

const TABS = [
  { label: 'Próximas', value: 'programada' },
  { label: 'En Vivo', value: 'abierta' },
];

const MOCK_AUCTIONS = [
  {
    id: 1,
    fecha: '2026-06-10',
    hora: '18:00:00',
    estado: 'abierta',
    categoria: 'oro',
    moneda: 'ARS',
    ubicacion: 'Salón Central, CABA',
    subastador: { id: 1, nombre: 'Carlos Méndez' },
  },
  {
    id: 2,
    fecha: '2026-06-15',
    hora: '20:00:00',
    estado: 'programada',
    categoria: 'platino',
    moneda: 'USD',
    ubicacion: 'Hotel Alvear, CABA',
    subastador: { id: 2, nombre: 'Ana Rodríguez' },
  },
  {
    id: 3,
    fecha: '2026-06-20',
    hora: '19:00:00',
    estado: 'programada',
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
    categoria: 'plata',
    moneda: 'ARS',
    ubicacion: 'Centro de Arte, Córdoba',
    subastador: { id: 3, nombre: 'Luis Martínez' },
  },
];

export default function HomeScreen({ navigation }) {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('programada');
  const [auctions, setAuctions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [offlineMode, setOfflineMode] = useState(false);

  const fetchAuctions = useCallback(async (estado) => {
    try {
      setOfflineMode(false);
      const data = await listAuctions({ estado });
      setAuctions(data.content || data);
    } catch {
      setAuctions(MOCK_AUCTIONS.filter((a) => a.estado === estado));
      setOfflineMode(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    fetchAuctions(activeTab);
  }, [activeTab]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchAuctions(activeTab);
  };

  const firstName = user?.nombre?.split(' ')[0] ?? 'Bienvenido';

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerIconBtn} activeOpacity={0.7}>
          <MaterialIcons name="notifications-none" size={22} color={colors.textMuted} />
        </TouchableOpacity>
        <Text style={styles.headerLogo}>bidpi</Text>
        <TouchableOpacity style={styles.headerIconBtn} activeOpacity={0.7}>
          <MaterialIcons name="search" size={22} color={colors.textMuted} />
        </TouchableOpacity>
      </View>

      {/* Saludo */}
      <View style={styles.greeting}>
        <Text style={styles.greetingTitle}>Hola, {firstName}</Text>
        <Text style={styles.greetingSub}>Explorá las subastas disponibles</Text>
      </View>

      {/* Tabs Próximas / En Vivo */}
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

      {/* Banner offline */}
      {offlineMode && (
        <View style={styles.offlineBanner}>
          <MaterialIcons name="wifi-off" size={14} color="#92400E" style={styles.offlineIcon} />
          <Text style={styles.offlineText}>Sin conexión — mostrando datos de ejemplo</Text>
        </View>
      )}

      {/* Lista */}
      {loading ? (
        <ActivityIndicator style={styles.loader} size="large" color={colors.primaryContainer} />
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

      {/* Barra de navegación inferior */}
      <View style={styles.bottomNav}>
        <TouchableOpacity style={styles.navItem} activeOpacity={0.7}>
          <MaterialIcons name="gavel" size={24} color={colors.textMuted} />
          <Text style={styles.navLabel}>Subastas</Text>
        </TouchableOpacity>

        <View style={styles.navItemCenter}>
          <LinearGradient
            colors={['#0FA3B1', '#81DC5A']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.navHomeCircle}
          >
            <MaterialIcons name="home" size={28} color="#fff" />
          </LinearGradient>
        </View>

        <TouchableOpacity style={styles.navItem} activeOpacity={0.7}>
          <MaterialIcons name="person-outline" size={24} color={colors.textMuted} />
          <Text style={styles.navLabel}>Perfil</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },

  // Header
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
  headerLogo: {
    fontSize: 22,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.primaryContainer,
    letterSpacing: -0.5,
  },

  // Saludo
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

  // Tabs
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
  },
  tabBtnActive: {},
  tabBtnInactive: {
    backgroundColor: colors.inputBg,
    borderWidth: 1.5,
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

  // Offline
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

  // Loader / empty
  loader: { marginTop: spacing.huge },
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

  // Lista
  list: {
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
  },

  // Bottom nav
  bottomNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingVertical: spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 8,
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  navLabel: {
    fontSize: 10,
    fontWeight: typography.fontWeightSemiBold,
    color: colors.textMuted,
    letterSpacing: 0.3,
  },
  navItemCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navHomeCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0FA3B1',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
});
