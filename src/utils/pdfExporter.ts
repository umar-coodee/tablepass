import { PDFDocument, PDFPage, rgb, StandardFonts } from 'pdf-lib';
import {
  ArrangementType,
  BatchConfig,
  BrandSettings,
  NetworkProfile,
  PaperSize,
  SECONDARY_LANGUAGES,
  StudioSettings,
  THEME_PRESETS,
} from '../types/tablepass';
import { generateQrMatrix, isCenterQuietArea } from './qrEngine';
import { ensureScannableColor } from './wifiPayload';

// 72 points = 1 inch physical fidelity
const PAGE_DIMENSIONS: Record<PaperSize, { width: number; height: number; label: string }> = {
  letter: { width: 612, height: 792, label: 'US Letter (8.5×11")' },
  a4: { width: 595.28, height: 841.89, label: 'A4 (210×297mm)' },
};

function hexToRgbColor(hex: string) {
  const clean = hex.replace('#', '').trim();
  const expanded =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(expanded, 16);
  const r = ((num >> 16) & 255) / 255;
  const g = ((num >> 8) & 255) / 255;
  const b = (num & 255) / 255;
  return rgb(r, g, b);
}

function drawCropTicks(
  page: PDFPage,
  x: number,
  y: number,
  w: number,
  h: number,
  tickColor = rgb(0.486, 0.251, 0.114) // subtle terracotta #7c401d
) {
  const len = 10;
  const off = 4;

  // Bottom-Left
  page.drawLine({ start: { x: x - off - len, y }, end: { x: x - off, y }, thickness: 0.75, color: tickColor });
  page.drawLine({ start: { x, y: y - off - len }, end: { x, y: y - off }, thickness: 0.75, color: tickColor });
  // Bottom-Right
  page.drawLine({ start: { x: x + w + off, y }, end: { x: x + w + off + len, y }, thickness: 0.75, color: tickColor });
  page.drawLine({ start: { x: x + w, y: y - off - len }, end: { x: x + w, y: y - off }, thickness: 0.75, color: tickColor });
  // Top-Left
  page.drawLine({ start: { x: x - off - len, y: y + h }, end: { x: x - off, y: y + h }, thickness: 0.75, color: tickColor });
  page.drawLine({ start: { x, y: y + h + off }, end: { x, y: y + h + off + len }, thickness: 0.75, color: tickColor });
  // Top-Right
  page.drawLine({ start: { x: x + w + off, y: y + h }, end: { x: x + w + off + len, y: y + h }, thickness: 0.75, color: tickColor });
  page.drawLine({ start: { x: x + w, y: y + h + off }, end: { x: x + w, y: y + h + off + len }, thickness: 0.75, color: tickColor });
}

interface DrawCardParams {
  page: PDFPage;
  x: number;
  y: number;
  w: number;
  h: number;
  profile: NetworkProfile;
  brand: BrandSettings;
  studio: StudioSettings;
  tableLabel: string;
  compact?: boolean;
  fonts: {
    sans: Awaited<ReturnType<PDFDocument['embedFont']>>;
    sansBold: Awaited<ReturnType<PDFDocument['embedFont']>>;
    serifBold: Awaited<ReturnType<PDFDocument['embedFont']>>;
    mono: Awaited<ReturnType<PDFDocument['embedFont']>>;
  };
}

function drawVectorSpecimenCard({
  page,
  x,
  y,
  w,
  h,
  profile,
  brand,
  studio,
  tableLabel,
  compact = false,
  fonts,
}: DrawCardParams) {
  const theme = THEME_PRESETS[studio.themePreset];
  const cardBg = hexToRgbColor(theme.cardBg);
  const insetBg = hexToRgbColor(theme.cardInsetBg);
  const borderRgb = hexToRgbColor(theme.borderColor);
  const textRgb = hexToRgbColor(brand.primaryTextColor || theme.primaryText);
  const effectiveQrHex = brand.autoContrastGuardrail
    ? ensureScannableColor(brand.qrAccentColor || theme.qrColor, theme.cardBg)
    : brand.qrAccentColor || theme.qrColor;
  const qrRgb = hexToRgbColor(effectiveQrHex);
  const mutedRgb = rgb(0.44, 0.47, 0.45);

  const headingFont = brand.headlineFont === 'fraunces' ? fonts.serifBold : brand.headlineFont === 'mono' ? fonts.mono : fonts.sansBold;

  // Card Background & Border
  page.drawRectangle({
    x,
    y,
    width: w,
    height: h,
    color: cardBg,
    borderColor: borderRgb,
    borderWidth: 1,
  });

  if (compact) {
    // Wallet / Keycard horizontal layout (3.5 x 2 inch = 252 x 144 pt)
    const pad = 14;
    const qrSize = h - pad * 2;
    const qrX = x + w - pad - qrSize;
    const qrY = y + pad;

    // Text side
    page.drawText(brand.venueName.slice(0, 22), {
      x: x + pad,
      y: y + h - 24,
      size: 10.5,
      font: headingFont,
      color: textRgb,
    });
    page.drawText(brand.headlineCopy.slice(0, 24), {
      x: x + pad,
      y: y + h - 42,
      size: 12,
      font: fonts.sansBold,
      color: qrRgb,
    });
    page.drawText(tableLabel.toUpperCase(), {
      x: x + pad,
      y: y + h - 58,
      size: 7.5,
      font: fonts.sansBold,
      color: mutedRgb,
    });

    page.drawText(`SSID: ${profile.ssid}`, {
      x: x + pad,
      y: y + 40,
      size: 8,
      font: fonts.mono,
      color: textRgb,
    });

    const passText =
      profile.security === 'NOPASS'
        ? 'Open Network'
        : profile.hidePasswordOnCard
          ? 'Scan QR to Join'
          : `Pass: ${profile.password}`;
    page.drawText(passText, {
      x: x + pad,
      y: y + 24,
      size: 8,
      font: fonts.mono,
      color: textRgb,
    });

    // QR Code
    drawVectorQr(page, qrX, qrY, qrSize, profile, brand, qrRgb, borderRgb);
    return;
  }

  // Standard Vertical Card Layout
  const pad = Math.max(16, w * 0.075);

  // Header row
  page.drawText(brand.venueName, {
    x: x + pad,
    y: y + h - pad - 10,
    size: w > 400 ? 18 : 12,
    font: headingFont,
    color: textRgb,
  });
  page.drawText(brand.venueSubtitle.toUpperCase(), {
    x: x + pad,
    y: y + h - pad - (w > 400 ? 26 : 22),
    size: w > 400 ? 9.5 : 7,
    font: fonts.sansBold,
    color: qrRgb,
  });

  // Table badge
  const badgeW = w > 400 ? 90 : 62;
  const badgeH = w > 400 ? 24 : 18;
  page.drawRectangle({
    x: x + w - pad - badgeW,
    y: y + h - pad - badgeH,
    width: badgeW,
    height: badgeH,
    color: insetBg,
    borderColor: borderRgb,
    borderWidth: 0.75,
  });
  const labelText = tableLabel.toUpperCase();
  const labelSize = w > 400 ? 9 : 7;
  const labelWidth = fonts.sansBold.widthOfTextAtSize(labelText, labelSize);
  page.drawText(labelText, {
    x: x + w - pad - badgeW / 2 - labelWidth / 2,
    y: y + h - pad - badgeH / 2 - labelSize / 3,
    size: labelSize,
    font: fonts.sansBold,
    color: qrRgb,
  });

  // Divider line
  const dividerY = y + h - pad - (w > 400 ? 38 : 30);
  page.drawLine({
    start: { x: x + pad, y: dividerY },
    end: { x: x + w - pad, y: dividerY },
    thickness: 0.75,
    color: borderRgb,
  });

  // Headline
  const headlineSize = w > 400 ? 26 : 16;
  const hlWidth = headingFont.widthOfTextAtSize(brand.headlineCopy, headlineSize);
  page.drawText(brand.headlineCopy, {
    x: x + w / 2 - hlWidth / 2,
    y: dividerY - (w > 400 ? 34 : 24),
    size: headlineSize,
    font: headingFont,
    color: textRgb,
  });

  const subInstruction = brand.dualLanguageEnabled
    ? `Scan with phone camera · ${SECONDARY_LANGUAGES[brand.secondaryLanguage].scanPrompt}`
    : 'Scan with phone camera to join automatically';
  const subSize = w > 400 ? 10 : 7.5;
  const safeSub =
    brand.secondaryLanguage === 'ja' || brand.secondaryLanguage === 'ar'
      ? 'Scan with phone camera to connect'
      : subInstruction;
  const subWidth = fonts.sans.widthOfTextAtSize(safeSub, subSize);
  page.drawText(safeSub, {
    x: x + w / 2 - subWidth / 2,
    y: dividerY - (w > 400 ? 52 : 36),
    size: subSize,
    font: fonts.sans,
    color: mutedRgb,
  });

  // QR Box
  const qrSize = Math.min(w - pad * 3, h * 0.42);
  const qrX = x + w / 2 - qrSize / 2;
  const qrY = y + h * 0.27;
  drawVectorQr(page, qrX, qrY, qrSize, profile, brand, qrRgb, borderRgb);

  // Credentials Box
  const credH = w > 400 ? 72 : 52;
  const credY = y + pad + 20;
  page.drawRectangle({
    x: x + pad,
    y: credY,
    width: w - pad * 2,
    height: credH,
    color: insetBg,
    borderColor: borderRgb,
    borderWidth: 0.75,
  });

  const credFontSize = w > 400 ? 11 : 8.5;
  page.drawText(`Network:  ${profile.ssid}`, {
    x: x + pad + 12,
    y: credY + credH - (w > 400 ? 26 : 19),
    size: credFontSize,
    font: fonts.mono,
    color: textRgb,
  });

  const passDisplay =
    profile.security === 'NOPASS'
      ? 'Open Network (No Password)'
      : profile.hidePasswordOnCard
        ? 'Scan QR Code to Join'
        : profile.password || '—';

  page.drawText(`Passkey:  ${passDisplay}`, {
    x: x + pad + 12,
    y: credY + (w > 400 ? 18 : 12),
    size: credFontSize,
    font: fonts.mono,
    color: textRgb,
  });

  // Footer note
  const footerSize = w > 400 ? 9 : 7;
  const safeFooter = brand.footerCopy.replace(/[^\x20-\x7E]/g, '·');
  const footerWidth = fonts.sans.widthOfTextAtSize(safeFooter, footerSize);
  page.drawText(safeFooter, {
    x: x + w / 2 - footerWidth / 2,
    y: y + pad - 2,
    size: footerSize,
    font: fonts.sans,
    color: mutedRgb,
  });
}

function drawVectorQr(
  page: PDFPage,
  qrX: number,
  qrY: number,
  qrSize: number,
  profile: NetworkProfile,
  brand: BrandSettings,
  qrRgb: ReturnType<typeof rgb>,
  borderRgb: ReturnType<typeof rgb>
) {
  page.drawRectangle({
    x: qrX,
    y: qrY,
    width: qrSize,
    height: qrSize,
    color: rgb(0.98, 0.98, 0.97),
    borderColor: borderRgb,
    borderWidth: 0.75,
  });

  const matrix = generateQrMatrix({
    ssid: profile.ssid,
    password: profile.password,
    security: profile.security,
    hidden: profile.hidden,
    embedCenterLogo: brand.embedCenterLogo,
  });

  const quiet = Math.max(8, qrSize * 0.06);
  const cell = (qrSize - quiet * 2) / matrix.size;

  for (let r = 0; r < matrix.size; r++) {
    for (let c = 0; c < matrix.size; c++) {
      if (!matrix.modules[r][c]) continue;
      if (isCenterQuietArea(r, c, matrix.size, brand.embedCenterLogo)) continue;
      // PDF y-axis is bottom-up
      const rx = qrX + quiet + c * cell;
      const ry = qrY + qrSize - quiet - (r + 1) * cell;
      page.drawRectangle({
        x: rx,
        y: ry,
        width: cell + 0.08,
        height: cell + 0.08,
        color: qrRgb,
      });
    }
  }

  if (brand.embedCenterLogo) {
    const emblemSize = qrSize * 0.19;
    const cx = qrX + qrSize / 2;
    const cy = qrY + qrSize / 2;
    page.drawRectangle({
      x: cx - emblemSize / 2,
      y: cy - emblemSize / 2,
      width: emblemSize,
      height: emblemSize,
      color: rgb(1, 1, 1),
      borderColor: borderRgb,
      borderWidth: 0.75,
    });
    page.drawRectangle({
      x: cx - emblemSize * 0.36,
      y: cy - emblemSize * 0.36,
      width: emblemSize * 0.72,
      height: emblemSize * 0.72,
      color: qrRgb,
    });
  }
}

export async function generateImpositionPdf(options: {
  profile: NetworkProfile;
  brand: BrandSettings;
  studio: StudioSettings;
  tableLabels?: string[];
}): Promise<Uint8Array> {
  const { profile, brand, studio, tableLabels } = options;
  const pdfDoc = await PDFDocument.create();
  const fonts = {
    sans: await pdfDoc.embedFont(StandardFonts.Helvetica),
    sansBold: await pdfDoc.embedFont(StandardFonts.HelveticaBold),
    serifBold: await pdfDoc.embedFont(StandardFonts.TimesRomanBold),
    mono: await pdfDoc.embedFont(StandardFonts.Courier),
  };

  const pageSpec = PAGE_DIMENSIONS[studio.paperSize];
  const arrangement: ArrangementType = studio.arrangement;
  const labels = tableLabels && tableLabels.length > 0 ? tableLabels : [profile.tableLabel];

  const cardsPerPage =
    arrangement === 'counter-2up' ? 2 : arrangement === 'wallet-8up' ? 8 : 1;

  for (let i = 0; i < labels.length; i += cardsPerPage) {
    const page = pdfDoc.addPage([pageSpec.width, pageSpec.height]);

    if (studio.showActualSizeNotice) {
      const notice = `TablePass Press Proof · ${pageSpec.label} · Print at 100% / Actual Size (Do Not Scale)`;
      page.drawText(notice, {
        x: 36,
        y: pageSpec.height - 22,
        size: 7.5,
        font: fonts.sans,
        color: rgb(0.44, 0.47, 0.45),
      });
    }

    if (arrangement === 'counter-2up') {
      // Two 4x6 inch cards (288 x 432 pt) rotated or stacked?
      // On 612x792 Letter: 2 cards side-by-side at 265 x 380 or stacked horizontally (432 x 288)?
      // Actually 2 stacked 4x6 landscape-ish (432 x 288 pt) fits 612 x 792 nicely! (288*2 + 36 gap = 612)
      const cardW = 432;
      const cardH = 316;
      const x = (pageSpec.width - cardW) / 2;
      const topY = pageSpec.height - 54 - cardH;
      const botY = topY - cardH - 34;

      const labelA = labels[i];
      const labelB = labels[i + 1] ?? labels[i];

      drawVectorSpecimenCard({
        page,
        x,
        y: topY,
        w: cardW,
        h: cardH,
        profile,
        brand,
        studio,
        tableLabel: labelA,
        fonts,
      });

      drawVectorSpecimenCard({
        page,
        x,
        y: botY,
        w: cardW,
        h: cardH,
        profile,
        brand,
        studio,
        tableLabel: labelB,
        fonts,
      });

      if (studio.showBleedMarks) {
        drawCropTicks(page, x, topY, cardW, cardH);
        drawCropTicks(page, x, botY, cardW, cardH);
        // Center cut line
        const cutY = botY + cardH + 17;
        page.drawLine({
          start: { x: x - 16, y: cutY },
          end: { x: x + cardW + 16, y: cutY },
          thickness: 0.6,
          dashArray: [4, 4],
          color: rgb(0.486, 0.251, 0.114),
        });
      }
    } else if (arrangement === 'tent-1up') {
      // 5x7 inch Self-Standing Tent (360 x 504 pt folded? Or 5x7 front panel centered)
      const cardW = 360;
      const cardH = 504;
      const x = (pageSpec.width - cardW) / 2;
      const y = (pageSpec.height - cardH) / 2;
      drawVectorSpecimenCard({
        page,
        x,
        y,
        w: cardW,
        h: cardH,
        profile,
        brand,
        studio,
        tableLabel: labels[i],
        fonts,
      });
      if (studio.showBleedMarks) {
        drawCropTicks(page, x, y, cardW, cardH);
        // Fold score line above tent
        page.drawLine({
          start: { x: x - 12, y: y + cardH + 16 },
          end: { x: x + cardW + 12, y: y + cardH + 16 },
          thickness: 0.75,
          dashArray: [3, 3],
          color: rgb(0.2, 0.34, 0.27),
        });
      }
    } else if (arrangement === 'wallet-8up') {
      // 3.5x2 inch = 252 x 144 pt, 2 columns x 4 rows
      const cardW = 252;
      const cardH = 144;
      const gapX = 24;
      const gapY = 22;
      const totalW = cardW * 2 + gapX;
      const totalH = cardH * 4 + gapY * 3;
      const startX = (pageSpec.width - totalW) / 2;
      const startY = (pageSpec.height - totalH) / 2;

      for (let idx = 0; idx < 8; idx++) {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const cx = startX + col * (cardW + gapX);
        const cy = startY + (3 - row) * (cardH + gapY);
        const slotLabel = labels[i + idx] ?? labels[i];
        drawVectorSpecimenCard({
          page,
          x: cx,
          y: cy,
          w: cardW,
          h: cardH,
          profile,
          brand,
          studio,
          tableLabel: slotLabel,
          compact: true,
          fonts,
        });
        if (studio.showBleedMarks) {
          drawCropTicks(page, cx, cy, cardW, cardH);
        }
      }
    } else {
      // wall-1up: Full page with 0.5 inch (36pt) safety margin
      const margin = 42;
      const cardW = pageSpec.width - margin * 2;
      const cardH = pageSpec.height - margin * 2 - 12;
      drawVectorSpecimenCard({
        page,
        x: margin,
        y: margin,
        w: cardW,
        h: cardH,
        profile,
        brand,
        studio,
        tableLabel: labels[i],
        fonts,
      });
      if (studio.showBleedMarks) {
        drawCropTicks(page, margin, margin, cardW, cardH);
      }
    }
  }

  return pdfDoc.save();
}

export async function downloadPdfBytes(bytes: Uint8Array, filename: string): Promise<void> {
  const blob = new Blob([bytes as BlobPart], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function buildBatchTableLabels(batch: BatchConfig): string[] {
  const start = Math.max(1, Math.min(999, Math.floor(batch.startNum || 1)));
  const end = Math.max(start, Math.min(999, Math.floor(batch.endNum || start)));
  const prefix = (batch.prefix || 'Table').trim();
  const labels: string[] = [];
  for (let n = start; n <= end; n++) {
    const padded = n < 10 ? `0${n}` : String(n);
    labels.push(`${prefix} ${padded}`);
  }
  return labels;
}
