const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const mongoose = require('mongoose');

const app = require('../app');
const { Tarefa } = require('../models/Tarefa');

let server;
let baseUrl;

// Armazenamento em memória usado apenas nos testes quando não há MongoDB ativo
const store = new Map();

const origCreate = Tarefa.create;
const origFind = Tarefa.find;
const origFindById = Tarefa.findById;
const origFindByIdAndUpdate = Tarefa.findByIdAndUpdate;
const origFindByIdAndDelete = Tarefa.findByIdAndDelete;

function instalarStubsEmMemoria() {
  Tarefa.create = async (dados) => {
    const doc = new Tarefa(dados);
    await doc.validate();
    const obj = doc.toObject();
    const agora = new Date();
    obj.createdAt = agora;
    obj.updatedAt = agora;
    store.set(String(obj._id), obj);
    return obj;
  };

  Tarefa.find = (filtro = {}) => ({
    sort: async () => {
      let lista = Array.from(store.values());
      if (filtro.status) {
        lista = lista.filter((item) => item.status === filtro.status);
      }
      if (filtro.prioridade) {
        lista = lista.filter((item) => item.prioridade === filtro.prioridade);
      }
      return lista.sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
      );
    },
  });

  Tarefa.findById = async (id) => {
    return store.get(String(id)) || null;
  };

  Tarefa.findByIdAndUpdate = async (id, dados) => {
    const existente = store.get(String(id));
    if (!existente) return null;
    const atualizado = {
      ...existente,
      ...dados,
      updatedAt: new Date(),
    };
    const doc = new Tarefa(atualizado);
    await doc.validate();
    store.set(String(id), atualizado);
    return atualizado;
  };

  Tarefa.findByIdAndDelete = async (id) => {
    const existente = store.get(String(id));
    if (!existente) return null;
    store.delete(String(id));
    return existente;
  };
}

function restaurarMetodos() {
  Tarefa.create = origCreate;
  Tarefa.find = origFind;
  Tarefa.findById = origFindById;
  Tarefa.findByIdAndUpdate = origFindByIdAndUpdate;
  Tarefa.findByIdAndDelete = origFindByIdAndDelete;
}

async function request(method, path, body) {
  const url = `${baseUrl}${path}`;
  const options = {
    method,
    headers: { 'Content-Type': 'application/json' },
  };
  if (body !== undefined) {
    options.body = typeof body === 'string' ? body : JSON.stringify(body);
  }
  const res = await fetch(url, options);
  const data = await res.json();
  return { status: res.status, data };
}

describe('API /api/tarefas — Validação e fluxo CRUD HTTP', () => {
  before(async () => {
    instalarStubsEmMemoria();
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
    restaurarMetodos();
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  beforeEach(() => {
    store.clear();
  });

  it('deve cadastrar, listar, buscar, atualizar e excluir uma tarefa', async () => {
    const criada = await request('POST', '/api/tarefas', {
      titulo: 'Estudar React Native',
      descricao: 'Revisar navegação e FlatList',
      prioridade: 'alta',
      prazo: '2026-12-15T00:00:00.000Z',
    });

    assert.equal(criada.status, 201);
    assert.equal(criada.data.titulo, 'Estudar React Native');
    assert.equal(criada.data.prioridade, 'alta');
    assert.equal(criada.data.status, 'pendente');
    assert.ok(criada.data._id);

    const id = criada.data._id;

    const listagem = await request('GET', '/api/tarefas');
    assert.equal(listagem.status, 200);
    assert.equal(listagem.data.length, 1);

    const busca = await request('GET', `/api/tarefas/${id}`);
    assert.equal(busca.status, 200);
    assert.equal(busca.data._id, id);

    const atualizada = await request('PUT', `/api/tarefas/${id}`, {
      status: 'concluida',
      titulo: 'Estudar React Native com Expo',
    });
    assert.equal(atualizada.status, 200);
    assert.equal(atualizada.data.status, 'concluida');
    assert.equal(atualizada.data.titulo, 'Estudar React Native com Expo');

    const excluida = await request('DELETE', `/api/tarefas/${id}`);
    assert.equal(excluida.status, 200);
    assert.equal(excluida.data.mensagem, 'Tarefa excluída com sucesso.');

    const aposExclusao = await request('GET', `/api/tarefas/${id}`);
    assert.equal(aposExclusao.status, 404);
  });

  it('deve retornar 400 quando título obrigatório não for informado', async () => {
    const res = await request('POST', '/api/tarefas', {
      titulo: '   ',
      prioridade: 'media',
    });
    assert.equal(res.status, 400);
    assert.ok(res.data.erro);
  });

  it('deve retornar 400 para prioridade, status ou prazo inválidos', async () => {
    const resPrioridade = await request('POST', '/api/tarefas', {
      titulo: 'Teste',
      prioridade: 'urgente',
    });
    assert.equal(resPrioridade.status, 400);

    const resPrazo = await request('POST', '/api/tarefas', {
      titulo: 'Teste',
      prazo: 'data-invalida',
    });
    assert.equal(resPrazo.status, 400);
  });

  it('deve retornar 400 para ID inválido e 404 para tarefa inexistente', async () => {
    const idInvalido = await request('GET', '/api/tarefas/id-invalido-123');
    assert.equal(idInvalido.status, 400);

    const idInexistente = new mongoose.Types.ObjectId().toString();
    const naoEncontrada = await request('GET', `/api/tarefas/${idInexistente}`);
    assert.equal(naoEncontrada.status, 404);

    const deleteInexistente = await request(
      'DELETE',
      `/api/tarefas/${idInexistente}`
    );
    assert.equal(deleteInexistente.status, 404);
  });

  it('deve retornar 400 para JSON malformado e 404 para rota desconhecida', async () => {
    const jsonInvalido = await request('POST', '/api/tarefas', '{invalido');
    assert.equal(jsonInvalido.status, 400);

    const rotaDesconhecida = await request('GET', '/api/desconhecida');
    assert.equal(rotaDesconhecida.status, 404);
  });
});
