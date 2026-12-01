const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const tarefaRoutes = require('./routes/tarefaRoutes');

const app = express();

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
  res.status(200).json({
    mensagem: 'API do Gerenciador de Tarefas em funcionamento.',
    statusBanco:
      mongoose.connection.readyState === 1 ? 'conectado' : 'desconectado',
  });
});

app.use('/api/tarefas', tarefaRoutes);

app.use((req, res) => {
  res.status(404).json({ erro: 'Rota não encontrada.' });
});

app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      erro: 'JSON inválido no corpo da requisição.',
    });
  }

  if (err.name === 'ValidationError') {
    const detalhes = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({
      erro: detalhes[0] || 'Dados inválidos.',
      detalhes,
    });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({
      erro: 'Formato de identificador ou campo inválido.',
    });
  }

  console.error('Erro interno na API:', err);
  return res.status(500).json({
    erro: 'Erro interno do servidor.',
  });
});

module.exports = app;
