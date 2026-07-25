import { Router } from 'express';
import multer from 'multer';
import { v4 as uuidv4 } from 'uuid';
import { query } from '../db/pool';
import { authMiddleware } from '../middleware/auth';
import { uploadPhoto, deletePhoto } from '../services/storage';

const router = Router();
router.use(authMiddleware);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 500 * 1024 * 1024 }, // 500 MB
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('image/') || file.mimetype.startsWith('video/')) {
      return cb(null, true);
    }
    cb(new Error('Apenas imagens e vídeos são permitidos'));
  },
});

// POST /api/veiculos/:id/fotos
router.post('/:id/fotos', upload.single('foto'), async (req, res) => {
  const { id } = req.params;
  const userId = req.user.userId;
  // Verificar que o veículo pertence ao usuário
  const veiculo = await query('SELECT id FROM veiculos WHERE id = $1 AND created_by = $2', [id, userId]);
  if (veiculo.rowCount === 0) {
    return res.status(404).json({ error: 'Veículo não encontrado' });
  }
  if (!req.file) {
    return res.status(400).json({ error: 'Nenhum arquivo enviado' });
  }
  const fotoId = uuidv4();
  const { url, storagePath, thumbUrl, thumbPath } = await uploadPhoto(
    req.file.buffer,
    req.file.originalname,
    req.file.mimetype,
    id,
    fotoId
  );
  // Calcular próxima ordem
  const ordemResult = await query(
    'SELECT COALESCE(MAX(ordem), -1) + 1 as proxima FROM fotos_veiculos WHERE veiculo_id = $1',
    [id]
  );
  const ordem = ordemResult.rows[0].proxima;
  const result = await query(
    `INSERT INTO fotos_veiculos (id, veiculo_id, url, storage_path, ordem, thumb_url, thumb_path)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [fotoId, id, url, storagePath, ordem, thumbUrl, thumbPath]
  );
  return res.status(201).json(result.rows[0]);
});

// DELETE /api/veiculos/foto/:fotoId
router.delete('/foto/:fotoId', async (req, res) => {
  const { fotoId } = req.params;
  const userId = req.user.userId;
  // Verificar propriedade via JOIN
  const fotoResult = await query(
    `SELECT f.* FROM fotos_veiculos f
     JOIN veiculos v ON v.id = f.veiculo_id
     WHERE f.id = $1 AND v.created_by = $2`,
    [fotoId, userId]
  );
  if (fotoResult.rowCount === 0) {
    return res.status(404).json({ error: 'Foto não encontrada' });
  }
  const foto = fotoResult.rows[0];
  try {
    await deletePhoto(foto.storage_path, foto.thumb_path);
  } catch (err) {
    console.error('Storage delete error:', err);
  }
  await query('DELETE FROM fotos_veiculos WHERE id = $1', [fotoId]);
  return res.json({ success: true });
});

// PUT /api/veiculos/:id/fotos/ordem
router.put('/:id/fotos/ordem', async (req, res) => {
  const { id } = req.params;
  const userId = req.user.userId;
  const { ids } = req.body;
  if (!Array.isArray(ids) || ids.length === 0) {
    return res.status(400).json({ error: 'ids deve ser uma lista não vazia' });
  }
  const veiculo = await query('SELECT id FROM veiculos WHERE id = $1 AND created_by = $2', [id, userId]);
  if (veiculo.rowCount === 0) {
    return res.status(404).json({ error: 'Veículo não encontrado' });
  }
  const existentes = await query('SELECT id FROM fotos_veiculos WHERE veiculo_id = $1', [id]);
  const existentesIds = new Set(existentes.rows.map((r) => r.id));
  if (ids.length !== existentesIds.size || !ids.every((fid: string) => existentesIds.has(fid))) {
    return res.status(400).json({ error: 'Lista de ids não corresponde às fotos do veículo' });
  }
  const caseClauses = ids.map((_: string, i: number) => `WHEN $${i + 1} THEN ${i}`).join(' ');
  await query(
    `UPDATE fotos_veiculos SET ordem = CASE id ${caseClauses} END WHERE veiculo_id = $${ids.length + 1}`,
    [...ids, id]
  );
  const fotos = await query('SELECT * FROM fotos_veiculos WHERE veiculo_id = $1 ORDER BY ordem, created_at', [id]);
  return res.json(fotos.rows);
});

// GET /api/veiculos/:id/fotos
router.get('/:id/fotos', async (req, res) => {
  const { id } = req.params;
  const userId = req.user.userId;
  const veiculo = await query('SELECT id FROM veiculos WHERE id = $1 AND created_by = $2', [id, userId]);
  if (veiculo.rowCount === 0) {
    return res.status(404).json({ error: 'Veículo não encontrado' });
  }
  const fotos = await query('SELECT * FROM fotos_veiculos WHERE veiculo_id = $1 ORDER BY ordem, created_at', [id]);
  return res.json(fotos.rows);
});

export default router;
