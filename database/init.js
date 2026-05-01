/**
 * WAVE — Inicializador do banco
 *
 * Roda o schema.sql e cria os 5 usuários admin iniciais.
 * Uso:  npm run init-db
 */

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

const ADMIN_IDS = (process.env.ADMIN_IDS || '1,2,3,4,5')
  .split(',')
  .map(s => parseInt(s.trim(), 10))
  .filter(Number.isInteger);

async function main() {
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(' WAVE — Inicializando banco de dados');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

  // 1) Conecta sem database para criar caso não exista
  const root = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306', 10),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true,
  });

  console.log('✓ Conectado ao MySQL');

  // 2) Lê e executa o schema
  const schemaPath = path.join(__dirname, 'schema.sql');
  const schema = fs.readFileSync(schemaPath, 'utf8');
  await root.query(schema);
  console.log('✓ Schema importado (tabelas criadas/atualizadas)');

  await root.end();

  // 3) Reabre conectado no database
  const db = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306', 10),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'wave',
  });

  // 4) Cria os admins iniciais (IDs definidos em ADMIN_IDS)
  const defaultPassword = 'wave@admin'; // TROQUE ao primeiro login!
  const hash = await bcrypt.hash(defaultPassword, 10);

  console.log('\nCriando usuários admin iniciais…');

  for (const id of ADMIN_IDS) {
    const username = `admin${id}`;
    const role = id === 1 ? 'owner' : 'admin';
    try {
      await db.execute(
        `INSERT INTO wave_users (id, username, display_name, password_hash, role)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE role = VALUES(role)`,
        [id, username, `Admin ${id}`, hash, role]
      );
      console.log(`  ✓ ID ${id} → @${username} (${role})`);
    } catch (err) {
      console.log(`  ✗ ID ${id}: ${err.message}`);
    }
  }

  await db.end();

  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(' ✓ Banco inicializado com sucesso!');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(' Login inicial:');
  console.log(`   usuário: admin1, admin2, admin3, admin4, admin5`);
  console.log(`   senha:   ${defaultPassword}`);
  console.log('\n ⚠  TROQUE A SENHA assim que fizer o primeiro login!');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  process.exit(0);
}

main().catch(err => {
  console.error('\n✗ Erro:', err.message);
  process.exit(1);
});
