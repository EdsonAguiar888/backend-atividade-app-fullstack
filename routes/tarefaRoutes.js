const express = require('express');
const {
  criarTarefa,
  listarTarefas,
  buscarTarefaPorId,
  atualizarTarefa,
  excluirTarefa,
} = require('../controllers/tarefaController');

const router = express.Router();

router.post('/', criarTarefa);
router.get('/', listarTarefas);
router.get('/:id', buscarTarefaPorId);
router.put('/:id', atualizarTarefa);
router.delete('/:id', excluirTarefa);

module.exports = router;
