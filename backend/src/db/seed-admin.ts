import { Pool } from 'pg'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { createPglitePool } from './pglite-pool'
import { hashPassword } from '../lib/password'

const email = process.env.ADMIN_EMAIL?.trim().toLowerCase()
const password = process.env.ADMIN_PASSWORD
if (!email || !password || password.length < 12) {
  throw new Error(
    'Set ADMIN_EMAIL and an ADMIN_PASSWORD of at least 12 characters before seeding the admin account',
  )
}

const usePglite = process.env.USE_PGLITE === 'true' || !process.env.DATABASE_URL
const dbUrl = process.env.DATABASE_URL ?? ''
const isLocalDb = /^(postgres(ql)?:\/\/)?([^:@]+(:[^@]*)?@)?(localhost|127\.0\.0\.1|db)(:|\/|$)/i.test(dbUrl)
const needsSsl = !isLocalDb || /sslmode=(require|verify-ca|verify-full)/i.test(dbUrl)
const pool = usePglite
  ? createPglitePool(process.env.PGLITE_DIR || resolve(process.cwd(), '.pglite'))
  : new Pool({ connectionString: dbUrl, ...(needsSsl ? { ssl: { rejectUnauthorized: false } } : {}) })

try {
  await pool.query({ text: await readFile(new URL('./schema.sql', import.meta.url), 'utf8') })
  const hash = await hashPassword(password)
  const updated = await pool.query(
    `update users set password_hash=$2,role='admin' where lower(email)=$1`,
    [email, hash],
  )
  if (!updated.rowCount) {
    await pool.query(
      `insert into users(id,email,name,password_hash,role) values($1,$2,'Match Admin',$3,'admin')`,
      [crypto.randomUUID(), email, hash],
    )
  }
  console.log(`Admin account is ready for ${email} (${usePglite ? 'PGlite' : 'PostgreSQL'})`)
} finally {
  await pool.end()
}
