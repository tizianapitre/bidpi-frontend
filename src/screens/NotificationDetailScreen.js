import { MaterialIcons } from '@expo/vector-icons';
import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import BackHeader from '../components/BackHeader';
import { colors, spacing, typography } from '../theme';

// ─── Config de tipo (misma que en NotificationsScreen) ────────────────────────
const TIPO_CONFIG = {
  MULTA: { label: 'Multa', bg: '#FFF1F2', color: '#BE123C', icon: 'warning' },
};

const getTipoConfig = (tipo) =>
  TIPO_CONFIG[String(tipo ?? '').toUpperCase()] ?? {
    label: tipo ?? 'Sistema',
    bg: '#F0FDFA',
    color: colors.primaryContainer,
    icon: 'notifications',
  };

// ─── Helper fecha (más detallada que en la lista) ─────────────────────────────
const formatDetailDate = (fechaHora) => {
  if (!fechaHora) return 'No disponible';
  const str = String(fechaHora);
  const [datePart, timePart] = str.split('T');
  const parts = (datePart ?? '').split('-');
  if (parts.length !== 3) return 'No disponible';
  const months = [
    'Enero','Febrero','Marzo','Abril','Mayo','Junio',
    'Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre',
  ];
  const [y, m, d] = parts;
  const time = timePart ? timePart.substring(0, 5) : '';
  return `${parseInt(d)} de ${months[parseInt(m) - 1]} de ${y}${time ? ` · ${time}` : ''}`;
};

// ─── Componente ───────────────────────────────────────────────────────────────
export default function NotificationDetailScreen({ navigation, route }) {
  const notification = route.params?.notification;

  // Si llegas sin datos (caso borde), volvé atrás
  if (!notification) {
    return (
      <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
        <BackHeader onBack={() => navigation.goBack()} />
        <View style={styles.fallback}>
          <MaterialIcons name="error-outline" size={40} color={colors.textMuted} />
          <Text style={styles.fallbackText}>Notificación no disponible.</Text>
        </View>
      </SafeAreaView>
    );
  }

  const cfg    = getTipoConfig(notification.tipo);
  const isLeida = notification.leida === true;

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <BackHeader onBack={() => navigation.goBack()} />

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Fila: badge de tipo + badge de estado leída */}
        <View style={styles.metaRow}>
          <View style={[styles.tipoBadge, { backgroundColor: cfg.bg }]}>
            <MaterialIcons name={cfg.icon} size={12} color={cfg.color} style={{ marginRight: 4 }} />
            <Text style={[styles.tipoLabel, { color: cfg.color }]}>{cfg.label}</Text>
          </View>

          {isLeida ? (
            <View style={styles.leidaBadge}>
              <MaterialIcons name="done-all" size={12} color="#166534" style={{ marginRight: 3 }} />
              <Text style={styles.leidaBadgeText}>Leída</Text>
            </View>
          ) : (
            <View style={styles.noLeidaBadge}>
              <View style={styles.noLeidaDot} />
              <Text style={styles.noLeidaBadgeText}>Sin leer</Text>
            </View>
          )}
        </View>

        {/* Título principal */}
        <Text style={styles.titulo}>{notification.titulo ?? 'Notificación'}</Text>

        {/* Fecha */}
        <View style={styles.fechaRow}>
          <MaterialIcons name="schedule" size={14} color={colors.textMuted} style={{ marginRight: 5 }} />
          <Text style={styles.fechaText}>{formatDetailDate(notification.fechaHora)}</Text>
        </View>

        {/* Separador */}
        <View style={styles.divider} />

        {/* Mensaje completo */}
        {notification.mensaje ? (
          <Text style={styles.mensaje}>{notification.mensaje}</Text>
        ) : (
          <Text style={styles.mensajeVacio}>Esta notificación no tiene contenido adicional.</Text>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },

  scroll: {
    paddingHorizontal: spacing.xxl,
    paddingTop: spacing.xxxl,
    paddingBottom: spacing.huge,
  },

  // Fallback
  fallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
  },
  fallbackText: {
    fontSize: typography.fontSizeMD,
    color: colors.textMuted,
    fontWeight: typography.fontWeightMedium,
  },

  // Meta row
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xxl,
  },
  tipoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: 8,
  },
  tipoLabel: {
    fontSize: 11,
    fontWeight: typography.fontWeightExtraBold,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  leidaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DCFCE7',
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: 8,
  },
  leidaBadgeText: {
    fontSize: 11,
    fontWeight: typography.fontWeightExtraBold,
    color: '#166534',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  noLeidaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(15,163,177,0.1)',
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: 8,
  },
  noLeidaDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.primaryContainer,
  },
  noLeidaBadgeText: {
    fontSize: 11,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.primaryContainer,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },

  // Título
  titulo: {
    fontSize: 26,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.textPrimary,
    letterSpacing: -0.5,
    lineHeight: 34,
    marginBottom: spacing.lg,
  },

  // Fecha
  fechaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xxl,
  },
  fechaText: {
    fontSize: typography.fontSizeSM,
    color: colors.textMuted,
    fontWeight: typography.fontWeightMedium,
  },

  // Divider
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginBottom: spacing.xxl,
  },

  // Mensaje
  mensaje: {
    fontSize: typography.fontSizeMD,
    color: colors.textSecondary,
    fontWeight: typography.fontWeightMedium,
    lineHeight: 24,
  },
  mensajeVacio: {
    fontSize: typography.fontSizeSM,
    color: colors.textMuted,
    fontWeight: typography.fontWeightMedium,
    fontStyle: 'italic',
  },
});
