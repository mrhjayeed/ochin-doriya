import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from './pool.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function runMigrations(): Promise<void> {
  const schemaPath = path.resolve(__dirname, '../../src/db/schema.sql');
  const fallbackPath = path.resolve(__dirname, 'schema.sql');

  let sql: string;
  try {
    sql = await readFile(fallbackPath, 'utf8');
  } catch {
    sql = await readFile(schemaPath, 'utf8');
  }

  await pool.query(sql);
}

const isDirectExecution =
  process.argv[1] !== undefined &&
  path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectExecution) {
  runMigrations()
    .then(async () => {
      console.log('Database migration completed successfully.');
      await pool.end();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('Database migration failed:', err);
      await pool.end();
      process.exit(1);
    });
}
