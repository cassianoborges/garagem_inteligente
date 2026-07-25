import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Sparkles, Loader2, AlertCircle, ClipboardList, Search } from 'lucide-react';
import api from '../lib/api';
import { AIAnalysisResult } from '../lib/types';
import PhotoCapture from '../components/PhotoCapture';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';

interface PlacaVehicle {
  marca: string | null; modelo: string | null; tipo: string | null;
  versao: string | null; combustivel: string | null; cambio: string | null;
  cor: string | null; ano: number | null; descricao: string | null;
}

export default function NewVehiclePage() {
  const navigate = useNavigate();
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [placa, setPlaca] = useState('');
  const [lookingUp, setLookingUp] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);

  const handlePhotoSelected = useCallback((file: File, previewUrl: string) => {
    setPhotoFile(file);
    setPreview(previewUrl);
    setError(null);
  }, []);

  const handleAnalyze = useCallback(async () => {
    if (!photoFile) return;
    setAnalyzing(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('foto', photoFile);

      const { data } = await api.post<AIAnalysisResult>('/ai/analyze', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 40000,
      });

      // Navigate to confirm page with AI results + photo
      navigate('/confirmar', {
        state: {
          analise: data,
          foto: photoFile,
          preview,
        },
      });
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Erro na análise da imagem';
      setError(msg);
    } finally {
      setAnalyzing(false);
    }
  }, [photoFile, preview, navigate]);

  const handleSkip = useCallback(() => {
    navigate('/confirmar', {
      state: {
        analise: { placa: null, modelo: null, ano: null, cor: null, confianca: 'baixa', observacoes: null },
        foto: photoFile,
        preview,
      },
    });
  }, [photoFile, preview, navigate]);

  const handleLookupPlate = useCallback(async () => {
    if (!placa.trim()) return;
    setLookingUp(true);
    setLookupError(null);
    try {
      const { data } = await api.get<{ vehiclesFound: PlacaVehicle[] }>(`/placa/${placa}`);
      const vehicle = data.vehiclesFound?.[0];
      if (!vehicle) throw new Error('not_found');

      const analise: AIAnalysisResult = {
        placa,
        marca:       vehicle.marca,
        modelo:      vehicle.modelo,
        versao:      vehicle.versao,
        ano:         vehicle.ano,
        cor:         vehicle.cor,
        combustivel: vehicle.combustivel,
        cambio:      vehicle.cambio,
        descricao:   vehicle.descricao,
        confianca:   'alta',
        fonte:       'placa',
        observacoes: null,
      };

      navigate('/confirmar', { state: { analise, foto: null, preview: null } });
    } catch {
      setLookupError('Placa não encontrada. Verifique a placa ou cadastre manualmente.');
    } finally {
      setLookingUp(false);
    }
  }, [placa, navigate]);

  const handleManual = useCallback(() => {
    navigate('/confirmar', {
      state: {
        analise: { placa: null, modelo: null, ano: null, cor: null, confianca: 'baixa', observacoes: null },
        foto: null,
        preview: null,
      },
    });
  }, [navigate]);

  return (
    <div className="flex flex-col min-h-dvh">
      {/* Header */}
      <header className="flex items-center gap-3 px-4 py-4 safe-top">
        <button
          onClick={() => navigate(-1)}
          className="w-9 h-9 flex items-center justify-center rounded-xl bg-surface-700 text-white/70 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="font-bold text-white text-lg">Novo Veículo</h1>
      </header>

      <main className="flex-1 px-4 pb-8 space-y-5 animate-fade-in">
        {/* Instructions */}
        <div className="glass rounded-2xl p-4 space-y-1">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-brand-400" />
            <p className="text-sm font-semibold text-white">Reconhecimento por IA</p>
          </div>
          <p className="text-xs text-white/50 leading-relaxed">
            Tire uma foto com a placa visível. A IA vai ler a placa e identificar o veículo automaticamente.
          </p>
        </div>

        {/* Photo capture */}
        <PhotoCapture
          onPhotoSelected={handlePhotoSelected}
          preview={preview}
          onClear={() => { setPhotoFile(null); setPreview(null); setError(null); }}
        />

        {/* Error */}
        {error && (
          <div className="flex items-center gap-2 px-3 py-2.5 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        {/* AI Analysis loading */}
        {analyzing && (
          <div className="glass rounded-2xl p-6 flex flex-col items-center gap-3 animate-fade-in">
            <Loader2 className="w-8 h-8 text-brand-400 animate-spin-slow" />
            <p className="text-sm font-medium text-white">Analisando imagem...</p>
            <p className="text-xs text-white/40">Identificando placa e veículo via IA</p>
          </div>
        )}

        {/* Actions */}
        {photoFile && !analyzing && (
          <div className="space-y-3 animate-slide-up">
            {photoFile.type.startsWith('video/') ? (
              <div className="flex items-center gap-2 px-3 py-2.5 bg-blue-500/10 border border-blue-500/20 rounded-xl text-blue-400 text-sm">
                <AlertCircle className="w-4 h-4 shrink-0" />
                Vídeos não podem ser analisados pela IA. Preencha os dados manualmente.
              </div>
            ) : (
              <Button
                fullWidth
                size="lg"
                onClick={handleAnalyze}
              >
                <Sparkles className="w-5 h-5" />
                Analisar com IA
              </Button>
            )}
            <Button
              fullWidth
              size="md"
              variant={photoFile.type.startsWith('video/') ? 'primary' : 'ghost'}
              onClick={handleSkip}
            >
              Preencher manualmente
            </Button>
          </div>
        )}

        {!photoFile && (
          <p className="text-center text-white/30 text-xs">
            Selecione uma foto para continuar
          </p>
        )}

        {/* Divider */}
        <div className="flex items-center gap-3">
          <div className="flex-1 h-px bg-white/10" />
          <span className="text-white/25 text-xs">ou</span>
          <div className="flex-1 h-px bg-white/10" />
        </div>

        {/* Plate lookup */}
        <div className="glass rounded-2xl p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Search className="w-4 h-4 text-brand-400" />
            <p className="text-sm font-semibold text-white">Buscar por placa</p>
          </div>
          <Input
            placeholder="ABC1234 ou ABC1D23"
            value={placa}
            onChange={(e) => {
              setLookupError(null);
              setPlaca(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''));
            }}
          />
          {lookupError && (
            <div className="flex items-center gap-2 px-3 py-2 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {lookupError}
            </div>
          )}
          <Button
            fullWidth
            size="md"
            onClick={handleLookupPlate}
            loading={lookingUp}
            disabled={!placa.trim()}
          >
            <Search className="w-4 h-4" />
            Buscar dados do veículo
          </Button>
        </div>

        {/* Manual registration — always visible */}
        <Button
          fullWidth
          size="md"
          variant="secondary"
          onClick={handleManual}
        >
          <ClipboardList className="w-4 h-4" />
          Cadastrar manualmente (sem foto)
        </Button>
      </main>
    </div>
  );
}
