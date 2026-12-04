import React from 'react';
import {
  CheckCircle2,
  Circle,
  Crop,
  FileText,
  ImageDown,
  Layers,
  Palette,
  Printer,
  Redo2,
  RotateCcw,
  RotateCw,
  Save,
  ShieldCheck,
  Undo2,
} from 'lucide-react';
import {
  BrandSettings,
  CardFormat,
  NetworkProfile,
  PaperSize,
  StudioSettings,
  THEME_PRESETS,
  ThemePresetId,
} from '../types/tablepass';
import { ensureScannableColor, getContrastGrade, getContrastRatio } from '../utils/wifiPayload';
import { SpecimenCard } from './SpecimenCard';

interface StudioViewProps {
  profile: NetworkProfile;
  brand: BrandSettings;
  studio: StudioSettings;
  canUndo: boolean;
  canRedo: boolean;
  onUpdateStudio: (patch: Partial<StudioSettings>) => void;
  onApplyPreset: (presetId: ThemePresetId) => void;
  onUndo: () => void;
  onRedo: () => void;
  onResetDefaults: () => void;
  onSaveVault: () => void;
  onDownloadPdf: () => void;
  onDownloadSvg: () => void;
  onDownloadPng: () => void;
  onGoToBrand: () => void;
  onNotify: (msg: string) => void;
}

const FORMAT_CARDS: { id: CardFormat; title: string; subtitle: string }[] = [
  { id: '4x6', title: '4×6" Counter', subtitle: 'Acrylic Standee Preset' },
  { id: '5x7', title: '5×7" Tent', subtitle: 'Tri-Fold Dining Spec' },
  { id: '3.5x2', title: '3.5×2" Card', subtitle: 'Register Receipt Inset' },
  { id: 'full', title: 'Full Page', subtitle: 'Bulletin Board Display' },
];

export const StudioView: React.FC<StudioViewProps> = ({
  profile,
  brand,
  studio,
  canUndo,
  canRedo,
  onUpdateStudio,
  onApplyPreset,
  onUndo,
  onRedo,
  onResetDefaults,
  onSaveVault,
  onDownloadPdf,
  onDownloadSvg,
  onDownloadPng,
  onGoToBrand,
  onNotify,
}) => {
  const theme = THEME_PRESETS[studio.themePreset];
  const effectiveQrColor = brand.autoContrastGuardrail
    ? ensureScannableColor(brand.qrAccentColor || theme.qrColor, theme.cardBg)
    : brand.qrAccentColor || theme.qrColor;
  const contrastRatio = getContrastRatio(effectiveQrColor, theme.cardBg);
  const contrastGrade = getContrastGrade(contrastRatio);

  return (
    <div className="flex flex-col gap-4">
      {/* Studio Header & Mode Switch */}
      <section className="bg-white border border-[#e5e2dc] p-4 rounded-2xl shadow-[0_2px_8px_-2px_rgba(30,43,36,0.04)] flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-[Epilogue,sans-serif] text-lg font-semibold text-[#1b1c19]">
              Live Studio Proof
            </h2>
            <p className="text-xs text-[#414843]">
              Physical Specimen 1:1 · Auto-sync active
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToBrand}
            className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#f5f3ee] border border-[#c1c8c1] text-xs font-semibold text-[#325744] hover:bg-[#eae8e3] transition-colors whitespace-nowrap"
          >
            Edit Brand & Type
          </button>
        </div>

        {/* Sub-view switcher for mobile or focused studio inspection */}
        <div className="grid grid-cols-2 gap-1.5 bg-[#f5f3ee] p-1 rounded-xl border border-[#e5e2dc]">
          <button
            type="button"
            onClick={() => onUpdateStudio({ studioSubView: 'proof' })}
            className={`min-h-[40px] flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold transition-all ${
              studio.studioSubView === 'proof'
                ? 'bg-white text-[#1b1c19] shadow-xs border border-[#e5e2dc]'
                : 'text-[#414843] hover:text-[#1b1c19]'
            }`}
          >
            <span>Print Proof Canvas</span>
          </button>
          <button
            type="button"
            onClick={() => onUpdateStudio({ studioSubView: 'controls' })}
            className={`min-h-[40px] flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold transition-all ${
              studio.studioSubView === 'controls'
                ? 'bg-white text-[#1b1c19] shadow-xs border border-[#e5e2dc]'
                : 'text-[#414843] hover:text-[#1b1c19]'
            }`}
          >
            <span>Format & Themes</span>
          </button>
        </div>
      </section>

      {/* Mobile Specimen Preview (shown when proof sub-view is active on < lg) */}
      {studio.studioSubView === 'proof' && (
        <div className="lg:hidden flex flex-col gap-3">
          <SpecimenCard
            profile={profile}
            brand={brand}
            studio={studio}
            onNotify={onNotify}
          />
          <div className="flex items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => onUpdateStudio({ rotated: !studio.rotated })}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white border border-[#c1c8c1] text-xs font-semibold text-[#1b1c19] flex items-center gap-1.5 hover:bg-[#f5f3ee] transition-colors"
            >
              <RotateCw className="w-3.5 h-3.5 text-[#4a705b]" />
              <span>{studio.rotated ? 'Portrait' : 'Rotate Proof'}</span>
            </button>
            <button
              type="button"
              onClick={() => onUpdateStudio({ showBleedMarks: !studio.showBleedMarks })}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white border border-[#c1c8c1] text-xs font-semibold text-[#1b1c19] flex items-center gap-1.5 hover:bg-[#f5f3ee] transition-colors"
            >
              <Crop className="w-3.5 h-3.5 text-[#4a705b]" />
              <span>Bleed Marks: {studio.showBleedMarks ? 'ON' : 'OFF'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Format, Paper Stock & Preset Selector */}
      <section className="bg-white border border-[#e5e2dc] p-4 sm:p-5 rounded-2xl shadow-[0_2px_8px_-2px_rgba(30,43,36,0.04)] flex flex-col gap-4">
        {/* Card Physical Format */}
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#1b1c19]">Card Physical Format</span>
            <span className="text-xs text-[#414843]">Standard US / ISO</span>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {FORMAT_CARDS.map((fmt) => {
              const active = studio.format === fmt.id;
              return (
                <button
                  key={fmt.id}
                  type="button"
                  onClick={() => {
                    const mappedArrangement =
                      fmt.id === '5x7'
                        ? 'tent-1up'
                        : fmt.id === '3.5x2'
                          ? 'wallet-8up'
                          : fmt.id === 'full'
                            ? 'wall-1up'
                            : 'counter-2up';
                    onUpdateStudio({ format: fmt.id, arrangement: mappedArrangement });
                  }}
                  className={`p-3 rounded-xl text-left flex items-center justify-between gap-2 border transition-all min-h-[56px] ${
                    active
                      ? 'bg-[#f3f7f4] border-2 border-[#4a705b] text-[#1b1c19]'
                      : 'bg-[#fbf9f4] border border-[#e5e2dc] text-[#1b1c19] hover:bg-[#f5f3ee]'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{fmt.title}</p>
                    <p className="text-xs text-[#414843] truncate">{fmt.subtitle}</p>
                  </div>
                  {active ? (
                    <CheckCircle2 className="w-5 h-5 text-[#4a705b] shrink-0" />
                  ) : (
                    <Circle className="w-5 h-5 text-[#c1c8c1] shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Printer Stock Sheet */}
        <div className="flex flex-col gap-2 pt-3 border-t border-[#f0eee9]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#1b1c19] flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-[#4a705b]" />
              Printer Stock Sheet
            </span>
            <span className="text-xs text-[#414843] tabular-nums">
              {studio.arrangement === 'wallet-8up'
                ? '8 Cards / Sheet'
                : studio.arrangement === 'counter-2up'
                  ? '2 Cards / Sheet'
                  : '1 Card / Sheet'}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { id: 'letter', label: 'US Letter (8.5×11")' },
                { id: 'a4', label: 'A4 (210×297mm)' },
              ] as { id: PaperSize; label: string }[]
            ).map((sheet) => {
              const active = studio.paperSize === sheet.id;
              return (
                <button
                  key={sheet.id}
                  type="button"
                  onClick={() => onUpdateStudio({ paperSize: sheet.id })}
                  className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border transition-colors ${
                    active
                      ? 'bg-[#f3f7f4] border-2 border-[#4a705b] text-[#294637]'
                      : 'bg-[#fbf9f4] border border-[#e5e2dc] text-[#414843] hover:bg-[#f5f3ee]'
                  }`}
                >
                  <FileText className="w-4 h-4" />
                  <span>{sheet.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Aesthetic Specimen Theme */}
        <div className="flex flex-col gap-2 pt-3 border-t border-[#f0eee9]">
          <span className="text-xs font-semibold text-[#1b1c19] flex items-center gap-1.5">
            <Palette className="w-4 h-4 text-[#4a705b]" />
            Aesthetic Specimen Theme
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {(Object.keys(THEME_PRESETS) as ThemePresetId[]).map((presetKey) => {
              const preset = THEME_PRESETS[presetKey];
              const active = studio.themePreset === presetKey;
              return (
                <button
                  key={presetKey}
                  type="button"
                  onClick={() => onApplyPreset(presetKey)}
                  className={`min-h-[36px] px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-2 border transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#325744] text-white border-[#325744]'
                      : 'bg-[#fbf9f4] text-[#414843] border-[#e5e2dc] hover:bg-[#f5f3ee]'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-black/10"
                    style={{ backgroundColor: preset.swatchHex }}
                  />
                  <span>{preset.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Physical Legibility Audit & History */}
      <section className="bg-white border border-[#e5e2dc] p-4 sm:p-5 rounded-2xl shadow-[0_2px_8px_-2px_rgba(30,43,36,0.04)] flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-[#1b1c19]">Physical Legibility Audit</h3>
          <span className="text-xs font-semibold text-[#325744]">
            {contrastGrade.isScannable ? 'Ready for Print' : 'Needs Darker Ink'}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="flex items-center gap-2.5 p-3 rounded-xl bg-[#fbf9f4] border border-[#e5e2dc]">
            <ShieldCheck className="w-5 h-5 text-[#4a705b] shrink-0" />
            <div className="min-w-0">
              <p className="text-[11px] text-[#414843]">Luminance Contrast</p>
              <p className="text-sm font-semibold text-[#1b1c19] tabular-nums truncate">
                {contrastRatio.toFixed(1)}:1 ({contrastGrade.grade})
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 p-3 rounded-xl bg-[#fbf9f4] border border-[#e5e2dc]">
            <Crop className="w-5 h-5 text-[#4a705b] shrink-0" />
            <div className="min-w-0">
              <p className="text-[11px] text-[#414843]">Quiet Margin</p>
              <p className="text-sm font-semibold text-[#1b1c19] tabular-nums truncate">
                6.4mm Safe Zone
              </p>
            </div>
          </div>
        </div>

        {/* History + Quick Save Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#f0eee9]">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              aria-label="Undo"
              className="min-w-[40px] min-h-[40px] rounded-xl bg-[#fbf9f4] border border-[#e5e2dc] flex items-center justify-center text-[#414843] hover:bg-[#f5f3ee] disabled:opacity-40 transition-colors"
            >
              <Undo2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onRedo}
              disabled={!canRedo}
              aria-label="Redo"
              className="min-w-[40px] min-h-[40px] rounded-xl bg-[#fbf9f4] border border-[#e5e2dc] flex items-center justify-center text-[#414843] hover:bg-[#f5f3ee] disabled:opacity-40 transition-colors"
            >
              <Redo2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onResetDefaults}
              className="min-h-[40px] px-3 rounded-xl bg-[#fbf9f4] border border-[#e5e2dc] text-xs font-medium text-[#414843] flex items-center gap-1.5 hover:bg-[#f5f3ee] transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#4a705b]" />
              <span>Reset</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onSaveVault}
            className="min-h-[40px] px-3.5 rounded-xl bg-[#e3ece6] border border-[#c7dbcf] text-[#294637] text-xs font-semibold flex items-center gap-1.5 hover:bg-[#d5e4da] transition-colors"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Network</span>
          </button>
        </div>
      </section>

      {/* Studio Quick Export Dock */}
      <section className="bg-white border border-[#e5e2dc] p-4 rounded-2xl flex flex-col gap-2.5">
        <button
          type="button"
          onClick={onDownloadPdf}
          className="w-full min-h-[48px] px-4 rounded-xl bg-[#325744] hover:bg-[#294e3b] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors shadow-sm"
        >
          <FileText className="w-4 h-4" />
          <span>
            Download Print PDF ({studio.paperSize === 'letter' ? 'US Letter' : 'A4'})
          </span>
        </button>

        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[42px] px-3 rounded-xl bg-[#fbf9f4] border border-[#e5e2dc] text-xs font-semibold text-[#1b1c19] flex items-center justify-center gap-1.5 hover:bg-[#f5f3ee] transition-colors"
          >
            <Printer className="w-4 h-4 text-[#4a705b]" />
            <span>Print</span>
          </button>
          <button
            type="button"
            onClick={onDownloadSvg}
            className="min-h-[42px] px-3 rounded-xl bg-[#fbf9f4] border border-[#e5e2dc] text-xs font-semibold text-[#1b1c19] flex items-center justify-center gap-1.5 hover:bg-[#f5f3ee] transition-colors"
          >
            <ImageDown className="w-4 h-4 text-[#4a705b]" />
            <span>Vector SVG</span>
          </button>
          <button
            type="button"
            onClick={onDownloadPng}
            className="min-h-[42px] px-3 rounded-xl bg-[#fbf9f4] border border-[#e5e2dc] text-xs font-semibold text-[#1b1c19] flex items-center justify-center gap-1.5 hover:bg-[#f5f3ee] transition-colors"
          >
            <ImageDown className="w-4 h-4 text-[#4a705b]" />
            <span>300 DPI PNG</span>
          </button>
        </div>
      </section>
    </div>
  );
};
