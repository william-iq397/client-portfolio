import React, { useCallback, useState } from 'react';
import Cropper, { Area, Point } from 'react-easy-crop';
import { Monitor, Smartphone, X, Crosshair } from 'lucide-react';
import type { AspectRatioPreset, CropSettings, FocalPoint, MediaAsset } from '../../types/portfolio';
import { EditorialImage } from '../EditorialImage';
import { isVideoMedia } from '../../services/driveService';

interface ImageCropEditorModalProps {
  asset: MediaAsset;
  onSave: (updated: MediaAsset) => Promise<void>;
  onClose: () => void;
}

const ASPECT_OPTIONS: { key: AspectRatioPreset; label: string; value?: number }[] = [
  { key: 'original', label: 'Original' },
  { key: '1:1', label: '1:1 Square', value: 1 },
  { key: '4:5', label: '4:5 Portrait', value: 4 / 5 },
  { key: '3:2', label: '3:2 Landscape', value: 3 / 2 },
  { key: '16:9', label: '16:9 Widescreen', value: 16 / 9 },
  { key: 'custom', label: 'Custom W×H' },
];

export const ImageCropEditorModal: React.FC<ImageCropEditorModalProps> = ({
  asset,
  onSave,
  onClose,
}) => {
  const isVideo = isVideoMedia(asset.mimeType, asset.originalUrl);
  const initialCrop = asset.cropSettings;
  const [aspectPreset, setAspectPreset] = useState<AspectRatioPreset>(
    initialCrop?.aspectRatio || 'original'
  );
  const [customWidth, setCustomWidth] = useState<number>(initialCrop?.customWidth || 1200);
  const [customHeight, setCustomHeight] = useState<number>(initialCrop?.customHeight || 900);
  const [crop, setCrop] = useState<Point>(initialCrop?.crop || { x: 0, y: 0 });
  const [zoom, setZoom] = useState<number>(initialCrop?.zoom || 1);
  const [objectFit, setObjectFit] = useState<'cover' | 'contain'>(
    initialCrop?.objectFit || 'cover'
  );
  const [focalPoint, setFocalPoint] = useState<FocalPoint>(
    asset.focalPoint || { x: 50, y: 50 }
  );
  const [altText, setAltText] = useState<string>(asset.alt || '');
  const [croppedPercentages, setCroppedPercentages] = useState(
    initialCrop?.croppedAreaPercentages
  );
  const [croppedPixels, setCroppedPixels] = useState(initialCrop?.croppedAreaPixels);
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [saving, setSaving] = useState(false);

  const numericAspect = (() => {
    if (aspectPreset === 'original') {
      return asset.width && asset.height ? asset.width / asset.height : 4 / 3;
    }
    if (aspectPreset === 'custom') {
      return customWidth > 0 && customHeight > 0 ? customWidth / customHeight : 4 / 3;
    }
    return ASPECT_OPTIONS.find((o) => o.key === aspectPreset)?.value || 4 / 3;
  })();

  const onCropComplete = useCallback((croppedArea: Area, croppedAreaPixels: Area) => {
    setCroppedPercentages(croppedArea);
    setCroppedPixels(croppedAreaPixels);
  }, []);

  const currentCropSettings: CropSettings = {
    aspectRatio: aspectPreset,
    customWidth: aspectPreset === 'custom' ? customWidth : undefined,
    customHeight: aspectPreset === 'custom' ? customHeight : undefined,
    zoom,
    crop,
    croppedAreaPercentages: croppedPercentages,
    croppedAreaPixels: croppedPixels,
    objectFit,
  };

  const handleFocalClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round(Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100)));
    const y = Math.round(Math.min(100, Math.max(0, ((e.clientY - rect.top) / rect.height) * 100)));
    setFocalPoint({ x, y });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave({
        ...asset,
        alt: altText.trim() || asset.fileName,
        focalPoint,
        cropSettings: currentCropSettings,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#171717]/75 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Non-Destructive Artwork Editor"
    >
      <div className="bg-[#F5F3EE] border border-[#171717]/20 w-full max-w-6xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#171717]/12 flex items-center justify-between gap-4 bg-[#ECE8DF]/60">
          <div>
            <p className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#6B272B]">
              Non-Destructive {isVideo ? 'Video Framing' : 'Artwork'} Editor
            </p>
            <h2 className="font-serif-editorial text-2xl font-medium text-[#171717]">
              {asset.fileName}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-[#6E6C66] hover:text-[#171717] transition-colors cursor-pointer"
            aria-label="Close editor"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12">
          {/* Left: Crop Canvas or Video Preview */}
          <div className="lg:col-span-7 p-6 border-b lg:border-b-0 lg:border-r border-[#171717]/12 flex flex-col gap-5">
            <div className="relative w-full h-[360px] md:h-[420px] bg-[#171717] flex items-center justify-center">
              {isVideo ? (
                <EditorialImage
                  src={asset.originalUrl}
                  alt={altText || asset.fileName}
                  mimeType={asset.mimeType}
                  driveFileId={asset.driveFileId}
                  aspectRatio={aspectPreset}
                  focalPoint={focalPoint}
                  cropSettings={currentCropSettings}
                  containerClassName="w-full max-h-full"
                  videoInteractive
                />
              ) : (
                <Cropper
                  image={asset.originalUrl}
                  crop={crop}
                  zoom={zoom}
                  aspect={numericAspect}
                  objectFit={objectFit === 'contain' ? 'contain' : 'horizontal-cover'}
                  onCropChange={setCrop}
                  onZoomChange={setZoom}
                  onCropComplete={onCropComplete}
                />
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {!isVideo && (
                <div>
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="font-medium text-[#171717]">Zoom Level</span>
                    <span className="font-mono-tabular text-[#6E6C66]">{zoom.toFixed(2)}×</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={3}
                    step={0.05}
                    value={zoom}
                    onChange={(e) => setZoom(Number(e.target.value))}
                    className="w-full accent-[#6B272B]"
                  />
                </div>
              )}

              <div>
                <span className="block text-xs font-medium text-[#171717] mb-2">
                  Display Mode
                </span>
                <div className="flex gap-2">
                  {(['cover', 'contain'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setObjectFit(mode)}
                      className={`flex-1 py-1.5 text-xs font-medium border transition-colors cursor-pointer capitalize ${
                        objectFit === mode
                          ? 'bg-[#171717] text-[#F5F3EE] border-[#171717]'
                          : 'border-[#171717]/20 text-[#171717] hover:bg-[#ECE8DF]'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Aspect Presets */}
            <div>
              <span className="block text-xs font-medium text-[#171717] mb-2">
                Aspect Ratio Preset
              </span>
              <div className="flex flex-wrap gap-2">
                {ASPECT_OPTIONS.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setAspectPreset(opt.key)}
                    className={`px-3 py-1.5 text-xs font-medium border transition-colors cursor-pointer ${
                      aspectPreset === opt.key
                        ? 'bg-[#6B272B] text-[#F5F3EE] border-[#6B272B]'
                        : 'border-[#171717]/20 text-[#171717] hover:bg-[#ECE8DF]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {aspectPreset === 'custom' && (
                <div className="mt-3 flex items-center gap-3">
                  <div>
                    <label className="block text-[11px] text-[#6E6C66] mb-1">Width (px)</label>
                    <input
                      type="number"
                      min={100}
                      max={8000}
                      value={customWidth}
                      onChange={(e) => setCustomWidth(Number(e.target.value) || 1200)}
                      className="w-28 px-2.5 py-1.5 text-xs font-mono-tabular border border-[#171717]/20 bg-white"
                    />
                  </div>
                  <span className="pt-4 text-xs text-[#92908A]">×</span>
                  <div>
                    <label className="block text-[11px] text-[#6E6C66] mb-1">Height (px)</label>
                    <input
                      type="number"
                      min={100}
                      max={8000}
                      value={customHeight}
                      onChange={(e) => setCustomHeight(Number(e.target.value) || 900)}
                      className="w-28 px-2.5 py-1.5 text-xs font-mono-tabular border border-[#171717]/20 bg-white"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right: Focal Point + Desktop/Mobile Previews */}
          <div className="lg:col-span-5 p-6 space-y-6 bg-[#ECE8DF]/35">
            <div>
              <label className="block text-xs font-medium text-[#171717] mb-1.5">
                Alt Text / Artwork Caption
              </label>
              <input
                type="text"
                maxLength={300}
                value={altText}
                onChange={(e) => setAltText(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-[#F5F3EE] border border-[#171717]/20 focus:border-[#6B272B] focus:outline-none"
              />
            </div>

            {/* Interactive Focal Point (Images) */}
            {!isVideo && (
              <div>
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-medium text-[#171717] inline-flex items-center gap-1.5">
                    <Crosshair className="w-3.5 h-3.5 text-[#6B272B]" />
                    <span>Focal Point (Click to set)</span>
                  </span>
                  <span className="font-mono-tabular text-[#6E6C66]">
                    {focalPoint.x}% · {focalPoint.y}%
                  </span>
                </div>
                <div
                  onClick={handleFocalClick}
                  className="relative h-36 bg-[#ECE8DF] border border-[#171717]/20 overflow-hidden cursor-crosshair"
                >
                  <img
                    src={asset.originalUrl}
                    alt="Focal point reference"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover opacity-85"
                  />
                  <div
                    style={{ left: `${focalPoint.x}%`, top: `${focalPoint.y}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full border-2 border-[#F5F3EE] bg-[#6B272B] shadow"
                  />
                </div>
              </div>
            )}

            {/* Desktop vs Mobile Live Preview */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-medium text-[#171717]">Live Viewport Preview</span>
                <div className="flex gap-1 border border-[#171717]/15 p-0.5 bg-[#F5F3EE]">
                  <button
                    type="button"
                    onClick={() => setPreviewDevice('desktop')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                      previewDevice === 'desktop'
                        ? 'bg-[#171717] text-[#F5F3EE]'
                        : 'text-[#6E6C66]'
                    }`}
                  >
                    <Monitor className="w-3 h-3" />
                    <span>Desktop</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewDevice('mobile')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                      previewDevice === 'mobile'
                        ? 'bg-[#171717] text-[#F5F3EE]'
                        : 'text-[#6E6C66]'
                    }`}
                  >
                    <Smartphone className="w-3 h-3" />
                    <span>Mobile</span>
                  </button>
                </div>
              </div>

              <div className="border border-[#171717]/15 bg-[#F5F3EE] p-4 flex justify-center">
                <div className={previewDevice === 'mobile' ? 'w-[220px]' : 'w-full'}>
                  <EditorialImage
                    src={asset.originalUrl}
                    alt={altText || asset.fileName}
                    mimeType={asset.mimeType}
                    driveFileId={asset.driveFileId}
                    aspectRatio={aspectPreset}
                    focalPoint={focalPoint}
                    cropSettings={currentCropSettings}
                    videoInteractive
                  />
                </div>
              </div>
              <p className="mt-2 text-[11px] text-[#6E6C66]">
                Original Drive file remains untouched. Framing metadata is stored in Firestore.
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-[#171717]/12 bg-[#F5F3EE] flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => {
              setAspectPreset('original');
              setZoom(1);
              setCrop({ x: 0, y: 0 });
              setFocalPoint({ x: 50, y: 50 });
              setObjectFit('cover');
            }}
            className="text-xs font-medium text-[#6E6C66] hover:text-[#171717] cursor-pointer"
          >
            Reset Crop
          </button>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium border border-[#171717]/20 hover:bg-[#ECE8DF] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="px-5 py-2 text-xs font-medium bg-[#171717] text-[#F5F3EE] hover:bg-[#6B272B] transition-colors cursor-pointer disabled:opacity-50"
            >
              {saving ? 'Saving Configuration...' : 'Save Display Settings'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
