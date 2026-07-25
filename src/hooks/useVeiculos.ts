import { useState, useCallback } from 'react';
import api from '../lib/api';
import { Veiculo, PaginatedResponse } from '../lib/types';

export function useVeiculos() {
  const [veiculos, setVeiculos] = useState<Veiculo[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchVeiculos = useCallback(async (busca?: string, page = 1, ativo = true) => {
    setLoading(true);
    setError(null);
    try {
      const params: Record<string, string | number> = { page, limit: 20, ativo: ativo ? 'true' : 'false' };
      if (busca) params.busca = busca;
      const { data } = await api.get<PaginatedResponse<Veiculo>>('/veiculos', { params });
      setVeiculos(data.data);
      setTotal(data.total);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Erro ao carregar veículos';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  const createVeiculo = useCallback(async (dados: Partial<Veiculo>) => {
    const { data } = await api.post<Veiculo>('/veiculos', dados);
    return data;
  }, []);

  const updateVeiculo = useCallback(async (id: string, dados: Partial<Veiculo>) => {
    const { data } = await api.put<Veiculo>(`/veiculos/${id}`, dados);
    return data;
  }, []);

  const deleteVeiculo = useCallback(async (id: string) => {
    await api.delete(`/veiculos/${id}`);
    setVeiculos(prev => prev.filter(v => v.id !== id));
  }, []);

  const getVeiculo = useCallback(async (id: string): Promise<Veiculo> => {
    const { data } = await api.get<Veiculo>(`/veiculos/${id}`);
    return data;
  }, []);

  return { veiculos, total, loading, error, fetchVeiculos, createVeiculo, updateVeiculo, deleteVeiculo, getVeiculo };
}
