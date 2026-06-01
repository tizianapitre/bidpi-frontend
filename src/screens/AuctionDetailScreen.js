import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import BottomNavBar from '../components/BottomNavBar';
import { useAuth } from '../context/AuthContext';
import { getAuction, getCatalog } from '../services/auctionService';
import { colors, spacing, typography } from '../theme';

const CAT_CONFIG = {
  comun:    { bg: '#6D797B', text: '#fff',    label: 'Común' },
  especial: { bg: '#9083FF', text: '#260094', label: 'Especial' },
  plata:    { bg: '#94A3B8', text: '#fff',    label: 'Plata' },
  oro:      { bg: '#F59E0B', text: '#fff',    label: 'Oro' },
  platino:  { bg: '#5948CE', text: '#fff',    label: 'Platino' },
};

const STATUS_LABELS = {
  abierta:   'En Vivo',
  programada: 'Próxima',
  cerrada:   'Finalizada',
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

  const handleRegister = () => {
    if (!isAuthenticated) {
      Alert.alert(
        'Cuenta requerida',
        'Tu cuenta debe estar aprobada para registrarte en subastas.',
        [{ text: 'Entendido' }]
      );
      return;
    }
    Alert.alert('Próximamente', 'El registro en subastas estará disponible en la próxima versión.');
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primaryContainer} />
      </View>
    );
  }

  const cat = auction?.categoria ? CAT_CONFIG[auction.categoria] ?? CAT_CONFIG.comun : null;
  const statusLabel = auction ? STATUS_LABELS[auction.estado] ?? auction.estado : null;
  const isLive = auction?.estado === 'abierta';

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      {/* Top bar */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.topBtn} onPress={() => navigation.goBack()} activeOpacity={0.7}>
          <MaterialIcons name="arrow-back" size={22} color={colors.primaryContainer} />
        </TouchableOpacity>
        <Text style={styles.topTitle}>Detalles de la Subasta</Text>
        <TouchableOpacity style={styles.topBtn} activeOpacity={0.7}>
          <MaterialIcons name="share" size={22} color={colors.primaryContainer} />
        </TouchableOpacity>
      </View>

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
          onPress={handleRegister}
          activeOpacity={0.88}
          style={styles.registerWrapper}
        >
          <LinearGradient
            colors={['#0FA3B1', '#81DC5A']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.registerBtn}
          >
            <MaterialIcons name="gavel" size={20} color="#fff" style={{ marginRight: spacing.sm }} />
            <Text style={styles.registerBtnText}>Registrarse en la Subasta</Text>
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

      {/* Bottom nav */}
      <BottomNavBar navigation={navigation} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
  scroll: { paddingBottom: spacing.huge },

  // Top bar
  topBar: {
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    backgroundColor: 'rgba(248,249,250,0.95)',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  topBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surfaceContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: {
    fontSize: typography.fontSizeMD,
    fontWeight: typography.fontWeightSemiBold,
    color: colors.textPrimary,
  },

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
});
