import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Contrast,
  Languages,
  Layers,
  ShieldCheck,
  Store,
  Type,
  Upload,
} from 'lucide-react';
import {
  BrandSettings,
  DEFAULT_EMBLEM_URL,
  HeadlineFontChoice,
  NetworkProfile,
  SECONDARY_LANGUAGES,
  SecondaryLanguageCode,
  StudioSettings,
  THEME_PRESETS,
} from '../types/tablepass';
import { ensureScannableColor, getContrastGrade, getContrastRatio } from '../utils/wifiPayload';
import { QrCodeSvg } from './QrCodeSvg';

interface BrandSettingsViewProps {
  profile: NetworkProfile;
  brand: BrandSettings;
  studio: StudioSettings;
  onUpdateBrand: (patch: Partial<BrandSettings>) => void;
  onGoToStudio: () => void;
  onNotify: (msg: string) => void;
}

const FONT_OPTIONS: {
  id: HeadlineFontChoice;
  name: string;
  desc: string;
  previewClass: string;
}[] = [
  {
    id: 'fraunces',
    name: 'Fraunces',
    desc: 'Warm Editorial Serif · Mid-century artisan posture',
    previewClass: 'font-[Fraunces,Georgia,serif]',
  },
  {
    id: 'jakarta',
    name: 'Plus Jakarta Sans',
    desc: 'Modern Geometric · Crisp contemporary legibility',
    previewClass: 'font-[Plus_Jakarta_Sans,sans-serif] font-semibold',
  },
  {
    id: 'mono',
    name: 'Courier Craft',
    desc: 'Rustic Monospace · Authentic mechanical print shop',
    previewClass: 'font-mono font-semibold',
  },
];

export const BrandSettingsView: React.FC<BrandSettingsViewProps> = ({
  profile,
  brand,
  studio,
  onUpdateBrand,
  onGoToStudio,
  onNotify,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [logoImgFailed, setLogoImgFailed] = useState(false);

  const theme = THEME_PRESETS[studio.themePreset];
  const effectiveQrColor = brand.autoContrastGuardrail
    ? ensureScannableColor(brand.qrAccentColor || theme.qrColor, theme.cardBg)
    : brand.qrAccentColor || theme.qrColor;

  const ratio = getContrastRatio(effectiveQrColor, theme.cardBg);
  const grade = getContrastGrade(ratio);
  const meterPercent = Math.min(100, Math.max(15, Math.round((ratio / 16) * 100)));

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      onNotify('Please choose an image smaller than 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setLogoImgFailed(false);
        onUpdateBrand({ logoUrl: reader.result, logoFilename: file.name });
        onNotify(`Loaded logo: ${file.name}`);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Live Specimen Summary Banner (Mobile/Compact View) */}
      <section className="lg:hidden bg-[#f5f3ee] border border-[#c1c8c1] rounded-2xl p-4 flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-[#325744]">Live Specimen Spec · ISO/IEC 18004</p>
          <h2 className="font-[Fraunces,Georgia,serif] text-xl font-semibold text-[#1b1c19] truncate mt-0.5">
            {brand.venueName || 'Venue Name'}
          </h2>
          <p className="text-sm text-[#476555] italic truncate">{brand.headlineCopy}</p>
          {brand.dualLanguageEnabled && (
            <p className="text-xs text-[#414843] mt-0.5 truncate">
              {SECONDARY_LANGUAGES[brand.secondaryLanguage].scanPrompt}
            </p>
          )}
        </div>
        <div className="w-20 h-20 bg-white border border-[#c1c8c1] rounded-xl p-1.5 shrink-0">
          <QrCodeSvg
            ssid={profile.ssid}
            password={profile.password}
            security={profile.security}
            hidden={profile.hidden}
            embedCenterLogo={brand.embedCenterLogo}
            qrColor={effectiveQrColor}
            logoUrl={brand.logoUrl}
            className="w-full h-full"
          />
        </div>
      </section>

      {/* 1. Venue Brand Identity */}
      <section className="bg-white border border-[#e4e2dd] rounded-2xl p-4 sm:p-5 shadow-[0_2px_8px_-2px_rgba(30,43,36,0.04)] space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Store className="w-4 h-4 text-[#325744]" />
            <h2 className="font-[Epilogue,sans-serif] text-lg font-medium text-[#1b1c19]">
              1. Venue Brand Identity
            </h2>
          </div>
          <span className="text-xs text-[#4a705b] font-semibold">Essential Mark</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label htmlFor="venue-name-input" className="block text-xs font-semibold text-[#414843]">
              Venue Master Name
            </label>
            <input
              id="venue-name-input"
              type="text"
              value={brand.venueName}
              onChange={(e) => onUpdateBrand({ venueName: e.target.value })}
              placeholder="e.g. Bluebird Roasters"
              className="w-full px-3.5 py-2.5 bg-[#fbf9f4] text-[#1b1c19] border border-[#c1c8c1] rounded-xl text-sm font-semibold focus:outline-none focus:border-[#325744] focus:bg-white transition-colors"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="venue-sub-input" className="block text-xs font-semibold text-[#414843]">
              Venue Tagline / Craft
            </label>
            <input
              id="venue-sub-input"
              type="text"
              value={brand.venueSubtitle}
              onChange={(e) => onUpdateBrand({ venueSubtitle: e.target.value })}
              placeholder="e.g. Artisanal Espresso & Brews"
              className="w-full px-3.5 py-2.5 bg-[#fbf9f4] text-[#1b1c19] border border-[#c1c8c1] rounded-xl text-sm focus:outline-none focus:border-[#325744] focus:bg-white transition-colors"
            />
          </div>
        </div>

        {/* Logo Upload & Center Badge Controls */}
        <div className="bg-[#f5f3ee] border border-[#e4e2dd] rounded-xl p-3.5 space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 rounded-xl bg-white border border-[#c1c8c1] p-1.5 flex items-center justify-center shrink-0 overflow-hidden">
              {brand.logoUrl && !logoImgFailed ? (
                <img
                  src={brand.logoUrl}
                  alt="Uploaded venue emblem"
                  referrerPolicy="no-referrer"
                  onError={() => setLogoImgFailed(true)}
                  className="w-full h-full object-contain rounded-md"
                />
              ) : (
                <Store className="w-6 h-6 text-[#325744]" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-[#1b1c19] truncate">
                {brand.logoFilename}
              </p>
              <p className="text-xs text-[#717973]">PNG, SVG, JPG or WebP · Scaled to 300 DPI</p>
              <div className="flex flex-wrap items-center gap-3 mt-1.5">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/svg+xml,image/webp"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-xs font-semibold text-[#325744] inline-flex items-center gap-1 hover:underline"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Custom Logo</span>
                </button>
                {brand.logoUrl !== DEFAULT_EMBLEM_URL && (
                  <button
                    type="button"
                    onClick={() => {
                      setLogoImgFailed(false);
                      onUpdateBrand({
                        logoUrl: DEFAULT_EMBLEM_URL,
                        logoFilename: 'bluebird_emblem.jpg',
                      });
                      onNotify('Restored default botanical emblem');
                    }}
                    className="text-xs text-[#414843] hover:text-[#1b1c19]"
                  >
                    Restore Default
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2.5 border-t border-[#e4e2dd]">
            <div className="pr-2">
              <p className="text-xs font-semibold text-[#1b1c19]">
                Embed Center Logo Badge in QR Code
              </p>
              <p className="text-xs text-[#414843]">
                Injects insulated emblem with automatic quiet-zone padding
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={brand.embedCenterLogo}
              aria-label="Toggle embedded center logo in QR code"
              onClick={() => onUpdateBrand({ embedCenterLogo: !brand.embedCenterLogo })}
              className={`w-12 h-7 rounded-full p-1 transition-colors flex items-center shrink-0 ${
                brand.embedCenterLogo ? 'bg-[#325744] justify-end' : 'bg-[#dbdad5] justify-start'
              }`}
            >
              <span className="w-5 h-5 bg-white rounded-full shadow-xs" />
            </button>
          </div>

          <div className="bg-white border border-[#c1c8c1] rounded-xl p-3 flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-[#325744] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold text-[#325744]">
                {brand.embedCenterLogo
                  ? 'Adaptive ECC: Level H (30% Recovery)'
                  : 'Standard ECC: Level M (15% Recovery)'}
              </p>
              <p className="text-xs text-[#414843]">
                {brand.embedCenterLogo
                  ? 'Reed-Solomon redundancy automatically raised so phone cameras lock cleanly over the center emblem.'
                  : 'Compact matrix density without center emblem cutout.'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Scannability Guardrail */}
      <section className="bg-white border border-[#e4e2dd] rounded-2xl p-4 sm:p-5 shadow-[0_2px_8px_-2px_rgba(30,43,36,0.04)] space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Contrast className="w-4 h-4 text-[#325744]" />
            <h2 className="font-[Epilogue,sans-serif] text-lg font-medium text-[#1b1c19]">
              2. Scannability Guardrail
            </h2>
          </div>
          <span className="text-xs font-semibold text-[#325744] tabular-nums">
            {ratio.toFixed(1)}:1 · {grade.grade}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="bg-[#f5f3ee] border border-[#e4e2dd] rounded-xl p-3 flex items-center justify-between gap-3 cursor-pointer">
            <div>
              <p className="text-xs font-semibold text-[#414843]">Primary Typography</p>
              <p className="text-xs font-mono font-semibold text-[#1b1c19] mt-0.5">
                {brand.primaryTextColor.toUpperCase()}
              </p>
            </div>
            <input
              type="color"
              value={brand.primaryTextColor}
              onChange={(e) => onUpdateBrand({ primaryTextColor: e.target.value })}
              aria-label="Choose primary typography color"
              className="w-9 h-9 rounded-lg border border-[#c1c8c1] cursor-pointer bg-white p-0.5"
            />
          </label>

          <label className="bg-[#f5f3ee] border border-[#e4e2dd] rounded-xl p-3 flex items-center justify-between gap-3 cursor-pointer">
            <div>
              <p className="text-xs font-semibold text-[#414843]">QR & Accent Ink</p>
              <p className="text-xs font-mono font-semibold text-[#1b1c19] mt-0.5">
                {effectiveQrColor.toUpperCase()}
              </p>
            </div>
            <input
              type="color"
              value={brand.qrAccentColor}
              onChange={(e) => onUpdateBrand({ qrAccentColor: e.target.value })}
              aria-label="Choose QR and accent ink color"
              className="w-9 h-9 rounded-lg border border-[#c1c8c1] cursor-pointer bg-white p-0.5"
            />
          </label>
        </div>

        <div className="bg-[#fbf9f4] border border-[#c1c8c1] rounded-xl p-3.5 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[#414843]">Photometric Contrast Audit</span>
            <span className="font-bold text-[#325744] tabular-nums">
              {ratio.toFixed(1)}:1 ({grade.grade})
            </span>
          </div>
          <div className="w-full bg-[#e4e2dd] rounded-full h-2 overflow-hidden">
            <div
              className="h-full rounded-full transition-all bg-[#325744]"
              style={{ width: `${meterPercent}%` }}
            />
          </div>

          <div className="pt-2 border-t border-[#e4e2dd] flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-[#1b1c19]">
                Auto-adjust QR ink if contrast drops below 4.5:1
              </p>
              <p className="text-xs text-[#414843]">
                Preserves instant iOS & Android barcode acquisition
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={brand.autoContrastGuardrail}
              aria-label="Toggle automatic contrast guardrail"
              onClick={() =>
                onUpdateBrand({ autoContrastGuardrail: !brand.autoContrastGuardrail })
              }
              className={`w-12 h-7 rounded-full p-1 transition-colors flex items-center shrink-0 ${
                brand.autoContrastGuardrail
                  ? 'bg-[#325744] justify-end'
                  : 'bg-[#dbdad5] justify-start'
              }`}
            >
              <span className="w-5 h-5 bg-white rounded-full shadow-xs" />
            </button>
          </div>
        </div>
      </section>

      {/* 3. Typography & Language */}
      <section className="bg-white border border-[#e4e2dd] rounded-2xl p-4 sm:p-5 shadow-[0_2px_8px_-2px_rgba(30,43,36,0.04)] space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Type className="w-4 h-4 text-[#325744]" />
            <h2 className="font-[Epilogue,sans-serif] text-lg font-medium text-[#1b1c19]">
              3. Typography & Language
            </h2>
          </div>
          <span className="text-xs text-[#4a705b] font-semibold">Typeshop</span>
        </div>

        <div className="space-y-2">
          <span className="block text-xs font-semibold text-[#414843]">
            Editorial Headline Typeface
          </span>
          <div className="grid grid-cols-1 gap-2">
            {FONT_OPTIONS.map((fontOpt) => {
              const active = brand.headlineFont === fontOpt.id;
              return (
                <button
                  key={fontOpt.id}
                  type="button"
                  onClick={() => onUpdateBrand({ headlineFont: fontOpt.id })}
                  className={`p-3 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors ${
                    active
                      ? 'bg-[#f5f3ee] border-[#4a705b]'
                      : 'bg-white border-[#e4e2dd] hover:bg-[#fbf9f4]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {active ? (
                      <CheckCircle2 className="w-4 h-4 text-[#325744] shrink-0" />
                    ) : (
                      <Circle className="w-4 h-4 text-[#c1c8c1] shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className={`text-base text-[#1b1c19] ${fontOpt.previewClass}`}>
                        {fontOpt.name}
                      </p>
                      <p className="text-xs text-[#717973] truncate">{fontOpt.desc}</p>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-[#325744] shrink-0">
                    {active ? 'Active' : 'Select'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="headline-copy-input" className="block text-xs font-semibold text-[#414843]">
            Headline Display Copy
          </label>
          <input
            id="headline-copy-input"
            type="text"
            value={brand.headlineCopy}
            onChange={(e) => onUpdateBrand({ headlineCopy: e.target.value })}
            className="w-full px-3.5 py-2.5 bg-[#fbf9f4] text-[#1b1c19] border border-[#c1c8c1] rounded-xl text-sm font-semibold focus:outline-none focus:border-[#325744] focus:bg-white"
          />
        </div>

        <div className="bg-[#f5f3ee] border border-[#e4e2dd] rounded-xl p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-[#1b1c19]">Dual-Language Specimen</p>
              <p className="text-xs text-[#414843]">
                Primary English + Secondary localized instruction
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={brand.dualLanguageEnabled}
              aria-label="Toggle dual language specimen"
              onClick={() => onUpdateBrand({ dualLanguageEnabled: !brand.dualLanguageEnabled })}
              className={`w-12 h-7 rounded-full p-1 transition-colors flex items-center shrink-0 ${
                brand.dualLanguageEnabled
                  ? 'bg-[#325744] justify-end'
                  : 'bg-[#dbdad5] justify-start'
              }`}
            >
              <span className="w-5 h-5 bg-white rounded-full shadow-xs" />
            </button>
          </div>

          {brand.dualLanguageEnabled && (
            <>
              <div className="bg-white border border-[#c1c8c1] rounded-xl p-3 flex items-center gap-2.5">
                <Languages className="w-4 h-4 text-[#325744] shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#1b1c19]">
                    {SECONDARY_LANGUAGES[brand.secondaryLanguage].label} —{' '}
                    {SECONDARY_LANGUAGES[brand.secondaryLanguage].nativeLabel}
                  </p>
                  <p
                    className="text-xs text-[#414843] italic truncate"
                    dir={SECONDARY_LANGUAGES[brand.secondaryLanguage].dir || 'ltr'}
                  >
                    &ldquo;{SECONDARY_LANGUAGES[brand.secondaryLanguage].scanPrompt}&rdquo;
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(Object.keys(SECONDARY_LANGUAGES) as SecondaryLanguageCode[]).map((code) => {
                  const lang = SECONDARY_LANGUAGES[code];
                  const active = brand.secondaryLanguage === code;
                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() => onUpdateBrand({ secondaryLanguage: code })}
                      className={`min-h-[34px] px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                        active
                          ? 'bg-[#325744] text-white border-[#325744]'
                          : 'bg-white text-[#1b1c19] border-[#c1c8c1] hover:bg-[#eae8e3]'
                      }`}
                    >
                      {lang.label} ({lang.nativeLabel})
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </section>

      {/* 4. Hospitality Policy Footer */}
      <section className="bg-white border border-[#e4e2dd] rounded-2xl p-4 sm:p-5 shadow-[0_2px_8px_-2px_rgba(30,43,36,0.04)] space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="font-[Epilogue,sans-serif] text-lg font-medium text-[#1b1c19]">
            4. Hospitality Policy
          </h2>
          <span className="text-xs text-[#717973] tabular-nums">
            {brand.footerCopy.length}/90 Chars
          </span>
        </div>
        <label htmlFor="footer-copy-input" className="block text-xs font-semibold text-[#414843]">
          Footnote, Socials & Courtesy Rules
        </label>
        <textarea
          id="footer-copy-input"
          rows={2}
          maxLength={90}
          value={brand.footerCopy}
          onChange={(e) => onUpdateBrand({ footerCopy: e.target.value })}
          className="w-full px-3.5 py-2.5 bg-[#fbf9f4] text-[#1b1c19] border border-[#c1c8c1] rounded-xl text-sm focus:outline-none focus:border-[#325744] focus:bg-white resize-none"
        />
      </section>

      <button
        type="button"
        onClick={onGoToStudio}
        className="w-full min-h-[48px] py-3 px-4 rounded-xl bg-[#325744] hover:bg-[#294e3b] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors shadow-sm"
      >
        <Layers className="w-4 h-4" />
        <span>Preview on Card (1:1 Studio Proof)</span>
      </button>
    </div>
  );
};
