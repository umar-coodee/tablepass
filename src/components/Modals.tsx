import React, { useState } from 'react';
import { Check, Copy, Lock, Plus, QrCode, Trash2, Unlock, X } from 'lucide-react';
import { BrandSettings, NetworkProfile, StudioSettings, THEME_PRESETS } from '../types/tablepass';
import { buildWifiUri, ensureScannableColor } from '../utils/wifiPayload';
import { QrCodeSvg } from './QrCodeSvg';

interface TestScanModalProps {
  open: boolean;
  onClose: () => void;
  profile: NetworkProfile;
  brand: BrandSettings;
  studio: StudioSettings;
  onNotify: (msg: string) => void;
}

export const TestScanModal: React.FC<TestScanModalProps> = ({
  open,
  onClose,
  profile,
  brand,
  studio,
  onNotify,
}) => {
  const [copiedUri, setCopiedUri] = useState(false);

  if (!open) return null;

  const theme = THEME_PRESETS[studio.themePreset];
  const qrColor = brand.autoContrastGuardrail
    ? ensureScannableColor(brand.qrAccentColor || theme.qrColor, '#ffffff')
    : brand.qrAccentColor || theme.qrColor;

  const wifiUri = buildWifiUri({
    ssid: profile.ssid,
    password: profile.password,
    security: profile.security,
    hidden: profile.hidden,
  });

  const handleCopyUri = () => {
    navigator.clipboard?.writeText(wifiUri).catch(() => {});
    setCopiedUri(true);
    onNotify('Copied WIFI: payload string');
    setTimeout(() => setCopiedUri(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1b1c19]/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="test-scan-title"
    >
      <div className="w-full max-w-md bg-white border border-[#e4e2dd] rounded-3xl p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#e3ece6] text-[#325744] flex items-center justify-center">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h2 id="test-scan-title" className="font-[Epilogue,sans-serif] text-lg font-semibold text-[#1b1c19]">
                Optical Camera Test Proof
              </h2>
              <p className="text-xs text-[#414843]">
                Point any iOS or Android camera at this screen
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close test scan modal"
            className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-[#414843] hover:bg-[#f5f3ee]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="bg-[#fbf9f4] border border-[#e4e2dd] rounded-2xl p-5 flex flex-col items-center">
          <QrCodeSvg
            ssid={profile.ssid}
            password={profile.password}
            security={profile.security}
            hidden={profile.hidden}
            embedCenterLogo={brand.embedCenterLogo}
            qrColor={qrColor}
            logoUrl={brand.logoUrl}
            className="w-56 h-56"
            quietZoneBg="#ffffff"
          />
          <p className="mt-3 text-xs font-medium text-[#325744]">
            ISO/IEC 18004 · Error Correction {brand.embedCenterLogo ? 'Level H (30%)' : 'Level M (15%)'}
          </p>
        </div>

        <div className="bg-[#f5f3ee] border border-[#e4e2dd] rounded-xl p-3 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#414843]">Encoded URI Payload</span>
            <button
              type="button"
              onClick={handleCopyUri}
              className="text-xs font-semibold text-[#325744] inline-flex items-center gap-1 hover:underline"
            >
              {copiedUri ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedUri ? 'Copied' : 'Copy URI'}</span>
            </button>
          </div>
          <code className="block text-xs font-mono text-[#1b1c19] break-all bg-white border border-[#e4e2dd] rounded-lg px-2.5 py-2">
            {wifiUri}
          </code>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-[#325744] hover:bg-[#294e3b] text-white text-sm font-semibold transition-colors"
        >
          Done Testing
        </button>
      </div>
    </div>
  );
};

interface PinLockModalProps {
  open: boolean;
  mode: 'set' | 'unlock';
  hasExistingPin: boolean;
  onClose: () => void;
  onSetPin: (pin: string) => Promise<void>;
  onUnlockWithPin: (pin: string) => Promise<void>;
  onDisablePin: () => void;
}

export const PinLockModal: React.FC<PinLockModalProps> = ({
  open,
  mode,
  hasExistingPin,
  onClose,
  onSetPin,
  onUnlockWithPin,
  onDisablePin,
}) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(pin)) {
      setError('Enter a 6-digit numeric PIN.');
      return;
    }
    setError('');
    setBusy(true);
    try {
      if (mode === 'unlock') {
        await onUnlockWithPin(pin);
      } else {
        await onSetPin(pin);
      }
      setPin('');
      onClose();
    } catch {
      setError(mode === 'unlock' ? 'Incorrect PIN or unable to decrypt local vault.' : 'Failed to encrypt vault.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1b1c19]/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pin-modal-title"
    >
      <div className="w-full max-w-sm bg-white border border-[#e4e2dd] rounded-3xl p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#e3ece6] text-[#325744] flex items-center justify-center">
              {mode === 'unlock' ? <Unlock className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
            </div>
            <div>
              <h2 id="pin-modal-title" className="font-[Epilogue,sans-serif] text-lg font-semibold text-[#1b1c19]">
                {mode === 'unlock' ? 'Unlock Manager Vault' : 'Manager Vault PIN Lock'}
              </h2>
              <p className="text-xs text-[#414843]">PBKDF2 (100k) · AES-GCM-256</p>
            </div>
          </div>
          {mode !== 'unlock' && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close PIN modal"
              className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-[#414843] hover:bg-[#f5f3ee]"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <p className="text-xs text-[#414843] leading-relaxed">
          {mode === 'unlock'
            ? 'Your saved Wi-Fi profiles are encrypted in browser storage. Enter your 6-digit PIN to decrypt.'
            : 'Protect saved Wi-Fi credentials in local browser storage with a 6-digit PIN derived via Web Crypto PBKDF2.'}
        </p>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label htmlFor="vault-pin-input" className="block text-xs font-semibold text-[#1b1c19] mb-1">
              6-Digit PIN
            </label>
            <input
              id="vault-pin-input"
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="••••••"
              className="w-full px-3.5 py-2.5 bg-[#fbf9f4] border border-[#c1c8c1] rounded-xl font-mono text-lg tracking-[0.35em] text-center text-[#1b1c19] focus:outline-none focus:border-[#325744]"
              autoFocus
            />
          </div>

          {error && (
            <p className="text-xs text-[#ba1a1a] bg-[#ffdad6] px-3 py-2 rounded-lg font-medium">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-[#325744] hover:bg-[#294e3b] text-white text-sm font-semibold transition-colors disabled:opacity-60"
          >
            {busy ? 'Deriving AES-256 Key...' : mode === 'unlock' ? 'Unlock Vault' : 'Encrypt & Lock Vault'}
          </button>
        </form>

        {mode === 'set' && hasExistingPin && (
          <button
            type="button"
            onClick={() => {
              onDisablePin();
              onClose();
            }}
            className="w-full min-h-[40px] py-2 px-4 rounded-xl bg-[#faf0eb] text-[#7c401d] border border-[#e6d8cc] text-xs font-semibold hover:bg-[#f5e4da] transition-colors"
          >
            Remove PIN Lock
          </button>
        )}
      </div>
    </div>
  );
};

interface ProfileSwitcherModalProps {
  open: boolean;
  onClose: () => void;
  profiles: NetworkProfile[];
  activeId: string;
  onSelect: (id: string) => void;
  onCreate: (name: string, salon: string) => void;
  onDelete: (id: string) => void;
}

export const ProfileSwitcherModal: React.FC<ProfileSwitcherModalProps> = ({
  open,
  onClose,
  profiles,
  activeId,
  onSelect,
  onCreate,
  onDelete,
}) => {
  const [newName, setNewName] = useState('');
  const [newSalon, setNewSalon] = useState('Main Room');

  if (!open) return null;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onCreate(newName.trim(), newSalon.trim() || 'Main Room');
    setNewName('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1b1c19]/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profiles-modal-title"
    >
      <div className="w-full max-w-md bg-white border border-[#e4e2dd] rounded-3xl p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <h2 id="profiles-modal-title" className="font-[Epilogue,sans-serif] text-lg font-semibold text-[#1b1c19]">
            Saved Network Profiles
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profiles modal"
            className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-[#414843] hover:bg-[#f5f3ee]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
          {profiles.map((p) => {
            const active = p.id === activeId;
            return (
              <div
                key={p.id}
                className={`flex items-center justify-between p-3 rounded-xl border transition-colors ${
                  active
                    ? 'bg-[#f3f7f4] border-[#4a705b]'
                    : 'bg-[#fbf9f4] border-[#e4e2dd] hover:bg-[#f5f3ee]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    onSelect(p.id);
                    onClose();
                  }}
                  className="flex-1 text-left min-w-0 pr-2"
                >
                  <p className="text-sm font-semibold text-[#1b1c19] truncate">{p.profileName}</p>
                  <p className="text-xs text-[#414843] truncate">
                    {p.ssid} · {p.salonLabel} · {p.tableLabel}
                  </p>
                </button>
                {profiles.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onDelete(p.id)}
                    aria-label={`Delete ${p.profileName}`}
                    className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-[#717973] hover:text-[#ba1a1a] hover:bg-[#ffdad6]/50 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <form onSubmit={handleAdd} className="pt-3 border-t border-[#e4e2dd] space-y-2.5">
          <p className="text-xs font-semibold text-[#414843]">Create New Profile</p>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Rooftop Lounge"
              className="px-3 py-2 bg-[#fbf9f4] border border-[#c1c8c1] rounded-xl text-sm text-[#1b1c19] focus:outline-none focus:border-[#325744]"
            />
            <input
              type="text"
              value={newSalon}
              onChange={(e) => setNewSalon(e.target.value)}
              placeholder="Zone (e.g. Terrace)"
              className="px-3 py-2 bg-[#fbf9f4] border border-[#c1c8c1] rounded-xl text-sm text-[#1b1c19] focus:outline-none focus:border-[#325744]"
            />
          </div>
          <button
            type="submit"
            className="w-full min-h-[42px] py-2 px-4 rounded-xl bg-[#325744] hover:bg-[#294e3b] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Network Profile</span>
          </button>
        </form>
      </div>
    </div>
  );
};
