const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

// Em produção no Railway, usar /data (volume persistente)
// Em dev, usar ./data local
const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'data', 'exittus.db');

// Garante que o diretório existe
const dir = path.dirname(DB_PATH);
if (!fs.existsSync(dir)) {
  fs.mkdirSync(dir, { recursive: true });
}

const db = new Database(DB_PATH);

// WAL mode: melhor performance para leituras simultâneas
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

function initDB() {
  db.exec(`
    -- Usuários do sistema
    CREATE TABLE IF NOT EXISTS users (
      id          TEXT PRIMARY KEY,
      name        TEXT NOT NULL,
      email       TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role        TEXT NOT NULL DEFAULT 'analyst',
      active      INTEGER NOT NULL DEFAULT 1,
      created_at  TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Clientes (CRM)
    CREATE TABLE IF NOT EXISTS clients (
      id            TEXT PRIMARY KEY,
      name          TEXT NOT NULL,
      cnpj          TEXT,
      segment       TEXT,
      classification TEXT NOT NULL DEFAULT 'B',
      status        TEXT NOT NULL DEFAULT 'active',
      responsible   TEXT,
      monthly_fee   REAL NOT NULL DEFAULT 0,
      start_date    TEXT,
      notes         TEXT,
      created_by    TEXT,
      created_at    TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at    TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (created_by) REFERENCES users(id)
    );

    -- Histórico de contatos por cliente
    CREATE TABLE IF NOT EXISTS contacts (
      id          TEXT PRIMARY KEY,
      client_id   TEXT NOT NULL,
      type        TEXT NOT NULL DEFAULT 'WhatsApp',
      description TEXT NOT NULL,
      date        TEXT NOT NULL,
      created_by  TEXT,
      created_at  TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE,
      FOREIGN KEY (created_by) REFERENCES users(id)
    );

    -- Indicadores mensais (KPIs)
    CREATE TABLE IF NOT EXISTS kpis (
      id                TEXT PRIMARY KEY,
      month             INTEGER NOT NULL,
      year              INTEGER NOT NULL,
      label             TEXT NOT NULL,
      new_clients       INTEGER NOT NULL DEFAULT 0,
      total_clients     INTEGER NOT NULL DEFAULT 0,
      revenue           REAL NOT NULL DEFAULT 0,
      avg_response_time REAL NOT NULL DEFAULT 0,
      delivery_on_time  REAL NOT NULL DEFAULT 0,
      kickoff_rate      REAL NOT NULL DEFAULT 0,
      churn_count       INTEGER NOT NULL DEFAULT 0,
      inadimplencia     REAL NOT NULL DEFAULT 0,
      retrabalho_count  INTEGER NOT NULL DEFAULT 0,
      pops_created      INTEGER NOT NULL DEFAULT 0,
      created_by        TEXT,
      created_at        TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at        TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(month, year),
      FOREIGN KEY (created_by) REFERENCES users(id)
    );

    -- Índices para consultas rápidas
    CREATE INDEX IF NOT EXISTS idx_clients_status         ON clients(status);
    CREATE INDEX IF NOT EXISTS idx_clients_classification  ON clients(classification);
    CREATE INDEX IF NOT EXISTS idx_clients_responsible     ON clients(responsible);
    CREATE INDEX IF NOT EXISTS idx_contacts_client         ON contacts(client_id);
    CREATE INDEX IF NOT EXISTS idx_kpis_month_year         ON kpis(year, month);
  `);

  console.log(`Banco de dados iniciado: ${DB_PATH}`);
}

module.exports = { db, initDB };
