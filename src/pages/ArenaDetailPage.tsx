import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Car, Calendar, Palette, Gauge, Fuel, RotateCw,
  DoorOpen, Wind, Hash, FileText, Share2
} from 'lucide-react';
import api from '../lib/api';
import { Veiculo, FotoVeiculo } from '../lib/types';
import { shareOnWhatsApp } from '../lib/share';

interface ArenaVeiculo extends Omit<Veiculo, 'ativo' | 'vendido' | 'created_by' | 'disponivel_arena'> {
  fotos?: FotoVeiculo[];
}

export default function ArenaDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [veiculo, setVeiculo] = useState<ArenaVeiculo | null>(null);
  const [loading, setLoading] = useState(true);
  const [activePhoto, setActivePhoto] = useState(0);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      const { data } = await api.get(`/arena/${id}`);
      setVeiculo(data);
    } catch {
      navigate('/arena', { replace: true });
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => { load(); }, [load]);

  if (loading) {
    return (
      <div className="min-h-dvh bg-surface-900 flex flex-col">
        <div className="skeleton h-72 w-full" />
        <div className="p-4 space-y-3">
          <div className="skeleton h-7 w-3/4 rounded-xl" />
          <div className="skeleton h-5 w-1/2 rounded-xl" />
          <div className="grid grid-cols-2 gap-3 mt-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="skeleton h-16 rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!veiculo) return null;

  const fotos = veiculo.fotos ?? [];

  const details = [
    { icon: Calendar, label: 'Ano',           value: veiculo.ano ? String(veiculo.ano) : null },
    { icon: Palette,  label: 'Cor',           value: veiculo.cor },
    { icon: Gauge,    label: 'KM',            value: veiculo.km != null ? veiculo.km.toLocaleString('pt-BR') + ' km' : null },
    { icon: RotateCw, label: 'Câmbio',        value: veiculo.cambio },
    { icon: Fuel,     label: 'Combustível',   value: veiculo.combustivel },
    { icon: DoorOpen, label: 'Portas',        value: veiculo.portas },
    { icon: Wind,     label: 'Ar cond.',      value: veiculo.ar_condicionado },
    { icon: Hash,     label: 'Estado',        value: veiculo.estado },
  ].filter(d => d.value);

  const veiculoTitle = [veiculo.marca, veiculo.modelo].filter(Boolean).join(' ') || 'Veículo';
  const anoText = veiculo.ano ? ` (${veiculo.ano})` : '';
  const valorText = veiculo.valor != null
    ? ` - ${Number(veiculo.valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 0 })}`
    : '';

  const handleShareVeiculo = () => {
    const url = `${window.location.origin}/arena/${veiculo.id}`;
    shareOnWhatsApp(`Confira este veículo: ${veiculoTitle}${anoText}${valorText}\n${url}`);
  };

  return (
    <div className="min-h-dvh bg-surface-900 text-white pb-8">
      {/* Photo gallery */}
      <div className="relative h-72 bg-surface-800">
        {fotos.length > 0 ? (
          <>
            <img
              src={fotos[activePhoto]?.url}
              alt={`Foto ${activePhoto + 1}`}
              className="w-full h-full object-cover"
            />
            {fotos.length > 1 && (
              <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-1.5">
                {fotos.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setActivePhoto(i)}
                    className={`w-2 h-2 rounded-full transition-all ${
                      i === activePhoto ? 'bg-white w-5' : 'bg-white/40'
                    }`}
                  />
                ))}
              </div>
            )}
          </>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-white/20">
            <Car className="w-16 h-16" />
            <span className="text-sm">Sem foto</span>
          </div>
        )}
        {/* Back button */}
        <button
          onClick={() => navigate('/arena')}
          className="absolute top-4 left-4 safe-top glass rounded-xl p-2.5 tap-scale"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        {/* Share button */}
        <button
          onClick={handleShareVeiculo}
          className="absolute top-4 right-4 safe-top glass rounded-xl p-2.5 tap-scale"
          aria-label="Compartilhar veículo"
        >
          <Share2 className="w-5 h-5" />
        </button>
      </div>

      {/* Thumbnail strip */}
      {fotos.length > 1 && (
        <div className="flex gap-2 px-4 py-3 overflow-x-auto scrollbar-hide">
          {fotos.map((f, i) => (
            <button
              key={f.id}
              onClick={() => setActivePhoto(i)}
              className={`flex-shrink-0 w-14 h-14 rounded-xl overflow-hidden border-2 transition-all ${
                i === activePhoto ? 'border-brand-500' : 'border-transparent opacity-60'
              }`}
            >
              <img src={f.url} alt="" className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}

      {/* Info */}
      <div className="px-4 py-4 space-y-4">
        <div>
          <h1 className="text-2xl font-bold">
            {[veiculo.marca, veiculo.modelo].filter(Boolean).join(' ') || 'Veículo'}
          </h1>
          {veiculo.versao && <p className="text-white/40 text-sm mt-0.5">{veiculo.versao}</p>}
        </div>

        {veiculo.valor != null && (
          <div className="glass rounded-2xl p-4">
            <p className="text-xs text-white/40 mb-1">Valor</p>
            <p className="text-3xl font-bold text-brand-400">
              {Number(veiculo.valor).toLocaleString('pt-BR', {
                style: 'currency', currency: 'BRL', minimumFractionDigits: 0,
              })}
            </p>
          </div>
        )}

        {details.length > 0 && (
          <div className="grid grid-cols-2 gap-2">
            {details.map(({ icon: Icon, label, value }) => (
              <div key={label} className="glass rounded-xl p-3 flex items-start gap-2.5">
                <Icon className="w-4 h-4 text-brand-400 mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <p className="text-[10px] text-white/40 uppercase tracking-wide">{label}</p>
                  <p className="text-sm font-medium truncate">{value}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {veiculo.descricao && (
          <div className="glass rounded-2xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <FileText className="w-4 h-4 text-brand-400" />
              <p className="text-xs text-white/40 uppercase tracking-wide font-medium">Descrição</p>
            </div>
            <p className="text-sm text-white/80 leading-relaxed whitespace-pre-wrap">
              {veiculo.descricao}
            </p>
          </div>
        )}

        <button
          onClick={() => navigate('/arena')}
          className="w-full py-3 rounded-xl text-sm font-medium text-white/60 bg-surface-700 border border-surface-500 hover:text-white transition-colors"
        >
          ← Voltar para Arena
        </button>
      </div>
    </div>
  );
}
