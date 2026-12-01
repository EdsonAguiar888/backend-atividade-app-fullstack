const mongoose = require('mongoose');

const PRIORIDADES = ['baixa', 'media', 'alta'];
const STATUS_TAREFA = ['pendente', 'em_andamento', 'concluida'];

const tarefaSchema = new mongoose.Schema(
  {
    titulo: {
      type: String,
      required: [true, 'O título da tarefa é obrigatório.'],
      trim: true,
      maxlength: [150, 'O título deve ter no máximo 150 caracteres.'],
    },
    descricao: {
      type: String,
      trim: true,
      default: '',
      maxlength: [1000, 'A descrição deve ter no máximo 1000 caracteres.'],
    },
    prazo: {
      type: Date,
      default: null,
    },
    prioridade: {
      type: String,
      enum: {
        values: PRIORIDADES,
        message: 'Prioridade inválida. Valores aceitos: baixa, media, alta.',
      },
      default: 'media',
    },
    status: {
      type: String,
      enum: {
        values: STATUS_TAREFA,
        message:
          'Status inválido. Valores aceitos: pendente, em_andamento, concluida.',
      },
      default: 'pendente',
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

const Tarefa = mongoose.model('Tarefa', tarefaSchema);

module.exports = {
  Tarefa,
  PRIORIDADES,
  STATUS_TAREFA,
};
