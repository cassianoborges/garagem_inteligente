import { useEffect, useState } from 'react';
import { X, Bot, Search, Car, Clock, RefreshCw, Phone, FileText } from 'lucide-react';
import { Lead, StatusCRM } from '../lib/types';

const COR_CLASSES: Record<string, string> = {
  azul:     'bg-blue-500/20 text-blue-300 border border-blue-500/30',
  roxo:     'bg-purple-500/20 text-purple-300 border border-purple-500/30',
  laranja:  'bg-orange-500/20 text-orange-300 border border-orange-500/30',
  verde:    'bg-green-500/20 text-green-300 border border-green-500/30',
  vermelho: 'bg-red-500/20 text-red-300 border border-red-500/30',
  amarelo:  'bg-yellow-500/20 text-yellow-300 border border-yellow-500/30',
  cinza:    'bg-white/10 text-white/50 border border-white/10',
};

function formatRelativeTime(iso: string | null): string {
  if (!iso) return 'Nenhuma mensagem registrada';
  const diff = Date.now() - new Date(iso).getTime();
  const mins  = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days  = Math.floor(diff / 86400000);
  if (mins < 1)   return 'Agora há pouco';
  if (mins < 60)  return `Há ${mins} min`;
  if (hours < 24) return `Há ${hours}h`;
  return `Há ${days} dia${days > 1 ? 's' : ''}`;
}

interface LeadDrawerProps {
  lead: Lead | null;
  statusConfig: StatusCRM[];
  onClose: () => void;
  onLeadUpdated: (updated: Lead) => void;
}

export default function LeadDrawer({ lead, statusConfig, onClose, onLeadUpdated }: LeadDrawerProps) {
  const [localLead, setLocalLead] = useState<Lead | null>(null);
  const [toggling, setToggling] = useState(false);

  useEffect(() => {
    setLocalLead(lead);
  }, [lead]);

  if (!localLead) return null;

  const statusInfo = statusConfig.find(s => s.codigo === localLead.taskstatus);
  const corClass = COR_CLASSES[statusInfo?.cor ?? 'cinza'];

  async function handleToggleAI() {
    if (!localLead || toggling) return;
    setToggling(true);
    try {
      const resp = await fetch(`/api/leads/${localLead.numero}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({ pause_ai: !localLead.pause_ai }),
      });
      if (!resp.ok) throw new Error();
      const updated: Lead = await resp.json();
      setLocalLead(updated);
      onLeadUpdated(updated);
    } catch {
      // mantém estado anterior em caso de erro
    } finally {
      setToggling(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center"
      onClick={onClose}
    >
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />

      <div
        className="relative w-full max-w-[480px] glass rounded-t-3xl pb-10 animate-fade-in overflow-y-auto max-h-[90dvh]"
        onClick={e => e.stopPropagation()}
      >
        {/* Handle bar */}
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full bg-white/20" />
        </div>

        <div className="px-6 pt-2 pb-4 space-y-5">
          {/* Cabeçalho */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              <h2 className="text-lg font-semibold text-white truncate">
                {localLead.nome_display || 'Sem nome'}
              </h2>
              <div className="flex items-center gap-1.5 mt-0.5">
                <Phone className="w-3.5 h-3.5 text-white/40" />
                <span className="text-sm text-white/50">{localLead.numero}</span>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {localLead.taskstatus && (
                <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${corClass}`}>
                  {statusInfo?.label ?? localLead.taskstatus}
                </span>
              )}
              <button
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center tap-scale"
              >
                <X className="w-4 h-4 text-white/60" />
              </button>
            </div>
          </div>

          {/* Banner IA pausada */}
          {localLead.pause_ai && (
            <div className="flex items-center gap-3 bg-red-500/15 border border-red-500/30 rounded-2xl px-4 py-3">
              <Bot className="w-5 h-5 text-red-400 shrink-0" />
              <span className="text-sm font-semibold text-red-300">
                IA PAUSADA — Atendimento Humano Ativo
              </span>
            </div>
          )}

          {/* Toggle IA */}
          <div className="flex items-center justify-between glass rounded-2xl px-4 py-3.5">
            <div className="flex items-center gap-2.5">
              <Bot className="w-5 h-5 text-white/50" />
              <div>
                <p className="text-sm font-medium text-white">Inteligência Artificial</p>
                <p className="text-xs text-white/40">
                  {localLead.pause_ai ? 'Pausada — operador no controle' : 'Ativa — respondendo automaticamente'}
                </p>
              </div>
            </div>
            <button
              onClick={handleToggleAI}
              disabled={toggling}
              aria-label="Alternar IA"
              className={`relative w-12 h-6 rounded-full transition-colors duration-200 tap-scale disabled:opacity-50 ${
                localLead.pause_ai ? 'bg-white/15' : 'bg-brand-500'
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform duration-200 ${
                  localLead.pause_ai ? 'translate-x-0' : 'translate-x-6'
                }`}
              />
            </button>
          </div>

          {/* Dados de interesse */}
          <div className="space-y-3">
            <p className="text-xs font-semibold text-white/40 uppercase tracking-wider">
              Dados de Interesse
            </p>

            <div className="flex items-start gap-3 glass rounded-2xl px-4 py-3.5">
              <Search className="w-4 h-4 text-white/40 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-white/40 mb-0.5">Busca realizada</p>
                <p className="text-sm text-white">
                  {localLead.buscar_cliente || 'Nenhuma pesquisa realizada'}
                </p>
              </div>
            </div>

            <div className="glass rounded-2xl px-4 py-3.5 space-y-1.5">
              <div className="flex items-center gap-2">
                <Car className="w-4 h-4 text-brand-400 shrink-0" />
                <p className="text-xs text-white/40">Veículo de interesse</p>
              </div>
              <p className="text-sm text-white leading-relaxed">
                {localLead.veiculo_interese || 'Veículo não pesquisado'}
              </p>
              {localLead.carro_id && (
                <p className="text-[11px] text-white/30 font-mono truncate">
                  ID: {localLead.carro_id}
                </p>
              )}
            </div>
          </div>

          {/* Resumo do atendimento */}
          {localLead.resumo && (
            <div className="space-y-3">
              <p className="text-xs font-semibold text-white/40 uppercase tracking-wider">
                Resumo do Atendimento
              </p>
              <div className="flex items-start gap-3 glass rounded-2xl px-4 py-3.5">
                <FileText className="w-4 h-4 text-white/40 mt-0.5 shrink-0" />
                <p className="text-sm text-white/80 leading-relaxed">
                  {localLead.resumo}
                </p>
              </div>
            </div>
          )}

          {/* Métricas */}
          <div className="space-y-3">
            <p className="text-xs font-semibold text-white/40 uppercase tracking-wider">
              Métricas de Atendimento
            </p>

            <div className="grid grid-cols-2 gap-3">
              <div className="glass rounded-2xl px-4 py-3.5 space-y-1">
                <div className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-white/40" />
                  <p className="text-xs text-white/40">Última mensagem</p>
                </div>
                <p className="text-sm font-medium text-white">
                  {formatRelativeTime(localLead.ultima_msg_enviada)}
                </p>
              </div>

              <div className="glass rounded-2xl px-4 py-3.5 space-y-1">
                <div className="flex items-center gap-1.5">
                  <RefreshCw className="w-3.5 h-3.5 text-white/40" />
                  <p className="text-xs text-white/40">Follow-ups</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-white">
                    {localLead.follow_up}
                  </span>
                  <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full ${
                    localLead.follow_up_ativo
                      ? 'bg-green-500/20 text-green-300'
                      : 'bg-white/10 text-white/40'
                  }`}>
                    {localLead.follow_up_ativo ? 'Ativo' : 'Inativo'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
