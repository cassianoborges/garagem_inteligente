import { Router } from 'express';
import { query } from '../db/pool';
import { authMiddleware } from '../middleware/auth';

const router = Router();
router.use(authMiddleware);

// GET /api/leads/status — deve ficar antes de /:numero para não ser capturado como número
router.get('/status', async (_req, res) => {
  const result = await query(
    `SELECT codigo, label, cor, fase, ordem
     FROM status_crm
     WHERE ativo = true
     ORDER BY ordem ASC`
  );
  return res.json(result.rows);
});

const LEAD_DETAIL_SELECT = `
  SELECT
    numero, departamento, taskstatus, pause_ai,
    follow_up, follow_up_ativo, ultima_msg_enviada, crm_id,
    data->>'buscar_cliente'               AS buscar_cliente,
    data->'interese'->>'veiculo_interese' AS veiculo_interese,
    data->'interese'->>'id'               AS carro_id,
    COALESCE(data->>'nome', nome)         AS nome_display,
    created_at, updated_at
  FROM cliente_autocastro
`;

const DATE_CLAUSES: Record<string, string> = {
  hoje: `AND DATE(c.created_at) = CURRENT_DATE`,
  ontem: `AND DATE(c.created_at) = CURRENT_DATE - INTERVAL '1 day'`,
  semana: `AND c.created_at >= CURRENT_DATE - INTERVAL '7 days'`,
  todos: '',
};

// GET /api/leads
router.get('/', async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page as string) || 1);
  const limit = Math.min(50, parseInt(req.query.limit as string) || 20);
  const filtro = (req.query.filtro as string) || 'hoje';
  const offset = (page - 1) * limit;

  const dateClause = DATE_CLAUSES[filtro] ?? DATE_CLAUSES.hoje;

  const sql = `
    SELECT
      c.numero, c.departamento, c.taskstatus, c.pause_ai,
      c.follow_up, c.follow_up_ativo, c.ultima_msg_enviada, c.crm_id,
      c.data->>'buscar_cliente'               AS buscar_cliente,
      c.data->'interese'->>'veiculo_interese' AS veiculo_interese,
      c.data->'interese'->>'id'               AS carro_id,
      COALESCE(c.data->>'nome', c.nome)       AS nome_display,
      c.data->>'resumo'                       AS resumo,
      c.created_at, c.updated_at,
      foto.url                                AS foto_capa_veiculo
    FROM cliente_autocastro c
    LEFT JOIN LATERAL (
      SELECT fv.url
      FROM fotos_veiculos fv
      WHERE fv.veiculo_id::text = c.data->'interese'->>'id'
        AND fv.url !~* '\.(mp4|mov|webm|avi|mkv|m4v|3gp|wmv|flv|ogv)$'
      ORDER BY fv.ordem ASC, fv.created_at ASC
      LIMIT 1
    ) foto ON true
    WHERE 1=1 ${dateClause}
    ORDER BY c.updated_at DESC NULLS LAST
    LIMIT $1 OFFSET $2
  `;

  const countSql = `
    SELECT COUNT(*) FROM cliente_autocastro c WHERE 1=1 ${dateClause}
  `;

  const [result, countResult] = await Promise.all([query(sql, [limit, offset]), query(countSql)]);

  return res.json({
    data: result.rows,
    total: parseInt(countResult.rows[0].count),
    page,
    limit,
  });
});

// GET /api/leads/:numero
router.get('/:numero', async (req, res) => {
  const result = await query(LEAD_DETAIL_SELECT + `WHERE numero = $1`, [req.params.numero]);

  if (result.rows.length === 0) {
    return res.status(404).json({ error: 'Lead não encontrado' });
  }

  return res.json(result.rows[0]);
});

// PATCH /api/leads/:numero  — aceita: { pause_ai?: boolean, taskstatus?: string }
router.patch('/:numero', async (req, res) => {
  const { pause_ai, taskstatus } = req.body;

  const setClauses: string[] = [];
  const values: any[] = [];
  let n = 1;

  if (typeof pause_ai === 'boolean') {
    setClauses.push(`pause_ai = $${n++}`);
    values.push(pause_ai);
  }
  if (typeof taskstatus === 'string') {
    setClauses.push(`taskstatus = $${n++}`);
    values.push(taskstatus);
  }

  if (setClauses.length === 0) {
    return res.status(400).json({ error: 'Nenhum campo válido para atualizar' });
  }

  setClauses.push(`updated_at = CURRENT_TIMESTAMP`);
  values.push(req.params.numero);

  const result = await query(
    `UPDATE cliente_autocastro
     SET ${setClauses.join(', ')}
     WHERE numero = $${n}
     RETURNING
       numero, departamento, taskstatus, pause_ai,
       follow_up, follow_up_ativo, ultima_msg_enviada, crm_id,
       data->>'buscar_cliente'               AS buscar_cliente,
       data->'interese'->>'veiculo_interese' AS veiculo_interese,
       data->'interese'->>'id'               AS carro_id,
       COALESCE(data->>'nome', nome)         AS nome_display,
       created_at, updated_at`,
    values
  );

  if (result.rows.length === 0) {
    return res.status(404).json({ error: 'Lead não encontrado' });
  }

  return res.json(result.rows[0]);
});

export default router;
