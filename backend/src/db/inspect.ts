import { pool } from './pool';
import dotenv from 'dotenv';

dotenv.config();

async function inspect() {
  const client = await pool.connect();
  try {
    const tables = ['usuarios', 'veiculos', 'fotos_veiculos'];
    for (const table of tables) {
      const res = await client.query(
        `
        SELECT column_name, data_type, is_nullable, column_default
        FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = $1
        ORDER BY ordinal_position
      `,
        [table]
      );
      console.log(`\n📋 TABLE: ${table}`);
      res.rows.forEach((r) => {
        console.log(`  ${r.column_name.padEnd(20)} ${r.data_type.padEnd(20)} nullable=${r.is_nullable}`);
      });
    }
    process.exit(0);
  } finally {
    client.release();
  }
}

inspect().catch((err) => {
  console.error(err);
  process.exit(1);
});
