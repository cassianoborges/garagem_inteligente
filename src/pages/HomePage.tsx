import { useEffect, useState, useCallback, useRef } from 'react';
import { Plus, Search, Car, LogOut, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useVeiculos } from '../hooks/useVeiculos';
import { useAuth } from '../hooks/useAuth';
import VehicleCard from '../components/VehicleCard';
import Button from '../components/ui/Button';
import BottomNav from '../components/BottomNav';

function getPageWindow(current: number, total: number, windowSize = 5): number[] {
  if (total <= windowSize) return Array.from({ length: total }, (_, i) => i + 1);
  let start = Math.max(1, current - Math.floor(windowSize / 2));
  const end = Math.min(total, start + windowSize - 1);
  start = Math.max(1, end - windowSize + 1);
  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
}

export default function HomePage() {
  const [busca, setBusca] = useState('');
  const [debouncedBusca, setDebouncedBusca] = useState('');
  const [searchParams, setSearchParams] = useSearchParams();
  const page = parseInt(searchParams.get('page') || '1', 10);
  const setPage = useCallback((value: number | ((p: number) => number)) => {
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      const current = parseInt(next.get('page') || '1', 10);
      const newPage = typeof value === 'function' ? value(current) : value;
      next.set('page', String(newPage));
      return next;
    }, { replace: true });
  }, [setSearchParams]);
  const [filtroAtivo, setFiltroAtivo] = useState(true);
  const { veiculos, total, loading, error, fetchVeiculos } = useVeiculos();
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const LIMIT = 20;
  const totalPages = Math.ceil(total / LIMIT);

  // setPage's identity changes whenever the URL's search params change (it
  // wraps react-router's setSearchParams, which is recreated on navigation).
  // Call it through a ref so the debounce effect below only reacts to real
  // changes to `busca`, not to page changes triggered elsewhere.
  const setPageRef = useRef(setPage);
  setPageRef.current = setPage;

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedBusca(busca);
      setPageRef.current(1);
    }, 350);
    return () => clearTimeout(t);
  }, [busca]);

  useEffect(() => {
    fetchVeiculos(debouncedBusca || undefined, page, filtroAtivo);
  }, [debouncedBusca, page, filtroAtivo, fetchVeiculos]);

  const handleLogout = useCallback(() => {
    if (confirm('Deseja sair?')) {
      logout();
      navigate('/login', { replace: true });
    }
  }, [logout, navigate]);

  return (
    <div className="flex flex-col min-h-dvh pb-16">
      {/* Header */}
      <header className="sticky top-0 z-20 glass border-b border-white/5 safe-top">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-brand-600 flex items-center justify-center">
              <Car className="w-4 h-4 text-white" />
            </div>
            <div>
              <span className="font-bold text-white text-sm">AutoCastro</span>
              <p className="text-white/30 text-xs leading-none">{user?.nome}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-8 h-8 flex items-center justify-center rounded-xl text-white/40 hover:text-white hover:bg-surface-600 transition-all"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>

        {/* Search */}
        <div className="px-4 pb-3">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30 pointer-events-none" />
            <input
              type="text"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar por placa, modelo ou ano..."
              className="w-full h-10 pl-10 pr-9 bg-surface-700 border border-surface-500 rounded-xl text-white text-sm placeholder-white/30 focus:border-brand-500 focus:ring-1 focus:ring-brand-500/30 transition-all"
            />
            {busca && (
              <button
                onClick={() => setBusca('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 px-4 py-4 pb-28 animate-fade-in">
        {/* Filtro ativo/inativo */}
        <div className="flex gap-2 mb-4">
          <button
            onClick={() => { setFiltroAtivo(true); setPage(1); }}
            className={`flex-1 py-2 rounded-xl text-sm font-medium transition-all border ${
              filtroAtivo
                ? 'bg-green-500/15 border-green-500/40 text-green-400'
                : 'bg-surface-700 border-surface-500 text-white/40 hover:text-white/70'
            }`}
          >
            Ativos
          </button>
          <button
            onClick={() => { setFiltroAtivo(false); setPage(1); }}
            className={`flex-1 py-2 rounded-xl text-sm font-medium transition-all border ${
              !filtroAtivo
                ? 'bg-red-500/15 border-red-500/40 text-red-400'
                : 'bg-surface-700 border-surface-500 text-white/40 hover:text-white/70'
            }`}
          >
            Inativos / Vendidos
          </button>
        </div>

        {/* Stats bar */}
        <div className="flex items-center justify-between mb-4">
          <p className="text-white/50 text-sm">
            {loading ? 'Carregando...' : total === 0 ? '0 veículos' : (
              `${(page - 1) * LIMIT + 1}–${Math.min(page * LIMIT, total)} de ${total} veículo${total !== 1 ? 's' : ''}`
            )}
          </p>
          {debouncedBusca && (
            <span className="badge bg-brand-600/20 text-brand-400">
              Buscando: "{debouncedBusca}"
            </span>
          )}
        </div>

        {/* Error */}
        {error && !loading && (
          <div className="glass rounded-2xl p-4 text-red-400 text-sm text-center">
            {error}
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && veiculos.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 gap-4 text-center">
            <div className="w-20 h-20 rounded-full bg-surface-700 flex items-center justify-center">
              <Car className="w-10 h-10 text-white/20" />
            </div>
            <div>
              <p className="text-white/60 font-medium">
                {debouncedBusca ? 'Nenhum resultado encontrado' : filtroAtivo ? 'Nenhum veículo ativo' : 'Nenhum veículo inativo ou vendido'}
              </p>
              <p className="text-white/30 text-sm mt-1">
                {debouncedBusca ? 'Tente outro termo de busca' : filtroAtivo ? 'Toque em + para adicionar o primeiro' : 'Veículos marcados como inativos ou vendidos aparecem aqui'}
              </p>
            </div>
            {!debouncedBusca && (
              <Button onClick={() => navigate('/novo')}>
                <Plus className="w-4 h-4" />
                Adicionar veículo
              </Button>
            )}
          </div>
        )}

        {/* Skeleton */}
        {loading && (
          <div className="grid gap-3">
            {[1, 2, 3].map(i => (
              <div key={i} className="rounded-2xl overflow-hidden">
                <div className="skeleton h-44 w-full" />
                <div className="glass p-3 space-y-2">
                  <div className="skeleton h-4 w-3/4" />
                  <div className="skeleton h-3 w-1/2" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Vehicle list */}
        {!loading && veiculos.length > 0 && (
          <div className="grid gap-3">
            {veiculos.map(veiculo => (
              <VehicleCard key={veiculo.id} veiculo={veiculo} />
            ))}
          </div>
        )}

        {/* Pagination */}
        {!loading && totalPages > 1 && (
          <div className="flex items-center justify-center gap-1.5 mt-6">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="w-9 h-9 flex items-center justify-center rounded-xl bg-surface-700 border border-surface-500 text-white/60 hover:text-white hover:border-brand-500 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            {getPageWindow(page, totalPages).map(p => (
              <button
                key={p}
                onClick={() => setPage(p)}
                className={`w-9 h-9 flex items-center justify-center rounded-xl text-sm font-medium border transition-all ${
                  p === page
                    ? 'bg-brand-600 border-brand-500 text-white'
                    : 'bg-surface-700 border-surface-500 text-white/60 hover:text-white'
                }`}
              >
                {p}
              </button>
            ))}

            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="w-9 h-9 flex items-center justify-center rounded-xl bg-surface-700 border border-surface-500 text-white/60 hover:text-white hover:border-brand-500 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </main>

      <BottomNav />

      {/* FAB */}
      <div className="fixed bottom-[88px] right-6 z-30">
        <button
          onClick={() => navigate('/novo')}
          className="w-14 h-14 bg-brand-600 rounded-full flex items-center justify-center shadow-2xl shadow-brand-900/60 hover:bg-brand-500 active:scale-95 transition-all tap-scale"
        >
          <Plus className="w-7 h-7 text-white" />
        </button>
      </div>
    </div>
  );
}
