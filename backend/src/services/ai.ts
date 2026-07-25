import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
const MODEL = 'google/gemini-2.0-flash-001';

export interface AIAnalysisResult {
  placa: string | null;
  marca: string | null;
  modelo: string | null;
  ano: number | null;
  cor: string | null;
  confianca: 'alta' | 'media' | 'baixa';
  observacoes: string | null;
}

export async function analyzeVehiclePhoto(
  base64Image: string,
  mimeType = 'image/jpeg'
): Promise<AIAnalysisResult> {
  const prompt = `Você é um especialista em reconhecimento de veículos e leitura de placas brasileiras.
Analise a imagem e extraia as informações do veículo.

Retorne APENAS um JSON válido com esta estrutura exata (sem markdown, sem explicações):
{
  "placa": "ABC1234 ou ABC1D23 ou null se não visível",
  "marca": "Volkswagen, Chevrolet, Toyota, Fiat, etc. ou null",
  "modelo": "Gol, Onix, Corolla, etc. (sem a marca) ou null",
  "ano": 2020,
  "cor": "cor predominante em português ou null",
  "confianca": "alta",
  "observacoes": null
}

Regras:
- placa: somente letras maiúsculas e números, sem espaços ou hífens
- marca: fabricante separado do modelo
- modelo: nome do modelo sem incluir a marca
- confianca: "alta" se identificou bem, "media" se há dúvida, "baixa" se não conseguiu
- Use null para campos não identificados
- Retorne SOMENTE o JSON puro, sem nenhum texto adicional`;

  const response = await axios.post(
    'https://openrouter.ai/api/v1/chat/completions',
    {
      model: MODEL,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image_url',
              image_url: {
                url: `data:${mimeType};base64,${base64Image}`,
              },
            },
            {
              type: 'text',
              text: prompt,
            },
          ],
        },
      ],
      max_tokens: 500,
      temperature: 0.1,
    },
    {
      headers: {
        Authorization: `Bearer ${OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://autocastro.com',
        'X-Title': 'AutoCastro - Vehicle Registration',
      },
      timeout: 30000,
    }
  );

  const content = response.data.choices?.[0]?.message?.content || '{}';
  // Limpar markdown caso o modelo retorne ```json
  const cleaned = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
  try {
    const result = JSON.parse(cleaned);
    return result;
  } catch {
    console.error('Failed to parse AI response:', content);
    return {
      placa: null,
      marca: null,
      modelo: null,
      ano: null,
      cor: null,
      confianca: 'baixa',
      observacoes: 'Não foi possível analisar a imagem automaticamente.',
    };
  }
}
