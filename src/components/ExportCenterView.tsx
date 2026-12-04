import React, { useRef, useState } from 'react';
import {
  Crop,
  Download,
  FileText,
  Layers,
  Printer,
  Shield,
  Upload,
} from 'lucide-react';
import {
  ArrangementType,
  BatchConfig,
  BrandSettings,
  ExportFormat,
  NetworkProfile,
  PaperSize,
  StudioSettings,
  THEME_PRESETS,
} from '../types/tablepass';
import { buildBatchTableLabels } from '../utils/pdfExporter';
import { ensureScannableColor } from '../utils/wifiPayload';
import { QrCodeSvg } from './QrCodeSvg';

interface ExportCenterViewProps {
  profile: NetworkProfile;
  brand: BrandSettings;
  studio: StudioSettings;
  batch: BatchConfig;
  exportFormat: ExportFormat;
  onChangeExportFormat: (fmt: ExportFormat) => void;
  onUpdateStudio: (patch: Partial<StudioSettings>) => void;
  onUpdateBatch: (patch: Partial<BatchConfig>) => void;
  onDownloadPdf: () => Promise<void>;
  onDownloadPng: () => Promise<void>;
  onDownloadSvg: () => void;
  onGenerateBatchPdf: () => Promise<void>;
  onExportBackup: () => void;
  onImportBackup: (file: File) => Promise<void>;
}

const EXPORT_OPTIONS: {
  id: ExportFormat;
  title: string;
  tag: string;
  desc: string;
}[] = [
  {
    id: 'pdf',
    title: 'Print-Ready Vector PDF',
    tag: 'Vector',
    desc: 'Compiled via pdf-lib with 72pt = 1 inch physical fidelity and exact US Letter / A4 trim.',
  },
  {
    id: 'png',
    title: 'High-Res 300 DPI PNG',
    tag: 'Raster',
    desc: 'Lossless 300 DPI canvas export for digital tabletop menus, kiosk displays, or photo paper.',
  },
  {
    id: 'svg',
    title: 'Clean Vector SVG',
    tag: 'Scalable',
    desc: 'Infinitely scalable paths for acrylic laser engraving, vinyl plotters, and wood etching.',
  },
];

const ARRANGEMENT_OPTIONS: {
  id: ArrangementType;
  title: string;
  desc: string;
  upLabel: string;
}[] = [
  {
    id: 'counter-2up',
    title: '4×6" Counter Standees',
    desc: '2 cards per sheet · Outer corner crop marks',
    upLabel: '2-UP',
  },
  {
    id: 'tent-1up',
    title: '5×7" Self-Standing Tents',
    desc: '1 tent per sheet · Dotted central fold scoring',
    upLabel: '1-UP',
  },
  {
    id: 'wallet-8up',
    title: '3.5×2" Wallet / Keycard Slips',
    desc: '8 cards per sheet · Guillotine cut lines',
    upLabel: '8-UP',
  },
  {
    id: 'wall-1up',
    title: 'Full Page Wall Frame Poster',
    desc: '1 large proof · 0.5" safety border',
    upLabel: '1-UP',
  },
];

export const ExportCenterView: React.FC<ExportCenterViewProps> = ({
  profile,
  brand,
  studio,
  batch,
  exportFormat,
  onChangeExportFormat,
  onUpdateStudio,
  onUpdateBatch,
  onDownloadPdf,
  onDownloadPng,
  onDownloadSvg,
  onGenerateBatchPdf,
  onExportBackup,
  onImportBackup,
}) => {
  const backupInputRef = useRef<HTMLInputElement>(null);
  const [busyPrimary, setBusyPrimary] = useState(false);
  const [busyBatch, setBusyBatch] = useState(false);

  const theme = THEME_PRESETS[studio.themePreset];
  const effectiveQrColor = brand.autoContrastGuardrail
    ? ensureScannableColor(brand.qrAccentColor || theme.qrColor, theme.cardBg)
    : brand.qrAccentColor || theme.qrColor;

  const batchLabels = buildBatchTableLabels(batch);
  const batchCount = batchLabels.length;

  const handlePrimaryExport = async () => {
    setBusyPrimary(true);
    try {
      if (exportFormat === 'pdf') {
        await onDownloadPdf();
      } else if (exportFormat === 'png') {
        await onDownloadPng();
      } else {
        onDownloadSvg();
      }
    } finally {
      setBusyPrimary(false);
    }
  };

  const handleBatchClick = async () => {
    setBusyBatch(true);
    try {
      await onGenerateBatchPdf();
    } finally {
      setBusyBatch(false);
    }
  };

  const primaryCtaLabel =
    exportFormat === 'pdf'
      ? `Download Vector PDF (${
          studio.arrangement === 'wallet-8up'
            ? '8 Cards / Sheet'
            : studio.arrangement === 'counter-2up'
              ? '2 Cards / Sheet'
              : '1 Card / Sheet'
        })`
      : exportFormat === 'png'
        ? 'Export 300 DPI High-Res PNG'
        : 'Export Vector SVG Cut File';

  return (
    <div className="flex flex-col gap-5">
      {/* Press Ready Banner */}
      <section className="bg-white border border-[#e4e2dd] rounded-2xl p-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="font-[Epilogue,sans-serif] text-base font-semibold text-[#1b1c19]">
            Step 4: Press Ready Proof
          </h2>
          <p className="text-xs text-[#476555]">
            72pt Vector Accuracy · Local Client-Side Compilation
          </p>
        </div>
        <span className="text-xs font-semibold text-[#325744] whitespace-nowrap">
          {studio.paperSize === 'letter' ? 'US Letter' : 'A4'} ·{' '}
          {ARRANGEMENT_OPTIONS.find((a) => a.id === studio.arrangement)?.upLabel}
        </span>
      </section>

      {/* Miniature Sheet Imposition Proof */}
      <section className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-[#1b1c19] flex items-center gap-1.5">
            <Crop className="w-4 h-4 text-[#325744]" />
            Sheet Imposition Proof
          </span>
          <span className="text-xs text-[#414843]">
            {studio.paperSize === 'letter' ? '8.5×11"' : '210×297mm'}
          </span>
        </div>

        <div
          className={`relative w-full ${
            studio.paperSize === 'letter' ? 'aspect-[8.5/11]' : 'aspect-[210/297]'
          } max-h-80 bg-white border border-[#c1c8c1] rounded-2xl p-4 flex flex-col justify-between overflow-hidden`}
        >
          {studio.showBleedMarks && (
            <div className="absolute inset-2.5 pointer-events-none opacity-45">
              <div className="absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2 border-[#325744]" />
              <div className="absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2 border-[#325744]" />
              <div className="absolute bottom-0 left-0 w-3 h-3 border-b-2 border-l-2 border-[#325744]" />
              <div className="absolute bottom-0 right-0 w-3 h-3 border-b-2 border-r-2 border-[#325744]" />
            </div>
          )}

          {studio.arrangement === 'wallet-8up' ? (
            <div className="grid grid-cols-2 grid-rows-4 gap-2 h-full relative z-10">
              {Array.from({ length: 8 }).map((_, idx) => (
                <div
                  key={idx}
                  className="bg-[#f5f3ee] border border-[#c1c8c1]/70 rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold text-[#7c401d] truncate">
                      {brand.venueName}
                    </p>
                    <p className="text-[10px] font-mono text-[#1b1c19] truncate">
                      {profile.ssid}
                    </p>
                  </div>
                  <div className="w-8 h-8 bg-white rounded p-0.5 shrink-0">
                    <QrCodeSvg
                      ssid={profile.ssid}
                      password={profile.password}
                      security={profile.security}
                      hidden={profile.hidden}
                      embedCenterLogo={false}
                      qrColor={effectiveQrColor}
                      className="w-full h-full"
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : studio.arrangement === 'counter-2up' ? (
            <div className="flex flex-col justify-between h-full gap-2 relative z-10">
              {[profile.tableLabel, 'Table 02'].map((slotLabel, idx) => (
                <React.Fragment key={idx}>
                  <div className="flex-1 bg-[#f5f3ee] border border-[#c1c8c1]/70 rounded-xl p-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold text-[#7c401d] uppercase tracking-wider truncate">
                        {brand.venueName}
                      </p>
                      <p className="font-[Epilogue,sans-serif] text-sm font-semibold text-[#1b1c19] truncate">
                        {brand.headlineCopy}
                      </p>
                      <p className="text-[11px] font-mono text-[#414843] truncate">
                        SSID: {profile.ssid} · {slotLabel}
                      </p>
                    </div>
                    <div className="w-16 h-16 bg-white border border-[#e4e2dd] rounded-lg p-1 shrink-0">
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
                  </div>
                  {idx === 0 && (
                    <div className="flex items-center justify-center text-[10px] font-mono text-[#7c401d]">
                      · — CUT LINE (4×6&quot;) — ·
                    </div>
                  )}
                </React.Fragment>
              ))}
            </div>
          ) : (
            <div className="flex-1 bg-[#f5f3ee] border border-[#c1c8c1]/70 rounded-xl p-4 flex flex-col items-center justify-center gap-2 relative z-10 text-center">
              <p className="text-xs font-semibold text-[#7c401d] uppercase">{brand.venueName}</p>
              <p className="font-[Epilogue,sans-serif] text-lg font-semibold text-[#1b1c19]">
                {brand.headlineCopy}
              </p>
              <div className="w-24 h-24 bg-white border border-[#e4e2dd] rounded-xl p-1.5">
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
              <p className="text-xs font-mono text-[#414843]">
                {profile.ssid} · {profile.tableLabel}
              </p>
            </div>
          )}
        </div>
      </section>

      {/* 1. Export Format Selection */}
      <section className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <h3 className="font-[Epilogue,sans-serif] text-base font-semibold text-[#1b1c19]">
            1. Export Format
          </h3>
          <span className="text-xs font-medium text-[#325744]">Vector Precision Guaranteed</span>
        </div>

        <div className="grid grid-cols-1 gap-2.5">
          {EXPORT_OPTIONS.map((opt) => {
            const selected = exportFormat === opt.id;
            return (
              <label
                key={opt.id}
                className={`flex items-start gap-3 p-3.5 rounded-2xl cursor-pointer transition-all bg-white ${
                  selected
                    ? 'border-2 border-[#325744]'
                    : 'border border-[#e4e2dd] hover:border-[#4a705b]'
                }`}
              >
                <input
                  type="radio"
                  name="export-format"
                  value={opt.id}
                  checked={selected}
                  onChange={() => onChangeExportFormat(opt.id)}
                  className="mt-1 text-[#325744] focus:ring-[#325744] w-4 h-4 shrink-0"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-[Epilogue,sans-serif] text-sm font-semibold text-[#1b1c19]">
                      {opt.title}
                    </span>
                    <span className="text-xs font-medium text-[#476555]">· {opt.tag}</span>
                  </div>
                  <p className="text-xs text-[#414843] mt-0.5 leading-relaxed">{opt.desc}</p>
                </div>
              </label>
            );
          })}
        </div>
      </section>

      {/* 2. Physical Sheet Layout */}
      <section className="bg-white border border-[#e4e2dd] rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-[Epilogue,sans-serif] text-base font-semibold text-[#1b1c19]">
            2. Physical Sheet Layout
          </h3>
          <Layers className="w-4 h-4 text-[#325744]" />
        </div>

        <div className="grid grid-cols-2 p-1 bg-[#f5f3ee] border border-[#e4e2dd] rounded-xl gap-1">
          {(
            [
              { id: 'letter', label: 'US Letter (8.5×11")' },
              { id: 'a4', label: 'A4 (210×297mm)' },
            ] as { id: PaperSize; label: string }[]
          ).map((sz) => {
            const active = studio.paperSize === sz.id;
            return (
              <button
                key={sz.id}
                type="button"
                onClick={() => onUpdateStudio({ paperSize: sz.id })}
                className={`min-h-[42px] px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                  active
                    ? 'bg-white border border-[#4a705b] text-[#325744] shadow-xs'
                    : 'text-[#414843] hover:text-[#1b1c19]'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>{sz.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-2">
          {ARRANGEMENT_OPTIONS.map((arr) => {
            const selected = studio.arrangement === arr.id;
            return (
              <label
                key={arr.id}
                className={`flex items-center justify-between p-3 rounded-xl cursor-pointer transition-colors ${
                  selected
                    ? 'bg-[#f5f3ee] border-2 border-[#325744]'
                    : 'bg-white border border-[#e4e2dd] hover:bg-[#fbf9f4]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <input
                    type="radio"
                    name="arrangement"
                    value={arr.id}
                    checked={selected}
                    onChange={() => onUpdateStudio({ arrangement: arr.id })}
                    className="w-4 h-4 text-[#325744] focus:ring-[#325744]"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#1b1c19] truncate">{arr.title}</p>
                    <p className="text-xs text-[#414843] truncate">{arr.desc}</p>
                  </div>
                </div>
                <span className="text-xs font-mono font-semibold text-[#325744] shrink-0 pl-2">
                  {arr.upLabel}
                </span>
              </label>
            );
          })}
        </div>

        <div className="flex flex-col gap-2.5 pt-3 border-t border-[#e4e2dd]">
          <label className="flex items-start gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={studio.showBleedMarks}
              onChange={(e) => onUpdateStudio({ showBleedMarks: e.target.checked })}
              className="mt-0.5 w-4 h-4 rounded text-[#325744] focus:ring-[#325744]"
            />
            <span>
              <span className="block text-xs font-semibold text-[#1b1c19]">
                Show physical crop ticks & center fold markers
              </span>
              <span className="block text-xs text-[#414843]">
                Appends terracotta registration ticks outside image bleed
              </span>
            </span>
          </label>

          <label className="flex items-start gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={studio.showActualSizeNotice}
              onChange={(e) => onUpdateStudio({ showActualSizeNotice: e.target.checked })}
              className="mt-0.5 w-4 h-4 rounded text-[#325744] focus:ring-[#325744]"
            />
            <span>
              <span className="block text-xs font-semibold text-[#1b1c19]">
                Append &lsquo;Print at 100% / Actual Size&rsquo; header notice
              </span>
              <span className="block text-xs text-[#414843]">
                Prevents staff printers from auto-shrinking margins
              </span>
            </span>
          </label>
        </div>
      </section>

      {/* 3. Batch Table Number Generator */}
      <section className="bg-white border border-[#e4e2dd] rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-[Epilogue,sans-serif] text-base font-semibold text-[#1b1c19]">
            Batch Table Number Generator
          </h3>
          <span className="text-xs font-semibold text-[#325744] tabular-nums">
            {batchCount} Tables
          </span>
        </div>
        <p className="text-xs text-[#414843] leading-relaxed">
          Automatically paginate individual table numbers into a single aggregated PDF for your venue rollout.
        </p>

        <div className="grid grid-cols-3 gap-2.5">
          <div>
            <label htmlFor="batch-prefix" className="block text-[11px] font-semibold text-[#414843] mb-1">
              Prefix Label
            </label>
            <input
              id="batch-prefix"
              type="text"
              value={batch.prefix}
              onChange={(e) => onUpdateBatch({ prefix: e.target.value })}
              className="w-full px-3 py-2 bg-[#f5f3ee] border border-[#c1c8c1] rounded-xl text-xs font-semibold text-[#1b1c19] focus:outline-none focus:border-[#325744]"
            />
          </div>
          <div>
            <label htmlFor="batch-start" className="block text-[11px] font-semibold text-[#414843] mb-1">
              Start #
            </label>
            <input
              id="batch-start"
              type="number"
              min={1}
              max={999}
              value={batch.startNum}
              onChange={(e) => onUpdateBatch({ startNum: Number(e.target.value) || 1 })}
              className="w-full px-3 py-2 bg-[#f5f3ee] border border-[#c1c8c1] rounded-xl text-xs font-mono font-semibold text-[#1b1c19] tabular-nums focus:outline-none focus:border-[#325744]"
            />
          </div>
          <div>
            <label htmlFor="batch-end" className="block text-[11px] font-semibold text-[#414843] mb-1">
              End #
            </label>
            <input
              id="batch-end"
              type="number"
              min={1}
              max={999}
              value={batch.endNum}
              onChange={(e) => onUpdateBatch({ endNum: Number(e.target.value) || 1 })}
              className="w-full px-3 py-2 bg-[#f5f3ee] border border-[#c1c8c1] rounded-xl text-xs font-mono font-semibold text-[#1b1c19] tabular-nums focus:outline-none focus:border-[#325744]"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={handleBatchClick}
          disabled={busyBatch}
          className="min-h-[44px] w-full px-4 py-2.5 rounded-xl bg-[#f5f3ee] hover:bg-[#eae8e3] border border-[#c1c8c1] text-[#325744] text-xs font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
        >
          <FileText className="w-4 h-4" />
          <span>
            {busyBatch
              ? `Compiling ${batchCount} Cards Locally...`
              : `Generate Batch PDF (${batch.prefix || 'Table'} ${batch.startNum}–${Math.max(
                  batch.startNum,
                  batch.endNum
                )})`}
          </span>
        </button>
      </section>

      {/* 4. Data Sovereignty & Backups */}
      <section className="bg-white border border-[#e4e2dd] rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#325744]" />
            <h3 className="font-[Epilogue,sans-serif] text-base font-semibold text-[#1b1c19]">
              Data Sovereignty & Backups
            </h3>
          </div>
          <span className="text-xs font-mono text-[#476555]">JSON Bundle</span>
        </div>
        <p className="text-xs text-[#414843] leading-relaxed">
          Your venue credentials never touch a remote server. Export this bundle locally to restore designs or share securely across team devices.
        </p>

        <input
          ref={backupInputRef}
          type="file"
          accept=".json,application/json"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onImportBackup(f);
            e.target.value = '';
          }}
          className="hidden"
        />

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onExportBackup}
            className="min-h-[42px] px-3 py-2 rounded-xl bg-[#f5f3ee] border border-[#c1c8c1] hover:bg-[#eae8e3] text-xs font-semibold text-[#1b1c19] flex items-center justify-center gap-1.5 transition-colors"
          >
            <Download className="w-4 h-4 text-[#325744]" />
            <span>Export .wificard.json</span>
          </button>
          <button
            type="button"
            onClick={() => backupInputRef.current?.click()}
            className="min-h-[42px] px-3 py-2 rounded-xl bg-[#f5f3ee] border border-[#c1c8c1] hover:bg-[#eae8e3] text-xs font-semibold text-[#1b1c19] flex items-center justify-center gap-1.5 transition-colors"
          >
            <Upload className="w-4 h-4 text-[#476555]" />
            <span>Import Backup</span>
          </button>
        </div>
      </section>

      {/* Primary Download & Direct Print Actions */}
      <section className="bg-white border border-[#e4e2dd] rounded-2xl p-4 flex flex-col gap-2.5">
        <button
          type="button"
          onClick={handlePrimaryExport}
          disabled={busyPrimary}
          className="min-h-[48px] w-full px-5 py-3 rounded-xl bg-[#325744] hover:bg-[#294e3b] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors shadow-sm disabled:opacity-60"
        >
          <FileText className="w-4 h-4" />
          <span>{busyPrimary ? 'Rendering Press Proof...' : primaryCtaLabel}</span>
        </button>

        <button
          type="button"
          onClick={() => window.print()}
          className="min-h-[42px] w-full px-4 py-2 rounded-xl bg-[#fbf9f4] hover:bg-[#f5f3ee] border border-[#c1c8c1] text-xs font-semibold text-[#1b1c19] flex items-center justify-center gap-2 transition-colors"
        >
          <Printer className="w-4 h-4 text-[#325744]" />
          <span>Direct Browser Print (Ctrl+P / AirPrint)</span>
        </button>
      </section>
    </div>
  );
};
