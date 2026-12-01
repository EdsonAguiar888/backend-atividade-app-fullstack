require('dotenv').config();

const app = require('./app');
const { conectarBanco } = require('./config/database');

const PORT = Number(process.env.PORT) || 3000;

async function iniciarServidor() {
  try {
    await conectarBanco();
    app.listen(PORT, () => {
      console.log(`Servidor rodando em http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Falha ao iniciar o servidor:', error.message);
    process.exit(1);
  }
}

iniciarServidor();
