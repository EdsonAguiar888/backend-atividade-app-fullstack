# Gerenciador de Tarefas — Backend (API REST)

API REST desenvolvida em **Node.js**, **Express** e **MongoDB (Mongoose)** para o projeto acadêmico **Gerenciador de Tarefas**. Responsável pela persistência, validação dos dados e exposição dos endpoints consumidos pelo aplicativo mobile em React Native (Expo).

---

## Dados do Projeto

- **Nome do pacote:** `gerenciador-tarefas-backend`
- **Versão:** `1.0.0`
- **Porta padrão:** `3000` (configurável via variável `PORT`)
- **Tecnologias e dependências:**
  - **Node.js** + **Express** (`^5.3.0`)
  - **MongoDB** com **Mongoose** (`^9.13.1`)
  - **CORS** (`^2.8.6`)
  - **dotenv** (`^18.0.10`)
  - **nodemon** (`^3.1.14`, dependência de desenvolvimento)

---

## Estrutura do Backend

```text
backend-atividade-app-fullstack/
├── config/
│   └── database.js          # Conexão com o MongoDB usando MONGODB_URI
├── controllers/
│   └── tarefaController.js  # Regras de CRUD, validação de entrada e códigos HTTP
├── models/
│   └── Tarefa.js            # Schema Mongoose da entidade Tarefa e enums permitidos
├── routes/
│   └── tarefaRoutes.js      # Mapeamento das rotas REST em /api/tarefas
├── tests/
│   ├── tarefa.test.js       # Testes HTTP e de validação (com persistência em memória)
│   └── integracao.test.js   # Testes reais de CRUD e validação contra o MongoDB do .env
├── .env.example             # Modelo das variáveis de ambiente
├── .gitignore               # Ignora node_modules/, .env e logs
├── app.js                   # Configuração do Express, CORS, rotas e middlewares de erro
├── package.json             # Dependências e scripts npm
└── server.js                # Carrega o .env, conecta ao banco e inicia o servidor HTTP
```

### Responsabilidade dos módulos
- **`server.js`**: carrega as variáveis de ambiente com `dotenv`, chama `conectarBanco()` e só então inicia o servidor Express na porta `PORT` (padrão `3000`). Caso a conexão com o banco falhe, o processo é encerrado com erro.
- **`app.js`**: configura `cors()`, `express.json()`, expõe a rota de status `GET /`, registra `/api/tarefas`, trata rotas inexistentes (`404`) e centraliza erros (`SyntaxError` de JSON malformado, `ValidationError`, `CastError` e erros internos `500`).
- **`config/database.js`**: centraliza a conexão com o MongoDB via Mongoose.
- **`models/Tarefa.js`**: define o schema da coleção `tarefas` com `timestamps: true` (`createdAt` e `updatedAt`) e `versionKey: false`.
- **`controllers/tarefaController.js`**: implementa a validação de payload (`validarDadosTarefa`), validação de `ObjectId` (`validarId`) e as operações CRUD.
- **`routes/tarefaRoutes.js`**: define os endpoints `/`, `/:id` montados sob `/api/tarefas`.

---

## Como Funciona a Conexão com o Banco de Dados

A conexão é feita em [`config/database.js`](config/database.js) pela função `conectarBanco()`:

1. Lê a string de conexão a partir da variável de ambiente `process.env.MONGODB_URI`.
2. Valida se `MONGODB_URI` está preenchida; se estiver ausente ou vazia, lança um erro explícito orientando a verificar o `.env`.
3. Executa `await mongoose.connect(uri.trim())`.
4. Na rota raiz `GET /`, o backend informa o estado atual da conexão consultando `mongoose.connection.readyState === 1` (`"conectado"` ou `"desconectado"`).

### Configuração do `.env`

Crie o arquivo `.env` na raiz do backend a partir do `.env.example`:

```powershell
Copy-Item .env.example .env
```

#### Opção 1: MongoDB Local
Com o serviço do MongoDB ativo na sua máquina:
```env
PORT=3000
MONGODB_URI=mongodb://127.0.0.1:27017/gerenciador_tarefas
```

#### Opção 2: MongoDB Atlas (Nuvem)
1. Crie um cluster no MongoDB Atlas e um usuário em **Database Access**.
2. Libere seu IP em **Network Access**.
3. Copie a connection string e configure no `.env`:
```env
PORT=3000
MONGODB_URI=mongodb+srv://<usuario>:<senha>@<cluster>.mongodb.net/gerenciador_tarefas?retryWrites=true&w=majority
```

---

## Modelo da Entidade `Tarefa`

| Campo | Tipo | Obrigatório | Regras / Padrão |
| :--- | :--- | :--- | :--- |
| `titulo` | `String` | Sim | Não pode ser vazio; `trim: true`; máx. 150 caracteres |
| `descricao` | `String` | Não | Padrão `""`; `trim: true`; máx. 1000 caracteres |
| `prazo` | `Date` | Não | Data válida ou `null` |
| `prioridade` | `String` | Não | Enum: `baixa`, `media`, `alta` (padrão: `media`) |
| `status` | `String` | Não | Enum: `pendente`, `em_andamento`, `concluida` (padrão: `pendente`) |
| `createdAt` | `Date` | Automático | Gerado pelo Mongoose (`timestamps: true`) |
| `updatedAt` | `Date` | Automático | Atualizado pelo Mongoose (`timestamps: true`) |

---

## Rotas da API

| Método | Rota | Descrição | Códigos HTTP |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Verifica se a API e o banco estão ativos | `200` |
| `POST` | `/api/tarefas` | Cadastra uma nova tarefa | `201`, `400`, `500` |
| `GET` | `/api/tarefas` | Lista tarefas (aceita `?status=` e `?prioridade=`) | `200`, `400`, `500` |
| `GET` | `/api/tarefas/:id` | Busca uma tarefa pelo ID | `200`, `400`, `404`, `500` |
| `PUT` | `/api/tarefas/:id` | Atualiza uma tarefa existente | `200`, `400`, `404`, `500` |
| `DELETE` | `/api/tarefas/:id` | Exclui uma tarefa pelo ID | `200`, `400`, `404`, `500` |

### Exemplos de Requisição

**Cadastrar (`POST /api/tarefas`):**
```json
{
  "titulo": "Entregar projeto Full Stack",
  "descricao": "Testar CRUD completo com Expo e MongoDB",
  "prazo": "2026-12-15T12:00:00.000Z",
  "prioridade": "alta",
  "status": "pendente"
}
```

**Atualizar (`PUT /api/tarefas/:id`):**
```json
{
  "status": "concluida"
}
```

---

## Como Rodar o Projeto

### 1. Instalar as dependências
```bash
npm install
```

### 2. Configurar as variáveis de ambiente
Crie o arquivo `.env` conforme a seção de configuração acima (`PORT` e `MONGODB_URI`).

### 3. Executar o servidor
- **Modo desenvolvimento (com recarregamento automático via `nodemon`):**
  ```bash
  npm run dev
  ```
- **Modo produção:**
  ```bash
  npm start
  ```

A API ficará disponível em `http://localhost:3000` (e acessível na rede local pelo IP da máquina na porta `3000`).

### 4. Executar os testes
- **Testes HTTP e de validação (sem depender de banco ativo):**
  ```bash
  npm test
  ```
- **Testes de integração reais contra o MongoDB configurado no `.env`:**
  ```bash
  npm run test:db
  ```
