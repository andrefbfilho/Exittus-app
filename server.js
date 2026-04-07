require('dotenv').config();
const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const path = require('path');

const { initDB } = require('./database');
const authRoutes = require('./routes/auth');
const clientRoutes = require('./routes/clients');
const contactRoutes = require('./routes/contacts');
const kpiRoutes = require('./routes/kpis');
const userRoutes = require('./routes/users');

const app = express();
const PORT = process.env.PORT || 3000;

// Inicializa banco de dados
initDB();

// CORS — aceita requisições do frontend
app.use(cors({
  origin: process.env.FRONTEND_URL || '*',
  credentials: true,
}));

app.use(express.json());

// Rate limiting nas rotas de autenticação
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { error: 'Muitas tentativas. Tente novamente em 15 minutos.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Rotas
app.use('/auth', authLimiter, authRoutes);
app.use('/api/clients', clientRoutes);
app.use('/api/contacts', contactRoutes);
app.use('/api/kpis', kpiRoutes);
app.use('/api/users', userRoutes);

// Health check (Railway usa isso para saber se o app está no ar)
app.get('/health', (req, res) => {
  res.json({ status: 'ok', app: 'Exittus', timestamp: new Date().toISOString() });
});

// Em produção, serve o frontend React buildado
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, 'client/dist')));
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'client/dist', 'index.html'));
  });
}

// Handler de erros global
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Erro interno do servidor.' });
});

app.listen(PORT, () => {
  console.log(`Exittus backend rodando na porta ${PORT} [${process.env.NODE_ENV || 'development'}]`);
});

module.exports = app;
