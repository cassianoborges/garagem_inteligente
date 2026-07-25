import fs from 'fs';
import path from 'path';
import sharp from 'sharp';
import dotenv from 'dotenv';
import { pool } from './pool';

dotenv.config();

const VIDEO_EXT_RE = /\.(mp4|mov|webm|avi|mkv|m4v|3gp|wmv|flv|ogv)$/i;
const CONCURRENCY = 5;

async function makeThumbnailBuffer(buffer: Buffer): Promise<Buffer> {
  return sharp(buffer)
    .resize({ width: 800, height: 800, fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 75 })
    .toBuffer();
}

interface FotoRow {
  id: string;
  veiculo_id: string;
  url: string;
  storage_path: string;
}

async function processOne(row: FotoRow) {
  const { id, veiculo_id, url, storage_path } = row;
  if (VIDEO_EXT_RE.test(url)) {
    return { id, skipped: true };
  }
  try {
    const buffer = fs.readFileSync(storage_path);
    const thumbBuffer = await makeThumbnailBuffer(buffer);
    const thumbFilename = `${id}_thumb.jpg`;
    const thumbPath = path.join(path.dirname(storage_path), thumbFilename);
    fs.writeFileSync(thumbPath, thumbBuffer);
    const thumbUrl = url.replace(/\/[^/]+$/, `/${thumbFilename}`);
    await pool.query('UPDATE fotos_veiculos SET thumb_url = $1, thumb_path = $2 WHERE id = $3', [thumbUrl, thumbPath, id]);
    return { id, ok: true };
  } catch (err: any) {
    console.error(`[backfill] Falha na foto ${id} (veiculo ${veiculo_id}):`, err.message);
    return { id, error: err.message };
  }
}

async function run() {
  const { rows } = await pool.query<FotoRow>(
    `SELECT id, veiculo_id, url, storage_path FROM fotos_veiculos WHERE thumb_url IS NULL ORDER BY created_at`
  );
  console.log(`Encontradas ${rows.length} fotos sem thumbnail.`);
  let done = 0,
    ok = 0,
    skipped = 0,
    failed = 0;
  for (let i = 0; i < rows.length; i += CONCURRENCY) {
    const batch = rows.slice(i, i + CONCURRENCY);
    const results = await Promise.all(batch.map(processOne));
    for (const r of results) {
      done++;
      if ('skipped' in r && r.skipped) skipped++;
      else if ('ok' in r && r.ok) ok++;
      else failed++;
    }
    console.log(`Progresso: ${done}/${rows.length}`);
  }
  console.log(`\n✨ Backfill completo. ok=${ok} skipped=${skipped} failed=${failed}`);
  process.exit(failed > 0 ? 1 : 0);
}

run().catch((err) => {
  console.error('❌ Backfill error:', err);
  process.exit(1);
});
