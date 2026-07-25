import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
const EMBEDDING_MODEL = 'openai/text-embedding-3-small';

export interface VeiculoEmbeddingInput {
  marca?: string | null;
  modelo?: string | null;
  versao?: string | null;
  ano?: number | string | null;
  cor?: string | null;
  combustivel?: string | null;
  cambio?: string | null;
  portas?: string | number | null;
  estado?: string | null;
  placa?: string | null;
  km?: number | string | null;
  descricao?: string | null;
  [key: string]: any;
}

/**
 * Concatena todos os campos textuais de um veículo em uma string
 * para geração de embedding semântico.
 */
export function buildVehicleText(veiculo: VeiculoEmbeddingInput): string {
  const parts: string[] = [];
  if (veiculo.marca) parts.push(veiculo.marca);
  if (veiculo.modelo) parts.push(veiculo.modelo);
  if (veiculo.versao) parts.push(veiculo.versao);
  if (veiculo.ano) parts.push(String(veiculo.ano));
  if (veiculo.cor) parts.push(veiculo.cor);
  if (veiculo.combustivel) parts.push(veiculo.combustivel);
  if (veiculo.cambio) parts.push(veiculo.cambio);
  if (veiculo.portas) parts.push(`${veiculo.portas} portas`);
  if (veiculo.estado) parts.push(veiculo.estado);
  if (veiculo.placa) parts.push(`placa ${veiculo.placa}`);
  if (veiculo.km) parts.push(`${veiculo.km} km`);
  if (veiculo.descricao) parts.push(veiculo.descricao);
  return parts.join(' ').toLowerCase();
}

/**
 * Gera um vetor de embedding via OpenRouter (openai/text-embedding-3-small).
 * Retorna um array de 1536 números.
 */
export async function generateEmbedding(text: string): Promise<number[]> {
  if (!OPENROUTER_API_KEY) {
    throw new Error('OPENROUTER_API_KEY não configurada');
  }
  const response = await axios.post(
    'https://openrouter.ai/api/v1/embeddings',
    {
      model: EMBEDDING_MODEL,
      input: text,
    },
    {
      headers: {
        Authorization: `Bearer ${OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://autocastro.com',
        'X-Title': 'AutoCastro - Vehicle Registration',
      },
      timeout: 15000,
    }
  );
  const embedding = response.data?.data?.[0]?.embedding;
  if (!Array.isArray(embedding)) {
    throw new Error('Resposta de embedding inválida da API');
  }
  return embedding;
}

/**
 * Atalho: gera embedding a partir dos dados de um veículo.
 */
export async function generateVehicleEmbedding(veiculo: VeiculoEmbeddingInput): Promise<number[]> {
  const text = buildVehicleText(veiculo);
  if (!text.trim()) {
    throw new Error('Veículo sem campos para gerar embedding');
  }
  return generateEmbedding(text);
}
