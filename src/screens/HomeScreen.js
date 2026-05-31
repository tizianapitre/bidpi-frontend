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
import AuctionCard from '../components/AuctionCard';
import { useAuth } from '../context/AuthContext';
import { listAuctions } from '../services/auctionService';
import { colors, spacing, typography } from '../theme';

const FILTERS = [
  { label: 'Todas', value: null },
  { label: 'En vivo', value: 'abierta' },
  { label: 'Próximas', value: 'programada' },
  { label: 'Finalizadas', value: 'cerrada' },
];

// Datos mock para desarrollo sin backend
const MOCK_AUCTIONS = [
  { id: 1, fecha: '2026-06-10', hora: '18:00:00', estado: 'abierta', categoria: 'oro', moneda: 'ARS', ubicacion: 'Salón Central, CABA', subastador: { id: 1, nombre: 'Carlos Méndez' } },
  { id: 2, fecha: '2026-06-15', hora: '20:00:00', estado: 'programada', categoria: 'platino', moneda: 'USD', ubicacion: 'Hotel Alvear, CABA', subastador: { id: 2, nombre: 'Ana Rodríguez' } },
  { id: 3, fecha: '2026-05-20', hora: '17:30:00', estado: 'cerrada', categoria: 'plata', moneda: 'ARS', ubicacion: 'Centro de Arte, Córdoba', subastador: { id: 3, nombre: 'Luis Martínez' } },
  { id: 4, fecha: '2026-06-20', hora: '19:00:00', estado: 'programada', categoria: 'especial', moneda: 'ARS', ubicacion: 'Palais de Glace, CABA', subastador: { id: 4, nombre: 'María García' } },
];

export default function HomeScreen({ navigation }) {
  const { user, logout } = useAuth();
  const [auctions, setAuctions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState(null);
  const [error, setError] = useState(null);

  const fetchAuctions = useCallback(async (estado = activeFilter) => {
    try {
      setError(null);
      const data = await listAuctions({ estado });
      setAuctions(data.content || data);
    } catch {
      // Fallback a mock si el backend no está disponible
      const filtered = estado
        ? MOCK_AUCTIONS.filter((a) => a.estado === estado)
        : MOCK_AUCTIONS;
      setAuctions(filtered);
      setError('Sin conexión — mostrando datos de ejemplo');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activeFilter]);

  useEffect(() => {
    setLoading(true);
    fetchAuctions(activeFilter);
  }, [activeFilter]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchAuctions(activeFilter);
  };

  const handleFilterPress = (value) => {
    setActiveFilter(value);
    setLoading(true);
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Hola, {user?.nombre?.split(' ')[0] ?? 'Bienvenido'}</Text>
          <Text style={styles.headerSub}>Explorá las subastas disponibles</Text>
        </View>
        <TouchableOpacity style={styles.avatarBtn} onPress={logout}>
          <Text style={styles.avatarText}>{user?.nombre?.[0] ?? 'U'}</Text>
        </TouchableOpacity>
      </View>

      {/* Filtros */}
      <View style={styles.filters}>
        {FILTERS.map((f) => (
          <TouchableOpacity
            key={String(f.value)}
            style={[styles.filterChip, activeFilter === f.value && styles.filterChipActive]}
            onPress={() => handleFilterPress(f.value)}
          >
            <Text style={[styles.filterText, activeFilter === f.value && styles.filterTextActive]}>
              {f.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Banner de error/mock */}
      {error && (
        <View style={styles.errorBanner}>
          <Text style={styles.errorBannerText}>{error}</Text>
        </View>
      )}

      {/* Lista */}
      {loading ? (
        <ActivityIndicator style={styles.loader} size="large" color={colors.primary} />
      ) : auctions.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>No hay subastas para mostrar</Text>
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
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
          }
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.md,
    backgroundColor: colors.white,
  },
  greeting: {
    fontSize: typography.fontSizeLG,
    fontWeight: typography.fontWeightBold,
    color: colors.textPrimary,
  },
  headerSub: {
    fontSize: typography.fontSizeXS,
    color: colors.textSecondary,
    marginTop: 2,
  },
  avatarBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: colors.primary,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: {
    color: colors.white,
    fontWeight: typography.fontWeightBold,
    fontSize: typography.fontSizeMD,
  },
  filters: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.white,
    gap: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  filterChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  filterChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterText: {
    fontSize: typography.fontSizeXS,
    fontWeight: typography.fontWeightMedium,
    color: colors.textSecondary,
  },
  filterTextActive: { color: colors.white },
  errorBanner: {
    backgroundColor: '#FFFBEB',
    borderBottomWidth: 1,
    borderBottomColor: '#FDE68A',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  errorBannerText: {
    fontSize: typography.fontSizeXS,
    color: '#92400E',
  },
  loader: { marginTop: spacing.huge },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyText: { fontSize: typography.fontSizeMD, color: colors.textSecondary },
  list: { paddingTop: spacing.md, paddingBottom: spacing.huge },
});
