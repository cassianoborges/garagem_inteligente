import { Router } from 'express';
import multer from 'multer';
import { authMiddleware } from '../middleware/auth';
import { analyzeVehiclePhoto } from '../services/ai';

const router = Router();
router.use(authMiddleware);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) {
      return cb(new Error('Apenas imagens são permitidas'));
    }
    cb(null, true);
  },
});

// POST /api/ai/analyze
router.post('/analyze', upload.single('foto'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'Nenhuma foto enviada' });
  }
  const base64 = req.file.buffer.toString('base64');
  const mimeType = req.file.mimetype;
  const result = await analyzeVehiclePhoto(base64, mimeType);
  return res.json(result);
});

export default router;
