import { Router } from 'express';
import { query } from '../db/pool';

const router = Router();

// GET /api/arena — public listing with filters
router.get('/', async (req, res) => {
  const {
    busca,
    ano_min,
    ano_max,
    preco_min,
    preco_max,
    cor,
    cambio,
    combustivel,
    page = '1',
    limit = '20',
  } = req.query as Record<string, string>;

  const pageNum = Math.max(1, parseInt(page) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit) || 20));
  const offset = (pageNum - 1) * limitNum;

  const conditions = ['v.disponivel_arena = true'];
  const params: any[] = [];

  if (busca) {
    params.push(`%${busca}%`);
    conditions.push(`(v.marca ILIKE $${params.length} OR v.modelo ILIKE $${params.length} OR v.placa ILIKE $${params.length})`);
  }
  if (ano_min) {
    params.push(parseInt(ano_min));
    conditions.push(`v.ano >= $${params.length}`);
  }
  if (ano_max) {
    params.push(parseInt(ano_max));
    conditions.push(`v.ano <= $${params.length}`);
  }
  if (preco_min) {
    params.push(parseFloat(preco_min));
    conditions.push(`v.valor >= $${params.length}`);
  }
  if (preco_max) {
    params.push(parseFloat(preco_max));
    conditions.push(`v.valor <= $${params.length}`);
  }
  if (cor) {
    params.push(cor);
    conditions.push(`v.cor ILIKE $${params.length}`);
  }
  if (cambio) {
    params.push(cambio);
    conditions.push(`v.cambio ILIKE $${params.length}`);
  }
  if (combustivel) {
    params.push(combustivel);
    conditions.push(`v.combustivel ILIKE $${params.length}`);
  }

  const whereClause = conditions.join(' AND ');

  try {
    const countResult = await query(`SELECT COUNT(*) FROM veiculos v WHERE ${whereClause}`, params);

    const dataParams = [...params, limitNum, offset];
    const result = await query(
      `SELECT
          v.id, v.placa, v.marca, v.modelo, v.versao, v.ano, v.cor,
          v.cambio, v.combustivel, v.km, v.valor, v.descricao, v.criado_em,
          (SELECT url FROM fotos_veiculos f WHERE f.veiculo_id = v.id AND f.url !~* '\.(mp4|mov|webm|avi|mkv|m4v|3gp|wmv|flv|ogv)$'
           ORDER BY f.ordem, f.created_at LIMIT 1) AS foto_capa
       FROM veiculos v
       WHERE ${whereClause}
       ORDER BY v.criado_em DESC
       LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
      dataParams
    );

    return res.json({
      data: result.rows,
      total: parseInt(countResult.rows[0].count),
      page: pageNum,
      limit: limitNum,
    });
  } catch (err) {
    console.error('Arena list error:', err);
    return res.status(500).json({ error: 'Erro ao buscar veículos' });
  }
});

// GET /api/arena/:id — public vehicle detail
router.get('/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const result = await query(
      `SELECT
          v.id, v.placa, v.marca, v.modelo, v.versao, v.ano, v.cor,
          v.cambio, v.portas, v.combustivel, v.ar_condicionado,
          v.km, v.valor, v.estado, v.descricao, v.criado_em
       FROM veiculos v
       WHERE v.id = $1 AND v.disponivel_arena = true`,
      [id]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Veículo não encontrado' });
    }
    const fotos = await query(
      `SELECT id, url, ordem, created_at FROM fotos_veiculos
       WHERE veiculo_id = $1 ORDER BY ordem, created_at`,
      [id]
    );
    return res.json({ ...result.rows[0], fotos: fotos.rows });
  } catch (err) {
    console.error('Arena detail error:', err);
    return res.status(500).json({ error: 'Erro ao buscar veículo' });
  }
});

export default router;
