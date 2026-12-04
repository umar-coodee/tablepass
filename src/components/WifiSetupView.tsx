import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronsUpDown,
  Circle,
  Coffee,
  Dices,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  MemoryStick,
  Plus,
  QrCode,
  RefreshCw,
  Router,
  Save,
  Wifi,
  X,
} from 'lucide-react';
import {
  BrandSettings,
  NetworkProfile,
  SecurityProtocol,
  StudioSettings,
  THEME_PRESETS,
} from '../types/tablepass';
import {
  ensureScannableColor,
  evaluatePassphrase,
  generateHospitalityPassphrase,
  getUtf8ByteLength,
} from '../utils/wifiPayload';
import { QrCodeSvg } from './QrCodeSvg';

interface WifiSetupViewProps {
  profile: NetworkProfile;
  brand: BrandSettings;
  studio: StudioSettings;
  ramMode: boolean;
  hasPinLock: boolean;
  onUpdateProfile: (patch: Partial<NetworkProfile>) => void;
  onOpenProfilesModal: () => void;
  onToggleRamMode: () => void;
  onOpenPinModal: () => void;
  onOpenTestScan: () => void;
  onSaveVault: () => void;
  onNotify: (msg: string) => void;
}

const SECURITY_OPTIONS: {
  id: SecurityProtocol;
  title: string;
  subtitle: string;
}[] = [
  { id: 'WPA3', title: 'WPA2 / WPA3', subtitle: 'Personal (SAE)' },
  { id: 'WPA', title: 'WPA / WPA2', subtitle: 'Legacy Mixed' },
  { id: 'NOPASS', title: 'Open', subtitle: 'No Password' },
  { id: 'ENT', title: 'Enterprise', subtitle: '802.1X EAP' },
];

export const WifiSetupView: React.FC<WifiSetupViewProps> = ({
  profile,
  brand,
  studio,
  ramMode,
  hasPinLock,
  onUpdateProfile,
  onOpenProfilesModal,
  onToggleRamMode,
  onOpenPinModal,
  onOpenTestScan,
  onSaveVault,
  onNotify,
}) => {
  const [showPassword, setShowPassword] = useState(false);

  const ssidBytes = getUtf8ByteLength(profile.ssid);
  const ssidWarning = ssidBytes > 32;
  const evalResult = evaluatePassphrase(profile.password);
  const theme = THEME_PRESETS[studio.themePreset];
  const qrColor = brand.autoContrastGuardrail
    ? ensureScannableColor(brand.qrAccentColor || theme.qrColor, theme.cardBg)
    : brand.qrAccentColor || theme.qrColor;

  const handleRotatePassword = () => {
    const fresh = generateHospitalityPassphrase();
    onUpdateProfile({
      password: fresh,
      security: profile.security === 'NOPASS' ? 'WPA3' : profile.security,
      updatedAt: 'Updated just now',
    });
    onNotify('Rotated passphrase. Ready for re-print.');
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Saved Profiles Selector Card */}
      <section className="bg-white border border-[#e5e2dc] p-4 sm:p-5 rounded-2xl shadow-[0_2px_8px_-2px_rgba(30,43,36,0.04)] flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Router className="w-4 h-4 text-[#325744]" />
            <h2 className="font-[Epilogue,sans-serif] text-base font-semibold text-[#1b1c19]">
              Saved Profiles
            </h2>
          </div>
          <button
            type="button"
            onClick={onOpenProfilesModal}
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#f5f3ee] border border-[#c1c8c1] rounded-xl text-[#325744] hover:bg-[#eae8e3] transition-colors text-xs font-semibold whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Switch / New</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenProfilesModal}
          className="w-full flex items-center justify-between bg-[#fbf9f4] border border-[#e5e2dc] hover:border-[#4a705b] p-3 rounded-xl text-left transition-colors"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#e3ece6] border border-[#c7dbcf] flex items-center justify-center shrink-0">
              <Coffee className="w-4 h-4 text-[#325744]" />
            </div>
            <div className="min-w-0">
              <p className="text-[15px] font-semibold text-[#1b1c19] truncate">
                {profile.profileName}
              </p>
              <p className="text-xs text-[#414843] truncate">
                {profile.updatedAt} · {profile.salonLabel} · {profile.tableLabel}
              </p>
            </div>
          </div>
          <ChevronsUpDown className="w-4 h-4 text-[#717973] shrink-0" />
        </button>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#414843] pt-0.5">
          <span>Printed: {profile.lastPrintedAt}</span>
          <span className="font-medium text-[#325744]">
            {ramMode ? 'Ephemeral RAM Active' : 'Client-Side Vault Healthy'}
          </span>
        </div>
      </section>

      {/* Network Broadcast Specification Form */}
      <section className="bg-white border border-[#e5e2dc] p-4 sm:p-5 rounded-2xl shadow-[0_2px_8px_-2px_rgba(30,43,36,0.04)] flex flex-col gap-4">
        <div className="flex items-center justify-between pb-2 border-b border-[#f0eee9]">
          <h2 className="font-[Epilogue,sans-serif] text-lg font-medium text-[#1b1c19]">
            Network Broadcast Specs
          </h2>
          <span className="text-xs font-mono text-[#476555]">WIFI:S:;T:;P:;;</span>
        </div>

        {/* SSID + Table Label */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2 flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="ssid-input"
                className="text-xs font-semibold text-[#1b1c19] flex items-center gap-1"
              >
                Network Name (SSID)
                <span className="text-[#7c401d]">*</span>
              </label>
              <span
                className={`text-xs font-mono tabular-nums ${
                  ssidWarning ? 'text-[#ba1a1a] font-semibold' : 'text-[#414843]'
                }`}
              >
                {ssidBytes}/32 Octets
              </span>
            </div>
            <div className="relative flex items-center">
              <Wifi className="w-4 h-4 absolute left-3.5 text-[#717973] pointer-events-none" />
              <input
                id="ssid-input"
                type="text"
                value={profile.ssid}
                onChange={(e) => onUpdateProfile({ ssid: e.target.value })}
                placeholder="e.g. Cafe_Guest_5G"
                className="w-full pl-10 pr-10 py-2.5 bg-[#f5f3ee] border border-[#c1c8c1] text-[#1b1c19] placeholder:text-[#717973] text-sm rounded-xl outline-none focus:bg-white focus:border-[#325744] focus:ring-2 focus:ring-[#325744]/15 transition-all"
              />
              {profile.ssid && (
                <button
                  type="button"
                  onClick={() => onUpdateProfile({ ssid: '' })}
                  aria-label="Clear network name"
                  className="absolute right-2.5 p-1.5 text-[#717973] hover:text-[#1b1c19] rounded-lg"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <p className="text-xs text-[#414843]">
              Auto-escaped QR delimiters: <code className="font-mono text-[#325744]">\ ; : , &quot;</code>
            </p>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="table-label-input" className="text-xs font-semibold text-[#1b1c19]">
              Table / Zone Tag
            </label>
            <input
              id="table-label-input"
              type="text"
              value={profile.tableLabel}
              onChange={(e) => onUpdateProfile({ tableLabel: e.target.value })}
              placeholder="Table 04"
              className="w-full px-3.5 py-2.5 bg-[#f5f3ee] border border-[#c1c8c1] text-[#1b1c19] text-sm rounded-xl outline-none focus:bg-white focus:border-[#325744] focus:ring-2 focus:ring-[#325744]/15 transition-all"
            />
            <p className="text-xs text-[#717973]">Shown on card top-right</p>
          </div>
        </div>

        {/* Security Encryption Selection */}
        <div className="flex flex-col gap-2">
          <span className="text-xs font-semibold text-[#1b1c19]">Security Protocol</span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {SECURITY_OPTIONS.map((opt) => {
              const selected = profile.security === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdateProfile({ security: opt.id })}
                  className={`flex flex-col p-3 rounded-xl text-left transition-all border min-h-[44px] ${
                    selected
                      ? 'bg-[#4a705b] text-white border-[#325744]'
                      : 'bg-[#f5f3ee] text-[#1b1c19] border-[#e5e2dc] hover:bg-[#eae8e3]'
                  }`}
                >
                  <div className="flex items-center justify-between w-full mb-1">
                    <span className="text-xs font-semibold whitespace-nowrap">{opt.title}</span>
                    {selected ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    ) : (
                      <Circle className="w-4 h-4 text-[#717973] shrink-0" />
                    )}
                  </div>
                  <span className={`text-xs ${selected ? 'text-white/90' : 'text-[#414843]'}`}>
                    {opt.subtitle}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Hidden Network Toggle */}
        <div className="flex items-center justify-between p-3.5 rounded-xl bg-[#f5f3ee] border border-[#e5e2dc]">
          <div className="pr-3">
            <p className="text-xs font-semibold text-[#1b1c19]">Hidden Network</p>
            <p className="text-xs text-[#414843]">
              Appends <code className="font-mono">H:true</code> for non-broadcasting SSIDs
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={profile.hidden}
            aria-label="Toggle hidden network"
            onClick={() => onUpdateProfile({ hidden: !profile.hidden })}
            className={`w-12 h-7 rounded-full p-1 transition-colors flex items-center shrink-0 ${
              profile.hidden ? 'bg-[#325744] justify-end' : 'bg-[#dbdad5] justify-start'
            }`}
          >
            <span className="w-5 h-5 bg-white rounded-full shadow-xs" />
          </button>
        </div>

        {/* Passphrase Field */}
        <div
          className={`flex flex-col gap-2 transition-opacity ${
            profile.security === 'NOPASS' ? 'opacity-45 pointer-events-none' : 'opacity-100'
          }`}
        >
          <div className="flex items-center justify-between">
            <label
              htmlFor="password-input"
              className="text-xs font-semibold text-[#1b1c19] flex items-center gap-1"
            >
              Passphrase / Key
              <span className="text-[#7c401d]">*</span>
            </label>
            <span className="text-xs font-mono font-semibold text-[#325744] tabular-nums">
              {profile.security === 'NOPASS'
                ? 'Not required'
                : `${evalResult.length} chars (${evalResult.label})`}
            </span>
          </div>

          <div className="relative flex items-center">
            <KeyRound className="w-4 h-4 absolute left-3.5 text-[#717973] pointer-events-none" />
            <input
              id="password-input"
              type={showPassword ? 'text' : 'password'}
              value={profile.password}
              onChange={(e) => onUpdateProfile({ password: e.target.value })}
              placeholder="Min 8 characters"
              disabled={profile.security === 'NOPASS'}
              className="w-full pl-10 pr-24 py-2.5 bg-[#f5f3ee] border border-[#c1c8c1] text-[#1b1c19] text-sm font-mono rounded-xl outline-none focus:bg-white focus:border-[#325744] focus:ring-2 focus:ring-[#325744]/15 transition-all"
            />
            <div className="absolute right-2 flex items-center gap-1">
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide passphrase' : 'Show passphrase'}
                className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[#414843] hover:text-[#1b1c19] rounded-lg"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={handleRotatePassword}
                title="Generate Memorable Passphrase"
                aria-label="Generate memorable passphrase"
                className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[#325744] hover:bg-[#e3ece6] rounded-lg transition-colors"
              >
                <Dices className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Strength Meter */}
          <div className="grid grid-cols-4 gap-1.5 h-1.5 mt-0.5" aria-hidden="true">
            {[1, 2, 3, 4].map((step) => (
              <div
                key={step}
                className={`rounded-full transition-colors ${
                  evalResult.score >= step
                    ? evalResult.score <= 1
                      ? 'bg-[#ba1a1a]'
                      : evalResult.score === 2
                        ? 'bg-[#995732]'
                        : 'bg-[#325744]'
                    : 'bg-[#e4e2dd]'
                }`}
              />
            ))}
          </div>

          <label className="flex items-start gap-2.5 mt-1.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={profile.hidePasswordOnCard}
              onChange={(e) => onUpdateProfile({ hidePasswordOnCard: e.target.checked })}
              className="mt-0.5 w-4 h-4 rounded border-[#c1c8c1] text-[#325744] focus:ring-[#325744]"
            />
            <span className="flex flex-col">
              <span className="text-xs font-semibold text-[#1b1c19]">
                Conceal plaintext passphrase on printed card
              </span>
              <span className="text-xs text-[#414843]">
                Prompts guests to scan the QR code instead of reading the key.
              </span>
            </span>
          </label>
        </div>
      </section>

      {/* Mobile Compact Specimen Tile (Desktop uses sticky right-hand proof) */}
      <section className="lg:hidden bg-white border border-[#e5e2dc] p-4 rounded-2xl flex flex-col gap-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-[#414843]">Quick Specimen Check</span>
          <span className="text-[#325744] font-medium">Cotton 300gsm · {profile.tableLabel}</span>
        </div>
        <div className="bg-[#fafaf7] p-3.5 rounded-xl border border-[#e5e2dc] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#325744] mb-0.5">Guest Wi-Fi</p>
            <p className="font-[Epilogue,sans-serif] text-lg font-semibold text-[#1b1c19] truncate">
              {profile.ssid || 'Guest_WiFi'}
            </p>
            <p className="text-xs text-[#414843] mt-0.5 truncate font-mono">
              {profile.security === 'NOPASS'
                ? 'Open Network'
                : profile.hidePasswordOnCard
                  ? 'Scan QR to join'
                  : `Key: ${profile.password}`}
            </p>
          </div>
          <div className="bg-white border border-[#e5e2dc] p-1.5 rounded-xl shrink-0">
            <QrCodeSvg
              ssid={profile.ssid}
              password={profile.password}
              security={profile.security}
              hidden={profile.hidden}
              embedCenterLogo={brand.embedCenterLogo}
              qrColor={qrColor}
              logoUrl={brand.logoUrl}
              className="w-16 h-16"
            />
          </div>
        </div>
      </section>

      {/* Ephemeral RAM & PIN Lock Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white border border-[#e5e2dc] p-4 rounded-2xl flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MemoryStick className="w-4 h-4 text-[#325744]" />
              <span className="text-sm font-semibold text-[#1b1c19]">Public POS / RAM Mode</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={ramMode}
              aria-label="Toggle ephemeral RAM mode"
              onClick={onToggleRamMode}
              className={`w-12 h-7 rounded-full p-1 transition-colors flex items-center shrink-0 ${
                ramMode ? 'bg-[#325744] justify-end' : 'bg-[#dbdad5] justify-start'
              }`}
            >
              <span className="w-5 h-5 bg-white rounded-full shadow-xs" />
            </button>
          </div>
          <p className="text-xs text-[#414843] leading-relaxed">
            Keeps credentials strictly in browser memory with zero LocalStorage writes. Closing the tab wipes everything.
          </p>
        </div>

        <div className="bg-white border border-[#e5e2dc] p-4 rounded-2xl flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#325744]" />
              <span className="text-sm font-semibold text-[#1b1c19]">Manager Vault PIN</span>
            </div>
            <span className="text-xs font-mono text-[#414843]">AES-GCM-256</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-[#414843]">
              {hasPinLock ? 'Encrypted with 6-digit PIN' : 'Optional PBKDF2 local lock'}
            </span>
            <button
              type="button"
              onClick={onOpenPinModal}
              className="min-h-[40px] px-3.5 py-2 bg-[#f5f3ee] border border-[#c1c8c1] rounded-xl text-xs font-semibold text-[#1b1c19] hover:bg-[#eae8e3] transition-colors whitespace-nowrap"
            >
              {hasPinLock ? 'Manage PIN' : 'Set 6-Digit PIN'}
            </button>
          </div>
        </div>
      </section>

      {/* Bottom Action Row */}
      <div className="flex flex-col gap-2.5 pt-1">
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onOpenTestScan}
            className="min-h-[44px] flex items-center justify-center gap-2 py-2.5 px-4 bg-white border border-[#c1c8c1] hover:bg-[#f5f3ee] text-[#1b1c19] text-xs font-semibold rounded-xl transition-colors"
          >
            <QrCode className="w-4 h-4 text-[#325744]" />
            <span>Test Scan Proof</span>
          </button>
          <button
            type="button"
            onClick={handleRotatePassword}
            className="min-h-[44px] flex items-center justify-center gap-2 py-2.5 px-4 bg-white border border-[#c1c8c1] hover:bg-[#f5f3ee] text-[#1b1c19] text-xs font-semibold rounded-xl transition-colors"
          >
            <RefreshCw className="w-4 h-4 text-[#476555]" />
            <span>Rotate Passkey</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onSaveVault}
          className="min-h-[48px] w-full flex items-center justify-center gap-2 py-3 px-4 bg-[#325744] hover:bg-[#294e3b] text-white text-sm font-semibold rounded-xl transition-colors shadow-sm"
        >
          <Save className="w-4 h-4" />
          <span>{ramMode ? 'Commit to Volatile RAM Session' : 'Save to Local Profiles'}</span>
        </button>
      </div>
    </div>
  );
};
