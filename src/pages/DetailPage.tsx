import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Edit2, Trash2, Calendar, Palette, Hash, FileText, Gauge, Fuel, Wind, RotateCw, DoorOpen, Camera, ImageIcon, ToggleLeft, ToggleRight, Globe, EyeOff, Car } from 'lucide-react';
import { useVeiculos } from '../hooks/useVeiculos';
import { Veiculo, FotoVeiculo } from '../lib/types';
import api from '../lib/api';
import PhotoGallery from '../components/PhotoGallery';

export default function DetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { getVeiculo, deleteVeiculo } = useVeiculos();
  const [veiculo, setVeiculo] = useState<Veiculo | null>(null);
  const [fotos, setFotos] = useState<FotoVeiculo[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [showVendidoModal, setShowVendidoModal] = useState(false);
  const [valorVenda, setValorVenda] = useState('');
  const [submittingVendido, setSubmittingVendido] = useState(false);
  const cameraRef  = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      const data = await getVeiculo(id);
      setVeiculo(data);
      setFotos(data.fotos || []);
    } catch {
      navigate('/');
    } finally {
      setLoading(false);
    }
  }, [id, getVeiculo, navigate]);

  useEffect(() => { load(); }, [load]);

  const handleDelete = useCallback(async () => {
    if (!id || !confirm(`Excluir veículo ${veiculo?.placa}? Esta ação não pode ser desfeita.`)) return;
    setDeleting(true);
    try {
      await deleteVeiculo(id);
      navigate('/', { replace: true });
    } catch {
      setDeleting(false);
    }
  }, [id, veiculo, deleteVeiculo, navigate]);


  const handleFileChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (!files.length || !id) return;
    for (const file of files) {
      const formData = new FormData();
      formData.append('foto', file);
      setUploadProgress(0);
      try {
        const { data } = await api.post<FotoVeiculo>(`/veiculos/${id}/fotos`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
          timeout: file.type.startsWith('video/') ? 180000 : 30000,
          onUploadProgress: (progressEvent) => {
            if (progressEvent.total) {
              setUploadProgress(Math.round((progressEvent.loaded * 100) / progressEvent.total));
            }
          },
        });
        setFotos(prev => [...prev, data]);
      } catch (err) {
        console.error('Erro ao adicionar foto:', err);
        alert('Erro ao enviar arquivo');
      } finally {
        setUploadProgress(null);
      }
    }
  }, [id]);

  const handleToggleAtivo = useCallback(async () => {
    if (!id || !veiculo) return;
    try {
      const { data } = await api.patch<{ ativo: boolean }>(`/veiculos/${id}/toggle-ativo`);
      setVeiculo(prev => prev ? { ...prev, ativo: data.ativo } : prev);
    } catch {
      alert('Erro ao alterar status');
    }
  }, [id, veiculo]);

  const handleToggleArena = useCallback(async () => {
    if (!id || !veiculo) return;
    try {
      const { data } = await api.patch<{ disponivel_arena: boolean }>(`/veiculos/${id}/toggle-arena`);
      setVeiculo(prev => prev ? { ...prev, disponivel_arena: data.disponivel_arena } : prev);
    } catch {
      alert('Erro ao alterar status da Arena');
    }
  }, [id, veiculo]);

  const handleMarcarVendido = useCallback(async () => {
    if (!id || submittingVendido) return;
    const valor = parseFloat(valorVenda.replace(',', '.'));
    if (isNaN(valor) || valor <= 0) {
      alert('Informe um valor de venda válido');
      return;
    }
    setSubmittingVendido(true);
    try {
      const { data } = await api.patch(`/veiculos/${id}/marcar-vendido`, { valor_venda: valor });
      setVeiculo(prev => prev ? { ...prev, ...data } : prev);
      setShowVendidoModal(false);
      setValorVenda('');
    } catch {
      alert('Erro ao registrar venda');
    } finally {
      setSubmittingVendido(false);
    }
  }, [id, valorVenda, submittingVendido]);

  const handleDeletePhoto = useCallback(async (fotoId: string) => {
    try {
      await api.delete(`/veiculos/foto/${fotoId}`);
      setFotos(prev => prev.filter(f => f.id !== fotoId));
    } catch {
      alert('Erro ao excluir foto');
    }
  }, []);

  const handleReorderPhotos = useCallback(async (novaOrdem: FotoVeiculo[]) => {
    const anterior = fotos;
    setFotos(novaOrdem);
    try {
      await api.put(`/veiculos/${id}/fotos/ordem`, { ids: novaOrdem.map(f => f.id) });
    } catch {
      setFotos(anterior);
      alert('Erro ao reordenar fotos');
    }
  }, [id, fotos]);

  if (loading) {
    return (
      <div className="p-4 space-y-4 animate-pulse">
        <div className="skeleton h-9 w-32 rounded-xl" />
        <div className="skeleton aspect-video w-full rounded-2xl" />
        <div className="skeleton h-6 w-48 rounded-lg" />
        <div className="skeleton h-4 w-32 rounded-lg" />
        <div className="skeleton h-20 w-full rounded-2xl" />
      </div>
    );
  }

  if (!veiculo) return null;

  return (
    <div className="flex flex-col min-h-dvh">
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-4 safe-top">
        <button
          onClick={() => navigate(-1)}
          className="w-9 h-9 flex items-center justify-center rounded-xl bg-surface-700 text-white/70 hover:text-white"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex gap-2">
          <button
            onClick={() => navigate(`/veiculo/${id}/editar`)}
            className="w-9 h-9 flex items-center justify-center rounded-xl bg-surface-700 text-white/70 hover:text-white hover:bg-brand-600/30 transition-all"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="w-9 h-9 flex items-center justify-center rounded-xl bg-surface-700 text-red-400/70 hover:text-red-400 hover:bg-red-600/20 transition-all disabled:opacity-50"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </header>

      <main className="flex-1 px-4 pb-10 space-y-5 animate-fade-in">
        {/* Gallery */}
        <PhotoGallery
          fotos={fotos}
          editable
          uploadProgress={uploadProgress}
          onDeletePhoto={handleDeletePhoto}
          onReorderPhotos={handleReorderPhotos}
        />

        {/* Vehicle info */}
        <div className="glass rounded-2xl p-5 space-y-4">
          {/* Plate + model + price */}
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <div className="bg-surface-800 border border-surface-500 px-3 py-1 rounded-lg">
                  <span className="font-bold text-white tracking-widest text-sm">{veiculo.placa}</span>
                </div>
                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                  veiculo.ativo
                    ? 'bg-green-500/15 text-green-400 border border-green-500/30'
                    : 'bg-red-500/15 text-red-400 border border-red-500/30'
                }`}>
                  {veiculo.ativo ? 'Ativo' : 'Inativo'}
                </span>
                {veiculo.vendido && (
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-yellow-500/15 text-yellow-400 border border-yellow-500/30">
                    Vendido
                  </span>
                )}
                {veiculo.disponivel_arena && (
                  <span className="flex items-center justify-center w-6 h-6 rounded-full bg-brand-600/15 text-brand-300 border border-brand-500/40" title="Publicado na Arena">
                    <Globe className="w-3.5 h-3.5" />
                  </span>
                )}
              </div>
              <h1 className="text-2xl font-bold text-white">
                {veiculo.modelo || 'Modelo não informado'}
              </h1>
              {veiculo.versao && (
                <p className="text-sm text-white/50 mt-0.5">{veiculo.versao}</p>
              )}
            </div>
            {veiculo.valor != null && (
              <div className="text-right shrink-0">
                <p className="text-xs text-white/40 mb-0.5">Valor</p>
                <p className="text-xl font-bold text-brand-400">
                  {Number(veiculo.valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 0 })}
                </p>
              </div>
            )}
          </div>

          {/* Details grid */}
          <div className="grid grid-cols-2 gap-3">
            {veiculo.tipo && (
              <div className="flex items-center gap-2 text-sm text-white/60">
                <Car className="w-4 h-4 text-brand-400 shrink-0" />
                <span>{veiculo.tipo}</span>
              </div>
            )}
            {veiculo.ano && (
              <div className="flex items-center gap-2 text-sm text-white/60">
                <Calendar className="w-4 h-4 text-brand-400 shrink-0" />
                <span>{veiculo.ano}</span>
              </div>
            )}
            {veiculo.cor && (
              <div className="flex items-center gap-2 text-sm text-white/60">
                <Palette className="w-4 h-4 text-brand-400 shrink-0" />
                <span>{veiculo.cor}</span>
              </div>
            )}
            {veiculo.cambio && (
              <div className="flex items-center gap-2 text-sm text-white/60">
                <RotateCw className="w-4 h-4 text-brand-400 shrink-0" />
                <span>{veiculo.cambio}</span>
              </div>
            )}
            {veiculo.portas && (
              <div className="flex items-center gap-2 text-sm text-white/60">
                <DoorOpen className="w-4 h-4 text-brand-400 shrink-0" />
                <span>{veiculo.portas}</span>
              </div>
            )}
            {veiculo.combustivel && (
              <div className="flex items-center gap-2 text-sm text-white/60">
                <Fuel className="w-4 h-4 text-brand-400 shrink-0" />
                <span>{veiculo.combustivel}</span>
              </div>
            )}
            {veiculo.ar_condicionado && (
              <div className="flex items-center gap-2 text-sm text-white/60">
                <Wind className="w-4 h-4 text-brand-400 shrink-0" />
                <span>{veiculo.ar_condicionado}</span>
              </div>
            )}
            {veiculo.km != null && (
              <div className="flex items-center gap-2 text-sm text-white/60">
                <Gauge className="w-4 h-4 text-brand-400 shrink-0" />
                <span>{veiculo.km.toLocaleString('pt-BR')} km</span>
              </div>
            )}
          </div>

          {/* Estado tags */}
          {veiculo.estado && (
            <div className="flex flex-wrap gap-2 pt-1">
              {veiculo.estado.split(', ').filter(Boolean).map((tag) => (
                <span key={tag} className="text-xs font-medium px-2.5 py-1 rounded-full bg-brand-600/20 text-brand-300 border border-brand-500/30">
                  {tag}
                </span>
              ))}
            </div>
          )}

          {/* ID */}
          <div className="flex items-center gap-2 text-sm text-white/60">
            <Hash className="w-4 h-4 text-brand-400 shrink-0" />
            <span className="text-xs text-white/30 truncate">{veiculo.id}</span>
          </div>

          {/* Description */}
          {veiculo.descricao && (
            <div className="pt-3 border-t border-white/5">
              <div className="flex items-center gap-2 mb-2">
                <FileText className="w-4 h-4 text-brand-400" />
                <span className="text-xs font-medium text-white/50 uppercase tracking-widest">Observações</span>
              </div>
              <p className="text-sm text-white/70 leading-relaxed">{veiculo.descricao}</p>
            </div>
          )}
        </div>

        {/* Toggle ativo */}
        <button
          onClick={handleToggleAtivo}
          className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl border transition-all tap-scale ${
            veiculo.ativo
              ? 'bg-green-500/10 border-green-500/30 text-green-400 hover:bg-green-500/20'
              : 'bg-surface-700 border-surface-500 text-white/50 hover:text-white hover:border-surface-400'
          }`}
        >
          <span className="text-sm font-medium">
            {veiculo.ativo ? 'Veículo ativo' : 'Veículo inativo'}
          </span>
          {veiculo.ativo
            ? <ToggleRight className="w-6 h-6" />
            : <ToggleLeft  className="w-6 h-6" />
          }
        </button>

        {/* Toggle Arena */}
        <button
          onClick={handleToggleArena}
          className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl border transition-all tap-scale ${
            veiculo.disponivel_arena
              ? 'bg-brand-600/15 border-brand-500/40 text-brand-300 hover:bg-brand-600/25'
              : 'bg-surface-700 border-surface-500 text-white/50 hover:text-white hover:border-surface-400'
          }`}
        >
          <div>
            <p className="text-sm font-medium">
              {veiculo.disponivel_arena ? 'Publicado na Arena' : 'Publicar na Arena'}
            </p>
            <p className="text-xs opacity-60 mt-0.5">
              {veiculo.disponivel_arena ? 'Visível publicamente' : 'Apenas você pode ver'}
            </p>
          </div>
          {veiculo.disponivel_arena
            ? <Globe   className="w-5 h-5 shrink-0" />
            : <EyeOff  className="w-5 h-5 shrink-0" />
          }
        </button>

        {/* Vendido */}
        {veiculo.vendido ? (
          <div className="glass rounded-2xl p-4 border border-yellow-500/30 bg-yellow-500/5">
            <p className="text-xs font-medium text-yellow-400/70 uppercase tracking-widest mb-1">Venda registrada</p>
            <p className="text-2xl font-bold text-yellow-400">
              {Number(veiculo.valor_venda).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 0 })}
            </p>
            {veiculo.data_venda && (
              <p className="text-xs text-white/40 mt-1">
                {new Date(veiculo.data_venda).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })}
              </p>
            )}
          </div>
        ) : (
          <button
            onClick={() => setShowVendidoModal(true)}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-2xl border border-yellow-500/40 bg-yellow-500/10 text-yellow-400 text-sm font-medium hover:bg-yellow-500/20 transition-all tap-scale"
          >
            Marcar como Vendido
          </button>
        )}

        {/* Add photo buttons */}
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => cameraRef.current?.click()}
            className="flex items-center justify-center gap-2 py-3 rounded-xl bg-brand-600/20 border border-brand-500/40 text-brand-300 text-sm font-medium hover:bg-brand-600/30 transition-all tap-scale"
          >
            <Camera className="w-4 h-4" />
            Câmera
          </button>
          <button
            onClick={() => galleryRef.current?.click()}
            className="flex items-center justify-center gap-2 py-3 rounded-xl bg-surface-700 border border-surface-500 text-white/70 text-sm font-medium hover:text-white hover:border-surface-400 transition-all tap-scale"
          >
            <ImageIcon className="w-4 h-4" />
            Galeria
          </button>
        </div>
      </main>

      <input ref={cameraRef}  type="file" accept="image/*" capture="environment" className="hidden" onChange={handleFileChange} />
      <input ref={galleryRef} type="file" accept="image/*,video/*" multiple className="hidden" onChange={handleFileChange} />

      {/* Modal marcar como vendido */}
      {showVendidoModal && (
        <div className="fixed inset-0 z-50 flex items-end justify-center" onClick={() => setShowVendidoModal(false)}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <div
            className="relative w-full max-w-[480px] glass rounded-t-3xl p-6 pb-10 space-y-5 animate-fade-in"
            onClick={e => e.stopPropagation()}
          >
            <div>
              <h2 className="text-lg font-bold text-white">Registrar venda</h2>
              <p className="text-sm text-white/50 mt-1">{veiculo.placa} · {veiculo.modelo}</p>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-white/50 uppercase tracking-widest">Valor de venda</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40 text-sm">R$</span>
                <input
                  type="number"
                  inputMode="decimal"
                  placeholder="0,00"
                  value={valorVenda}
                  onChange={e => setValorVenda(e.target.value)}
                  className="w-full bg-surface-800 border border-surface-500 rounded-xl pl-10 pr-4 py-3 text-white text-base focus:outline-none focus:border-yellow-500/60 placeholder:text-white/20"
                  autoFocus
                />
              </div>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => { setShowVendidoModal(false); setValorVenda(''); }}
                className="flex-1 py-3 rounded-xl bg-surface-700 border border-surface-500 text-white/70 text-sm font-medium"
              >
                Cancelar
              </button>
              <button
                onClick={handleMarcarVendido}
                disabled={submittingVendido || !valorVenda}
                className="flex-1 py-3 rounded-xl bg-yellow-500/20 border border-yellow-500/50 text-yellow-400 text-sm font-semibold disabled:opacity-40"
              >
                {submittingVendido ? 'Salvando...' : 'Confirmar venda'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
