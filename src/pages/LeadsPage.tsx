import { useEffect, useState, useCallback } from 'react';
import { Users, Bot, ChevronDown, List, LayoutGrid, Car, Search, X } from 'lucide-react';
import { useLeads } from '../hooks/useLeads';
import { Lead, StatusCRM } from '../lib/types';
import LeadDrawer from '../components/LeadDrawer';
import BottomNav from '../components/BottomNav';

type ViewMode = 'lista' | 'card';
type FiltroData = 'hoje' | 'ontem' | 'semana' | 'todos';

const COR_CLASSES: Record<string, string> = {
  azul:     'bg-blue-500/20 text-blue-300 border border-blue-500/30',
  roxo:     'bg-purple-500/20 text-purple-300 border border-purple-500/30',
  laranja:  'bg-orange-500/20 text-orange-300 border border-orange-500/30',
  verde:    'bg-green-500/20 text-green-300 border border-green-500/30',
  vermelho: 'bg-red-500/20 text-red-300 border border-red-500/30',
  amarelo:  'bg-yellow-500/20 text-yellow-300 border border-yellow-500/30',
  cinza:    'bg-white/10 text-white/50 border border-white/10',
};

const FILTROS: { key: FiltroData; label: string }[] = [
  { key: 'hoje',   label: 'Hoje' },
  { key: 'ontem',  label: 'Ontem' },
  { key: 'semana', label: 'Semana' },
  { key: 'todos',  label: 'Todos' },
];

const PAGE_SIZE = 20;

function formatData(iso: string): string {
  const d = new Date(iso);
  const agora = new Date();
  const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
  const ontem = new Date(hoje.getTime() - 86400000);
  const dia = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const hora = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  if (dia.getTime() === hoje.getTime()) return `Hoje ${hora}`;
  if (dia.getTime() === ontem.getTime()) return `Ontem ${hora}`;
  return `${d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })} ${hora}`;
}

function formatNumero(numero: string): string {
  const digits = numero.replace('@s.whatsapp.net', '').replace(/\D/g, '');
  if (digits.length === 12) {
    // +55 (62) 9298-8060
    return `+${digits.slice(0, 2)} (${digits.slice(2, 4)}) ${digits.slice(4, 8)}-${digits.slice(8)}`;
  }
  if (digits.length === 13) {
    // +55 (62) 9 9298-8060
    return `+${digits.slice(0, 2)} (${digits.slice(2, 4)}) ${digits.slice(4, 5)} ${digits.slice(5, 9)}-${digits.slice(9)}`;
  }
  return digits;
}

export default function LeadsPage() {
  const { leads, total, loading, error, fetchLeads, fetchStatusConfig } = useLeads();
  const [statusConfig, setStatusConfig] = useState<StatusCRM[]>([]);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('card');
  const [filtro, setFiltro] = useState<FiltroData>('hoje');
  const [page, setPage] = useState(1);
  const [busca, setBusca] = useState('');

  useEffect(() => {
    fetchLeads(1, PAGE_SIZE, 'hoje');
    fetchStatusConfig().then(setStatusConfig).catch(() => {});
  }, [fetchLeads, fetchStatusConfig]);

  const handleFiltroChange = useCallback((novoFiltro: FiltroData) => {
    setFiltro(novoFiltro);
    setPage(1);
    fetchLeads(1, PAGE_SIZE, novoFiltro);
  }, [fetchLeads]);

  const handleLoadMore = useCallback(() => {
    const next = page + 1;
    setPage(next);
    fetchLeads(next, PAGE_SIZE, filtro);
  }, [page, filtro, fetchLeads]);

  function handleLeadUpdated(updated: Lead) {
    if (selectedLead?.numero === updated.numero) {
      setSelectedLead(updated);
    }
  }

  const hasMore = leads.length < total;

  const leadsFiltrados = busca.trim()
    ? leads.filter(l => {
        const termo = busca.toLowerCase();
        return (
          (l.nome_display ?? '').toLowerCase().includes(termo) ||
          l.numero.toLowerCase().includes(termo)
        );
      })
    : leads;

  return (
    <div className="min-h-dvh bg-surface-950 pb-28">
      {/* Header */}
      <div className="sticky top-0 z-30 glass border-b border-white/5 safe-top">
        <div className="max-w-[480px] mx-auto px-4 pt-4 pb-0">
          {/* Linha título + toggles de modo */}
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2.5">
              <Users className="w-5 h-5 text-brand-400" />
              <h1 className="text-base font-semibold text-white">Leads</h1>
              <span className="text-xs text-white/40">
                {total} {total === 1 ? 'lead' : 'leads'}
              </span>
            </div>
            <div className="flex items-center gap-1 bg-white/5 rounded-xl p-1">
              <button
                onClick={() => setViewMode('card')}
                className={`p-1.5 rounded-lg transition-colors tap-scale ${
                  viewMode === 'card' ? 'bg-brand-600 text-white' : 'text-white/40'
                }`}
                aria-label="Modo card"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('lista')}
                className={`p-1.5 rounded-lg transition-colors tap-scale ${
                  viewMode === 'lista' ? 'bg-brand-600 text-white' : 'text-white/40'
                }`}
                aria-label="Modo lista"
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Chips de filtro de data */}
          <div className="flex gap-2 pb-3 overflow-x-auto scrollbar-hide">
            {FILTROS.map(({ key, label }) => (
              <button
                key={key}
                onClick={() => handleFiltroChange(key)}
                className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-colors tap-scale ${
                  filtro === key
                    ? 'bg-brand-600 text-white'
                    : 'glass text-white/50 border border-white/10'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Campo de busca */}
          <div className="relative mb-3">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30 pointer-events-none" />
            <input
              type="text"
              value={busca}
              onChange={e => setBusca(e.target.value)}
              placeholder="Buscar por contato ou número..."
              className="w-full bg-white/5 border border-white/10 rounded-xl pl-9 pr-8 py-2.5 text-sm text-white placeholder-white/30 outline-none focus:border-brand-500/50 transition-colors"
            />
            {busca && (
              <button
                onClick={() => setBusca('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60 transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-[480px] mx-auto px-4 pt-4">
        {/* Erro */}
        {error && (
          <div className="glass border border-red-500/30 rounded-2xl px-4 py-3 mb-3">
            <p className="text-sm text-red-300">{error}</p>
          </div>
        )}

        {/* Skeleton de carregamento */}
        {loading && leads.length === 0 && (
          <div className={viewMode === 'card' ? 'grid grid-cols-2 gap-3' : 'space-y-3'}>
            {Array.from({ length: viewMode === 'card' ? 4 : 5 }).map((_, i) => (
              <div key={i} className="glass rounded-2xl animate-pulse overflow-hidden">
                {viewMode === 'card' && <div className="h-28 bg-white/10" />}
                <div className="p-4 space-y-2">
                  <div className="h-4 bg-white/10 rounded w-2/3" />
                  <div className="h-3 bg-white/5 rounded w-1/3" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Modo Lista */}
        {viewMode === 'lista' && !loading && leadsFiltrados.length > 0 && (
          <div className="space-y-3">
            {leadsFiltrados.map(lead => {
              const statusInfo = statusConfig.find(s => s.codigo === lead.taskstatus);
              const corClass = COR_CLASSES[statusInfo?.cor ?? 'cinza'];

              return (
                <div key={lead.numero} className="glass rounded-2xl p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-white truncate">
                        {lead.nome_display || 'Sem nome'}
                      </p>
                      <p className="text-xs text-white/40 mt-0.5">{formatNumero(lead.numero)}</p>
                      <p className="text-[10px] text-white/30 mt-0.5">{formatData(lead.ultima_msg_enviada ?? lead.created_at)}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      {lead.taskstatus && (
                        <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${corClass}`}>
                          {statusInfo?.label ?? lead.taskstatus}
                        </span>
                      )}
                      <Bot className={`w-3.5 h-3.5 ${lead.pause_ai ? 'text-red-400' : 'text-green-400'}`} />
                    </div>
                  </div>

                  {lead.buscar_cliente && (
                    <p className="text-xs text-white/50 truncate">
                      Busca: {lead.buscar_cliente}
                    </p>
                  )}

                  <button
                    onClick={() => setSelectedLead(lead)}
                    className="w-full py-2 rounded-xl bg-brand-600/20 text-brand-300 text-sm font-medium tap-scale hover:bg-brand-600/30 transition-colors"
                  >
                    Ver Lead
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Modo Card — grid 2 colunas */}
        {viewMode === 'card' && !loading && leadsFiltrados.length > 0 && (
          <div className="grid grid-cols-2 gap-3">
            {leadsFiltrados.map(lead => {
              const statusInfo = statusConfig.find(s => s.codigo === lead.taskstatus);
              const corClass = COR_CLASSES[statusInfo?.cor ?? 'cinza'];

              return (
                <div key={lead.numero} className="glass rounded-2xl overflow-hidden flex flex-col">
                  {/* Foto ou placeholder */}
                  {lead.foto_capa_veiculo ? (
                    <img
                      src={lead.foto_capa_veiculo}
                      alt={lead.veiculo_interese ?? 'Veículo'}
                      className="w-full h-28 object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-28 flex items-center justify-center bg-white/5">
                      <Car className="w-8 h-8 text-white/20" />
                    </div>
                  )}

                  {/* Info */}
                  <div className="px-3 py-2.5 flex flex-col gap-1.5 flex-1">
                    <div className="flex items-start justify-between gap-1">
                      <p className="text-sm font-medium text-white truncate flex-1">
                        {lead.nome_display || 'Sem nome'}
                      </p>
                      <Bot className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${lead.pause_ai ? 'text-red-400' : 'text-green-400'}`} />
                    </div>
                    <p className="text-[10px] text-white/35 tracking-wide">
                      {formatNumero(lead.numero)}
                    </p>
                    <p className="text-[10px] text-white/30">
                      {formatData(lead.ultima_msg_enviada ?? lead.created_at)}
                    </p>

                    {lead.taskstatus && (
                      <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full w-fit ${corClass}`}>
                        {statusInfo?.label ?? lead.taskstatus}
                      </span>
                    )}

                    {lead.veiculo_interese && (
                      <p className="text-xs text-white/50 line-clamp-1 leading-relaxed">
                        {lead.veiculo_interese}
                      </p>
                    )}

                    <button
                      onClick={() => setSelectedLead(lead)}
                      className="mt-auto w-full py-1.5 rounded-xl bg-brand-600/20 text-brand-300 text-xs font-medium tap-scale hover:bg-brand-600/30 transition-colors"
                    >
                      Ver Lead
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Carregar mais */}
        {hasMore && !loading && leads.length > 0 && (
          <button
            onClick={handleLoadMore}
            className="mt-3 w-full py-3 glass rounded-2xl text-sm text-white/50 flex items-center justify-center gap-2 tap-scale"
          >
            <ChevronDown className="w-4 h-4" />
            Carregar mais
          </button>
        )}

        {/* Loading inline (paginação) */}
        {loading && leads.length > 0 && (
          <div className="mt-3 flex justify-center py-4">
            <div className="w-5 h-5 border-2 border-brand-400/30 border-t-brand-400 rounded-full animate-spin" />
          </div>
        )}

        {/* Empty state */}
        {!loading && leadsFiltrados.length === 0 && !error && (
          <div className="text-center py-16 space-y-2">
            <Users className="w-10 h-10 text-white/20 mx-auto" />
            <p className="text-white/40 text-sm">Nenhum lead encontrado</p>
            {filtro !== 'todos' && (
              <button
                onClick={() => handleFiltroChange('todos')}
                className="text-xs text-brand-400 underline"
              >
                Ver todos os leads
              </button>
            )}
          </div>
        )}
      </div>

      {/* Drawer */}
      <LeadDrawer
        lead={selectedLead}
        statusConfig={statusConfig}
        onClose={() => setSelectedLead(null)}
        onLeadUpdated={handleLeadUpdated}
      />

      <BottomNav />
    </div>
  );
}
