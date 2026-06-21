import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import BackHeader from '../components/BackHeader';
import BottomNavBar from '../components/BottomNavBar';
import { useAuth } from '../context/AuthContext';
import { getCatalogItem } from '../services/auctionService';
import { colors, spacing, typography } from '../theme';
import { API_BASE_URL } from '../config';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const GALLERY_HEIGHT = SCREEN_WIDTH * 1.1;

const MOCK_ITEM = {
  id: 1,
  nombre: 'Escultura Metálica V1',
  precioBase: 1200,
  descripcion:
    'Obra contemporánea de fundición en aluminio con acabado de espejo. Representación fluida del movimiento cinético. Explora la intersección entre la rigidez industrial y la fluidez natural.',
  año: 2024,
  artista: 'Studio Kinetic',
  categoria: 'platino',
  tags: ['Aluminio Pulido', '45cm × 30cm', 'Certificado de Autenticidad'],
  imagenes: [],
};

const CAT_CONFIG = {
  comun:    { bg: '#6D797B', label: 'Común' },
  especial: { bg: '#9083FF', label: 'Especial' },
  plata:    { bg: '#94A3B8', label: 'Plata' },
  oro:      { bg: '#F59E0B', label: 'Oro' },
  platino:  { bg: '#5948CE', label: 'Platino' },
};

const GALLERY_COLORS = [
  ['#0FA3B1', '#81DC5A'],
  ['#5948CE', '#0FA3B1'],
];

const imageUrl = (path) => (
  path?.startsWith('http') ? path : `${API_BASE_URL}${path}`
);

export default function AuctionItemDetailScreen({ navigation, route }) {
  const { auctionId, itemId, item: preloaded } = route.params ?? {};
  const { isAuthenticated } = useAuth();

  const [item, setItem]         = useState(preloaded || null);
  const [loading, setLoading]   = useState(!preloaded);
  const [activeSlide, setActiveSlide] = useState(0);
  const [activeThumb, setActiveThumb] = useState(0);
  const galleryRef = useRef(null);

  useEffect(() => {
    if (preloaded) return;
    if (!auctionId || !itemId) {
      setItem(MOCK_ITEM);
      setLoading(false);
      return;
    }
    getCatalogItem(auctionId, itemId)
      .then(setItem)
      .catch(() => setItem(MOCK_ITEM))
      .finally(() => setLoading(false));
  }, [auctionId, itemId]);

  const handleScroll = (e) => {
    const slide = Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH);
    setActiveSlide(slide);
    setActiveThumb(slide);
  };

  const scrollToSlide = (index) => {
    galleryRef.current?.scrollTo({ x: index * SCREEN_WIDTH, animated: true });
    setActiveSlide(index);
    setActiveThumb(index);
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primaryContainer} />
      </View>
    );
  }

  const cat = item?.categoria ? CAT_CONFIG[item.categoria] ?? CAT_CONFIG.comun : null;
  const slideCount = item?.imagenes?.length > 0 ? item.imagenes.length : GALLERY_COLORS.length;
  const slides = item?.imagenes?.length > 0 ? item.imagenes : GALLERY_COLORS;

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <BackHeader onBack={() => navigation.goBack()} />

      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Galería */}
        <View style={styles.galleryWrapper}>
          <ScrollView
            ref={galleryRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={handleScroll}
            style={styles.gallery}
          >
            {slides.map((slide, i) => (
              <View key={i} style={styles.gallerySlide}>
                {Array.isArray(slide) ? (
                  <>
                    <LinearGradient
                      colors={slide}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={StyleSheet.absoluteFill}
                    />
                    <View style={styles.galleryPlaceholder}>
                      <MaterialIcons name="image" size={64} color="rgba(255,255,255,0.4)" />
                    </View>
                  </>
                ) : (
                  <Image source={{ uri: imageUrl(slide) }} style={styles.galleryImage} resizeMode="cover" />
                )}
              </View>
            ))}
          </ScrollView>

          {/* Overlay badges */}
          <View style={styles.overlayBadges}>
            {cat && (
              <View style={[styles.catOverlayBadge, { backgroundColor: cat.bg }]}>
                <Text style={styles.catOverlayText}>{cat.label.toUpperCase()}</Text>
              </View>
            )}
          </View>

          {/* Pagination dots */}
          <View style={styles.pagination}>
            {Array.from({ length: slideCount }).map((_, i) => (
              <View
                key={i}
                style={[styles.dot, i === activeSlide ? styles.dotActive : styles.dotInactive]}
              />
            ))}
          </View>
        </View>

        {/* Thumbnails */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.thumbRow}
        >
          {slides.map((slide, i) => (
            <TouchableOpacity
              key={i}
              style={[styles.thumb, i === activeThumb && styles.thumbActive]}
              onPress={() => scrollToSlide(i)}
              activeOpacity={0.8}
            >
              {Array.isArray(slide) ? (
                <>
                  <LinearGradient
                    colors={slide}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />
                  <MaterialIcons name="image" size={20} color="rgba(255,255,255,0.5)" />
                </>
              ) : (
                <Image source={{ uri: imageUrl(slide) }} style={styles.thumbImage} resizeMode="cover" />
              )}
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Identidad del lote */}
        <View style={styles.identity}>
          <View style={styles.identityLeft}>
            <Text style={styles.lotNumber}>
              Lote #{item?.id ? String(item.id).padStart(5, '0') : '—'}
            </Text>
            <Text style={styles.itemTitle}>{item?.nombre ?? '—'}</Text>
          </View>
          <View style={styles.identityRight}>
            <Text style={styles.priceLabel}>Precio Base</Text>
            <View style={styles.priceRow}>
              <Text style={styles.priceCurrency}>$</Text>
              <Text style={styles.priceValue}>
                {item?.precioBase?.toLocaleString('es-AR') ?? '—'}
              </Text>
            </View>
          </View>
        </View>

        {/* Bento info grid */}
        <View style={styles.bentoGrid}>
          <View style={styles.bentoCard}>
            <MaterialIcons name="calendar-today" size={22} color={colors.primary} style={styles.bentoIcon} />
            <Text style={styles.bentoLabel}>Año</Text>
            <Text style={styles.bentoValue}>{item?.año ?? item?.anio ?? '—'}</Text>
          </View>
          <View style={styles.bentoCard}>
            <MaterialIcons name="brush" size={22} color={colors.primary} style={styles.bentoIcon} />
            <Text style={styles.bentoLabel}>Artista</Text>
            <Text style={styles.bentoValue} numberOfLines={2}>
              {item?.artista ?? item?.fabricante ?? '—'}
            </Text>
          </View>
          {item?.duenioNombre ? (
            <View style={styles.bentoCard}>
              <MaterialIcons name="person" size={22} color={colors.primary} style={styles.bentoIcon} />
              <Text style={styles.bentoLabel}>Dueño actual</Text>
              <Text style={styles.bentoValue} numberOfLines={2}>{item.duenioNombre}</Text>
            </View>
          ) : null}
        </View>

        {/* Descripción */}
        {item?.descripcion ? (
          <View style={styles.descSection}>
            <Text style={styles.descTitle}>Descripción</Text>
            <Text style={styles.descBody}>{item.descripcion}</Text>
          </View>
        ) : null}

        {/* Tags */}
        {item?.tags?.length > 0 && (
          <View style={styles.tagsRow}>
            {item.tags.map((tag, i) => (
              <View key={i} style={styles.tag}>
                <Text style={styles.tagText}>{tag}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Aviso puja no disponible */}
        <View style={styles.bidNotice}>
          <MaterialIcons name="info-outline" size={18} color={colors.primaryContainer} style={{ marginRight: spacing.sm }} />
          <Text style={styles.bidNoticeText}>
            La sala de pujas estará disponible próximamente.
          </Text>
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

  // Galería
  galleryWrapper: {
    position: 'relative',
    height: GALLERY_HEIGHT,
    backgroundColor: colors.surfaceContainer,
  },
  gallery: {
    height: GALLERY_HEIGHT,
  },
  gallerySlide: {
    width: SCREEN_WIDTH,
    height: GALLERY_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  galleryPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  galleryImage: {
    width: '100%',
    height: '100%',
  },

  // Overlay badges
  overlayBadges: {
    position: 'absolute',
    top: spacing.xl,
    right: spacing.xl,
    gap: spacing.sm,
    alignItems: 'flex-end',
  },
  catOverlayBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: 9999,
  },
  catOverlayText: {
    fontSize: 10,
    fontWeight: typography.fontWeightExtraBold,
    color: '#fff',
    letterSpacing: 1.5,
  },

  // Pagination dots
  pagination: {
    position: 'absolute',
    bottom: spacing.xl,
    alignSelf: 'center',
    flexDirection: 'row',
    gap: 6,
    left: 0,
    right: 0,
    justifyContent: 'center',
  },
  dot: { height: 4, borderRadius: 9999 },
  dotActive: { width: 28, backgroundColor: '#fff' },
  dotInactive: { width: 8, backgroundColor: 'rgba(255,255,255,0.4)' },

  // Thumbnails
  thumbRow: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    gap: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
  },
  thumb: {
    width: 64,
    height: 64,
    borderRadius: 12,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  thumbImage: {
    width: '100%',
    height: '100%',
  },
  thumbActive: {
    borderColor: colors.primary,
  },

  // Identidad
  identity: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: spacing.xxl,
    paddingBottom: spacing.xl,
    paddingTop: spacing.sm,
  },
  identityLeft: { flex: 1, paddingRight: spacing.lg },
  lotNumber: {
    fontSize: 10,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.textMuted,
    letterSpacing: 2,
    textTransform: 'uppercase',
    marginBottom: spacing.sm,
  },
  itemTitle: {
    fontSize: 28,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.textPrimary,
    letterSpacing: -0.5,
    lineHeight: 34,
  },
  identityRight: { alignItems: 'flex-end', paddingTop: spacing.sm },
  priceLabel: {
    fontSize: 10,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.textMuted,
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 3 },
  priceCurrency: {
    fontSize: typography.fontSizeSM,
    fontWeight: typography.fontWeightBold,
    color: colors.primary,
  },
  priceValue: {
    fontSize: 28,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.textPrimary,
  },

  // Bento grid
  bentoGrid: {
    flexDirection: 'row',
    gap: spacing.lg,
    paddingHorizontal: spacing.xxl,
    marginBottom: spacing.xxl,
  },
  bentoCard: {
    flex: 1,
    backgroundColor: colors.inputBg,
    borderRadius: 24,
    padding: spacing.xl,
  },
  bentoIcon: { marginBottom: spacing.md },
  bentoLabel: {
    fontSize: 10,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.textMuted,
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  bentoValue: {
    fontSize: typography.fontSizeMD,
    fontWeight: typography.fontWeightSemiBold,
    color: colors.textPrimary,
  },

  // Descripción
  descSection: {
    paddingHorizontal: spacing.xxl,
    marginBottom: spacing.xxl,
  },
  descTitle: {
    fontSize: 11,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.textPrimary,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginBottom: spacing.md,
  },
  descBody: {
    fontSize: typography.fontSizeSM,
    color: colors.textSecondary,
    lineHeight: 22,
    fontWeight: typography.fontWeightMedium,
  },

  // Tags
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    paddingHorizontal: spacing.xxl,
    marginBottom: spacing.xxl,
  },
  tag: {
    backgroundColor: colors.surfaceContainer,
    borderRadius: 9999,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  tagText: {
    fontSize: 12,
    fontWeight: typography.fontWeightBold,
    color: colors.textSecondary,
  },

  // Aviso puja
  bidNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(15,163,177,0.08)',
    borderRadius: 16,
    marginHorizontal: spacing.xxl,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  bidNoticeText: {
    flex: 1,
    fontSize: typography.fontSizeSM,
    color: colors.primaryContainer,
    fontWeight: typography.fontWeightMedium,
  },
});
