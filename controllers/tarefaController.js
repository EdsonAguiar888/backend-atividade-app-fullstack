const mongoose = require('mongoose');
const { Tarefa, PRIORIDADES, STATUS_TAREFA } = require('../models/Tarefa');

/**
 * Valida e normaliza os campos recebidos para criação ou atualização de tarefa.
 */
function validarDadosTarefa(body, { isUpdate = false } = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { erro: 'O corpo da requisição deve ser um objeto JSON válido.' };
  }

  const erros = [];
  const dados = {};

  if (!isUpdate || Object.prototype.hasOwnProperty.call(body, 'titulo')) {
    if (typeof body.titulo !== 'string' || !body.titulo.trim()) {
      erros.push('O campo "titulo" é obrigatório e não pode ser vazio.');
    } else {
      dados.titulo = body.titulo.trim();
    }
  }

  if (Object.prototype.hasOwnProperty.call(body, 'descricao')) {
    if (body.descricao === null || body.descricao === undefined) {
      dados.descricao = '';
    } else if (typeof body.descricao !== 'string') {
      erros.push('O campo "descricao" deve ser um texto.');
    } else {
      dados.descricao = body.descricao.trim();
    }
  }

  if (Object.prototype.hasOwnProperty.call(body, 'prazo')) {
    if (body.prazo === null || body.prazo === undefined || body.prazo === '') {
      dados.prazo = null;
    } else {
      const dataPrazo = new Date(body.prazo);
      if (Number.isNaN(dataPrazo.getTime())) {
        erros.push('O campo "prazo" deve ser uma data válida.');
      } else {
        dados.prazo = dataPrazo;
      }
    }
  }

  if (Object.prototype.hasOwnProperty.call(body, 'prioridade')) {
    if (!PRIORIDADES.includes(body.prioridade)) {
      erros.push(
        `O campo "prioridade" deve ser um dos valores: ${PRIORIDADES.join(', ')}.`
      );
    } else {
      dados.prioridade = body.prioridade;
    }
  }

  if (Object.prototype.hasOwnProperty.call(body, 'status')) {
    if (!STATUS_TAREFA.includes(body.status)) {
      erros.push(
        `O campo "status" deve ser um dos valores: ${STATUS_TAREFA.join(', ')}.`
      );
    } else {
      dados.status = body.status;
    }
  }

  if (isUpdate && Object.keys(dados).length === 0 && erros.length === 0) {
    erros.push('Informe ao menos um campo válido para atualizar.');
  }

  if (erros.length > 0) {
    return { erro: erros[0], detalhes: erros };
  }

  return { dados };
}

function validarId(id, res) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(400).json({ erro: 'ID da tarefa inválido.' });
    return false;
  }
  return true;
}

async function criarTarefa(req, res, next) {
  try {
    const { erro, detalhes, dados } = validarDadosTarefa(req.body, {
      isUpdate: false,
    });

    if (erro) {
      return res.status(400).json({ erro, detalhes });
    }

    const novaTarefa = await Tarefa.create(dados);
    return res.status(201).json(novaTarefa);
  } catch (error) {
    return next(error);
  }
}

async function listarTarefas(req, res, next) {
  try {
    const filtro = {};

    if (req.query.status) {
      if (!STATUS_TAREFA.includes(req.query.status)) {
        return res.status(400).json({
          erro: `Filtro "status" inválido. Valores aceitos: ${STATUS_TAREFA.join(', ')}.`,
        });
      }
      filtro.status = req.query.status;
    }

    if (req.query.prioridade) {
      if (!PRIORIDADES.includes(req.query.prioridade)) {
        return res.status(400).json({
          erro: `Filtro "prioridade" inválido. Valores aceitos: ${PRIORIDADES.join(', ')}.`,
        });
      }
      filtro.prioridade = req.query.prioridade;
    }

    const tarefas = await Tarefa.find(filtro).sort({ createdAt: -1 });
    return res.status(200).json(tarefas);
  } catch (error) {
    return next(error);
  }
}

async function buscarTarefaPorId(req, res, next) {
  try {
    const { id } = req.params;
    if (!validarId(id, res)) return undefined;

    const tarefa = await Tarefa.findById(id);
    if (!tarefa) {
      return res.status(404).json({ erro: 'Tarefa não encontrada.' });
    }

    return res.status(200).json(tarefa);
  } catch (error) {
    return next(error);
  }
}

async function atualizarTarefa(req, res, next) {
  try {
    const { id } = req.params;
    if (!validarId(id, res)) return undefined;

    const { erro, detalhes, dados } = validarDadosTarefa(req.body, {
      isUpdate: true,
    });

    if (erro) {
      return res.status(400).json({ erro, detalhes });
    }

    const tarefaAtualizada = await Tarefa.findByIdAndUpdate(id, dados, {
      returnDocument: 'after',
      runValidators: true,
    });

    if (!tarefaAtualizada) {
      return res.status(404).json({ erro: 'Tarefa não encontrada.' });
    }

    return res.status(200).json(tarefaAtualizada);
  } catch (error) {
    return next(error);
  }
}

async function excluirTarefa(req, res, next) {
  try {
    const { id } = req.params;
    if (!validarId(id, res)) return undefined;

    const tarefaExcluida = await Tarefa.findByIdAndDelete(id);
    if (!tarefaExcluida) {
      return res.status(404).json({ erro: 'Tarefa não encontrada.' });
    }

    return res.status(200).json({
      mensagem: 'Tarefa excluída com sucesso.',
      tarefa: tarefaExcluida,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  criarTarefa,
  listarTarefas,
  buscarTarefaPorId,
  atualizarTarefa,
  excluirTarefa,
};
