import QRCode from 'qrcode';
import {
  BrandSettings,
  NetworkProfile,
  SECONDARY_LANGUAGES,
  StudioSettings,
  THEME_PRESETS,
} from '../types/tablepass';
import { buildWifiUri, ensureScannableColor } from './wifiPayload';

export interface QrMatrix {
  size: number;
  modules: boolean[][];
  uri: string;
  eccLevel: 'M' | 'H';
}

export function generateQrMatrix(params: {
  ssid: string;
  password: string;
  security: NetworkProfile['security'];
  hidden: boolean;
  embedCenterLogo: boolean;
}): QrMatrix {
  const uri = buildWifiUri(params);
  const eccLevel: 'M' | 'H' = params.embedCenterLogo ? 'H' : 'M';
  const qr = QRCode.create(uri, { errorCorrectionLevel: eccLevel });
  const size = qr.modules.size;
  const data = qr.modules.data;
  const modules: boolean[][] = [];

  for (let row = 0; row < size; row++) {
    const rowArr: boolean[] = [];
    for (let col = 0; col < size; col++) {
      rowArr.push(Boolean(data[row * size + col]));
    }
    modules.push(rowArr);
  }

  return { size, modules, uri, eccLevel };
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function isCenterQuietArea(
  row: number,
  col: number,
  size: number,
  embedCenterLogo: boolean
): boolean {
  if (!embedCenterLogo) return false;
  const center = size / 2;
  const radius = Math.max(2.6, size * 0.125);
  return (
    Math.abs(row + 0.5 - center) < radius && Math.abs(col + 0.5 - center) < radius
  );
}

export function buildCardSvgString(
  profile: NetworkProfile,
  brand: BrandSettings,
  studio: StudioSettings,
  tableOverride?: string
): string {
  const theme = THEME_PRESETS[studio.themePreset];
  const cardBg = theme.cardBg;
  const effectiveQrColor = brand.autoContrastGuardrail
    ? ensureScannableColor(brand.qrAccentColor || theme.qrColor, cardBg)
    : brand.qrAccentColor || theme.qrColor;
  const textColor = brand.primaryTextColor || theme.primaryText;

  const matrix = generateQrMatrix({
    ssid: profile.ssid,
    password: profile.password,
    security: profile.security,
    hidden: profile.hidden,
    embedCenterLogo: brand.embedCenterLogo,
  });

  const width = 400;
  const height = 560;
  const qrBoxSize = 210;
  const qrX = (width - qrBoxSize) / 2;
  const qrY = 178;
  const quiet = 12;
  const cellSize = (qrBoxSize - quiet * 2) / matrix.size;

  const rects: string[] = [];
  for (let r = 0; r < matrix.size; r++) {
    for (let c = 0; c < matrix.size; c++) {
      if (!matrix.modules[r][c]) continue;
      if (isCenterQuietArea(r, c, matrix.size, brand.embedCenterLogo)) continue;
      const x = (qrX + quiet + c * cellSize).toFixed(2);
      const y = (qrY + quiet + r * cellSize).toFixed(2);
      const w = (cellSize + 0.15).toFixed(2);
      rects.push(`<rect x="${x}" y="${y}" width="${w}" height="${w}" rx="0.9" fill="${effectiveQrColor}" />`);
    }
  }

  const centerBadge = brand.embedCenterLogo
    ? `
      <rect x="${width / 2 - 22}" y="${qrY + qrBoxSize / 2 - 22}" width="44" height="44" rx="10" fill="#ffffff" stroke="${theme.borderColor}" stroke-width="1.5" />
      <rect x="${width / 2 - 17}" y="${qrY + qrBoxSize / 2 - 17}" width="34" height="34" rx="7" fill="${effectiveQrColor}" />
      <path d="M${width / 2 - 7} ${qrY + qrBoxSize / 2 + 5} L${width / 2} ${qrY + qrBoxSize / 2 - 7} L${width / 2 + 7} ${qrY + qrBoxSize / 2 + 5} Z" fill="#c8f2d7" />
      <circle cx="${width / 2}" cy="${qrY + qrBoxSize / 2 + 1}" r="2.5" fill="#995732" />
    `
    : '';

  const fontStack =
    brand.headlineFont === 'fraunces'
      ? 'Fraunces, Georgia, serif'
      : brand.headlineFont === 'mono'
        ? 'JetBrains Mono, monospace'
        : 'Plus Jakarta Sans, sans-serif';

  const secondaryLine = brand.dualLanguageEnabled
    ? `Scan with phone camera · ${SECONDARY_LANGUAGES[brand.secondaryLanguage].scanPrompt}`
    : 'Scan with phone camera to join automatically';

  const tableLabel = tableOverride || profile.tableLabel;
  const passDisplay =
    profile.security === 'NOPASS'
      ? 'Open Network (No Password)'
      : profile.hidePasswordOnCard
        ? 'Scan QR Code to Join'
        : profile.password || '—';

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect width="${width}" height="${height}" rx="20" fill="${cardBg}" stroke="${theme.borderColor}" stroke-width="2" />
  <text x="28" y="44" font-family="${fontStack}" font-size="16" font-weight="700" fill="${textColor}">${escapeXml(brand.venueName)}</text>
  <text x="28" y="62" font-family="Plus Jakarta Sans, sans-serif" font-size="10" font-weight="600" fill="${effectiveQrColor}">${escapeXml(brand.venueSubtitle.toUpperCase())}</text>
  <rect x="${width - 104}" y="28" width="76" height="24" rx="6" fill="${theme.cardInsetBg}" stroke="${theme.borderColor}" />
  <text x="${width - 66}" y="44" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="10" font-weight="700" fill="${effectiveQrColor}">${escapeXml(tableLabel.toUpperCase())}</text>
  <line x1="28" y1="80" x2="${width - 28}" y2="80" stroke="${theme.borderColor}" stroke-width="1" />
  <text x="${width / 2}" y="122" text-anchor="middle" font-family="${fontStack}" font-size="24" font-weight="600" fill="${textColor}">${escapeXml(brand.headlineCopy)}</text>
  <text x="${width / 2}" y="146" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="11" fill="#414843">${escapeXml(secondaryLine)}</text>
  <rect x="${qrX}" y="${qrY}" width="${qrBoxSize}" height="${qrBoxSize}" rx="14" fill="#fafaf7" stroke="${theme.borderColor}" stroke-width="1.5" />
  ${rects.join('\n  ')}
  ${centerBadge}
  <rect x="32" y="410" width="${width - 64}" height="82" rx="12" fill="${theme.cardInsetBg}" stroke="${theme.borderColor}" />
  <text x="48" y="438" font-family="Plus Jakarta Sans, sans-serif" font-size="11" font-weight="700" fill="#414843">NETWORK</text>
  <text x="122" y="438" font-family="JetBrains Mono, monospace" font-size="13" font-weight="600" fill="${textColor}">${escapeXml(profile.ssid)}</text>
  <text x="48" y="472" font-family="Plus Jakarta Sans, sans-serif" font-size="11" font-weight="700" fill="#414843">PASSPHRASE</text>
  <text x="122" y="472" font-family="JetBrains Mono, monospace" font-size="13" font-weight="600" fill="${textColor}">${escapeXml(passDisplay)}</text>
  <text x="${width / 2}" y="526" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="10.5" fill="#717973">${escapeXml(brand.footerCopy)}</text>
</svg>`;
}

export function downloadCardSvg(
  profile: NetworkProfile,
  brand: BrandSettings,
  studio: StudioSettings
): void {
  const svg = buildCardSvgString(profile, brand, studio);
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `TablePass-${profile.ssid || 'card'}.svg`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function downloadCardPng300Dpi(
  profile: NetworkProfile,
  brand: BrandSettings,
  studio: StudioSettings
): Promise<void> {
  // 4x6 inch at 300 DPI = 1200 x 1800 px
  const width = 1200;
  const height = 1680;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable.');

  const theme = THEME_PRESETS[studio.themePreset];
  const cardBg = theme.cardBg;
  const effectiveQrColor = brand.autoContrastGuardrail
    ? ensureScannableColor(brand.qrAccentColor || theme.qrColor, cardBg)
    : brand.qrAccentColor || theme.qrColor;
  const textColor = brand.primaryTextColor || theme.primaryText;

  // Card background
  ctx.fillStyle = cardBg;
  ctx.fillRect(0, 0, width, height);

  // Subtle inner linen border
  ctx.strokeStyle = theme.borderColor;
  ctx.lineWidth = 6;
  ctx.strokeRect(24, 24, width - 48, height - 48);

  // Header
  const fontFamily =
    brand.headlineFont === 'fraunces'
      ? 'Georgia, serif'
      : brand.headlineFont === 'mono'
        ? 'monospace'
        : 'sans-serif';

  ctx.fillStyle = textColor;
  ctx.font = `bold 44px ${fontFamily}`;
  ctx.textAlign = 'left';
  ctx.fillText(brand.venueName, 76, 118);

  ctx.fillStyle = effectiveQrColor;
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(brand.venueSubtitle.toUpperCase(), 76, 158);

  // Table badge
  ctx.fillStyle = theme.cardInsetBg;
  ctx.fillRect(width - 290, 76, 214, 68);
  ctx.strokeStyle = theme.borderColor;
  ctx.lineWidth = 3;
  ctx.strokeRect(width - 290, 76, 214, 68);
  ctx.fillStyle = effectiveQrColor;
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(profile.tableLabel.toUpperCase(), width - 183, 120);

  // Divider
  ctx.strokeStyle = theme.borderColor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(76, 200);
  ctx.lineTo(width - 76, 200);
  ctx.stroke();

  // Headline
  ctx.fillStyle = textColor;
  ctx.font = `600 68px ${fontFamily}`;
  ctx.textAlign = 'center';
  ctx.fillText(brand.headlineCopy, width / 2, 315);

  const secondaryLine = brand.dualLanguageEnabled
    ? `Scan with phone camera · ${SECONDARY_LANGUAGES[brand.secondaryLanguage].scanPrompt}`
    : 'Scan with phone camera to join automatically';
  ctx.fillStyle = '#414843';
  ctx.font = '32px sans-serif';
  ctx.fillText(secondaryLine, width / 2, 378);

  // QR Container
  const qrBoxSize = 680;
  const qrX = (width - qrBoxSize) / 2;
  const qrY = 445;
  ctx.fillStyle = '#fafaf7';
  ctx.fillRect(qrX, qrY, qrBoxSize, qrBoxSize);
  ctx.strokeStyle = theme.borderColor;
  ctx.lineWidth = 4;
  ctx.strokeRect(qrX, qrY, qrBoxSize, qrBoxSize);

  const matrix = generateQrMatrix({
    ssid: profile.ssid,
    password: profile.password,
    security: profile.security,
    hidden: profile.hidden,
    embedCenterLogo: brand.embedCenterLogo,
  });

  const quiet = 38;
  const cell = (qrBoxSize - quiet * 2) / matrix.size;
  ctx.fillStyle = effectiveQrColor;
  for (let r = 0; r < matrix.size; r++) {
    for (let c = 0; c < matrix.size; c++) {
      if (!matrix.modules[r][c]) continue;
      if (isCenterQuietArea(r, c, matrix.size, brand.embedCenterLogo)) continue;
      ctx.fillRect(
        qrX + quiet + c * cell,
        qrY + quiet + r * cell,
        cell + 0.5,
        cell + 0.5
      );
    }
  }

  if (brand.embedCenterLogo) {
    const cx = width / 2;
    const cy = qrY + qrBoxSize / 2;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 64, cy - 64, 128, 128);
    ctx.strokeStyle = theme.borderColor;
    ctx.lineWidth = 4;
    ctx.strokeRect(cx - 64, cy - 64, 128, 128);

    ctx.fillStyle = effectiveQrColor;
    ctx.fillRect(cx - 48, cy - 48, 96, 96);

    ctx.fillStyle = '#c8f2d7';
    ctx.beginPath();
    ctx.moveTo(cx - 22, cy + 18);
    ctx.lineTo(cx, cy - 22);
    ctx.lineTo(cx + 22, cy + 18);
    ctx.closePath();
    ctx.fill();
  }

  // Credentials block
  ctx.fillStyle = theme.cardInsetBg;
  ctx.fillRect(92, 1200, width - 184, 240);
  ctx.strokeStyle = theme.borderColor;
  ctx.lineWidth = 3;
  ctx.strokeRect(92, 1200, width - 184, 240);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#414843';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('NETWORK', 140, 1288);
  ctx.fillStyle = textColor;
  ctx.font = '600 38px monospace';
  ctx.fillText(profile.ssid || 'Guest_WiFi', 370, 1290);

  const passDisplay =
    profile.security === 'NOPASS'
      ? 'Open Network (No Password)'
      : profile.hidePasswordOnCard
        ? 'Scan QR Code to Join'
        : profile.password || '—';
  ctx.fillStyle = '#414843';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('PASSPHRASE', 140, 1384);
  ctx.fillStyle = textColor;
  ctx.font = '600 38px monospace';
  ctx.fillText(passDisplay, 370, 1386);

  // Footer
  ctx.fillStyle = '#717973';
  ctx.font = '28px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(brand.footerCopy, width / 2, 1560);

  const dataUrl = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = `TablePass-${profile.ssid || 'card'}-300dpi.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
