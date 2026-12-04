import React, { useState } from 'react';
import { Check, Copy, KeyRound, Scissors, ShieldCheck, Wifi } from 'lucide-react';
import {
  BrandSettings,
  NetworkProfile,
  SECONDARY_LANGUAGES,
  StudioSettings,
  THEME_PRESETS,
} from '../types/tablepass';
import { ensureScannableColor } from '../utils/wifiPayload';
import { QrCodeSvg } from './QrCodeSvg';

interface SpecimenCardProps {
  profile: NetworkProfile;
  brand: BrandSettings;
  studio: StudioSettings;
  onNotify: (msg: string) => void;
  tableOverride?: string;
}

export const SpecimenCard: React.FC<SpecimenCardProps> = ({
  profile,
  brand,
  studio,
  onNotify,
  tableOverride,
}) => {
  const [logoFailed, setLogoFailed] = useState(false);
  const [copiedField, setCopiedField] = useState<'ssid' | 'pass' | null>(null);

  const theme = THEME_PRESETS[studio.themePreset];
  const cardBg = theme.cardBg;
  const effectiveQrColor = brand.autoContrastGuardrail
    ? ensureScannableColor(brand.qrAccentColor || theme.qrColor, cardBg)
    : brand.qrAccentColor || theme.qrColor;
  const primaryText = brand.primaryTextColor || theme.primaryText;

  const fontClass =
    brand.headlineFont === 'fraunces'
      ? 'font-[Fraunces,Georgia,serif]'
      : brand.headlineFont === 'mono'
        ? 'font-mono'
        : 'font-[Plus_Jakarta_Sans,sans-serif]';

  const maxWidthClass =
    studio.format === '3.5x2'
      ? 'max-w-[292px]'
      : studio.format === '5x7'
        ? 'max-w-[356px]'
        : studio.format === 'full'
          ? 'max-w-[380px]'
          : 'max-w-[330px]';

  const secondaryLang = SECONDARY_LANGUAGES[brand.secondaryLanguage];

  const handleCopy = (val: string, field: 'ssid' | 'pass') => {
    if (!val) return;
    navigator.clipboard?.writeText(val).catch(() => {});
    setCopiedField(field);
    onNotify(`Copied ${field === 'ssid' ? 'network name' : 'passphrase'} to clipboard`);
    setTimeout(() => setCopiedField(null), 1600);
  };

  const displayPassword =
    profile.security === 'NOPASS'
      ? 'Open Network (No Password)'
      : profile.hidePasswordOnCard
        ? 'Scan QR Code to Join'
        : profile.password || '—';

  const displayTable = tableOverride || profile.tableLabel;

  return (
    <div className="relative w-full bg-[#f5f3ee] border border-[#e5e2dc] p-5 sm:p-7 rounded-2xl flex flex-col items-center overflow-hidden">
      {/* Registration Corner Marks */}
      {studio.showBleedMarks && (
        <>
          <div className="absolute top-3 left-3 text-[10px] font-mono text-[#4a705b]/75 tracking-wider select-none">
            + REG-TL · 300 DPI
          </div>
          <div className="absolute top-3 right-3 text-[10px] font-mono text-[#4a705b]/75 tracking-wider select-none">
            BLEED 3mm +
          </div>
          <div className="absolute bottom-3 left-3 text-[10px] font-mono text-[#4a705b]/75 tracking-wider select-none">
            + {studio.paperSize === 'letter' ? '8.5×11 IN' : 'A4 210×297'}
          </div>
          <div className="absolute bottom-3 right-3 text-[10px] font-mono text-[#4a705b]/75 tracking-wider select-none">
            COTTON 300GSM +
          </div>
        </>
      )}

      {/* Payload Verification Line */}
      <div className="mb-4 mt-2 flex items-center gap-1.5 text-xs font-medium text-[#294637]">
        <ShieldCheck className="w-4 h-4 text-[#4a705b]" />
        <span>
          QR Payload Ready · {profile.security === 'NOPASS' ? 'Open Access' : profile.security} · ECC{' '}
          {brand.embedCenterLogo ? 'Level H' : 'Level M'}
        </span>
      </div>

      {/* Physical Specimen Card */}
      <div
        className={`relative w-full ${maxWidthClass} rounded-2xl p-5 flex flex-col items-center text-center transition-transform duration-200 border`}
        style={{
          backgroundColor: cardBg,
          borderColor: theme.borderColor,
          color: primaryText,
          transform: studio.rotated ? 'rotate(90deg) scale(0.92)' : 'none',
          margin: studio.rotated ? '36px 0' : '0',
          boxShadow:
            '0 12px 32px -10px rgba(30, 43, 36, 0.12), 0 1px 3px rgba(30, 43, 36, 0.05)',
        }}
      >
        {/* Header Accent inside Specimen */}
        <div
          className="w-full flex items-center justify-between mb-3 pb-3 border-b"
          style={{ borderColor: theme.borderColor }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 overflow-hidden p-0.5"
              style={{
                backgroundColor: theme.cardInsetBg,
                borderColor: theme.borderColor,
              }}
            >
              {brand.logoUrl && !logoFailed ? (
                <img
                  src={brand.logoUrl}
                  alt={brand.venueName}
                  referrerPolicy="no-referrer"
                  onError={() => setLogoFailed(true)}
                  className="w-full h-full object-contain rounded-sm"
                />
              ) : (
                <Wifi className="w-4 h-4" style={{ color: effectiveQrColor }} />
              )}
            </div>
            <div className="flex flex-col text-left min-w-0">
              <span className={`text-[15px] leading-tight font-bold truncate ${fontClass}`}>
                {brand.venueName || 'Venue Name'}
              </span>
              <span
                className="text-[11px] font-medium truncate"
                style={{ color: effectiveQrColor }}
              >
                {brand.venueSubtitle || 'Guest Hospitality'}
              </span>
            </div>
          </div>

          <span
            className="text-[11px] font-semibold px-2 py-0.5 rounded-md border shrink-0 tabular-nums"
            style={{
              backgroundColor: theme.cardInsetBg,
              borderColor: theme.borderColor,
              color: effectiveQrColor,
            }}
          >
            {displayTable}
          </span>
        </div>

        {/* Specimen Headline */}
        <div className="my-1.5 flex flex-col items-center">
          <h3
            className={`font-semibold text-[22px] tracking-tight leading-snug ${fontClass}`}
            style={{ textWrap: 'balance' }}
          >
            {brand.headlineCopy || 'Free Guest Wi-Fi'}
          </h3>
          <p
            className="text-[12px] text-[#414843] mt-0.5"
            dir={brand.dualLanguageEnabled ? secondaryLang.dir || 'ltr' : 'ltr'}
          >
            {brand.dualLanguageEnabled
              ? `Scan with phone camera · ${secondaryLang.scanPrompt}`
              : 'Point your phone camera to connect automatically'}
          </p>
        </div>

        {/* High-Contrast QR Container */}
        <div
          className="relative my-3.5 p-3 rounded-xl border flex items-center justify-center"
          style={{
            backgroundColor: '#fafaf7',
            borderColor: theme.borderColor,
          }}
        >
          <QrCodeSvg
            ssid={profile.ssid}
            password={profile.password}
            security={profile.security}
            hidden={profile.hidden}
            embedCenterLogo={brand.embedCenterLogo}
            qrColor={effectiveQrColor}
            logoUrl={brand.logoUrl}
            className="w-44 h-44"
          />

          {/* Subtle registration corner ticks */}
          <span
            className="absolute -top-1 -left-1 w-2.5 h-2.5 rounded-tl-sm"
            style={{ backgroundColor: effectiveQrColor, opacity: 0.75 }}
          />
          <span
            className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-tr-sm"
            style={{ backgroundColor: effectiveQrColor, opacity: 0.75 }}
          />
          <span
            className="absolute -bottom-1 -left-1 w-2.5 h-2.5 rounded-bl-sm"
            style={{ backgroundColor: effectiveQrColor, opacity: 0.75 }}
          />
          <span
            className="absolute -bottom-1 -right-1 w-2.5 h-2.5 rounded-br-sm"
            style={{ backgroundColor: effectiveQrColor, opacity: 0.75 }}
          />
        </div>

        {/* Credentials Block */}
        <div
          className="w-full p-3 rounded-xl border text-left flex flex-col gap-2"
          style={{
            backgroundColor: theme.cardInsetBg,
            borderColor: theme.borderColor,
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Wifi className="w-4 h-4 shrink-0" style={{ color: effectiveQrColor }} />
              <span className="text-[11px] text-[#414843] font-semibold shrink-0">Network</span>
              <span className="text-[13px] font-mono font-semibold truncate">
                {profile.ssid || 'Guest_WiFi'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => handleCopy(profile.ssid, 'ssid')}
              aria-label="Copy network name"
              className="p-1.5 rounded-lg hover:bg-black/5 transition-colors shrink-0"
              style={{ color: effectiveQrColor }}
            >
              {copiedField === 'ssid' ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <KeyRound className="w-4 h-4 shrink-0" style={{ color: theme.tertiaryText }} />
              <span className="text-[11px] text-[#414843] font-semibold shrink-0">Key</span>
              <span
                className={`text-[13px] truncate ${
                  profile.hidePasswordOnCard || profile.security === 'NOPASS'
                    ? 'italic text-[#414843] font-normal'
                    : 'font-mono font-semibold'
                }`}
              >
                {displayPassword}
              </span>
            </div>
            {profile.security !== 'NOPASS' && !profile.hidePasswordOnCard && (
              <button
                type="button"
                onClick={() => handleCopy(profile.password, 'pass')}
                aria-label="Copy Wi-Fi passphrase"
                className="p-1.5 rounded-lg hover:bg-black/5 transition-colors shrink-0"
                style={{ color: effectiveQrColor }}
              >
                {copiedField === 'pass' ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            )}
          </div>
        </div>

        {/* Footer Note */}
        <p className="mt-3 text-[11px] text-[#717973] leading-relaxed">
          {brand.footerCopy || 'Complimentary guest access'}
        </p>
      </div>

      {/* Cut & Fold Guide Indicator */}
      <div className="w-full max-w-[330px] mt-4 flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-[#e5e2dc] text-[#414843]">
        <Scissors className="w-4 h-4 text-[#4a705b] shrink-0" />
        <span className="flex-1 border-t border-dashed border-[#c1c8c1]" />
        <span className="text-[11px] font-medium whitespace-nowrap">
          {studio.format === '5x7'
            ? 'Score & fold for 5×7" Tent'
            : studio.format === '3.5x2'
              ? 'Trim 3.5×2" Wallet Slip'
              : studio.format === 'full'
                ? '0.5" Wall Frame Margin'
                : 'Trim to 4×6" Counter Standee'}
        </span>
      </div>
    </div>
  );
};
