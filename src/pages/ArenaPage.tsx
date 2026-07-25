import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X, SlidersHorizontal, ChevronDown, ChevronUp, LogIn, Share2 } from 'lucide-react';
import api from '../lib/api';
import VehicleCard from '../components/VehicleCard';
import { Veiculo } from '../lib/types';
import { shareOnWhatsApp } from '../lib/share';

const LIMIT = 20;

interface ArenaFilters {
  busca: string;
  ano_min: string;
  ano_max: string;
  preco_min: string;
  preco_max: string;
  cor: string;
  cambio: string;
  combustivel: string;
}

const emptyFilters: ArenaFilters = {
  busca: '', ano_min: '', ano_max: '',
  preco_min: '', preco_max: '',
  cor: '', cambio: '', combustivel: '',
};

const CAMBIO_OPTIONS = ['Manual', 'Automático', 'CVT', 'Semi-automático'];
const COMBUSTIVEL_OPTIONS = ['Gasolina', 'Álcool', 'Flex', 'Diesel', 'Elétrico', 'Híbrido'];

export default function ArenaPage() {
  const navigate = useNavigate();
  const [veiculos, setVeiculos] = useState<Veiculo[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [filters, setFilters] = useState<ArenaFilters>(emptyFilters);
  const [applied, setApplied] = useState<ArenaFilters>(emptyFilters);
  const [showFilters, setShowFilters] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchVeiculos = useCallback(async (f: ArenaFilters, p: number, append = false) => {
    if (p === 1) setLoading(true); else setLoadingMore(true);
    try {
      const params: Record<string, string> = { page: String(p), limit: String(LIMIT) };
      if (f.busca) params.busca = f.busca;
      if (f.ano_min) params.ano_min = f.ano_min;
      if (f.ano_max) params.ano_max = f.ano_max;
      if (f.preco_min) params.preco_min = f.preco_min;
      if (f.preco_max) params.preco_max = f.preco_max;
      if (f.cor) params.cor = f.cor;
      if (f.cambio) params.cambio = f.cambio;
      if (f.combustivel) params.combustivel = f.combustivel;

      const { data } = await api.get('/arena', { params });
      setTotal(data.total);
      setVeiculos(prev => append ? [...prev, ...data.data] : data.data);
    } catch {
      // silent
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  // initial + filter-applied load
  useEffect(() => {
    setPage(1);
    fetchVeiculos(applied, 1, false);
  }, [applied, fetchVeiculos]);

  // debounce text search
  const handleBuscaChange = (val: string) => {
    setFilters(f => ({ ...f, busca: val }));
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setApplied(prev => ({ ...prev, busca: val }));
    }, 350);
  };

  const applyFilters = () => {
    setApplied(filters);
    setShowFilters(false);
  };

  const clearFilters = () => {
    setFilters(emptyFilters);
    setApplied(emptyFilters);
    setShowFilters(false);
  };

  const handleShareCatalog = () => {
    shareOnWhatsApp(`Confira o catálogo de veículos da Arena AutoCastro: ${window.location.origin}/arena`);
  };

  const loadMore = () => {
    const next = page + 1;
    setPage(next);
    fetchVeiculos(applied, next, true);
  };

  const hasMore = veiculos.length < total;
  const hasActiveFilters = Object.entries(applied).some(([k, v]) => k !== 'busca' && v !== '');

  return (
    <div className="min-h-dvh bg-surface-900 text-white flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-30 glass border-b border-white/5 safe-top">
        <div className="px-4 pt-4 pb-3 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-white">Arena</h1>
              <p className="text-xs text-white/40">
                {loading ? 'Buscando...' : `${total} veículo${total !== 1 ? 's' : ''} disponível${total !== 1 ? 'is' : ''}`}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleShareCatalog}
                className="flex items-center justify-center w-8 h-8 rounded-xl border border-surface-500 text-white/60 hover:text-white hover:bg-surface-700 transition-colors"
                aria-label="Compartilhar catálogo"
              >
                <Share2 className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => navigate('/login')}
                className="flex items-center gap-1.5 text-xs text-brand-400 font-medium py-1.5 px-3 rounded-xl border border-brand-500/30 hover:bg-brand-500/10 transition-colors"
              >
                <LogIn className="w-3.5 h-3.5" />
                Entrar
              </button>
            </div>
          </div>

          {/* Search */}
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
              <input
                type="text"
                placeholder="Buscar por marca, modelo ou placa..."
                value={filters.busca}
                onChange={e => handleBuscaChange(e.target.value)}
                className="w-full pl-9 pr-9 py-2.5 text-sm"
              />
              {filters.busca && (
                <button
                  onClick={() => handleBuscaChange('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <button
              onClick={() => setShowFilters(v => !v)}
              className={`flex items-center gap-1.5 px-3 py-2.5 rounded-xl border text-sm font-medium transition-colors ${
                hasActiveFilters
                  ? 'bg-brand-600 border-brand-500 text-white'
                  : 'bg-surface-700 border-surface-500 text-white/60 hover:text-white'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              {showFilters ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>
          </div>

          {/* Filter panel */}
          {showFilters && (
            <div className="space-y-3 animate-fade-in pb-1">
              {/* Year range */}
              <div>
                <label className="text-xs text-white/40 mb-1.5 block">Ano</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    placeholder="De"
                    value={filters.ano_min}
                    onChange={e => setFilters(f => ({ ...f, ano_min: e.target.value }))}
                    className="flex-1 py-2 px-3 text-sm"
                  />
                  <input
                    type="number"
                    placeholder="Até"
                    value={filters.ano_max}
                    onChange={e => setFilters(f => ({ ...f, ano_max: e.target.value }))}
                    className="flex-1 py-2 px-3 text-sm"
                  />
                </div>
              </div>

              {/* Price range */}
              <div>
                <label className="text-xs text-white/40 mb-1.5 block">Preço (R$)</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    placeholder="Mínimo"
                    value={filters.preco_min}
                    onChange={e => setFilters(f => ({ ...f, preco_min: e.target.value }))}
                    className="flex-1 py-2 px-3 text-sm"
                  />
                  <input
                    type="number"
                    placeholder="Máximo"
                    value={filters.preco_max}
                    onChange={e => setFilters(f => ({ ...f, preco_max: e.target.value }))}
                    className="flex-1 py-2 px-3 text-sm"
                  />
                </div>
              </div>

              {/* Câmbio chips */}
              <div>
                <label className="text-xs text-white/40 mb-1.5 block">Câmbio</label>
                <div className="flex flex-wrap gap-2">
                  {CAMBIO_OPTIONS.map(opt => (
                    <button
                      key={opt}
                      onClick={() => setFilters(f => ({ ...f, cambio: f.cambio === opt ? '' : opt }))}
                      className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                        filters.cambio === opt
                          ? 'bg-brand-600 border-brand-500 text-white'
                          : 'bg-surface-700 border-surface-500 text-white/60 hover:text-white'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              {/* Combustível chips */}
              <div>
                <label className="text-xs text-white/40 mb-1.5 block">Combustível</label>
                <div className="flex flex-wrap gap-2">
                  {COMBUSTIVEL_OPTIONS.map(opt => (
                    <button
                      key={opt}
                      onClick={() => setFilters(f => ({ ...f, combustivel: f.combustivel === opt ? '' : opt }))}
                      className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                        filters.combustivel === opt
                          ? 'bg-brand-600 border-brand-500 text-white'
                          : 'bg-surface-700 border-surface-500 text-white/60 hover:text-white'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  onClick={clearFilters}
                  className="flex-1 py-2 rounded-xl text-sm font-medium text-white/50 bg-surface-700 border border-surface-500 hover:text-white transition-colors"
                >
                  Limpar
                </button>
                <button
                  onClick={applyFilters}
                  className="flex-1 py-2 rounded-xl text-sm font-medium text-white bg-brand-600 hover:bg-brand-500 transition-colors"
                >
                  Aplicar filtros
                </button>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 px-4 py-4 pb-8">
        {loading ? (
          <div className="grid grid-cols-2 gap-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="skeleton h-52 rounded-2xl" />
            ))}
          </div>
        ) : veiculos.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3 text-white/30">
            <Search className="w-12 h-12" />
            <p className="text-sm font-medium">Nenhum veículo encontrado</p>
            <p className="text-xs">Tente ajustar os filtros</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3">
              {veiculos.map(v => (
                <VehicleCard key={v.id} veiculo={v} basePath="/arena" hidePlaca />
              ))}
            </div>

            {hasMore && (
              <button
                onClick={loadMore}
                disabled={loadingMore}
                className="mt-4 w-full py-3 rounded-xl text-sm font-medium text-white/60 bg-surface-700 border border-surface-500 hover:text-white transition-colors disabled:opacity-50"
              >
                {loadingMore ? 'Carregando...' : `Ver mais (${total - veiculos.length} restantes)`}
              </button>
            )}
          </>
        )}
      </main>
    </div>
  );
}
