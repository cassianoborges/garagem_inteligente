import fs from 'fs';
import path from 'path';
import sharp from 'sharp';
import dotenv from 'dotenv';

dotenv.config();

const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(__dirname, '../fotos');
const BASE_URL = process.env.BASE_URL || 'https://autocastroback.cvconsultoria.com.br';

export function ensureBucketExists() {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  console.log(`✅ Storage local pronto: ${UPLOAD_DIR}`);
}

async function makeThumbnailBuffer(buffer: Buffer): Promise<Buffer> {
  return sharp(buffer)
    .resize({ width: 800, height: 800, fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 75 })
    .toBuffer();
}

export async function uploadPhoto(
  buffer: Buffer,
  originalname: string,
  mimetype: string,
  veiculoId: string,
  fotoId: string
) {
  const ext = path.extname(originalname).toLowerCase() || '.bin';
  const vehicleDir = path.join(UPLOAD_DIR, veiculoId);
  fs.mkdirSync(vehicleDir, { recursive: true });
  const filename = `${fotoId}${ext}`;
  const storagePath = path.join(vehicleDir, filename);
  fs.writeFileSync(storagePath, buffer);
  const url = `${BASE_URL}/api/foto/${veiculoId}/${filename}`;

  let thumbUrl: string | null = null;
  let thumbPath: string | null = null;
  if (mimetype.startsWith('image/')) {
    try {
      const thumbBuffer = await makeThumbnailBuffer(buffer);
      const thumbFilename = `${fotoId}_thumb.jpg`;
      thumbPath = path.join(vehicleDir, thumbFilename);
      fs.writeFileSync(thumbPath, thumbBuffer);
      thumbUrl = `${BASE_URL}/api/foto/${veiculoId}/${thumbFilename}`;
    } catch (err: any) {
      console.error(`[thumbnail] Falha ao gerar thumbnail para foto ${fotoId}:`, err.message);
      thumbUrl = null;
      thumbPath = null;
    }
  }

  return { url, storagePath, thumbUrl, thumbPath };
}

export async function deletePhoto(storagePath: string, thumbPath?: string | null) {
  try {
    fs.unlinkSync(storagePath);
  } catch (e) {
    // ignora se o arquivo não existe
  }
  if (thumbPath) {
    try {
      fs.unlinkSync(thumbPath);
    } catch (e) {
      // ignora se o arquivo não existe
    }
  }
}
