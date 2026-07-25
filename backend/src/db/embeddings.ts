import { pool } from './pool';
import dotenv from 'dotenv';

dotenv.config();

async function setupEmbeddings() {
  console.log('🚀 Configurando pgvector e coluna de embeddings...');
  const client = await pool.connect();
  try {
    // 1. Habilitar extensão pgvector
    await client.query(`CREATE EXTENSION IF NOT EXISTS vector`);
    console.log('✅ Extensão pgvector habilitada');

    // 2. Adicionar coluna embedding se não existir
    await client.query(`
            ALTER TABLE veiculos
            ADD COLUMN IF NOT EXISTS embedding vector(1536)
        `);
    console.log('✅ Coluna embedding vector(1536) adicionada à tabela veiculos');

    // 3. Criar índice HNSW para busca eficiente por similaridade coseno
    await client.query(`
            CREATE INDEX IF NOT EXISTS veiculos_embedding_idx
            ON veiculos
            USING hnsw (embedding vector_cosine_ops)
        `);
    console.log('✅ Índice HNSW criado em veiculos.embedding');

    console.log('\n✨ Setup de embeddings concluído!\n');
    process.exit(0);
  } catch (err) {
    console.error('❌ Erro no setup de embeddings:', err);
    process.exit(1);
  } finally {
    client.release();
  }
}

setupEmbeddings();
