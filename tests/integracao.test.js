const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const path = require('node:path');
const mongoose = require('mongoose');

require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const app = require('../app');
const { conectarBanco } = require('../config/database');
const { Tarefa } = require('../models/Tarefa');

let server;
let baseUrl;
const idsCriados = [];

async function request(method, routePath, body) {
  const options = {
    method,
    headers: { 'Content-Type': 'application/json' },
  };
  if (body !== undefined) {
    options.body = typeof body === 'string' ? body : JSON.stringify(body);
  }
  const res = await fetch(`${baseUrl}${routePath}`, options);
  const data = await res.json();
  return { status: res.status, data };
}

describe('Integração real API + MongoDB (/api/tarefas)', () => {
  before(async () => {
    await conectarBanco();
    await new Promise((resolve) => {
      server = http.createServer(app);
      server.listen(0, '127.0.0.1', () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    for (const id of idsCriados) {
      await Tarefa.findByIdAndDelete(id).catch(() => {});
    }
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await mongoose.disconnect();
  });

  it('deve confirmar conexão ativa com o MongoDB na rota raiz', async () => {
    const res = await request('GET', '/');
    assert.equal(res.status, 200);
    assert.equal(res.data.statusBanco, 'conectado');
  });

  it('deve executar o ciclo CRUD completo com persistência real no MongoDB', async () => {
    // 1. POST /api/tarefas
    const criada = await request('POST', '/api/tarefas', {
      titulo: 'Tarefa Teste Integração MongoDB',
      descricao: 'Registro criado pelo teste automatizado de integração',
      prazo: '2026-12-20T12:00:00.000Z',
      prioridade: 'alta',
    });

    assert.equal(criada.status, 201);
    assert.ok(criada.data._id);
    assert.equal(criada.data.titulo, 'Tarefa Teste Integração MongoDB');
    assert.equal(criada.data.prioridade, 'alta');
    assert.equal(criada.data.status, 'pendente');
    assert.ok(criada.data.createdAt);
    assert.ok(criada.data.updatedAt);

    const id = criada.data._id;
    idsCriados.push(id);

    // 2. GET /api/tarefas
    const lista = await request('GET', '/api/tarefas');
    assert.equal(lista.status, 200);
    assert.ok(Array.isArray(lista.data));
    assert.ok(lista.data.some((t) => t._id === id));

    // 3. GET /api/tarefas?status=pendente
    const filtrada = await request('GET', '/api/tarefas?status=pendente');
    assert.equal(filtrada.status, 200);
    assert.ok(filtrada.data.some((t) => t._id === id));

    // 4. GET /api/tarefas/:id
    const busca = await request('GET', `/api/tarefas/${id}`);
    assert.equal(busca.status, 200);
    assert.equal(busca.data._id, id);
    assert.equal(busca.data.titulo, 'Tarefa Teste Integração MongoDB');

    // 5. PUT /api/tarefas/:id
    const atualizada = await request('PUT', `/api/tarefas/${id}`, {
      titulo: 'Tarefa Teste Atualizada',
      status: 'em_andamento',
      prioridade: 'media',
    });
    assert.equal(atualizada.status, 200);
    assert.equal(atualizada.data.titulo, 'Tarefa Teste Atualizada');
    assert.equal(atualizada.data.status, 'em_andamento');
    assert.equal(atualizada.data.prioridade, 'media');

    // Confirmar persistência no banco após PUT
    const buscaPosPut = await request('GET', `/api/tarefas/${id}`);
    assert.equal(buscaPosPut.status, 200);
    assert.equal(buscaPosPut.data.status, 'em_andamento');

    // 6. PUT concluída
    const concluida = await request('PUT', `/api/tarefas/${id}`, {
      status: 'concluida',
    });
    assert.equal(concluida.status, 200);
    assert.equal(concluida.data.status, 'concluida');

    // 7. DELETE /api/tarefas/:id
    const excluida = await request('DELETE', `/api/tarefas/${id}`);
    assert.equal(excluida.status, 200);
    assert.equal(excluida.data.mensagem, 'Tarefa excluída com sucesso.');

    // 8. GET /:id após exclusão -> 404
    const aposExclusao = await request('GET', `/api/tarefas/${id}`);
    assert.equal(aposExclusao.status, 404);
  });

  it('deve validar campos obrigatórios, IDs inválidos e registros inexistentes no banco', async () => {
    const semTitulo = await request('POST', '/api/tarefas', {
      titulo: '',
    });
    assert.equal(semTitulo.status, 400);

    const prioridadeInvalida = await request('POST', '/api/tarefas', {
      titulo: 'Teste inválido',
      prioridade: 'critica',
    });
    assert.equal(prioridadeInvalida.status, 400);

    const idInvalido = await request('GET', '/api/tarefas/123-invalido');
    assert.equal(idInvalido.status, 400);

    const idInexistente = new mongoose.Types.ObjectId().toString();
    const naoEncontrado = await request('GET', `/api/tarefas/${idInexistente}`);
    assert.equal(naoEncontrado.status, 404);
  });
});
