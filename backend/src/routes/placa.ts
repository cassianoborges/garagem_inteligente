import { Router } from 'express';
import axios from 'axios';
import { authMiddleware } from '../middleware/auth';

const router = Router();
router.use(authMiddleware);

// GET /api/placa/:placa
router.get('/:placa', async (req, res) => {
  const { placa } = req.params;
  const url = `http://177.200.43.159:3020/api/placa/${encodeURIComponent(placa)}`;
  const { data } = await axios.get(url, { timeout: 10000 });

  const raw = data?.data?.data?.vehiclesFound ?? [];
  const vehiclesFound = raw.map((v: any) => ({
    marca: v.brand?.brand ?? null,
    modelo: v.model?.model ?? null,
    tipo: v.model?.vehicleType ?? null,
    versao: v.version?.variant ?? null,
    combustivel: v.version?.providerFuel ?? null,
    cambio: v.version?.providerGearboxType ?? null,
    cor: v.version?.providerVehicleColor?.label ?? null,
    ano: v.year?.value ?? null,
    descricao: [v.title, v.fipeCode].filter(Boolean).join(' ') || null,
  }));

  return res.json({ vehiclesFound });
});

export default router;
