const { DatabaseSync } = require('node:sqlite')
const path = require('node:path')

function openLog(directory) {
  const db = new DatabaseSync(path.join(directory, 'joins.sqlite'))
  db.exec(`CREATE TABLE IF NOT EXISTS joins (
    nickname TEXT NOT NULL,
    joined_at INTEGER NOT NULL
  )`)
  const insert = db.prepare('INSERT INTO joins VALUES (?, ?)')
  return {
    record(name) { insert.run(name, Date.now()) },
    close() { db.close() }
  }
}

module.exports = openLog

if (require.main === module) {
  const directory = process.env.STATE_DIRECTORY || '/var/lib/pvc-village'
  const db = new DatabaseSync(path.join(directory, 'joins.sqlite'), { readOnly: true })
  const time = new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'medium'
  })
  const rows = db.prepare('SELECT * FROM joins ORDER BY rowid DESC LIMIT ?').all(Number(process.argv[2] || 50))
  console.table(rows.map(row => ({ Nome: row.nickname, 'Horário de Brasília': time.format(row.joined_at) })))
  db.close()
}
