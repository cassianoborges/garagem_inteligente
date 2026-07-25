import { useEffect, useState } from 'react';
import { Users, CalendarCheck, Car, BadgeCheck, TrendingUp, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../lib/api';
import BottomNav from '../components/BottomNav';

interface DashboardData {
  leads_total: number;
  leads_hoje: number;
  veiculos_total: number;
  veiculos_vendidos: number;
  top_pesquisados: {
    veiculoid: string;
    placa: string;
    modelo: string | null;
    marca: string | null;
    buscas: number;
    foto_capa: string | null;
  }[];
}

function StatCard({
  label,
  value,
  icon: Icon,
  color,
  loading,
}: {
  label: string;
  value: number;
  icon: React.ElementType;
  color: string;
  loading: boolean;
}) {
  return (
    <div className="glass rounded-2xl p-4 flex flex-col gap-2">
      <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${color}`}>
        <Icon className="w-4 h-4" />
      </div>
      {loading ? (
        <div className="skeleton h-8 w-16 rounded-lg" />
      ) : (
        <p className="text-2xl font-bold text-white">{value.toLocaleString('pt-BR')}</p>
      )}
      <p className="text-xs text-white/40 font-medium">{label}</p>
    </div>
  );
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    api.get<DashboardData>('/dashboard')
      .then(res => setData(res.data))
      .catch(() => setError('Erro ao carregar dados'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="flex flex-col min-h-dvh pb-16">
      {/* Header */}
      <header className="sticky top-0 z-20 glass border-b border-white/5 safe-top px-4 py-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-brand-600 flex items-center justify-center">
            <TrendingUp className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-white text-sm">Dashboard</span>
        </div>
      </header>

      <main className="flex-1 px-4 py-4 space-y-5 animate-fade-in">
        {error && (
          <div className="glass rounded-2xl p-4 text-red-400 text-sm text-center">{error}</div>
        )}

        {/* Leads */}
        <section>
          <p className="text-xs font-semibold text-white/30 uppercase tracking-widest mb-3">Leads</p>
          <div className="grid grid-cols-2 gap-3">
            <StatCard
              label="Total de leads"
              value={data?.leads_total ?? 0}
              icon={Users}
              color="bg-blue-500/20 text-blue-400"
              loading={loading}
            />
            <StatCard
              label="Leads hoje"
              value={data?.leads_hoje ?? 0}
              icon={CalendarCheck}
              color="bg-green-500/20 text-green-400"
              loading={loading}
            />
          </div>
        </section>

        {/* Veículos */}
        <section>
          <p className="text-xs font-semibold text-white/30 uppercase tracking-widest mb-3">Veículos</p>
          <div className="grid grid-cols-2 gap-3">
            <StatCard
              label="Total de carros"
              value={data?.veiculos_total ?? 0}
              icon={Car}
              color="bg-brand-600/20 text-brand-400"
              loading={loading}
            />
            <StatCard
              label="Vendidos"
              value={data?.veiculos_vendidos ?? 0}
              icon={BadgeCheck}
              color="bg-yellow-500/20 text-yellow-400"
              loading={loading}
            />
          </div>
        </section>

        {/* Top 5 pesquisados */}
        <section>
          <p className="text-xs font-semibold text-white/30 uppercase tracking-widest mb-3">Top 5 mais pesquisados</p>
          <div className="glass rounded-2xl overflow-hidden">
            {loading ? (
              <div className="p-4 space-y-3">
                {[1, 2, 3].map(i => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="skeleton w-10 h-10 rounded-xl shrink-0" />
                    <div className="flex-1 space-y-1.5">
                      <div className="skeleton h-3.5 w-32 rounded" />
                      <div className="skeleton h-3 w-20 rounded" />
                    </div>
                    <div className="skeleton h-4 w-12 rounded" />
                  </div>
                ))}
              </div>
            ) : data?.top_pesquisados.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-10 text-white/30">
                <Search className="w-8 h-8" />
                <p className="text-sm">Nenhuma pesquisa registrada</p>
              </div>
            ) : (
              <div>
                {data?.top_pesquisados.map((item, idx) => (
                  <button
                    key={item.veiculoid}
                    onClick={() => navigate(`/veiculo/${item.veiculoid}`)}
                    className="w-full flex items-center gap-3 px-4 py-3 hover:bg-white/5 transition-all tap-scale border-b border-white/5 last:border-b-0"
                  >
                    {/* Rank */}
                    <span className="text-sm font-bold text-white/20 w-5 shrink-0 text-center">{idx + 1}</span>
                    {/* Foto */}
                    <div className="w-10 h-10 rounded-xl overflow-hidden bg-surface-700 shrink-0">
                      {item.foto_capa ? (
                        <img src={item.foto_capa} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Car className="w-5 h-5 text-white/20" />
                        </div>
                      )}
                    </div>
                    {/* Info */}
                    <div className="flex-1 text-left min-w-0">
                      <p className="text-sm font-medium text-white truncate">
                        {item.modelo || item.marca || 'Veículo'}
                      </p>
                      <p className="text-xs text-white/40">{item.placa}</p>
                    </div>
                    {/* Buscas */}
                    <div className="flex items-center gap-1 text-brand-400 shrink-0">
                      <Search className="w-3.5 h-3.5" />
                      <span className="text-sm font-semibold">{item.buscas}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>

      <BottomNav />
    </div>
  );
}
