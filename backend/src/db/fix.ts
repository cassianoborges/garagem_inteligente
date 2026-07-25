import { pool } from './pool';
import dotenv from 'dotenv';

dotenv.config();

async function fix() {
  console.log('🔧 Fixing database schema...');
  const client = await pool.connect();
  try {
    // Verificar colunas existentes
    const cols = await client.query(`
      SELECT column_name FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'veiculos'
      ORDER BY ordinal_position
    `);
    console.log('Current veiculos columns:', cols.rows.map((r) => r.column_name).join(', '));
    // Adicionar created_by se não existir
    const hasCreatedBy = cols.rows.some((r) => r.column_name === 'created_by');
    if (!hasCreatedBy) {
      await client.query(`ALTER TABLE veiculos ADD COLUMN IF NOT EXISTS created_by UUID`);
      console.log('✅ Added column created_by to veiculos');
    } else {
      console.log('ℹ️  Column created_by already exists');
    }
    // Verificar e adicionar FK se não existir
    try {
      await client.query(`
        ALTER TABLE veiculos
        ADD CONSTRAINT IF NOT EXISTS fk_veiculos_created_by
        FOREIGN KEY (created_by) REFERENCES usuarios(id) ON DELETE CASCADE
      `);
      console.log('✅ Added FK constraint');
    } catch (e: any) {
      console.log('ℹ️  FK already exists or could not be added:', e.message);
    }
    // Remover coluna chassi
    try {
      await client.query(`ALTER TABLE veiculos DROP COLUMN IF EXISTS chassi`);
      console.log('✅ Dropped column chassi from veiculos');
    } catch (e: any) {
      console.log('ℹ️  chassi drop failed:', e.message);
    }
    // Adicionar colunas novas se não existirem
    const colNames = cols.rows.map((r) => r.column_name);
    const newCols = [
      ['marca', 'TEXT'],
      ['versao', 'TEXT'],
      ['cambio', 'TEXT'],
      ['portas', 'TEXT'],
      ['combustivel', 'TEXT'],
      ['ar_condicionado', 'TEXT'],
      ['km', 'INTEGER'],
      ['valor', 'NUMERIC(12,2)'],
      ['estado', 'TEXT'],
      ['ativo', 'BOOLEAN DEFAULT TRUE NOT NULL'],
    ];
    for (const [col, type] of newCols) {
      if (!colNames.includes(col)) {
        await client.query(`ALTER TABLE veiculos ADD COLUMN IF NOT EXISTS ${col} ${type}`);
        console.log(`✅ Added column ${col} to veiculos`);
      } else {
        console.log(`ℹ️  Column ${col} already exists`);
      }
    }
    // Verificar fotos_veiculos também
    const fotoCols = await client.query(`
      SELECT column_name FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'fotos_veiculos'
    `);
    console.log('Current fotos_veiculos columns:', fotoCols.rows.map((r) => r.column_name).join(', '));
    const fotoColNames = fotoCols.rows.map((r) => r.column_name);
    for (const col of ['thumb_url', 'thumb_path']) {
      if (!fotoColNames.includes(col)) {
        await client.query(`ALTER TABLE fotos_veiculos ADD COLUMN IF NOT EXISTS ${col} TEXT`);
        console.log(`✅ Added column ${col} to fotos_veiculos`);
      } else {
        console.log(`ℹ️  Column ${col} already exists`);
      }
    }
    console.log('\n✨ Fix completed!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Fix error:', err);
    process.exit(1);
  } finally {
    client.release();
  }
}

fix();
