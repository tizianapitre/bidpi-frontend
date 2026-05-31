export const colors = {
  // Paleta principal Bidpi — design system Figma
  primary: '#006972',
  primaryDark: '#004F56',
  primaryLight: '#8EF2FF',
  primaryContainer: '#0FA3B1',   // teal claro — logo, links, acentos de marca

  // Gradientes
  gradientStart: '#0FA3B1',
  gradientEnd: '#006972',

  // Superficies
  white: '#FFFFFF',
  background: '#F8F9FA',
  surface: '#F8F9FA',
  surfaceContainer: '#EDEEEF',
  border: '#E1E3E4',
  inputBg: '#F3F4F5',

  // Texto
  textPrimary: '#191C1D',
  textSecondary: '#3D494B',
  textMuted: '#6D797B',
  textInverse: '#FFFFFF',

  // Estados
  success: '#0FA3B1',
  error: '#BA1A1A',
  errorLight: '#FFDAD6',
  errorBorder: '#FECACA',

  // Badges de estado subasta
  statusAbierta: '#0FA3B1',
  statusProgramada: '#5948CE',
  statusCerrada: '#6D797B',

  // Categorías
  catComun: '#6D797B',
  catEspecial: '#3B82F6',
  catPlata: '#94A3B8',
  catOro: '#F59E0B',
  catPlatino: '#5948CE',

  overlay: 'rgba(0,0,0,0.4)',
};

export const typography = {
  fontSizeXS: 11,
  fontSizeSM: 13,
  fontSizeMD: 15,
  fontSizeLG: 17,
  fontSizeXL: 20,
  fontSize2XL: 24,
  fontSize3XL: 30,
  fontSize4XL: 36,

  fontWeightNormal: '400',
  fontWeightMedium: '500',
  fontWeightSemiBold: '600',
  fontWeightBold: '700',
  fontWeightExtraBold: '800',

  lineHeightTight: 1.2,
  lineHeightNormal: 1.5,
  lineHeightRelaxed: 1.75,
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 48,
  massive: 64,
};

export const radii = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 20,
  xxl: 28,
  full: 9999,
};

export const shadows = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.10,
    shadowRadius: 8,
    elevation: 4,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 16,
    elevation: 8,
  },
};
