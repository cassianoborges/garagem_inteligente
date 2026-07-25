import 'express-async-errors';
import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { ensureBucketExists } from './services/storage';

dotenv.config();

// Routes
import authRoutes from './routes/auth';
import veiculosRoutes from './routes/veiculos';
import fotosRoutes from './routes/fotos';
import aiRoutes from './routes/ai';
import dashboardRoutes from './routes/dashboard';
import arenaRoutes from './routes/arena';
import leadsRoutes from './routes/leads';
import placaRoutes from './routes/placa';

const app = express();
const PORT = parseInt(process.env.PORT || '3000');

// Middleware
const allowedOrigins = process.env.CORS_ORIGINS
  ? process.env.CORS_ORIGINS.split(',')
  : ['http://localhost:5173', 'http://localhost:4173'];

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
    exposedHeaders: ['X-New-Token'],
  })
);
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Servir arquivos de mídia locais (fotos e vídeos de veículos)
app.use('/api/foto', express.static(path.join(__dirname, '../fotos')));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/arena', arenaRoutes);
app.use('/api/veiculos', veiculosRoutes);
app.use('/api/veiculos', fotosRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/leads', leadsRoutes);
app.use('/api/placa', placaRoutes);

// 404
app.use((_req, res) => {
  res.status(404).json({ error: 'Rota não encontrada' });
});

// Global error handler
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    error: process.env.NODE_ENV === 'development' ? err.message : 'Erro interno do servidor',
  });
});

async function bootstrap() {
  try {
    // Garantir que o bucket de storage existe
    await ensureBucketExists();
    console.log('✅ Storage bucket verified');
  } catch (err) {
    console.warn('⚠️  Could not verify storage bucket:', err);
  }

  app.listen(PORT, () => {
    console.log(`\n🚀 Server running on http://localhost:${PORT}`);
    console.log(`📊 Health: http://localhost:${PORT}/health`);
    console.log(`🌍 Environment: ${process.env.NODE_ENV}\n`);
  });
}

bootstrap();
