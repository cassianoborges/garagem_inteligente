import { pool } from './pool';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config();

async function migrate() {
  console.log('🚀 Running database migrations...');
  const client = await pool.connect();
  try {
    // Run all DDL inside a single connection to avoid pooler session issues
    await client.query('BEGIN');
    await client.query(`
      CREATE TABLE IF NOT EXISTS usuarios (
        id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        nome        TEXT NOT NULL,
        email       TEXT NOT NULL UNIQUE,
        senha_hash  TEXT NOT NULL,
        created_at  TIMESTAMPTZ DEFAULT NOW(),
        updated_at  TIMESTAMPTZ DEFAULT NOW()
      )
    `);
    console.log('✅ Table: usuarios');
    await client.query(`
      CREATE TABLE IF NOT EXISTS veiculos (
        id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        placa       TEXT NOT NULL,
        ano         INTEGER,
        modelo      TEXT,
        cor         TEXT,
        descricao   TEXT,
        created_by  UUID REFERENCES usuarios(id) ON DELETE CASCADE,
        created_at  TIMESTAMPTZ DEFAULT NOW(),
        updated_at  TIMESTAMPTZ DEFAULT NOW()
      )
    `);
    console.log('✅ Table: veiculos');
    await client.query(`
      CREATE TABLE IF NOT EXISTS fotos_veiculos (
        id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        veiculo_id    UUID REFERENCES veiculos(id) ON DELETE CASCADE,
        url           TEXT NOT NULL,
        storage_path  TEXT NOT NULL,
        ordem         INTEGER DEFAULT 0,
        created_at    TIMESTAMPTZ DEFAULT NOW()
      )
    `);
    console.log('✅ Table: fotos_veiculos');
    await client.query('COMMIT');
    console.log('✅ Tables committed and committed to Supabase');
    // Seed: usuário admin
    const adminEmail = process.env.SEED_USUARIO_EMAIL || 'admin@autocastro.com';
    const adminNome = process.env.SEED_USUARIO_NOME || 'Admin';
    const adminSenha = process.env.SEED_USUARIO_SENHA || 'autocastro123';
    const existing = await client.query('SELECT id FROM usuarios WHERE email = $1', [adminEmail]);
    if (existing.rowCount === 0) {
      const hash = await bcrypt.hash(adminSenha, 12);
      await client.query('INSERT INTO usuarios (nome, email, senha_hash) VALUES ($1, $2, $3)', [adminNome, adminEmail, hash]);
      console.log(`✅ Seed: admin user created (${adminEmail})`);
    } else {
      console.log(`ℹ️  Seed: admin user already exists`);
    }
    console.log('\n✨ Migration completed successfully!\n');
    process.exit(0);
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('❌ Migration error:', err);
    process.exit(1);
  } finally {
    client.release();
  }
}

migrate();
