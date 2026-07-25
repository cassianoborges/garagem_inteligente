import { pool } from './pool';
import { generateVehicleEmbedding } from '../services/embeddings';
import dotenv from 'dotenv';

dotenv.config();

const BATCH_SIZE = 5;
const DELAY_MS = 500; // aguardar entre lotes para respeitar rate limit

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function backfill() {
  console.log('🚀 Iniciando backfill de embeddings...');
  const client = await pool.connect();
  try {
    const result = await client.query(`SELECT * FROM veiculos WHERE embedding IS NULL ORDER BY criado_em DESC`);
    const veiculos = result.rows;
    console.log(`📋 ${veiculos.length} veículo(s) sem embedding encontrado(s)`);

    if (veiculos.length === 0) {
      console.log('✅ Nenhum veículo para processar.');
      process.exit(0);
    }

    let processados = 0;
    let erros = 0;

    for (let i = 0; i < veiculos.length; i += BATCH_SIZE) {
      const lote = veiculos.slice(i, i + BATCH_SIZE);
      await Promise.all(
        lote.map(async (veiculo) => {
          try {
            const embedding = await generateVehicleEmbedding(veiculo);
            await client.query(`UPDATE veiculos SET embedding = $1 WHERE id = $2`, [JSON.stringify(embedding), veiculo.id]);
            processados++;
            console.log(`  ✅ [${processados}/${veiculos.length}] ${veiculo.marca || ''} ${veiculo.modelo || ''} ${veiculo.placa}`);
          } catch (err: any) {
            erros++;
            console.warn(`  ⚠️  Falha no veículo ${veiculo.id} (${veiculo.placa}):`, err.message);
          }
        })
      );

      if (i + BATCH_SIZE < veiculos.length) {
        await sleep(DELAY_MS);
      }
    }

    console.log(`\n✨ Backfill concluído! ${processados} processados, ${erros} erros.\n`);
    process.exit(0);
  } catch (err) {
    console.error('❌ Erro no backfill:', err);
    process.exit(1);
  } finally {
    client.release();
  }
}

backfill();
