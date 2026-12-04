import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, Crop, RotateCw } from 'lucide-react';
import { BottomNav } from './components/BottomNav';
import { BrandSettingsView } from './components/BrandSettingsView';
import { ExportCenterView } from './components/ExportCenterView';
import { PinLockModal, ProfileSwitcherModal, TestScanModal } from './components/Modals';
import { SpecimenCard } from './components/SpecimenCard';
import { StudioView } from './components/StudioView';
import { TopBar } from './components/TopBar';
import { WifiSetupView } from './components/WifiSetupView';
import {
  ActiveTab,
  BatchConfig,
  BrandSettings,
  ExportFormat,
  INITIAL_BATCH,
  INITIAL_BRAND,
  INITIAL_PROFILES,
  INITIAL_STUDIO,
  NetworkProfile,
  StudioSettings,
  TablePassBundle,
  THEME_PRESETS,
  ThemePresetId,
} from './types/tablepass';
import {
  clearPersistedVault,
  downloadBundleJson,
  hasEncryptedVault,
  loadPlainVault,
  parseBundleFile,
  saveEncryptedVault,
  savePlainVault,
  unlockEncryptedVault,
} from './utils/cryptoVault';
import {
  buildBatchTableLabels,
  downloadPdfBytes,
  generateImpositionPdf,
} from './utils/pdfExporter';
import { downloadCardPng300Dpi, downloadCardSvg } from './utils/qrEngine';

interface Snapshot {
  profiles: NetworkProfile[];
  activeProfileId: string;
  brand: BrandSettings;
  studio: StudioSettings;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('wifi');
  const [profiles, setProfiles] = useState<NetworkProfile[]>(INITIAL_PROFILES);
  const [activeProfileId, setActiveProfileId] = useState<string>(INITIAL_PROFILES[0].id);
  const [brand, setBrand] = useState<BrandSettings>(INITIAL_BRAND);
  const [studio, setStudio] = useState<StudioSettings>(INITIAL_STUDIO);
  const [batch, setBatch] = useState<BatchConfig>(INITIAL_BATCH);
  const [exportFormat, setExportFormat] = useState<ExportFormat>('pdf');

  // Security & Ephemeral RAM State
  const [ramMode, setRamMode] = useState<boolean>(false);
  const [vaultPin, setVaultPin] = useState<string | null>(null);
  const [pinModalOpen, setPinModalOpen] = useState<boolean>(false);
  const [pinModalMode, setPinModalMode] = useState<'set' | 'unlock'>('set');
  const [testScanOpen, setTestScanOpen] = useState<boolean>(false);
  const [profilesModalOpen, setProfilesModalOpen] = useState<boolean>(false);

  // Undo / Redo history
  const [undoStack, setUndoStack] = useState<Snapshot[]>([]);
  const [redoStack, setRedoStack] = useState<Snapshot[]>([]);

  // Toast feedback
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  const notify = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimer.current) {
      window.clearTimeout(toastTimer.current);
    }
    toastTimer.current = window.setTimeout(() => {
      setToastMsg(null);
    }, 2800);
  }, []);

  // Load persisted plain vault or prompt for PIN unlock if encrypted vault exists
  useEffect(() => {
    if (hasEncryptedVault()) {
      setPinModalMode('unlock');
      setPinModalOpen(true);
      return;
    }
    const saved = loadPlainVault();
    if (saved) {
      setProfiles(saved.profiles);
      if (saved.profiles.some((p) => p.id === saved.activeProfileId)) {
        setActiveProfileId(saved.activeProfileId);
      } else if (saved.profiles[0]) {
        setActiveProfileId(saved.profiles[0].id);
      }
      setBrand(saved.brand);
      setStudio(saved.studio);
      if (saved.batch) setBatch(saved.batch);
    }
  }, []);

  // Scrub volatile memory on unload if RAM mode is active
  useEffect(() => {
    if (!ramMode) return;
    const handleUnload = () => {
      clearPersistedVault();
    };
    window.addEventListener('beforeunload', handleUnload);
    return () => window.removeEventListener('beforeunload', handleUnload);
  }, [ramMode]);

  const activeProfile =
    profiles.find((p) => p.id === activeProfileId) ?? profiles[0] ?? INITIAL_PROFILES[0];

  const pushHistory = useCallback(() => {
    setUndoStack((prev) => [
      ...prev.slice(-19),
      { profiles, activeProfileId, brand, studio },
    ]);
    setRedoStack([]);
  }, [profiles, activeProfileId, brand, studio]);

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    setRedoStack((r) => [...r, { profiles, activeProfileId, brand, studio }]);
    setUndoStack((u) => u.slice(0, -1));
    setProfiles(previous.profiles);
    setActiveProfileId(previous.activeProfileId);
    setBrand(previous.brand);
    setStudio(previous.studio);
    notify('Undid last change');
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setUndoStack((u) => [...u, { profiles, activeProfileId, brand, studio }]);
    setRedoStack((r) => r.slice(0, -1));
    setProfiles(next.profiles);
    setActiveProfileId(next.activeProfileId);
    setBrand(next.brand);
    setStudio(next.studio);
    notify('Redid change');
  };

  const handleUpdateProfile = (patch: Partial<NetworkProfile>) => {
    pushHistory();
    setProfiles((prev) =>
      prev.map((p) => (p.id === activeProfile.id ? { ...p, ...patch } : p))
    );
  };

  const handleUpdateBrand = (patch: Partial<BrandSettings>) => {
    pushHistory();
    setBrand((prev) => ({ ...prev, ...patch }));
  };

  const handleUpdateStudio = (patch: Partial<StudioSettings>) => {
    pushHistory();
    setStudio((prev) => ({ ...prev, ...patch }));
  };

  const handleApplyPreset = (presetId: ThemePresetId) => {
    pushHistory();
    const preset = THEME_PRESETS[presetId];
    setStudio((prev) => ({ ...prev, themePreset: presetId }));
    setBrand((prev) => ({
      ...prev,
      primaryTextColor: preset.primaryText,
      qrAccentColor: preset.qrColor,
    }));
    notify(`Applied theme: ${preset.name}`);
  };

  const handleResetDefaults = () => {
    pushHistory();
    setBrand(INITIAL_BRAND);
    setStudio(INITIAL_STUDIO);
    notify('Restored default Linen & Sage specimen');
  };

  const buildCurrentBundle = (): TablePassBundle => ({
    version: '2.4',
    exportedAt: new Date().toISOString(),
    profiles,
    activeProfileId: activeProfile.id,
    brand,
    studio,
    batch,
  });

  const handleSaveVault = async () => {
    if (ramMode) {
      notify('Active in volatile RAM only (nothing written to disk).');
      return;
    }
    const bundle = buildCurrentBundle();
    if (vaultPin) {
      await saveEncryptedVault(bundle, vaultPin);
      notify(`Encrypted & saved "${activeProfile.profileName}" locally.`);
    } else {
      savePlainVault(bundle);
      notify(`Saved "${activeProfile.profileName}" to local profiles.`);
    }
  };

  const handleToggleRamMode = () => {
    const next = !ramMode;
    setRamMode(next);
    if (next) {
      clearPersistedVault();
      setVaultPin(null);
      notify('RAM Wipe ON: local storage cleared; credentials stay in volatile memory.');
    } else {
      savePlainVault(buildCurrentBundle());
      notify('RAM Wipe OFF: local persistence restored.');
    }
  };

  const handleSetPin = async (pin: string) => {
    setRamMode(false);
    setVaultPin(pin);
    await saveEncryptedVault(buildCurrentBundle(), pin);
    notify('Manager Vault locked with PBKDF2 + AES-GCM-256.');
  };

  const handleUnlockWithPin = async (pin: string) => {
    const decrypted = await unlockEncryptedVault(pin);
    setProfiles(decrypted.profiles);
    setActiveProfileId(decrypted.activeProfileId || decrypted.profiles[0]?.id);
    setBrand(decrypted.brand);
    setStudio(decrypted.studio);
    if (decrypted.batch) setBatch(decrypted.batch);
    setVaultPin(pin);
    notify('Manager Vault unlocked.');
  };

  const handleDisablePin = () => {
    setVaultPin(null);
    if (!ramMode) {
      savePlainVault(buildCurrentBundle());
    }
    notify('Vault PIN lock removed.');
  };

  const handleCreateProfile = (name: string, salon: string) => {
    const id = `prof-${Date.now()}`;
    const created: NetworkProfile = {
      id,
      profileName: name,
      salonLabel: salon,
      tableLabel: 'Table 01',
      ssid: `${name.replace(/\s+/g, '_')}_Guest`,
      password: '',
      security: 'WPA3',
      hidden: false,
      hidePasswordOnCard: false,
      updatedAt: 'Created just now',
      lastPrintedAt: 'Not yet printed',
    };
    setProfiles((prev) => [...prev, created]);
    setActiveProfileId(id);
    notify(`Created profile "${name}"`);
  };

  const handleDeleteProfile = (id: string) => {
    if (profiles.length <= 1) return;
    const remaining = profiles.filter((p) => p.id !== id);
    setProfiles(remaining);
    if (activeProfileId === id && remaining[0]) {
      setActiveProfileId(remaining[0].id);
    }
    notify('Profile removed');
  };

  const handleDownloadPdf = async () => {
    const bytes = await generateImpositionPdf({
      profile: activeProfile,
      brand,
      studio,
    });
    const slug = (activeProfile.ssid || 'TablePass').replace(/[^a-zA-Z0-9_-]/g, '_');
    await downloadPdfBytes(bytes, `TablePass-${slug}.pdf`);
    handleUpdateProfile({ lastPrintedAt: 'Exported just now' });
    notify(`Downloaded vector PDF (${studio.paperSize.toUpperCase()})`);
  };

  const handleGenerateBatchPdf = async () => {
    const labels = buildBatchTableLabels(batch);
    const bytes = await generateImpositionPdf({
      profile: activeProfile,
      brand,
      studio,
      tableLabels: labels,
    });
    const slug = (activeProfile.ssid || 'Batch').replace(/[^a-zA-Z0-9_-]/g, '_');
    await downloadPdfBytes(bytes, `TablePass-${slug}-Batch-${labels.length}.pdf`);
    notify(`Generated ${labels.length}-table batch PDF`);
  };

  const handleDownloadPng = async () => {
    await downloadCardPng300Dpi(activeProfile, brand, studio);
    notify('Exported 300 DPI high-resolution PNG');
  };

  const handleDownloadSvg = () => {
    downloadCardSvg(activeProfile, brand, studio);
    notify('Exported clean vector SVG');
  };

  const handleExportBackup = () => {
    downloadBundleJson(buildCurrentBundle());
    notify('Exported .wificard.json backup');
  };

  const handleImportBackup = async (file: File) => {
    try {
      const imported = await parseBundleFile(file);
      pushHistory();
      setProfiles(imported.profiles);
      setActiveProfileId(imported.activeProfileId || imported.profiles[0]?.id);
      setBrand(imported.brand);
      setStudio(imported.studio);
      if (imported.batch) setBatch(imported.batch);
      notify('Restored venue bundle from backup');
    } catch {
      notify('Could not read .wificard.json file');
    }
  };

  return (
    <div className="min-h-screen bg-[#fbf9f4] text-[#1b1c19] flex flex-col">
      <TopBar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        ramMode={ramMode}
        onToggleRamMode={handleToggleRamMode}
        hasPinLock={Boolean(vaultPin)}
        onOpenPinModal={() => {
          setPinModalMode('set');
          setPinModalOpen(true);
        }}
      />

      {/* Main Responsive Workspace */}
      <main className="no-print flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 pt-5 pb-24 lg:pb-12">
        {/* Quiet Sub-Header Context Strip */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#e4e2dd]">
          <div className="text-xs text-[#414843]">
            <span className="font-semibold text-[#325744]">Zero-Server Client-Side Studio</span>
            <span className="mx-2" aria-hidden="true">
              ·
            </span>
            <span>{brand.venueName}</span>
            <span className="mx-2" aria-hidden="true">
              ·
            </span>
            <span>{activeProfile.ssid || 'Untitled SSID'}</span>
          </div>
          <div className="text-xs text-[#717973]">
            {ramMode ? 'Volatile RAM Mode (No Persistence)' : 'Local Storage Ready'}
          </div>
        </div>

        {/* 12-Column Responsive Split: Active Editor (7 cols) + Pinned 1:1 Specimen Proof (5 cols) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7">
            {activeTab === 'wifi' && (
              <WifiSetupView
                profile={activeProfile}
                brand={brand}
                studio={studio}
                ramMode={ramMode}
                hasPinLock={Boolean(vaultPin)}
                onUpdateProfile={handleUpdateProfile}
                onOpenProfilesModal={() => setProfilesModalOpen(true)}
                onToggleRamMode={handleToggleRamMode}
                onOpenPinModal={() => {
                  setPinModalMode('set');
                  setPinModalOpen(true);
                }}
                onOpenTestScan={() => setTestScanOpen(true)}
                onSaveVault={handleSaveVault}
                onNotify={notify}
              />
            )}

            {activeTab === 'studio' && (
              <StudioView
                profile={activeProfile}
                brand={brand}
                studio={studio}
                canUndo={undoStack.length > 0}
                canRedo={redoStack.length > 0}
                onUpdateStudio={handleUpdateStudio}
                onApplyPreset={handleApplyPreset}
                onUndo={handleUndo}
                onRedo={handleRedo}
                onResetDefaults={handleResetDefaults}
                onSaveVault={handleSaveVault}
                onDownloadPdf={handleDownloadPdf}
                onDownloadSvg={handleDownloadSvg}
                onDownloadPng={handleDownloadPng}
                onGoToBrand={() => setActiveTab('brand')}
                onNotify={notify}
              />
            )}

            {activeTab === 'brand' && (
              <BrandSettingsView
                profile={activeProfile}
                brand={brand}
                studio={studio}
                onUpdateBrand={handleUpdateBrand}
                onGoToStudio={() => setActiveTab('studio')}
                onNotify={notify}
              />
            )}

            {activeTab === 'export' && (
              <ExportCenterView
                profile={activeProfile}
                brand={brand}
                studio={studio}
                batch={batch}
                exportFormat={exportFormat}
                onChangeExportFormat={setExportFormat}
                onUpdateStudio={handleUpdateStudio}
                onUpdateBatch={(patch) => setBatch((prev) => ({ ...prev, ...patch }))}
                onDownloadPdf={handleDownloadPdf}
                onDownloadPng={handleDownloadPng}
                onDownloadSvg={handleDownloadSvg}
                onGenerateBatchPdf={handleGenerateBatchPdf}
                onExportBackup={handleExportBackup}
                onImportBackup={handleImportBackup}
              />
            )}
          </div>

          {/* Desktop Pinned Live Physical Specimen Panel */}
          <aside className="hidden lg:flex lg:col-span-5 flex-col gap-3 sticky top-20">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-semibold text-[#414843]">
                Live 1:1 Physical Specimen
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleUpdateStudio({ rotated: !studio.rotated })}
                  className="px-2.5 py-1.5 rounded-lg bg-white border border-[#e5e2dc] text-xs font-medium text-[#1b1c19] flex items-center gap-1 hover:bg-[#f5f3ee] transition-colors"
                >
                  <RotateCw className="w-3.5 h-3.5 text-[#4a705b]" />
                  <span>{studio.rotated ? 'Portrait' : 'Rotate'}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleUpdateStudio({ showBleedMarks: !studio.showBleedMarks })
                  }
                  className="px-2.5 py-1.5 rounded-lg bg-white border border-[#e5e2dc] text-xs font-medium text-[#1b1c19] flex items-center gap-1 hover:bg-[#f5f3ee] transition-colors"
                >
                  <Crop className="w-3.5 h-3.5 text-[#4a705b]" />
                  <span>Bleed: {studio.showBleedMarks ? 'ON' : 'OFF'}</span>
                </button>
              </div>
            </div>

            <SpecimenCard
              profile={activeProfile}
              brand={brand}
              studio={studio}
              onNotify={notify}
            />
          </aside>
        </div>
      </main>

      {/* Print-Only View for Direct Ctrl+P / AirPrint */}
      <div className="hidden print-only-sheet p-8 bg-white">
        <div className="max-w-md mx-auto">
          <SpecimenCard
            profile={activeProfile}
            brand={brand}
            studio={{ ...studio, rotated: false }}
            onNotify={notify}
          />
        </div>
      </div>

      <BottomNav activeTab={activeTab} onTabChange={setActiveTab} />

      {/* Toast Notification */}
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-[#1b1c19] text-[#fbf9f4] text-xs font-medium flex items-center gap-2 shadow-lg max-w-[90vw]"
        >
          <CheckCircle2 className="w-4 h-4 text-[#a7d0b7] shrink-0" />
          <span className="truncate">{toastMsg}</span>
        </div>
      )}

      {/* Interactive Modals */}
      <TestScanModal
        open={testScanOpen}
        onClose={() => setTestScanOpen(false)}
        profile={activeProfile}
        brand={brand}
        studio={studio}
        onNotify={notify}
      />

      <PinLockModal
        open={pinModalOpen}
        mode={pinModalMode}
        hasExistingPin={Boolean(vaultPin)}
        onClose={() => setPinModalOpen(false)}
        onSetPin={handleSetPin}
        onUnlockWithPin={handleUnlockWithPin}
        onDisablePin={handleDisablePin}
      />

      <ProfileSwitcherModal
        open={profilesModalOpen}
        onClose={() => setProfilesModalOpen(false)}
        profiles={profiles}
        activeId={activeProfile.id}
        onSelect={(id) => {
          setActiveProfileId(id);
          notify('Switched network profile');
        }}
        onCreate={handleCreateProfile}
        onDelete={handleDeleteProfile}
      />
    </div>
  );
}
