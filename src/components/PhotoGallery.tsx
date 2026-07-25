import { useState, useRef } from 'react';
import { ChevronLeft, ChevronRight, X, Trash2, Plus, Star, GripVertical } from 'lucide-react';
import {
  DndContext,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  closestCenter,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  horizontalListSortingStrategy,
  useSortable,
  arrayMove,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { FotoVeiculo } from '../lib/types';
import Button from './ui/Button';

interface PhotoGalleryProps {
  fotos: FotoVeiculo[];
  onAddPhoto?: () => void;
  onDeletePhoto?: (id: string) => void;
  onReorderPhotos?: (fotos: FotoVeiculo[]) => void;
  editable?: boolean;
  uploadProgress?: number | null;
}

const VIDEO_EXTS = ['.mp4', '.mov', '.webm', '.avi', '.mkv', '.ogg', '.m4v'];

function isVideoUrl(url: string): boolean {
  const lower = url.split('?')[0].toLowerCase();
  return VIDEO_EXTS.some(ext => lower.endsWith(ext));
}

function MediaThumb({ foto }: { foto: FotoVeiculo; active: boolean }) {
  if (isVideoUrl(foto.url)) {
    return (
      <video
        src={foto.url}
        className="w-full h-full object-cover"
        muted
        playsInline
        preload="metadata"
      />
    );
  }
  return <img src={foto.thumb_url ?? foto.url} alt="" className="w-full h-full object-cover" />;
}

interface SortableThumbProps {
  foto: FotoVeiculo;
  active: boolean;
  isCapa: boolean;
  editable: boolean;
  onSelect: () => void;
  onSetCapa: () => void;
}

function SortableThumb({ foto, active, isCapa, editable, onSelect, onSetCapa }: SortableThumbProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: foto.id });
  const isVideo = isVideoUrl(foto.url);

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`relative shrink-0 w-16 h-16 rounded-xl overflow-hidden border-2 transition-all ${
        active ? 'border-brand-500 scale-105' : 'border-transparent opacity-60'
      } ${isDragging ? 'z-10 opacity-90' : ''}`}
    >
      <button type="button" onClick={onSelect} className="w-full h-full">
        <MediaThumb foto={foto} active={active} />
      </button>

      {editable && (
        <div
          {...attributes}
          {...listeners}
          className="absolute top-0 left-0 w-5 h-5 bg-black/50 rounded-br-lg flex items-center justify-center text-white/80 touch-none cursor-grab active:cursor-grabbing"
        >
          <GripVertical className="w-3 h-3" />
        </div>
      )}

      {editable && !isVideo && !isCapa && (
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); onSetCapa(); }}
          className="absolute top-0 right-0 w-5 h-5 bg-black/50 rounded-bl-lg flex items-center justify-center text-white/70 hover:text-yellow-400"
          title="Definir como capa"
        >
          <Star className="w-3 h-3" />
        </button>
      )}

      {isCapa && (
        <div className="absolute top-0 right-0 w-5 h-5 bg-yellow-500/90 rounded-bl-lg flex items-center justify-center text-white">
          <Star className="w-3 h-3 fill-current" />
        </div>
      )}
    </div>
  );
}

export default function PhotoGallery({ fotos, onAddPhoto, onDeletePhoto, onReorderPhotos, editable = false, uploadProgress = null }: PhotoGalleryProps) {
  const [current, setCurrent] = useState(0);
  const [lightbox, setLightbox] = useState(false);
  const touchX = useRef<number | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } }),
  );

  const prev = () => setCurrent(i => Math.max(0, i - 1));
  const next = () => setCurrent(i => Math.min(fotos.length - 1, i + 1));

  const onTouchStart = (e: React.TouchEvent) => {
    touchX.current = e.touches[0].clientX;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchX.current === null) return;
    const diff = touchX.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 40) {
      diff > 0 ? next() : prev();
    }
    touchX.current = null;
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id || !onReorderPhotos) return;
    const oldIndex = fotos.findIndex(f => f.id === active.id);
    const newIndex = fotos.findIndex(f => f.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;
    onReorderPhotos(arrayMove(fotos, oldIndex, newIndex));
  };

  const handleSetCapa = (fotoId: string) => {
    if (!onReorderPhotos) return;
    const index = fotos.findIndex(f => f.id === fotoId);
    if (index <= 0) return;
    onReorderPhotos(arrayMove(fotos, index, 0));
  };

  if (fotos.length === 0) {
    return (
      <div className="aspect-video bg-surface-800 rounded-2xl flex flex-col items-center justify-center gap-3 text-white/30 border-2 border-dashed border-surface-600">
        <p className="text-sm">Nenhuma mídia ainda</p>
        {editable && onAddPhoto && (
          <Button variant="secondary" size="sm" onClick={onAddPhoto}>
            <Plus className="w-4 h-4" />
            Adicionar mídia
          </Button>
        )}
      </div>
    );
  }

  const currentUrl = fotos[current]?.url;
  const currentIsVideo = isVideoUrl(currentUrl ?? '');
  const capaId = fotos.find(f => !isVideoUrl(f.url))?.id;

  return (
    <div className="space-y-3">
      {/* Main media */}
      <div
        className="relative aspect-video bg-surface-800 rounded-2xl overflow-hidden cursor-pointer"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        onClick={() => !currentIsVideo && setLightbox(true)}
      >
        {currentIsVideo ? (
          <video
            src={currentUrl}
            className="w-full h-full object-cover"
            controls
            playsInline
            preload="metadata"
            onClick={e => e.stopPropagation()}
          />
        ) : (
          <img
            src={fotos[current]?.thumb_url ?? currentUrl}
            alt={`Foto ${current + 1}`}
            className="w-full h-full object-cover"
          />
        )}

        {/* Navigation */}
        {fotos.length > 1 && (
          <>
            {current > 0 && (
              <button
                onClick={(e) => { e.stopPropagation(); prev(); }}
                className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-black/60 rounded-full flex items-center justify-center text-white"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}
            {current < fotos.length - 1 && (
              <button
                onClick={(e) => { e.stopPropagation(); next(); }}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-black/60 rounded-full flex items-center justify-center text-white"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            )}
          </>
        )}

        {/* Counter */}
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1">
          {fotos.map((_, i) => (
            <button
              key={i}
              onClick={(e) => { e.stopPropagation(); setCurrent(i); }}
              className={`w-1.5 h-1.5 rounded-full transition-all ${i === current ? 'bg-white w-4' : 'bg-white/40'}`}
            />
          ))}
        </div>

        {/* Delete */}
        {editable && onDeletePhoto && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              if (confirm('Excluir este item?')) {
                onDeletePhoto(fotos[current].id);
                setCurrent(i => Math.max(0, i - 1));
              }
            }}
            className="absolute top-2 right-2 w-8 h-8 bg-red-600/80 rounded-full flex items-center justify-center text-white"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Thumbnails + Add button */}
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={fotos.map(f => f.id)} strategy={horizontalListSortingStrategy}>
          <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
            {fotos.map((foto, i) => (
              <SortableThumb
                key={foto.id}
                foto={foto}
                active={i === current}
                isCapa={foto.id === capaId}
                editable={editable && !!onReorderPhotos}
                onSelect={() => setCurrent(i)}
                onSetCapa={() => handleSetCapa(foto.id)}
              />
            ))}
            {editable && onAddPhoto && (
              <button
                onClick={onAddPhoto}
                className="shrink-0 w-16 h-16 rounded-xl bg-surface-700 border-2 border-dashed border-surface-500 flex items-center justify-center text-white/40 hover:text-brand-400 hover:border-brand-500 transition-all"
              >
                <Plus className="w-5 h-5" />
              </button>
            )}
          </div>
        </SortableContext>
      </DndContext>

      {/* Upload progress bar */}
      {uploadProgress !== null && (
        <div className="space-y-1.5 animate-fade-in">
          <div className="flex justify-between items-center text-xs">
            <span className="text-white/50">Enviando...</span>
            <span className="text-brand-400 font-semibold tabular-nums">{uploadProgress}%</span>
          </div>
          <div className="w-full h-1.5 bg-surface-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-brand-500 rounded-full transition-all duration-300 ease-out"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
        </div>
      )}

      {/* Lightbox (apenas para imagens) */}
      {lightbox && !currentIsVideo && (
        <div
          className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center"
          onClick={() => setLightbox(false)}
          onTouchStart={onTouchStart}
          onTouchEnd={(e) => { onTouchEnd(e); }}
        >
          <button className="absolute top-4 right-4 text-white/70 hover:text-white">
            <X className="w-7 h-7" />
          </button>
          <img
            src={currentUrl}
            alt=""
            className="max-w-full max-h-full object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
