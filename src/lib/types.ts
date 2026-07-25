export interface Usuario {
  id: string;
  nome: string;
  email: string;
}

export interface Veiculo {
  id: string;
  placa: string;
  marca: string | null;
  modelo: string | null;
  versao: string | null;
  ano: number | null;
  cor: string | null;
  tipo: string | null;
  cambio: string | null;
  portas: string | null;
  combustivel: string | null;
  ar_condicionado: string | null;
  km: number | null;
  valor: number | null;
  estado: string | null;
  ativo: boolean;
  vendido: boolean;
  disponivel_arena: boolean;
  valor_venda: number | null;
  data_venda: string | null;
  descricao: string | null;
  created_by: string;
  criado_em: string;
  atualizado_em: string;
  foto_capa?: string | null;
  fotos?: FotoVeiculo[];
  total_buscas?: number;
}

export interface FotoVeiculo {
  id: string;
  veiculo_id: string;
  url: string;
  storage_path: string;
  ordem: number;
  created_at: string;
  thumb_url?: string | null;
}

export interface AIAnalysisResult {
  placa: string | null;
  marca: string | null;
  modelo: string | null;
  ano: number | null;
  cor: string | null;
  confianca: 'alta' | 'media' | 'baixa';
  observacoes: string | null;
  // Campos extras preenchidos via consulta de placa
  versao?: string | null;
  combustivel?: string | null;
  cambio?: string | null;
  descricao?: string | null;
  fonte?: 'ia' | 'placa';
}

export interface AuthState {
  user: Usuario | null;
  token: string | null;
  isAuthenticated: boolean;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}

export interface Lead {
  numero: string;
  nome_display: string;
  departamento: string | null;
  taskstatus: string | null;
  pause_ai: boolean;
  follow_up: number;
  follow_up_ativo: boolean;
  ultima_msg_enviada: string | null;
  buscar_cliente: string | null;
  resumo: string | null;
  veiculo_interese: string | null;
  carro_id: string | null;
  crm_id: string | null;
  foto_capa_veiculo: string | null;
  created_at: string;
  updated_at: string;
}

export interface StatusCRM {
  codigo: string;
  label: string;
  cor: 'azul' | 'roxo' | 'laranja' | 'verde' | 'vermelho' | 'amarelo' | 'cinza';
  fase: string | null;
  ordem: number;
}
