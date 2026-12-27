import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { createClient } from '@libsql/client'
import { drizzle } from 'drizzle-orm/libsql'
import { migrate } from 'drizzle-orm/libsql/migrator'
import { sql } from 'drizzle-orm'

export async function openDatabase(directory: string) {
  mkdirSync(directory, { recursive: true })
  // Keep PRAGMA settings on the single connection shared by the app and its job runner.
  const client = createClient({ url: 'file:' + join(directory, 'journey.sqlite').replaceAll('\\', '/'), concurrency: 1 })
  const db = drizzle(client)
  try {
    await db.run(sql`PRAGMA journal_mode = WAL`)
    await migrate(db, { migrationsFolder: 'server/migrations' })
    await client.execute('PRAGMA foreign_keys = ON')
    const startup = await db.get<{ starts: number }>(
      sql`UPDATE runtime SET starts = starts + 1 WHERE id = 1 RETURNING starts`,
    )
    if (!startup) throw new Error('Missing runtime record')
    return {
      client,
      starts: startup.starts,
      ready: async () => Boolean(await db.get(sql`SELECT 1 FROM runtime WHERE id = 1`)),
      close: () => client.close(),
    }
  } catch (error) {
    client.close()
    throw error
  }
}
