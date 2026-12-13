import React, { useRef, useState } from 'react';
import { Box, Check, RotateCcw, Upload, X, AlertCircle } from 'lucide-react';
import { PRODUCTS } from '../data/products';
import {
  parseGltfJarFile,
  type CustomJarModel,
  type ParsedGltfStats,
} from '../three/jarBuilder';

interface GltfImportModalProps {
  isOpen: boolean;
  lang: 'en' | 'it';
  currentModel: CustomJarModel | null;
  defaultTargetId?: string;
  onClose: () => void;
  onApplyModel: (model: CustomJarModel) => void;
  onResetDefault: () => void;
}

export const GltfImportModal: React.FC<GltfImportModalProps> = ({
  isOpen,
  lang,
  currentModel,
  defaultTargetId,
  onClose,
  onApplyModel,
  onResetDefault,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [pendingStats, setPendingStats] = useState<{
    fileName: string;
    parsed: ParsedGltfStats;
  } | null>(null);

  const [scope, setScope] = useState<'all' | string>(
    currentModel?.scope ?? defaultTargetId ?? 'all',
  );
  const [applyBrandTint, setApplyBrandTint] = useState<boolean>(
    currentModel?.applyBrandTint ?? false,
  );
  const [scaleMultiplier, setScaleMultiplier] = useState<number>(
    currentModel?.scaleMultiplier ?? 1.0,
  );
  const [rotationYDeg, setRotationYDeg] = useState<number>(
    currentModel?.rotationYDeg ?? 0,
  );

  if (!isOpen) return null;

  const handleFile = async (file: File) => {
    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.glb') && !lower.endsWith('.gltf')) {
      setErrorMsg(
        lang === 'en'
          ? 'Please select a .glb or self-contained .gltf 3D model file.'
          : 'Seleziona un file 3D .glb o .gltf autonomo.',
      );
      return;
    }

    setErrorMsg(null);
    setIsParsing(true);
    try {
      const parsed = await parseGltfJarFile(file);
      setPendingStats({ fileName: file.name, parsed });

      // Auto-replace immediately on import with current settings!
      const model: CustomJarModel = {
        id: `${Date.now()}`,
        fileName: file.name,
        templateGroup: parsed.templateGroup,
        meshCount: parsed.meshCount,
        materialCount: parsed.materialCount,
        scope,
        applyBrandTint,
        scaleMultiplier,
        rotationYDeg,
      };
      onApplyModel(model);
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Unable to parse model';
      setErrorMsg(
        lang === 'en'
          ? `Could not load GLTF: ${detail}. For .gltf files with external textures, export as a single .glb file.`
          : `Impossibile caricare il modello GLTF: ${detail}. Esporta come file .glb singolo.`,
      );
    } finally {
      setIsParsing(false);
    }
  };

  const applySettingsUpdate = (overrides?: Partial<CustomJarModel>) => {
    const base = pendingStats
      ? {
          fileName: pendingStats.fileName,
          templateGroup: pendingStats.parsed.templateGroup,
          meshCount: pendingStats.parsed.meshCount,
          materialCount: pendingStats.parsed.materialCount,
        }
      : currentModel;

    if (!base) return;
    onApplyModel({
      id: `${Date.now()}`,
      fileName: base.fileName,
      templateGroup: base.templateGroup,
      meshCount: base.meshCount,
      materialCount: base.materialCount,
      scope: overrides?.scope ?? scope,
      applyBrandTint: overrides?.applyBrandTint ?? applyBrandTint,
      scaleMultiplier: overrides?.scaleMultiplier ?? scaleMultiplier,
      rotationYDeg: overrides?.rotationYDeg ?? rotationYDeg,
    });
  };

  const activeInfo = pendingStats
    ? {
        fileName: pendingStats.fileName,
        meshCount: pendingStats.parsed.meshCount,
        materialCount: pendingStats.parsed.materialCount,
      }
    : currentModel
      ? {
          fileName: currentModel.fileName,
          meshCount: currentModel.meshCount,
          materialCount: currentModel.materialCount,
        }
      : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      role="dialog"
      aria-modal="true"
      aria-label="Import GLTF Jar Model"
    >
      <div className="absolute inset-0" onClick={onClose} />

      <div className="relative z-10 w-full max-w-lg rounded-2xl bg-[#FCFBFA] border border-[#E6DDD3] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#EAE2D8] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Box className="w-4 h-4 text-[#D94126]" />
            <h2 className="font-display text-xl font-semibold text-[#1A1615]">
              {lang === 'en' ? 'Import 3D Jar Model (GLTF / GLB)' : 'Importa Modello 3D (GLTF / GLB)'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded-full border border-[#E2D8CE] hover:border-[#6E0F19] flex items-center justify-center text-[#1A1615] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          {/* Dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const file = e.dataTransfer.files?.[0];
              if (file) void handleFile(file);
            }}
            onClick={() => fileInputRef.current?.click()}
            className={`rounded-xl border-2 border-dashed p-6 text-center transition-colors cursor-pointer ${
              isDragging
                ? 'border-[#D94126] bg-[#FFF4F0]'
                : 'border-[#DDD2C6] bg-[#F5F1EA] hover:border-[#6E0F19]'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".glb,.gltf"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleFile(file);
                e.target.value = '';
              }}
            />
            <Upload className="w-7 h-7 text-[#D94126] mx-auto mb-2" />
            <p className="text-sm font-semibold text-[#1A1615]">
              {isParsing
                ? lang === 'en'
                  ? 'Normalizing & replacing 3D jar...'
                  : 'Normalizzazione modello 3D...'
                : lang === 'en'
                  ? 'Drop .glb or .gltf file here, or click to browse'
                  : 'Trascina qui un file .glb / .gltf o clicca per scegliere'}
            </p>
            <p className="text-xs text-[#6B5A52] mt-1">
              {lang === 'en'
                ? 'Automatically centered, scaled to jar bounds, and replaced live in Three.js'
                : 'Centrato e ridimensionato automaticamente nella scena Three.js'}
            </p>
          </div>

          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-[#FDF2F0] border border-[#F2C6BE] text-xs text-[#8F1F14] flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {activeInfo && (
            <div className="p-3.5 rounded-xl bg-white border border-[#E6DDD3] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-7 h-7 rounded-full bg-[#EEF3DF] text-[#4C5E14] flex items-center justify-center shrink-0">
                  <Check className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#1A1615] truncate">
                    {activeInfo.fileName}
                  </div>
                  <div className="text-[11px] text-[#6B5A52] tabular-nums">
                    {activeInfo.meshCount} meshes · {activeInfo.materialCount} materials
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPendingStats(null);
                  onResetDefault();
                }}
                className="px-3 py-1.5 rounded-full border border-[#DFD5CA] hover:border-[#D94126] text-[11px] font-semibold text-[#5A4842] hover:text-[#D94126] inline-flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>{lang === 'en' ? 'Reset' : 'Ripristina'}</span>
              </button>
            </div>
          )}

          {/* Replacement Configuration */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div>
              <label className="block text-[11px] font-semibold tracking-[0.12em] uppercase text-[#5A4842] mb-1.5">
                {lang === 'en' ? 'Auto-Replace Target' : 'Sostituisci Modello'}
              </label>
              <select
                value={scope}
                onChange={(e) => {
                  const val = e.target.value;
                  setScope(val);
                  applySettingsUpdate({ scope: val });
                }}
                className="w-full h-10 px-3 rounded-xl bg-white border border-[#DFD5CA] text-xs font-medium text-[#1A1615] focus:outline-none focus:border-[#6E0F19]"
              >
                <option value="all">
                  {lang === 'en' ? 'All 6 Carousel Jars' : 'Tutti i 6 Vasetti'}
                </option>
                {PRODUCTS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} Only
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold tracking-[0.12em] uppercase text-[#5A4842] mb-1.5">
                {lang === 'en' ? 'Front Axis Orientation' : 'Orientamento Frontale'}
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {[0, 90, 180, 270].map((deg) => (
                  <button
                    key={deg}
                    type="button"
                    onClick={() => {
                      setRotationYDeg(deg);
                      applySettingsUpdate({ rotationYDeg: deg });
                    }}
                    className={`h-10 rounded-xl border text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                      rotationYDeg === deg
                        ? 'bg-[#6E0F19] border-[#6E0F19] text-white'
                        : 'bg-white border-[#DFD5CA] text-[#1A1615] hover:border-[#6E0F19]'
                    }`}
                  >
                    {deg}°
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[11px] font-semibold tracking-[0.12em] uppercase text-[#5A4842]">
                {lang === 'en' ? 'Scale Multiplier' : 'Scala Modello'}
              </span>
              <span className="font-semibold tabular-nums text-[#1A1615]">
                {scaleMultiplier.toFixed(2)}x
              </span>
            </div>
            <input
              type="range"
              min="0.65"
              max="1.45"
              step="0.05"
              value={scaleMultiplier}
              onChange={(e) => {
                const next = parseFloat(e.target.value);
                setScaleMultiplier(next);
                applySettingsUpdate({ scaleMultiplier: next });
              }}
              className="w-full accent-[#6E0F19] cursor-pointer"
            />
          </div>

          <label className="flex items-center justify-between p-3.5 rounded-xl bg-[#F5F1EA] border border-[#E6DDD3] cursor-pointer">
            <div>
              <div className="text-xs font-semibold text-[#1A1615]">
                {lang === 'en'
                  ? 'Apply Flavor Accent Tint'
                  : 'Applica Tinta Stagionale'}
              </div>
              <div className="text-[11px] text-[#6B5A52]">
                {lang === 'en'
                  ? 'Blends each preserve flavor hue into non-metallic surfaces'
                  : 'Sfuma i colori di ogni confettura sulle superfici non metalliche'}
              </div>
            </div>
            <input
              type="checkbox"
              checked={applyBrandTint}
              onChange={(e) => {
                const checked = e.target.checked;
                setApplyBrandTint(checked);
                applySettingsUpdate({ applyBrandTint: checked });
              }}
              className="w-4 h-4 accent-[#6E0F19] cursor-pointer"
            />
          </label>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-[#F5F1EA] border-t border-[#EAE2D8] flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-full bg-[#6E0F19] hover:bg-[#520A12] text-white text-xs font-semibold tracking-[0.12em] uppercase transition-colors cursor-pointer"
          >
            {lang === 'en' ? 'Done' : 'Fatto'}
          </button>
        </div>
      </div>
    </div>
  );
};
