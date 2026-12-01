const mongoose = require('mongoose');

/**
 * Estabelece a conexão com o banco de dados MongoDB usando a variável MONGODB_URI.
 */
async function conectarBanco() {
  const uri = process.env.MONGODB_URI;

  if (!uri || !uri.trim()) {
    throw new Error(
      'A variável de ambiente MONGODB_URI não foi definida. Verifique o arquivo .env.'
    );
  }

  await mongoose.connect(uri.trim());
  console.log('Conectado ao MongoDB com sucesso.');
}

module.exports = { conectarBanco };
