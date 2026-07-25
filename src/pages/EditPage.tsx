import { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, Camera, ImageIcon } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useVeiculos } from '../hooks/useVeiculos';
import { FotoVeiculo } from '../lib/types';
import { maskKm, unmaskKm, maskCurrencyInput, formatCurrencyValue, unmaskCurrency } from '../lib/masks';
import api from '../lib/api';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import ChipSelect, { MultiChipSelect } from '../components/ui/ChipSelect';
import PhotoGallery from '../components/PhotoGallery';

const ANOS = Array.from({ length: 2028 - 1980 + 1 }, (_, i) => String(2028 - i));

const CORES = [
  { nome: 'Branco',   hex: '#F0F0F0' },
  { nome: 'Prata',    hex: '#B0B0B0' },
  { nome: 'Preto',    hex: '#2A2A2A' },
  { nome: 'Cinza',    hex: '#6B7280' },
  { nome: 'Vermelho', hex: '#DC2626' },
  { nome: 'Azul',     hex: '#2563EB' },
  { nome: 'Verde',    hex: '#16A34A' },
  { nome: 'Amarelo',  hex: '#EAB308' },
  { nome: 'Laranja',  hex: '#EA580C' },
  { nome: 'Bege',     hex: '#D4B896' },
  { nome: 'Marrom',   hex: '#92400E' },
  { nome: 'Vinho',    hex: '#7F1D1D' },
  { nome: 'Dourado',  hex: '#B45309' },
  { nome: 'Rosa',     hex: '#EC4899' },
];

const schema = z.object({
  placa:     z.string().min(1, 'Placa obrigatória'),
  marca:     z.string().optional(),
  modelo:    z.string().optional(),
  versao:    z.string().optional(),
  km:        z.string().optional(),
  valor:     z.string().optional(),
  descricao: z.string().optional(),
});
type FormData = z.infer<typeof schema>;

export default function EditPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { getVeiculo, updateVeiculo } = useVeiculos();

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const [ano,           setAno]           = useState('');
  const [cor,           setCor]           = useState('');
  const [tipo,          setTipo]          = useState('');
  const [cambio,        setCambio]        = useState('');
  const [portas,        setPortas]        = useState('');
  const [combustivel,   setCombustivel]   = useState('');
  const [arCondicionado,setArCondicionado]= useState('');
  const [estados,       setEstados]       = useState<string[]>([]);
  const [fotos,         setFotos]         = useState<FotoVeiculo[]>([]);

  const cameraRef  = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!id) return;
    getVeiculo(id).then((v) => {
      reset({
        placa:     v.placa,
        marca:     v.marca    || '',
        modelo:    v.modelo   || '',
        versao:    v.versao   || '',
        km:        v.km    ? maskKm(String(v.km))           : '',
        valor:     v.valor ? formatCurrencyValue(v.valor)    : '',
        descricao: v.descricao|| '',
      });
      if (v.ano)            setAno(String(v.ano));
      if (v.cor)            setCor(v.cor);
      if (v.tipo)           setTipo(v.tipo);
      if (v.cambio)         setCambio(v.cambio);
      if (v.portas)         setPortas(v.portas);
      if (v.combustivel)    setCombustivel(v.combustivel);
      if (v.ar_condicionado)setArCondicionado(v.ar_condicionado);
      if (v.estado)         setEstados(v.estado.split(', ').filter(Boolean));
      setFotos(v.fotos || []);
    }).catch(() => navigate('/'));
  }, [id, getVeiculo, reset, navigate]);

  const handlePhotoFile = useCallback(async (file: File) => {
    if (!id) return;
    const formData = new FormData();
    formData.append('foto', file);
    try {
      const { data } = await api.post<FotoVeiculo>(`/veiculos/${id}/fotos`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setFotos(prev => [...prev, data]);
    } catch {
      alert('Erro ao enviar foto');
    }
  }, [id]);

  const handleFileInput = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    for (const file of files) {
      await handlePhotoFile(file);
    }
  }, [handlePhotoFile]);

  const handleDeletePhoto = useCallback(async (fotoId: string) => {
    try {
      await api.delete(`/veiculos/foto/${fotoId}`);
      setFotos(prev => prev.filter(f => f.id !== fotoId));
    } catch {
      alert('Erro ao excluir foto');
    }
  }, []);

  const onSubmit = async (data: FormData) => {
    if (!id) return;
    try {
      await updateVeiculo(id, {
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
      navigate(`/veiculo/${id}`, { replace: true });
    } catch (err) {
      console.error('Erro ao atualizar:', err);
    }
  };

  return (
    <div className="flex flex-col min-h-dvh">
      <header className="flex items-center gap-3 px-4 py-4 safe-top">
        <button
          onClick={() => navigate(-1)}
          className="w-9 h-9 flex items-center justify-center rounded-xl bg-surface-700 text-white/70 hover:text-white"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="font-bold text-white text-lg">Editar Veículo</h1>
      </header>

      <main className="flex-1 px-4 pb-8 animate-fade-in">
        {/* Photos */}
        <div className="space-y-3 mb-4">
          <PhotoGallery
            fotos={fotos}
            editable
            onDeletePhoto={handleDeletePhoto}
          />
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => cameraRef.current?.click()}
              className="flex items-center justify-center gap-2 py-3 rounded-xl bg-brand-600/20 border border-brand-500/40 text-brand-300 text-sm font-medium hover:bg-brand-600/30 transition-all tap-scale"
            >
              <Camera className="w-4 h-4" />
              Câmera
            </button>
            <button
              type="button"
              onClick={() => galleryRef.current?.click()}
              className="flex items-center justify-center gap-2 py-3 rounded-xl bg-surface-700 border border-surface-500 text-white/70 text-sm font-medium hover:text-white hover:border-surface-400 transition-all tap-scale"
            >
              <ImageIcon className="w-4 h-4" />
              Galeria
            </button>
          </div>
          <input ref={cameraRef}  type="file" accept="image/*" capture="environment" className="hidden" onChange={handleFileInput} />
          <input ref={galleryRef} type="file" accept="image/*" multiple className="hidden" onChange={handleFileInput} />
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">

          {/* Identificação */}
          <div className="glass rounded-2xl p-4 space-y-4">
            <h2 className="font-semibold text-white text-sm">Identificação</h2>

            <Input
              label="Placa *"
              placeholder="ABC1234"
              error={errors.placa?.message}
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

          <Button type="submit" fullWidth size="lg" loading={isSubmitting}>
            <Save className="w-5 h-5" />
            Salvar alterações
          </Button>

          <Button type="button" variant="ghost" fullWidth onClick={() => navigate(-1)}>
            Cancelar
          </Button>
        </form>
      </main>
    </div>
  );
}
