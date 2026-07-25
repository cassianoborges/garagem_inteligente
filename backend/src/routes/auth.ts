import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query } from '../db/pool';
import { AuthPayload } from '../types/express';

const router = Router();

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { email, senha } = req.body;
  if (!email || !senha) {
    return res.status(400).json({ error: 'Email e senha são obrigatórios' });
  }
  const result = await query(
    'SELECT id, nome, email, senha_hash FROM usuarios WHERE email = $1',
    [email.toLowerCase().trim()]
  );
  if (result.rowCount === 0) {
    return res.status(401).json({ error: 'Email ou senha incorretos' });
  }
  const user = result.rows[0];
  const senhaValida = await bcrypt.compare(senha, user.senha_hash);
  if (!senhaValida) {
    return res.status(401).json({ error: 'Email ou senha incorretos' });
  }
  const token = jwt.sign(
    { userId: user.id, email: user.email },
    process.env.JWT_SECRET as string,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' } as jwt.SignOptions
  );
  return res.json({
    token,
    user: { id: user.id, nome: user.nome, email: user.email },
  });
});

// POST /api/auth/register
router.post('/register', async (req, res) => {
  const { nome, email, senha } = req.body;
  if (!nome || !email || !senha) {
    return res.status(400).json({ error: 'Nome, email e senha são obrigatórios' });
  }
  if (senha.length < 6) {
    return res.status(400).json({ error: 'Senha deve ter ao menos 6 caracteres' });
  }
  const existing = await query('SELECT id FROM usuarios WHERE email = $1', [
    email.toLowerCase().trim(),
  ]);
  if ((existing.rowCount ?? 0) > 0) {
    return res.status(409).json({ error: 'Email já cadastrado' });
  }
  const senhaHash = await bcrypt.hash(senha, 12);
  const result = await query(
    'INSERT INTO usuarios (nome, email, senha_hash) VALUES ($1, $2, $3) RETURNING id, nome, email',
    [nome.trim(), email.toLowerCase().trim(), senhaHash]
  );
  const user = result.rows[0];
  const token = jwt.sign(
    { userId: user.id, email: user.email },
    process.env.JWT_SECRET as string,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' } as jwt.SignOptions
  );
  return res.status(201).json({
    token,
    user: { id: user.id, nome: user.nome, email: user.email },
  });
});

// GET /api/auth/me
router.get('/me', async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Token não fornecido' });
  }
  try {
    const token = authHeader.slice(7);
    const payload = jwt.verify(token, process.env.JWT_SECRET as string) as AuthPayload;
    const result = await query('SELECT id, nome, email FROM usuarios WHERE id = $1', [payload.userId]);
    if (result.rowCount === 0) return res.status(404).json({ error: 'Usuário não encontrado' });
    return res.json({ user: result.rows[0] });
  } catch {
    return res.status(401).json({ error: 'Token inválido' });
  }
});

export default router;
