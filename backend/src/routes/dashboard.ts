import { Router } from 'express';
import { query } from '../db/pool';
import { authMiddleware } from '../middleware/auth';

const router = Router();
router.use(authMiddleware);

// GET /api/dashboard
router.get('/', async (req, res) => {
  const userId = req.user.userId;

  const [leadsTotal, leadsHoje, veiculosTotal, veiculosVendidos, topPesquisados] = await Promise.all([
    query(`SELECT COUNT(*) FROM cliente_autocastro`),
    query(`SELECT COUNT(*) FROM cliente_autocastro WHERE created_at >= CURRENT_DATE`),
    query(`SELECT COUNT(*) FROM veiculos WHERE created_by = $1`, [userId]),
    query(`SELECT COUNT(*) FROM veiculos WHERE created_by = $1 AND vendido = true`, [userId]),
    query(
      `SELECT vs.veiculoid, COUNT(*) AS buscas,
              v.placa, v.modelo, v.marca,
              (SELECT url FROM fotos_veiculos f WHERE f.veiculo_id = v.id AND f.url !~* '\.(mp4|mov|webm|avi|mkv|m4v|3gp|wmv|flv|ogv)$' ORDER BY f.ordem, f.created_at LIMIT 1) AS foto_capa
       FROM veiculos_search vs
       JOIN veiculos v ON v.id = vs.veiculoid
       WHERE v.created_by = $1 AND v.vendido = false
       GROUP BY vs.veiculoid, v.id, v.placa, v.modelo, v.marca
       ORDER BY buscas DESC
       LIMIT 5`,
      [userId]
    ),
  ]);

  return res.json({
    leads_total: parseInt(leadsTotal.rows[0].count),
    leads_hoje: parseInt(leadsHoje.rows[0].count),
    veiculos_total: parseInt(veiculosTotal.rows[0].count),
    veiculos_vendidos: parseInt(veiculosVendidos.rows[0].count),
    top_pesquisados: topPesquisados.rows.map((r) => ({
      veiculoid: r.veiculoid,
      placa: r.placa,
      modelo: r.modelo,
      marca: r.marca,
      buscas: parseInt(r.buscas),
      foto_capa: r.foto_capa,
    })),
  });
});

export default router;
