import { Car, Calendar, Palette, Search, Globe } from 'lucide-react';
import { Veiculo } from '../lib/types';
import { useNavigate } from 'react-router-dom';

interface VehicleCardProps {
  veiculo: Veiculo;
  basePath?: string;
  hidePlaca?: boolean;
}

export default function VehicleCard({ veiculo, basePath = '/veiculo', hidePlaca = false }: VehicleCardProps) {
  const navigate = useNavigate();

  return (
    <div
      className="glass rounded-2xl overflow-hidden tap-scale cursor-pointer animate-fade-in"
      onClick={() => navigate(`${basePath}/${veiculo.id}`)}
    >
      {/* Photo */}
      <div className="relative h-44 bg-surface-700 overflow-hidden">
        {veiculo.foto_capa ? (
          <img
            src={veiculo.foto_capa}
            alt={`Veículo ${veiculo.placa}`}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-white/20">
            <Car className="w-12 h-12" />
            <span className="text-xs">Sem foto</span>
          </div>
        )}
        {/* Arena badge */}
        {veiculo.disponivel_arena && (
          <div className="absolute top-2 left-2">
            <span className="flex items-center justify-center w-6 h-6 rounded-full bg-brand-600/90 text-white border border-white/10 backdrop-blur-sm" title="Publicado na Arena">
              <Globe className="w-3.5 h-3.5" />
            </span>
          </div>
        )}
        {/* Inactive overlay */}
        {veiculo.ativo === false && (
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
            <span className="bg-red-600/90 text-white text-xs font-bold px-3 py-1 rounded-full tracking-wide">
              Inativo
            </span>
          </div>
        )}
        {/* Plate badge */}
        {!hidePlaca && (
          <div className="absolute bottom-2 right-2">
            <span className="bg-black/70 backdrop-blur-sm text-white text-xs font-bold px-2.5 py-1 rounded-lg tracking-widest border border-white/10">
              {veiculo.placa}
            </span>
          </div>
        )}
      </div>

      {/* Info */}
      <div className="p-3 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold text-white truncate">
            {veiculo.modelo || 'Modelo não informado'}
            {veiculo.versao && <span className="font-normal text-white/60"> {veiculo.versao}</span>}
          </h3>
          {veiculo.valor != null && (
            <span className="text-brand-400 font-bold text-sm shrink-0">
              {Number(veiculo.valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 0 })}
            </span>
          )}
        </div>

        <div className="flex items-center gap-3 text-white/50 text-xs">
          {veiculo.ano && (
            <span className="flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              {veiculo.ano}
            </span>
          )}
          {veiculo.cor && (
            <span className="flex items-center gap-1">
              <Palette className="w-3 h-3" />
              {veiculo.cor}
            </span>
          )}
          {veiculo.total_buscas != null && veiculo.total_buscas > 0 && (
            <span className="flex items-center gap-1 ml-auto">
              <Search className="w-3 h-3" />
              {veiculo.total_buscas} {veiculo.total_buscas === 1 ? 'busca' : 'buscas'}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
