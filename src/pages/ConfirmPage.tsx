import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle, Sparkles, AlertCircle, Search } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useVeiculos } from '../hooks/useVeiculos';
import { AIAnalysisResult } from '../lib/types';
import { maskKm, unmaskKm, maskCurrencyInput, unmaskCurrency } from '../lib/masks';
import api from '../lib/api';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import ChipSelect, { MultiChipSelect } from '../components/ui/ChipSelect';

const ANOS = Array.from({ length: 2028 - 1980 + 1 }, (_, i) => String(2028 - i));

const CORES = [
  { nome: 'Branco',    hex: '#F0F0F0' },
  { nome: 'Prata',     hex: '#B0B0B0' },
  { nome: 'Preto',     hex: '#2A2A2A' },
  { nome: 'Cinza',     hex: '#6B7280' },
  { nome: 'Vermelho',  hex: '#DC2626' },
  { nome: 'Azul',      hex: '#2563EB' },
  { nome: 'Verde',     hex: '#16A34A' },
  { nome: 'Amarelo',   hex: '#EAB308' },
  { nome: 'Laranja',   hex: '#EA580C' },
  { nome: 'Bege',      hex: '#D4B896' },
  { nome: 'Marrom',    hex: '#92400E' },
  { nome: 'Vinho',     hex: '#7F1D1D' },
  { nome: 'Dourado',   hex: '#B45309' },
  { nome: 'Rosa',      hex: '#EC4899' },
];

const COMBUSTIVEL_MAP: Record<string, string> = {
  GASOLINA: 'Gasolina', GASOLINE: 'Gasolina',
  FLEX: 'Flex', ETANOL: 'Flex', ETHANOL: 'Flex', ÁLCOOL: 'Flex',
  DIESEL: 'Diesel',
  ELÉTRICO: 'Elétrico', ELETRICO: 'Elétrico', ELECTRIC: 'Elétrico',
  HÍBRIDO: 'Híbrido', HIBRIDO: 'Híbrido', HYBRID: 'Híbrido',
  GNV: 'GNV',
};

const CAMBIO_MAP: Record<string, string> = {
  MANUAL: 'Manual',
  AUTOMÁTICO: 'Automático', AUTOMATICO: 'Automático', AUTOMATIC: 'Automático',
  CVT: 'CVT',
  AUTOMATIZADO: 'Automatizado',
};

const COR_MAP: Record<string, string> = {
  PRETO: 'Preto', PRETA: 'Preto',
  BRANCO: 'Branco', BRANCA: 'Branco',
  PRATA: 'Prata', PRATEADO: 'Prata', PRATEADA: 'Prata',
  CINZA: 'Cinza',
  VERMELHO: 'Vermelho', VERMELHA: 'Vermelho',
  AZUL: 'Azul',
  VERDE: 'Verde',
  AMARELO: 'Amarelo', AMARELA: 'Amarelo',
  LARANJA: 'Laranja',
  BEGE: 'Bege',
  MARROM: 'Marrom',
  VINHO: 'Vinho',
  DOURADO: 'Dourado', DOURADA: 'Dourado',
  ROSA: 'Rosa',
};

const CONFIANCA_COLORS = {
  alta:  'text-green-400 bg-green-400/10 border-green-400/20',
  media: 'text-yellow-400 bg-yellow-400/10 border-yellow-400/20',
  baixa: 'text-red-400 bg-red-400/10 border-red-400/20',
};

const schema = z.object({
  placa:    z.string().min(1, 'Placa obrigatória').max(10),
  marca:    z.string().optional(),
  modelo:   z.string().optional(),
  versao:   z.string().optional(),
  km:       z.string().optional(),
  valor:    z.string().optional(),
  descricao:z.string().optional(),
});
type FormData = z.infer<typeof schema>;

interface LocationState {
  analise: AIAnalysisResult;
  foto: File | null;
  preview: string | null;
}

export default function ConfirmPage() {
  const location = useLocation();
  const navigate  = useNavigate();
  const { createVeiculo } = useVeiculos();
  const state = location.state as LocationState | null;

  const { register, handleSubmit, setValue, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { placa: '', marca: '', modelo: '', versao: '', km: '', valor: '', descricao: '' },
  });

  // Chip states
  const [ano,           setAno]           = useState('');
  const [cor,           setCor]           = useState('');
  const [tipo,          setTipo]          = useState('');
  const [cambio,        setCambio]        = useState('');
  const [portas,        setPortas]        = useState('');
  const [combustivel,   setCombustivel]   = useState('');
  const [arCondicionado,setArCondicionado]= useState('');
  const [estados,       setEstados]       = useState<string[]>([]);
  const [saveError,     setSaveError]     = useState<string | null>(null);

  useEffect(() => {
    if (!state) { navigate('/novo'); return; }
    const { analise } = state;
    if (analise.placa)  setValue('placa',  analise.placa);
    if (analise.marca)  setValue('marca',  analise.marca);
    if (analise.modelo) setValue('modelo', analise.modelo);
    if (analise.versao) setValue('versao', analise.versao);
    if (analise.ano)    setAno(String(analise.ano));
    if (analise.cor) {
      const mapped = COR_MAP[analise.cor.toUpperCase()] || analise.cor;
      const match = CORES.find(c => c.nome.toLowerCase() === mapped.toLowerCase());
      if (match) setCor(match.nome);
    }
    if (analise.combustivel) {
      const mapped = COMBUSTIVEL_MAP[analise.combustivel.toUpperCase()];
      if (mapped) setCombustivel(mapped);
    }
    if (analise.cambio) {
      const mapped = CAMBIO_MAP[analise.cambio.toUpperCase()];
      if (mapped) setCambio(mapped);
    }
    if (analise.descricao) setValue('descricao', analise.descricao);
  }, [state, setValue, navigate]);

  const onSubmit = async (data: FormData) => {
    setSaveError(null);
    try {
      const veiculo = await createVeiculo({
        placa:          data.placa,
        marca:          data.marca       || undefined,
        modelo:         data.modelo      || undefined,
        versao:         data.versao      || undefined,
        ano:            ano ? parseInt(ano) : undefined,
        cor:            cor              || undefined,
        tipo:           tipo             || undefined,
        cambio:         cambio           || undefined,
        portas:         portas           || undefined,
        combustivel:    combustivel      || undefined,
        ar_condicionado:arCondicionado   || undefined,
        km:             data.km    ? parseInt(unmaskKm(data.km))         : undefined,
        valor:          data.valor ? parseFloat(unmaskCurrency(data.valor)) : undefined,
        estado:         estados.length   ? estados.join(', ') : undefined,
        descricao:      data.descricao   || undefined,
      });

      if (state?.foto) {
        const isVideo = state.foto.type.startsWith('video/');
        const formData = new FormData();
        formData.append('foto', state.foto);
        await api.post(`/veiculos/${veiculo.id}/fotos`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
          timeout: isVideo ? 180000 : 30000,
        });
      }

      navigate(`/veiculo/${veiculo.id}`, { replace: true });
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Erro ao salvar veículo';
      setSaveError(msg);
    }
  };

  const { analise, preview } = state || {};
  const confiancaClass = analise ? CONFIANCA_COLORS[analise.confianca] : '';

  return (
    <div className="flex flex-col min-h-dvh">
      <header className="flex items-center gap-3 px-4 py-4 safe-top">
        <button
          onClick={() => navigate('/novo')}
          className="w-9 h-9 flex items-center justify-center rounded-xl bg-surface-700 text-white/70 hover:text-white"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="font-bold text-white text-lg">Confirmar Dados</h1>
      </header>

      <main className="flex-1 px-4 pb-8 space-y-4 animate-fade-in">
        {preview && (
          <div className="rounded-2xl overflow-hidden aspect-video bg-surface-700">
            {state?.foto?.type.startsWith('video/') ? (
              <video src={preview} className="w-full h-full object-cover" controls playsInline />
            ) : (
              <img src={preview} alt="Veículo" className="w-full h-full object-cover" />
            )}
          </div>
        )}

        {analise?.fonte === 'placa' ? (
          <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl border text-sm text-brand-400 bg-brand-400/10 border-brand-400/20">
            <Search className="w-4 h-4 shrink-0" />
            <span>Dados obtidos via consulta de placa. Confirme e complete as informações.</span>
          </div>
        ) : analise && analise.confianca !== 'baixa' && (
          <div className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-sm ${confiancaClass}`}>
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>
              IA identificou os dados com confiança <strong>{analise.confianca}</strong>.
              {analise.observacoes && ` ${analise.observacoes}`}
            </span>
          </div>
        )}

        {analise?.confianca === 'baixa' && (
          <div className="flex items-start gap-2 px-3 py-2.5 bg-yellow-500/10 border border-yellow-500/20 rounded-xl text-yellow-400 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>Preencha os dados manualmente — a IA não conseguiu identificar o veículo com clareza.</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">

          {/* Identificação */}
          <div className="glass rounded-2xl p-4 space-y-4">
            <h2 className="font-semibold text-white text-sm flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-brand-400" />
              Identificação
            </h2>

            <Input
              label="Placa *"
              placeholder="ABC1234"
              error={errors.placa?.message}
              hint="Formato: ABC1234 ou ABC1D23"
              {...register('placa')}
              onChange={(e) => {
                e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
                register('placa').onChange(e);
              }}
            />

            <div className="grid grid-cols-2 gap-3">
              <Input label="Marca" placeholder="Toyota" {...register('marca')} />
              <Input label="Modelo" placeholder="Corolla" {...register('modelo')} />
            </div>

            <Input label="Versão" placeholder="XEI 2.0 Automático" {...register('versao')} />

            {/* Ano select */}
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-white/70 pl-1">Ano</label>
              <select
                value={ano}
                onChange={(e) => setAno(e.target.value)}
                className="w-full px-4 py-3 text-sm"
              >
                <option value="">Selecione o ano</option>
                {ANOS.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Especificações */}
          <div className="glass rounded-2xl p-4 space-y-4">
            <h2 className="font-semibold text-white text-sm">Especificações</h2>

            <ChipSelect
              label="Tipo de veículo"
              options={['Buggy', 'Caminhão Leve', 'Caminhonete', 'Conversível', 'Coupé', 'Hatch', 'Minivan', 'Moto', 'Perua', 'Pick-up', 'Sedã', 'SUV', 'Van/Utilitário']}
              value={tipo}
              onChange={setTipo}
            />

            <ChipSelect
              label="Câmbio"
              options={['Manual', 'Automático', 'CVT', 'Automatizado']}
              value={cambio}
              onChange={setCambio}
            />

            <ChipSelect
              label="Portas"
              options={['2 portas', '4 portas']}
              value={portas}
              onChange={setPortas}
            />

            <ChipSelect
              label="Combustível"
              options={['Gasolina', 'Flex', 'Diesel', 'Elétrico', 'Híbrido', 'GNV']}
              value={combustivel}
              onChange={setCombustivel}
            />

            <ChipSelect
              label="Ar condicionado"
              options={['Com ar', 'Sem ar']}
              value={arCondicionado}
              onChange={setArCondicionado}
            />
          </div>

          {/* Cor e KM */}
          <div className="glass rounded-2xl p-4 space-y-4">
            <h2 className="font-semibold text-white text-sm">Aparência & Quilometragem</h2>

            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium text-white/70 pl-1">Cor</span>
              <div className="flex flex-wrap gap-2">
                {CORES.map(({ nome, hex }) => (
                  <button
                    key={nome}
                    type="button"
                    onClick={() => setCor(cor === nome ? '' : nome)}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium border transition-all tap-scale ${
                      cor === nome
                        ? 'bg-brand-600/30 border-brand-500 text-brand-300'
                        : 'bg-surface-700 border-surface-500 text-white/60 hover:text-white hover:border-surface-400'
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-full border border-white/20 shrink-0"
                      style={{ backgroundColor: hex }}
                    />
                    {nome}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Quilometragem (KM)"
                inputMode="numeric"
                placeholder="45.000"
                {...register('km')}
                onChange={(e) => {
                  e.target.value = maskKm(e.target.value);
                  register('km').onChange(e);
                }}
              />
              <Input
                label="Valor de venda (R$)"
                inputMode="numeric"
                placeholder="R$ 35.000,00"
                {...register('valor')}
                onChange={(e) => {
                  e.target.value = maskCurrencyInput(e.target.value);
                  register('valor').onChange(e);
                }}
              />
            </div>
          </div>

          {/* Estado */}
          <div className="glass rounded-2xl p-4 space-y-4">
            <h2 className="font-semibold text-white text-sm">Estado do Veículo</h2>

            <MultiChipSelect
              label="Selecione o que se aplica"
              options={['Único dono', 'IPVA pago', 'Revisões em dia', 'Aceita troca', 'Financiado', 'Tem Sinistro', 'Tem Leilão']}
              value={estados}
              onChange={setEstados}
            />

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-white/70 pl-1">Observações</label>
              <textarea
                rows={3}
                placeholder="Informações adicionais..."
                className="w-full px-4 py-3 bg-surface-700 border border-surface-500 rounded-xl text-white text-sm placeholder-white/30 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 transition-all resize-none"
                {...register('descricao')}
              />
            </div>
          </div>

          {saveError && (
            <div className="flex items-center gap-2 px-3 py-2.5 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {saveError}
            </div>
          )}

          <Button type="submit" fullWidth size="lg" loading={isSubmitting}>
            <CheckCircle className="w-5 h-5" />
            Salvar Veículo
          </Button>

          <Button type="button" variant="ghost" fullWidth onClick={() => navigate('/')}>
            Cancelar
          </Button>
        </form>
      </main>
    </div>
  );
}
