import { useState, useCallback } from 'react';
import api from '../lib/api';
import { Lead, StatusCRM, PaginatedResponse } from '../lib/types';

export function useLeads() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchLeads = useCallback(async (
    page = 1,
    limit = 20,
    filtro: 'hoje' | 'ontem' | 'semana' | 'todos' = 'hoje'
  ) => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get<PaginatedResponse<Lead>>('/leads', { params: { page, limit, filtro } });
      if (page === 1) {
        setLeads(data.data);
      } else {
        setLeads(prev => [...prev, ...data.data]);
      }
      setTotal(data.total);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Erro ao carregar leads';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  const updateLead = useCallback(async (
    numero: string,
    patch: Partial<Pick<Lead, 'pause_ai' | 'taskstatus'>>
  ): Promise<Lead> => {
    const { data } = await api.patch<Lead>(`/leads/${numero}`, patch);
    setLeads(prev => prev.map(l => l.numero === numero ? data : l));
    return data;
  }, []);

  const fetchStatusConfig = useCallback(async (): Promise<StatusCRM[]> => {
    const { data } = await api.get<StatusCRM[]>('/leads/status');
    return data;
  }, []);

  return { leads, total, loading, error, fetchLeads, updateLead, fetchStatusConfig };
}
