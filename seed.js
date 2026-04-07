/**
 * seed.js — Cria usuários iniciais e dados de exemplo no banco.
 * 
 * Uso:
 *   node seed.js          → cria usuários + dados de exemplo
 *   node seed.js --users  → cria apenas usuários
 * 
 * Execute apenas uma vez após o deploy. Pode rodar novamente sem
 * duplicar dados (usa INSERT OR IGNORE).
 */

require('dotenv').config();
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { db, initDB } = require('./database');

initDB();

const uid = () => crypto.randomUUID();
const MESES = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
const label = (m, y) => `${MESES[m - 1]}/${String(y).slice(2)}`;

const soUsers = process.argv.includes('--users');

console.log('\n=== Exittus — Seed do Banco de Dados ===\n');

// ─── USUÁRIOS ────────────────────────────────────────────────────────────────
const usuarios = [
  { name: 'Admin Exittus', email: 'admin@exittus.com.br', password: 'Admin@2026', role: 'admin' },
  { name: 'Ana',           email: 'ana@exittus.com.br',   password: 'Exittus@123', role: 'analyst' },
  { name: 'Carlos',        email: 'carlos@exittus.com.br',password: 'Exittus@123', role: 'analyst' },
  { name: 'Maria',         email: 'maria@exittus.com.br', password: 'Exittus@123', role: 'analyst' },
];

const insertUser = db.prepare(
  'INSERT OR IGNORE INTO users (id, name, email, password_hash, role) VALUES (?, ?, ?, ?, ?)'
);

usuarios.forEach(u => {
  const hash = bcrypt.hashSync(u.password, 12);
  const result = insertUser.run(uid(), u.name, u.email.toLowerCase(), hash, u.role);
  if (result.changes > 0) {
    console.log(`✓ Usuário criado: ${u.email}  [senha: ${u.password}]`);
  } else {
    console.log(`- Usuário já existe: ${u.email}`);
  }
});

if (soUsers) {
  console.log('\nSeed de usuários concluído.\n');
  process.exit(0);
}

// ─── CLIENTES ─────────────────────────────────────────────────────────────────
const adminUser = db.prepare("SELECT id FROM users WHERE role = 'admin' LIMIT 1").get();

const clientes = [
  { name: 'Farmácia Central Ltda',    cnpj: '12.345.678/0001-90', segment: 'Comércio',    classification: 'A', status: 'active',  responsible: 'Ana',    monthly_fee: 1800, start_date: '2021-03', notes: 'Cliente exemplar. Baixo consumo de tempo operacional.' },
  { name: 'Tech Solutions Ltda',       cnpj: '98.765.432/0001-10', segment: 'Serviços TI', classification: 'A', status: 'active',  responsible: 'Carlos', monthly_fee: 2400, start_date: '2020-06', notes: 'Crescendo rápido. Revisar honorários em abril.' },
  { name: 'Mercadão do Povo',          cnpj: '11.222.333/0001-44', segment: 'Comércio',    classification: 'B', status: 'at-risk', responsible: 'Ana',    monthly_fee: 1200, start_date: '2022-01', notes: 'Atrasa documentos todo mês. Aplicar taxa extra.' },
  { name: 'Construtora Nordata',       cnpj: '44.555.666/0001-77', segment: 'Construção',  classification: 'B', status: 'active',  responsible: 'Carlos', monthly_fee: 1600, start_date: '2023-03', notes: '' },
  { name: 'João Silva MEI',            cnpj: '55.666.777/0001-88', segment: 'Serviços',    classification: 'C', status: 'at-risk', responsible: 'Maria',  monthly_fee: 280,  start_date: '2024-01', notes: 'Sem contato há 45 dias. Risco de churn.' },
  { name: 'Clínica Bem Estar',         cnpj: '66.777.888/0001-99', segment: 'Saúde',       classification: 'A', status: 'active',  responsible: 'Ana',    monthly_fee: 3200, start_date: '2019-11', notes: 'Potencial para consultoria tributária.' },
  { name: 'Auto Peças Brasília',       cnpj: '77.888.999/0001-55', segment: 'Comércio',    classification: 'B', status: 'active',  responsible: 'Carlos', monthly_fee: 950,  start_date: '2023-07', notes: '' },
  { name: 'Restaurante Sabor & Arte',  cnpj: '88.999.000/0001-66', segment: 'Alimentação', classification: 'C', status: 'active',  responsible: 'Maria',  monthly_fee: 450,  start_date: '2025-01', notes: 'Cliente novo. Kick-off realizado em março.' },
];

const insertClient = db.prepare(`
  INSERT OR IGNORE INTO clients
    (id, name, cnpj, segment, classification, status, responsible, monthly_fee, start_date, notes, created_by)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

let clientesIds = {};
clientes.forEach(c => {
  const id = uid();
  const result = insertClient.run(
    id, c.name, c.cnpj, c.segment, c.classification,
    c.status, c.responsible, c.monthly_fee, c.start_date,
    c.notes, adminUser?.id
  );
  if (result.changes > 0) {
    clientesIds[c.name] = id;
    console.log(`✓ Cliente criado: ${c.name}`);
  }
});

// Contatos de exemplo
const insertContact = db.prepare(
  'INSERT OR IGNORE INTO contacts (id, client_id, type, description, date, created_by) VALUES (?, ?, ?, ?, ?, ?)'
);
const contatos = [
  { client: 'Farmácia Central Ltda',   type: 'WhatsApp', desc: 'Enviou todos os documentos do mês no prazo.',      date: '2026-03-20' },
  { client: 'Tech Solutions Ltda',      type: 'E-mail',   desc: 'Solicitou análise de distribuição de lucros.',     date: '2026-03-15' },
  { client: 'Mercadão do Povo',         type: 'Telefone', desc: 'Reclamou do prazo de entrega do balanço.',         date: '2026-03-01' },
  { client: 'João Silva MEI',           type: 'WhatsApp', desc: 'Não respondeu solicitação de documentos fiscais.', date: '2026-02-10' },
  { client: 'Clínica Bem Estar',        type: 'Reunião',  desc: 'Reunião trimestral de resultados realizada.',      date: '2026-03-22' },
  { client: 'Restaurante Sabor & Arte', type: 'WhatsApp', desc: 'Dúvida sobre nota fiscal de serviço.',             date: '2026-03-18' },
];
contatos.forEach(ct => {
  const clientId = clientesIds[ct.client];
  if (clientId) {
    insertContact.run(uid(), clientId, ct.type, ct.desc, ct.date, adminUser?.id);
  }
});

// ─── KPIS ────────────────────────────────────────────────────────────────────
const kpis = [
  { month: 10, year: 2025, newClients: 3, totalClients: 48, revenue: 52000, avgResponseTime: 28, deliveryOnTime: 88, kickoffRate: 67, churnCount: 1, inadimplencia: 1200, retrabalhoCount: 8, popsCreated: 1 },
  { month: 11, year: 2025, newClients: 4, totalClients: 51, revenue: 54500, avgResponseTime: 24, deliveryOnTime: 90, kickoffRate: 75, churnCount: 0, inadimplencia: 900,  retrabalhoCount: 6, popsCreated: 2 },
  { month: 12, year: 2025, newClients: 2, totalClients: 52, revenue: 55000, avgResponseTime: 22, deliveryOnTime: 91, kickoffRate:100, churnCount: 1, inadimplencia: 1500, retrabalhoCount: 5, popsCreated: 1 },
  { month:  1, year: 2026, newClients: 5, totalClients: 56, revenue: 58200, avgResponseTime: 21, deliveryOnTime: 93, kickoffRate:100, churnCount: 1, inadimplencia: 800,  retrabalhoCount: 4, popsCreated: 3 },
  { month:  2, year: 2026, newClients: 3, totalClients: 58, revenue: 60100, avgResponseTime: 19, deliveryOnTime: 94, kickoffRate:100, churnCount: 1, inadimplencia: 600,  retrabalhoCount: 3, popsCreated: 4 },
  { month:  3, year: 2026, newClients: 4, totalClients: 61, revenue: 63400, avgResponseTime: 17, deliveryOnTime: 96, kickoffRate:100, churnCount: 1, inadimplencia: 400,  retrabalhoCount: 2, popsCreated: 4 },
];

const insertKpi = db.prepare(`
  INSERT OR IGNORE INTO kpis (
    id, month, year, label,
    new_clients, total_clients, revenue,
    avg_response_time, delivery_on_time, kickoff_rate,
    churn_count, inadimplencia, retrabalho_count, pops_created, created_by
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

kpis.forEach(k => {
  const result = insertKpi.run(
    uid(), k.month, k.year, label(k.month, k.year),
    k.newClients, k.totalClients, k.revenue,
    k.avgResponseTime, k.deliveryOnTime, k.kickoffRate,
    k.churnCount, k.inadimplencia, k.retrabalhoCount, k.popsCreated,
    adminUser?.id
  );
  if (result.changes > 0) {
    console.log(`✓ KPI criado: ${label(k.month, k.year)}`);
  }
});

// ─── RESUMO ───────────────────────────────────────────────────────────────────
console.log('\n=== Seed concluído ===\n');
console.log('Acesse o sistema com:\n');
usuarios.forEach(u => {
  console.log(`  ${u.role === 'admin' ? '[ADMIN]   ' : '[ANALISTA]'} ${u.email}  /  ${u.password}`);
});
console.log('\n⚠  Troque todas as senhas após o primeiro acesso!\n');
