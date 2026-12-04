import { SecurityProtocol } from '../types/tablepass';

/**
 * Escapes special delimiters in ZXing WIFI: URI payloads (\, ;, ,, ", :).
 */
export function escapeWifiField(value: string): string {
  return value.replace(/([\\;,":])/g, '\\$1');
}

export function buildWifiUri(params: {
  ssid: string;
  password: string;
  security: SecurityProtocol;
  hidden: boolean;
}): string {
  const ssid = escapeWifiField(params.ssid.trim() || 'Guest_WiFi');
  let typeCode = 'WPA';
  if (params.security === 'NOPASS') {
    typeCode = 'nopass';
  } else if (params.security === 'WPA3') {
    typeCode = 'WPA';
  } else if (params.security === 'ENT') {
    typeCode = 'WPA2-EAP';
  }

  const passPart =
    params.security === 'NOPASS' ? '' : `P:${escapeWifiField(params.password)};`;
  const hiddenPart = params.hidden ? 'H:true;' : '';

  return `WIFI:T:${typeCode};S:${ssid};${passPart}${hiddenPart};`;
}

export function getUtf8ByteLength(str: string): number {
  return new TextEncoder().encode(str).length;
}

export interface PassphraseEvaluation {
  length: number;
  score: 0 | 1 | 2 | 3 | 4;
  label: 'Empty' | 'Short' | 'Fair' | 'Good' | 'Strong';
}

export function evaluatePassphrase(password: string): PassphraseEvaluation {
  const len = password.length;
  if (len === 0) return { length: 0, score: 0, label: 'Empty' };
  if (len < 8) return { length: len, score: 1, label: 'Short' };

  let diversity = 0;
  if (/[a-z]/.test(password)) diversity++;
  if (/[A-Z]/.test(password)) diversity++;
  if (/[0-9]/.test(password)) diversity++;
  if (/[^a-zA-Z0-9]/.test(password)) diversity++;

  if (len >= 12 && diversity >= 3) return { length: len, score: 4, label: 'Strong' };
  if (len >= 10 && diversity >= 2) return { length: len, score: 3, label: 'Good' };
  return { length: len, score: 2, label: 'Fair' };
}

const ADJECTIVES = [
  'Roasty',
  'Velvet',
  'Copper',
  'Artisan',
  'Golden',
  'Steamy',
  'Mellow',
  'Cedar',
  'Linen',
  'Botanical',
];

const NOUNS = [
  'Espresso',
  'Blend',
  'PourOver',
  'Brioche',
  'Crema',
  'Barista',
  'Origin',
  'Harvest',
  'Courtyard',
  'Press',
];

export function generateHospitalityPassphrase(): string {
  const randomBuffer = new Uint32Array(3);
  crypto.getRandomValues(randomBuffer);
  const adj = ADJECTIVES[randomBuffer[0] % ADJECTIVES.length];
  const noun = NOUNS[randomBuffer[1] % NOUNS.length];
  const num = 100 + (randomBuffer[2] % 900);
  return `${adj}-${noun}-${num}!`;
}

// --- Photometric WCAG Contrast & Scannability Utilities ---

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const expanded =
    clean.length === 3
      ? clean
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(expanded, 16);
  if (Number.isNaN(num)) return [27, 28, 25];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function channelLuminance(c: number): number {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

export function getRelativeLuminance(hex: string): number {
  const [r, g, b] = parseHexRgb(hex);
  return 0.2126 * channelLuminance(r) + 0.7152 * channelLuminance(g) + 0.0722 * channelLuminance(b);
}

export function getContrastRatio(hexA: string, hexB: string): number {
  const lumA = getRelativeLuminance(hexA);
  const lumB = getRelativeLuminance(hexB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

export function getContrastGrade(ratio: number): {
  grade: 'AAA Pass' | 'AA Pass' | 'Low Contrast';
  isScannable: boolean;
} {
  if (ratio >= 7) return { grade: 'AAA Pass', isScannable: true };
  if (ratio >= 4.5) return { grade: 'AA Pass', isScannable: true };
  return { grade: 'Low Contrast', isScannable: false };
}

/**
 * Darkens a foreground hex color iteratively until it achieves at least 4.5:1 contrast
 * against the light card paper stock.
 */
export function ensureScannableColor(fgHex: string, bgHex: string): string {
  let ratio = getContrastRatio(fgHex, bgHex);
  if (ratio >= 4.5) return fgHex;

  let [r, g, b] = parseHexRgb(fgHex);
  for (let i = 0; i < 24; i++) {
    r = Math.max(0, Math.floor(r * 0.85));
    g = Math.max(0, Math.floor(g * 0.85));
    b = Math.max(0, Math.floor(b * 0.85));
    const candidate = `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
    ratio = getContrastRatio(candidate, bgHex);
    if (ratio >= 4.8) return candidate;
  }
  return '#1b1c19';
}
