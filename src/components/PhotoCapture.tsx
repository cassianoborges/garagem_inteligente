import { useState, useRef, useCallback } from 'react';
import { Camera, ImageIcon, X } from 'lucide-react';
import Button from './ui/Button';

interface PhotoCaptureProps {
  onPhotoSelected: (file: File, preview: string) => void;
  preview?: string | null;
  onClear?: () => void;
}

export default function PhotoCapture({ onPhotoSelected, preview, onClear }: PhotoCaptureProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [isVideo, setIsVideo] = useState(false);
  const previewObjectUrl = useRef<string | null>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback((file: File) => {
    const video = file.type.startsWith('video/');
    setIsVideo(video);

    if (video) {
      // Usar object URL para vídeos (data URL seria impraticável para arquivos grandes)
      if (previewObjectUrl.current) URL.revokeObjectURL(previewObjectUrl.current);
      const objectUrl = URL.createObjectURL(file);
      previewObjectUrl.current = objectUrl;
      onPhotoSelected(file, objectUrl);
    } else {
      const reader = new FileReader();
      reader.onloadend = () => {
        onPhotoSelected(file, reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  }, [onPhotoSelected]);

  const handleClear = useCallback(() => {
    if (previewObjectUrl.current) {
      URL.revokeObjectURL(previewObjectUrl.current);
      previewObjectUrl.current = null;
    }
    setIsVideo(false);
    onClear?.();
  }, [onClear]);

  const handleInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && (file.type.startsWith('image/') || file.type.startsWith('video/'))) {
      handleFile(file);
    }
  };

  if (preview) {
    return (
      <div className="relative rounded-2xl overflow-hidden aspect-video bg-surface-700">
        {isVideo ? (
          <video
            src={preview}
            className="w-full h-full object-cover"
            controls
            playsInline
          />
        ) : (
          <img src={preview} alt="Preview" className="w-full h-full object-cover" />
        )}
        {onClear && (
          <button
            onClick={handleClear}
            className="absolute top-3 right-3 w-8 h-8 bg-black/60 rounded-full flex items-center justify-center text-white hover:bg-black/80 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      className={`
        rounded-2xl border-2 border-dashed transition-all duration-200
        ${isDragging ? 'border-brand-500 bg-brand-500/10' : 'border-surface-500 bg-surface-800'}
      `}
      onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
    >
      <div className="flex flex-col items-center gap-4 p-8">
        <div className="w-16 h-16 rounded-full bg-brand-600/20 flex items-center justify-center">
          <Camera className="w-8 h-8 text-brand-400" />
        </div>
        <div className="text-center">
          <p className="text-white/70 font-medium text-sm">Adicione uma foto ou vídeo do veículo</p>
          <p className="text-white/30 text-xs mt-1">Imagens ou vídeos até 500 MB</p>
        </div>
        <div className="flex gap-2 w-full">
          <Button
            variant="primary"
            size="sm"
            fullWidth
            onClick={() => cameraRef.current?.click()}
          >
            <Camera className="w-4 h-4" />
            Câmera
          </Button>
          <Button
            variant="secondary"
            size="sm"
            fullWidth
            onClick={() => galleryRef.current?.click()}
          >
            <ImageIcon className="w-4 h-4" />
            Galeria
          </Button>
        </div>
      </div>

      {/* Hidden inputs */}
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleInput}
      />
      <input
        ref={galleryRef}
        type="file"
        accept="image/*,video/*,video/mp4,video/quicktime,video/x-msvideo,video/webm"
        className="hidden"
        onChange={handleInput}
      />
    </div>
  );
}
