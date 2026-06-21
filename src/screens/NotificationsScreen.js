import { MaterialIcons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useState } from 'react';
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
import BackHeader from '../components/BackHeader';
import { getNotifications, markNotificationAsRead } from '../services/notificationService';
import { colors, spacing, typography } from '../theme';

// ─── Tipo config ──────────────────────────────────────────────────────────────
const TIPO_CONFIG = {
  MULTA: { label: 'Multa', bg: '#FFF1F2', color: '#BE123C', icon: 'warning' },
  PUJA: { label: 'Resultado', bg: '#ECFDF5', color: '#267200', icon: 'emoji-events' },
  SUBASTA: { label: 'Subasta', bg: '#EEF2FF', color: '#5948CE', icon: 'flag' },
};

const getTipoConfig = (tipo) =>
  TIPO_CONFIG[String(tipo ?? '').toUpperCase()] ?? {
    label: tipo ?? 'Sistema',
    bg: '#F0FDFA',
    color: colors.primaryContainer,
    icon: 'notifications',
  };

// ─── Helpers ──────────────────────────────────────────────────────────────────
const formatNotifDate = (fechaHora) => {
  if (!fechaHora) return '—';
  const str = String(fechaHora);
  const [datePart, timePart] = str.split('T');
  const parts = (datePart ?? '').split('-');
  if (parts.length !== 3) return '—';
  const months = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
  const [, m, d] = parts;
  const time = timePart ? timePart.substring(0, 5) : '';
  return `${parseInt(d)} ${months[parseInt(m) - 1]}${time ? ` · ${time}` : ''}`;
};

// ─── Normalización ────────────────────────────────────────────────────────────
// raw: NotificacionResponse del backend
// leida viene como Boolean derivado de leidaEn != null
const normalizeNotification = (raw) => ({
  id:        raw.id,
  tipo:      raw.tipo     ?? 'SISTEMA',
  titulo:    raw.titulo   ?? 'Notificación',
  mensaje:   raw.mensaje  ?? '',
  leida:     raw.leida === true,
  fechaHora: raw.fechaCreacion ? String(raw.fechaCreacion) : null,
});

// ─── Componente principal ─────────────────────────────────────────────────────
export default function NotificationsScreen({ navigation }) {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading]             = useState(true);
  const [refreshing, setRefreshing]       = useState(false);
  const [hasError, setHasError]           = useState(false);

  const load = useCallback(async () => {
    try {
      setHasError(false);
      const data = await getNotifications();
      const list = Array.isArray(data) ? data : (data?.content ?? []);
      setNotifications(list.map(normalizeNotification));
    } catch {
      setHasError(true);
      setNotifications([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Poll silencioso cada 30s — no toca loading ni error, no reemplaza datos válidos si falla
  const pollInBackground = useCallback(async () => {
    try {
      const data = await getNotifications();
      const list = Array.isArray(data) ? data : (data?.content ?? []);
      setNotifications(list.map(normalizeNotification));
    } catch {
      // silently ignore: el usuario ya tiene datos válidos en pantalla
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const interval = setInterval(pollInBackground, 30000);
    return () => clearInterval(interval);
  }, [pollInBackground]);

  const onRefresh = () => { setRefreshing(true); load(); };

  const handlePress = (notification) => {
    if (!notification.leida) {
      // Optimistic: marcar leída visualmente de inmediato
      setNotifications((prev) =>
        prev.map((n) => (n.id === notification.id ? { ...n, leida: true } : n))
      );
      // Persistir en background; revertir si falla
      markNotificationAsRead(notification.id).catch(() => {
        setNotifications((prev) =>
          prev.map((n) => (n.id === notification.id ? { ...n, leida: false } : n))
        );
      });
    }
    // Navegar al detalle con el estado visual actualizado (leida: true)
    navigation.navigate('NotificationDetail', {
      notification: notification.leida ? notification : { ...notification, leida: true },
    });
  };

  const unreadCount = notifications.filter((n) => !n.leida).length;

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <BackHeader onBack={() => navigation.goBack()} />

      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primaryContainer}
          />
        }
      >
        {/* Cabecera */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionEyebrow}>Actividad</Text>
          <Text style={styles.sectionTitle}>Notificaciones</Text>
          {!loading && !hasError && unreadCount > 0 && (
            <View style={styles.unreadRow}>
              <View style={styles.unreadDot} />
              <Text style={styles.unreadText}>
                {unreadCount} {unreadCount === 1 ? 'sin leer' : 'sin leer'}
              </Text>
            </View>
          )}
        </View>

        {/* Lista */}
        <View style={styles.listSection}>
          {loading ? (
            <ActivityIndicator
              size="large"
              color={colors.primaryContainer}
              style={{ marginTop: spacing.huge }}
            />
          ) : hasError ? (
            <View style={styles.emptyState}>
              <View style={styles.emptyIconCircle}>
                <MaterialIcons name="wifi-off" size={28} color={colors.error} />
              </View>
              <Text style={styles.emptyTitle}>No se pudo cargar</Text>
              <Text style={styles.emptySubtitle}>
                Verificá tu conexión y deslizá para reintentar.
              </Text>
            </View>
          ) : notifications.length === 0 ? (
            <View style={styles.emptyState}>
              <View style={styles.emptyIconCircle}>
                <MaterialIcons name="notifications-none" size={28} color={colors.primaryContainer} />
              </View>
              <Text style={styles.emptyTitle}>Sin notificaciones</Text>
              <Text style={styles.emptySubtitle}>No tenés notificaciones por el momento.</Text>
            </View>
          ) : (
            <View style={styles.cardList}>
              {notifications.map((item) => (
                <NotificationCard
                  key={String(item.id)}
                  item={item}
                  onPress={() => handlePress(item)}
                />
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Card ─────────────────────────────────────────────────────────────────────
function NotificationCard({ item, onPress }) {
  const cfg = getTipoConfig(item.tipo);

  return (
    <TouchableOpacity
      style={[cardStyles.card, !item.leida && cardStyles.cardUnread]}
      onPress={onPress}
      activeOpacity={item.leida ? 1 : 0.85}
    >
      {/* Borde izquierdo teal solo para no leídas */}
      {!item.leida && <View style={cardStyles.unreadAccent} />}

      <View style={cardStyles.body}>
        {/* Fila superior: badge de tipo + punto sin leer */}
        <View style={cardStyles.topRow}>
          <View style={[cardStyles.tipoBadge, { backgroundColor: cfg.bg }]}>
            <MaterialIcons name={cfg.icon} size={11} color={cfg.color} style={{ marginRight: 3 }} />
            <Text style={[cardStyles.tipoLabel, { color: cfg.color }]}>{cfg.label}</Text>
          </View>
          {!item.leida && <View style={cardStyles.unreadDot} />}
        </View>

        {/* Título */}
        <Text
          style={[cardStyles.titulo, item.leida && cardStyles.tituloLeido]}
          numberOfLines={1}
        >
          {item.titulo}
        </Text>

        {/* Mensaje */}
        {item.mensaje !== '' && (
          <Text
            style={[cardStyles.mensaje, item.leida && cardStyles.mensajeLeido]}
            numberOfLines={3}
          >
            {item.mensaje}
          </Text>
        )}

        {/* Footer: fecha + estado leída */}
        <View style={cardStyles.footer}>
          <MaterialIcons name="calendar-today" size={11} color={colors.textMuted} />
          <Text style={cardStyles.fechaText}>{formatNotifDate(item.fechaHora)}</Text>
          {item.leida && (
            <>
              <View style={cardStyles.footerDivider} />
              <MaterialIcons name="done-all" size={12} color={colors.textMuted} />
              <Text style={cardStyles.leidaText}>Leída</Text>
            </>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}

// ─── Estilos card ─────────────────────────────────────────────────────────────
const cardStyles = StyleSheet.create({
  card: {
    backgroundColor: colors.inputBg,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
  },
  cardUnread: {
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  unreadAccent: {
    width: 3,
    backgroundColor: colors.primaryContainer,
  },
  body: {
    flex: 1,
    padding: spacing.xl,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  tipoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: 6,
  },
  tipoLabel: {
    fontSize: 10,
    fontWeight: typography.fontWeightExtraBold,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primaryContainer,
  },
  titulo: {
    fontSize: typography.fontSizeMD,
    fontWeight: typography.fontWeightBold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  tituloLeido: {
    color: colors.textSecondary,
    fontWeight: typography.fontWeightSemiBold,
  },
  mensaje: {
    fontSize: typography.fontSizeSM,
    color: colors.textSecondary,
    fontWeight: typography.fontWeightMedium,
    lineHeight: 19,
    marginBottom: spacing.md,
  },
  mensajeLeido: {
    color: colors.textMuted,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: spacing.xs,
  },
  fechaText: {
    fontSize: 11,
    color: colors.textMuted,
    fontWeight: typography.fontWeightMedium,
  },
  footerDivider: {
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: colors.textMuted,
    marginHorizontal: 2,
  },
  leidaText: {
    fontSize: 10,
    color: colors.textMuted,
    fontWeight: typography.fontWeightMedium,
  },
});

// ─── Estilos pantalla ─────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  scroll: { paddingBottom: spacing.huge },

  sectionHeader: {
    paddingHorizontal: spacing.xxl,
    paddingTop: spacing.xxl,
    paddingBottom: spacing.xxl,
  },
  sectionEyebrow: {
    fontSize: 10,
    fontWeight: typography.fontWeightBold,
    color: colors.textMuted,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginBottom: spacing.xs,
  },
  sectionTitle: {
    fontSize: 32,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.textPrimary,
    letterSpacing: -0.5,
    marginBottom: spacing.lg,
  },
  unreadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  unreadDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.primaryContainer,
  },
  unreadText: {
    fontSize: 11,
    fontWeight: typography.fontWeightSemiBold,
    color: colors.primaryContainer,
  },

  listSection: {
    paddingHorizontal: spacing.xxl,
  },
  cardList: {
    gap: spacing.md,
  },

  emptyState: {
    alignItems: 'center',
    paddingVertical: spacing.huge,
  },
  emptyIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(15,163,177,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  emptyTitle: {
    fontSize: typography.fontSizeLG,
    fontWeight: typography.fontWeightBold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  emptySubtitle: {
    fontSize: typography.fontSizeSM,
    color: colors.textMuted,
    fontWeight: typography.fontWeightMedium,
    textAlign: 'center',
  },
});
