import { Router } from 'express';
import { query } from '../db/pool';
import { authMiddleware } from '../middleware/auth';
import { generateVehicleEmbedding } from '../services/embeddings';

const router = Router();
router.use(authMiddleware);

// GET /api/veiculos
router.get('/', async (req, res) => {
  const { busca, page = '1', limit = '20', ativo: ativoParam = 'true' } = req.query as Record<string, string>;
  const userId = req.user.userId;
  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const offset = (pageNum - 1) * limitNum;
  const ativoFilter = ativoParam !== 'false';

  // Sem busca: listagem padrão
  if (!busca) {
    const countResult = await query(
      `SELECT COUNT(*) FROM veiculos v WHERE v.created_by = $1 AND v.ativo = $2`,
      [userId, ativoFilter]
    );
    const result = await query(
      `SELECT
        v.*,
        (SELECT COALESCE(thumb_url, url) FROM fotos_veiculos f WHERE f.veiculo_id = v.id AND f.url !~* '\.(mp4|mov|webm|avi|mkv|m4v|3gp|wmv|flv|ogv)$' ORDER BY f.ordem, f.created_at LIMIT 1) AS foto_capa,
        (SELECT COUNT(id) FROM veiculos_search s WHERE s.veiculoid = v.id)::int AS total_buscas
      FROM veiculos v
      WHERE v.created_by = $1 AND v.ativo = $2
      ORDER BY v.criado_em DESC
      LIMIT $3 OFFSET $4`,
      [userId, ativoFilter, limitNum, offset]
    );
    return res.json({
      data: result.rows,
      total: parseInt(countResult.rows[0].count),
      page: pageNum,
      limit: limitNum,
    });
  }

  // Com busca: SQL direto por placa, modelo, marca e ano
  const whereClause = `WHERE v.created_by = $1 AND v.ativo = $2 AND (
    LOWER(v.placa)  LIKE LOWER($3) OR
    LOWER(v.modelo) LIKE LOWER($3) OR
    LOWER(v.marca)  LIKE LOWER($3) OR
    v.ano::text     LIKE $3
  )`;
  const params = [userId, ativoFilter, `%${busca}%`];

  const countResult = await query(`SELECT COUNT(*) FROM veiculos v ${whereClause}`, params);
  const result = await query(
    `SELECT
      v.*,
      (SELECT COALESCE(thumb_url, url) FROM fotos_veiculos f WHERE f.veiculo_id = v.id AND f.url !~* '\.(mp4|mov|webm|avi|mkv|m4v|3gp|wmv|flv|ogv)$' ORDER BY f.ordem, f.created_at LIMIT 1) AS foto_capa,
      (SELECT COUNT(id) FROM veiculos_search s WHERE s.veiculoid = v.id)::int AS total_buscas
    FROM veiculos v ${whereClause}
    ORDER BY v.criado_em DESC
    LIMIT $4 OFFSET $5`,
    [...params, limitNum, offset]
  );
  return res.json({
    data: result.rows,
    total: parseInt(countResult.rows[0].count),
    page: pageNum,
    limit: limitNum,
  });
});

// GET /api/veiculos/:id
router.get('/:id', async (req, res) => {
  const { id } = req.params;
  const userId = req.user.userId;
  const result = await query('SELECT * FROM veiculos WHERE id = $1 AND created_by = $2', [id, userId]);
  if (result.rowCount === 0) {
    return res.status(404).json({ error: 'Veículo não encontrado' });
  }
  const fotos = await query('SELECT * FROM fotos_veiculos WHERE veiculo_id = $1 ORDER BY ordem, created_at', [id]);
  return res.json({ ...result.rows[0], fotos: fotos.rows });
});

// POST /api/veiculos
router.post('/', async (req, res) => {
  const { placa, marca, modelo, versao, ano, cor, tipo, cambio, portas, combustivel, ar_condicionado, km, valor, estado, descricao } = req.body;
  const userId = req.user.userId;
  if (!placa) return res.status(400).json({ error: 'Placa é obrigatória' });
  const placaFormatada = placa.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const duplicado = await query('SELECT id FROM veiculos WHERE placa = $1 AND created_by = $2', [placaFormatada, userId]);
  if ((duplicado.rowCount ?? 0) > 0) {
    return res.status(409).json({ error: `Este veículo já existe na base (placa ${placaFormatada})` });
  }
  const result = await query(
    `INSERT INTO veiculos (placa, marca, modelo, versao, ano, cor, tipo, cambio, portas, combustivel, ar_condicionado, km, valor, estado, descricao, created_by, criado_em, atualizado_em)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,NOW(),NOW())
     RETURNING *`,
    [
      placaFormatada, marca || null, modelo || null, versao || null,
      ano ? parseInt(ano) : null, cor || null, tipo || null, cambio || null, portas || null,
      combustivel || null, ar_condicionado || null, km ? parseInt(km) : null,
      valor ? parseFloat(valor) : null, estado || null, descricao || null, userId,
    ]
  );
  const veiculo = result.rows[0];

  // Gerar embedding de forma assíncrona sem bloquear a resposta
  generateVehicleEmbedding(veiculo)
    .then((emb) => query('UPDATE veiculos SET embedding = $1 WHERE id = $2', [JSON.stringify(emb), veiculo.id]))
    .catch((err) => console.warn(`[embedding] Falha ao gerar embedding para ${veiculo.id}:`, err.message));

  return res.status(201).json(veiculo);
});

// PUT /api/veiculos/:id
router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const userId = req.user.userId;
  const { placa, marca, modelo, versao, ano, cor, tipo, cambio, portas, combustivel, ar_condicionado, km, valor, estado, descricao } = req.body;
  const existing = await query('SELECT id FROM veiculos WHERE id = $1 AND created_by = $2', [id, userId]);
  if (existing.rowCount === 0) {
    return res.status(404).json({ error: 'Veículo não encontrado' });
  }
  const placaFormatada = placa ? placa.toUpperCase().replace(/[^A-Z0-9]/g, '') : undefined;
  const result = await query(
    `UPDATE veiculos SET
      placa          = COALESCE($1,  placa),
      marca          = COALESCE($2,  marca),
      modelo         = COALESCE($3,  modelo),
      versao         = COALESCE($4,  versao),
      ano            = COALESCE($5,  ano),
      cor            = COALESCE($6,  cor),
      tipo           = COALESCE($7,  tipo),
      cambio         = COALESCE($8,  cambio),
      portas         = COALESCE($9,  portas),
      combustivel    = COALESCE($10, combustivel),
      ar_condicionado= COALESCE($11, ar_condicionado),
      km             = COALESCE($12, km),
      valor          = COALESCE($13, valor),
      estado         = COALESCE($14, estado),
      descricao      = COALESCE($15, descricao),
      atualizado_em  = NOW()
    WHERE id = $16 AND created_by = $17
    RETURNING *`,
    [
      placaFormatada, marca || null, modelo || null, versao || null,
      ano ? parseInt(ano) : null, cor || null, tipo || null, cambio || null, portas || null,
      combustivel || null, ar_condicionado || null, km ? parseInt(km) : null,
      valor ? parseFloat(valor) : null, estado || null, descricao || null, id, userId,
    ]
  );
  const veiculo = result.rows[0];

  // Regenerar embedding após atualização
  generateVehicleEmbedding(veiculo)
    .then((emb) => query('UPDATE veiculos SET embedding = $1 WHERE id = $2', [JSON.stringify(emb), veiculo.id]))
    .catch((err) => console.warn(`[embedding] Falha ao regenerar embedding para ${veiculo.id}:`, err.message));

  return res.json(veiculo);
});

// PATCH /api/veiculos/:id/toggle-ativo
router.patch('/:id/toggle-ativo', async (req, res) => {
  const { id } = req.params;
  const userId = req.user.userId;
  const result = await query(
    `UPDATE veiculos SET ativo = NOT ativo, atualizado_em = NOW()
     WHERE id = $1 AND created_by = $2
     RETURNING ativo`,
    [id, userId]
  );
  if (result.rowCount === 0) {
    return res.status(404).json({ error: 'Veículo não encontrado' });
  }
  return res.json({ ativo: result.rows[0].ativo });
});

// PATCH /api/veiculos/:id/toggle-arena
router.patch('/:id/toggle-arena', async (req, res) => {
  const { id } = req.params;
  const userId = req.user.userId;
  const result = await query(
    `UPDATE veiculos SET disponivel_arena = NOT disponivel_arena, atualizado_em = NOW()
     WHERE id = $1 AND created_by = $2
     RETURNING disponivel_arena`,
    [id, userId]
  );
  if (result.rowCount === 0) {
    return res.status(404).json({ error: 'Veículo não encontrado' });
  }
  return res.json({ disponivel_arena: result.rows[0].disponivel_arena });
});

// PATCH /api/veiculos/:id/marcar-vendido
router.patch('/:id/marcar-vendido', async (req, res) => {
  const { id } = req.params;
  const userId = req.user.userId;
  const { valor_venda } = req.body;
  const valor = parseFloat(valor_venda);
  if (isNaN(valor) || valor <= 0) {
    return res.status(400).json({ error: 'Valor de venda inválido' });
  }
  const result = await query(
    `UPDATE veiculos SET vendido = true, ativo = false, disponivel_arena = false, valor_venda = $1, data_venda = NOW(), atualizado_em = NOW()
     WHERE id = $2 AND created_by = $3
     RETURNING vendido, ativo, disponivel_arena, valor_venda, data_venda`,
    [valor, id, userId]
  );
  if (result.rowCount === 0) {
    return res.status(404).json({ error: 'Veículo não encontrado' });
  }
  return res.json(result.rows[0]);
});

// DELETE /api/veiculos/:id
router.delete('/:id', async (req, res) => {
  const { id } = req.params;
  const userId = req.user.userId;
  const fotos = await query('SELECT storage_path, thumb_path FROM fotos_veiculos WHERE veiculo_id = $1', [id]);
  if (fotos.rows.length > 0) {
    const { deletePhoto } = await import('../services/storage');
    for (const foto of fotos.rows) {
      try {
        await deletePhoto(foto.storage_path, foto.thumb_path);
      } catch {}
    }
  }
  const result = await query('DELETE FROM veiculos WHERE id = $1 AND created_by = $2 RETURNING id', [id, userId]);
  if (result.rowCount === 0) {
    return res.status(404).json({ error: 'Veículo não encontrado' });
  }
  return res.json({ success: true });
});

export default router;
