export type ActiveTab = 'wifi' | 'studio' | 'brand' | 'export';

export type SecurityProtocol = 'WPA3' | 'WPA' | 'NOPASS' | 'ENT';

export type CardFormat = '4x6' | '5x7' | '3.5x2' | 'full';

export type PaperSize = 'letter' | 'a4';

export type ArrangementType = 'counter-2up' | 'tent-1up' | 'wallet-8up' | 'wall-1up';

export type ThemePresetId = 'linen-sage' | 'warm-bistro' | 'minimal-cafe' | 'modern-coworking';

export type HeadlineFontChoice = 'fraunces' | 'jakarta' | 'mono';

export type SecondaryLanguageCode = 'es' | 'fr' | 'de' | 'ja' | 'ar';

export type ExportFormat = 'pdf' | 'png' | 'svg';

export interface NetworkProfile {
  id: string;
  profileName: string;
  salonLabel: string;
  tableLabel: string;
  ssid: string;
  password: string;
  security: SecurityProtocol;
  hidden: boolean;
  hidePasswordOnCard: boolean;
  updatedAt: string;
  lastPrintedAt: string;
}

export interface BrandSettings {
  venueName: string;
  venueSubtitle: string;
  logoUrl: string;
  logoFilename: string;
  embedCenterLogo: boolean;
  primaryTextColor: string;
  qrAccentColor: string;
  autoContrastGuardrail: boolean;
  headlineFont: HeadlineFontChoice;
  headlineCopy: string;
  dualLanguageEnabled: boolean;
  secondaryLanguage: SecondaryLanguageCode;
  footerCopy: string;
}

export interface StudioSettings {
  format: CardFormat;
  paperSize: PaperSize;
  arrangement: ArrangementType;
  themePreset: ThemePresetId;
  rotated: boolean;
  showBleedMarks: boolean;
  showActualSizeNotice: boolean;
  studioSubView: 'proof' | 'controls';
}

export interface BatchConfig {
  prefix: string;
  startNum: number;
  endNum: number;
}

export interface TablePassBundle {
  version: string;
  exportedAt: string;
  profiles: NetworkProfile[];
  activeProfileId: string;
  brand: BrandSettings;
  studio: StudioSettings;
  batch: BatchConfig;
}

export interface ThemePresetDefinition {
  id: ThemePresetId;
  name: string;
  swatchHex: string;
  cardBg: string;
  cardInsetBg: string;
  borderColor: string;
  primaryText: string;
  qrColor: string;
  accentText: string;
  tertiaryText: string;
}

export const DEFAULT_EMBLEM_URL = '/src/assets/images/tablepass_roastery_emblem_1796393356773.jpg';

export const THEME_PRESETS: Record<ThemePresetId, ThemePresetDefinition> = {
  'linen-sage': {
    id: 'linen-sage',
    name: 'Linen & Sage',
    swatchHex: '#4a705b',
    cardBg: '#ffffff',
    cardInsetBg: '#fbf9f4',
    borderColor: '#e5e2dc',
    primaryText: '#1b1c19',
    qrColor: '#325744',
    accentText: '#4a705b',
    tertiaryText: '#7c401d',
  },
  'warm-bistro': {
    id: 'warm-bistro',
    name: 'Warm Bistro',
    swatchHex: '#995732',
    cardBg: '#fffdf9',
    cardInsetBg: '#f7f1ea',
    borderColor: '#e6d8cc',
    primaryText: '#2c1e16',
    qrColor: '#7c401d',
    accentText: '#995732',
    tertiaryText: '#4a705b',
  },
  'minimal-cafe': {
    id: 'minimal-cafe',
    name: 'Minimalist Cafe',
    swatchHex: '#6e655f',
    cardBg: '#ffffff',
    cardInsetBg: '#f5f4f2',
    borderColor: '#e2e0dc',
    primaryText: '#1c1b1a',
    qrColor: '#2d2b29',
    accentText: '#6e655f',
    tertiaryText: '#7c401d',
  },
  'modern-coworking': {
    id: 'modern-coworking',
    name: 'Modern Coworking',
    swatchHex: '#2f4d3e',
    cardBg: '#fcfdfb',
    cardInsetBg: '#f1f5f2',
    borderColor: '#d5e0d9',
    primaryText: '#14221b',
    qrColor: '#294e3b',
    accentText: '#325744',
    tertiaryText: '#7c401d',
  },
};

export const SECONDARY_LANGUAGES: Record<
  SecondaryLanguageCode,
  { label: string; nativeLabel: string; scanPrompt: string; dir?: 'rtl' | 'ltr' }
> = {
  es: {
    label: 'Spanish',
    nativeLabel: 'Español',
    scanPrompt: 'Escanea para conectar a la red',
    dir: 'ltr',
  },
  fr: {
    label: 'French',
    nativeLabel: 'Français',
    scanPrompt: 'Scannez pour vous connecter au Wi-Fi',
    dir: 'ltr',
  },
  de: {
    label: 'German',
    nativeLabel: 'Deutsch',
    scanPrompt: 'Zum Verbinden mit der Kamera scannen',
    dir: 'ltr',
  },
  ja: {
    label: 'Japanese',
    nativeLabel: '日本語',
    scanPrompt: 'カメラでスキャンして接続',
    dir: 'ltr',
  },
  ar: {
    label: 'Arabic',
    nativeLabel: 'العربية',
    scanPrompt: 'امسح الرمز بالكاميرا للاتصال',
    dir: 'rtl',
  },
};

export const INITIAL_PROFILES: NetworkProfile[] = [
  {
    id: 'prof-main-cafe',
    profileName: 'Main Cafe Dining 5G',
    salonLabel: 'Salon A',
    tableLabel: 'Table 04',
    ssid: 'Bluebird_Roasters_5G',
    password: 'roastery2026!',
    security: 'WPA3',
    hidden: false,
    hidePasswordOnCard: false,
    updatedAt: 'Updated today',
    lastPrintedAt: 'Yesterday at 18:42',
  },
  {
    id: 'prof-patio-guest',
    profileName: 'Garden Patio Guest',
    salonLabel: 'Courtyard',
    tableLabel: 'Patio 08',
    ssid: 'Bluebird_Patio_Guest',
    password: 'Velvet-PourOver-402!',
    security: 'WPA',
    hidden: false,
    hidePasswordOnCard: false,
    updatedAt: 'Updated 4 days ago',
    lastPrintedAt: 'Nov 28 at 11:15',
  },
  {
    id: 'prof-private-roastery',
    profileName: 'Cupping Room Studio',
    salonLabel: 'Tasting Bar',
    tableLabel: 'Bar 01',
    ssid: 'Roastery_Tasting_Lab',
    password: 'Copper-Crema-819!',
    security: 'WPA3',
    hidden: true,
    hidePasswordOnCard: true,
    updatedAt: 'Updated 9 days ago',
    lastPrintedAt: 'Nov 21 at 09:30',
  },
];

export const INITIAL_BRAND: BrandSettings = {
  venueName: 'Bluebird Roasters',
  venueSubtitle: 'Artisanal Espresso & Brews',
  logoUrl: DEFAULT_EMBLEM_URL,
  logoFilename: 'bluebird_emblem.jpg',
  embedCenterLogo: true,
  primaryTextColor: '#1b1c19',
  qrAccentColor: '#325744',
  autoContrastGuardrail: true,
  headlineFont: 'fraunces',
  headlineCopy: 'Free Guest Wi-Fi',
  dualLanguageEnabled: true,
  secondaryLanguage: 'es',
  footerCopy: 'Instagram: @bluebirdroasters · 2h courtesy limit',
};

export const INITIAL_STUDIO: StudioSettings = {
  format: '4x6',
  paperSize: 'letter',
  arrangement: 'counter-2up',
  themePreset: 'linen-sage',
  rotated: false,
  showBleedMarks: true,
  showActualSizeNotice: true,
  studioSubView: 'proof',
};

export const INITIAL_BATCH: BatchConfig = {
  prefix: 'Table',
  startNum: 1,
  endNum: 25,
};
