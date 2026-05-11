import { createClient } from '@supabase/supabase-js'
import fs from 'node:fs/promises'
import { readFileSync } from 'node:fs'
import path from 'node:path'

function loadEnvFile() {
  try {
    const text = readFileSync('.env', 'utf8')
    for (const line of text.split(/\r?\n/)) {
      const trimmed = line.trim()
      if (!trimmed || trimmed.startsWith('#')) continue
      const index = trimmed.indexOf('=')
      if (index === -1) continue
      const key = trimmed.slice(0, index)
      const value = trimmed.slice(index + 1)
      process.env[key] ||= value
    }
  } catch {
    // .env 파일이 없으면 시스템 환경변수를 사용합니다.
  }
}

loadEnvFile()

const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!url || !serviceRoleKey) {
  console.error('SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY를 .env에 입력하세요.')
  process.exit(1)
}

const supabase = createClient(url, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false }
})

const recordsPath = path.resolve('data/companies.seed.json')
const records = JSON.parse(await fs.readFile(recordsPath, 'utf8'))
const chunkSize = 500
let imported = 0

for (let i = 0; i < records.length; i += chunkSize) {
  const chunk = records.slice(i, i + chunkSize).map((record) => ({
    source_key: record.source_key,
    source_file: record.source_file,
    source_row: record.source_row,
    data: record.data
  }))

  const { error } = await supabase
    .from('company_records')
    .upsert(chunk, { onConflict: 'source_key' })

  if (error) {
    console.error(error)
    process.exit(1)
  }
  imported += chunk.length
  console.log(`${imported}/${records.length} imported`)
}

console.log(`완료: ${imported}건 등록/갱신`)
