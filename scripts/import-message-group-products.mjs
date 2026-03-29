import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { createClient } from '@supabase/supabase-js'

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return
  const content = fs.readFileSync(filePath, 'utf8')
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue
    const eqIndex = line.indexOf('=')
    if (eqIndex === -1) continue
    const key = line.slice(0, eqIndex).trim()
    const value = line.slice(eqIndex + 1).trim()
    if (!process.env[key]) {
      process.env[key] = value
    }
  }
}

function parseCsv(text) {
  const rows = []
  let row = []
  let value = ''
  let inQuotes = false

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i]
    const next = text[i + 1]

    if (char === '"') {
      if (inQuotes && next === '"') {
        value += '"'
        i += 1
      } else {
        inQuotes = !inQuotes
      }
      continue
    }

    if (char === ',' && !inQuotes) {
      row.push(value)
      value = ''
      continue
    }

    if ((char === '\n' || char === '\r') && !inQuotes) {
      if (char === '\r' && next === '\n') i += 1
      row.push(value)
      rows.push(row)
      row = []
      value = ''
      continue
    }

    value += char
  }

  if (value.length || row.length) {
    row.push(value)
    rows.push(row)
  }

  return rows
}

function toNumber(input, fallback = 0) {
  const normalized = String(input ?? '')
    .replace(/[^0-9.]/g, '')
    .trim()
  const parsed = Number(normalized)
  return Number.isFinite(parsed) ? parsed : fallback
}

function slugify(input) {
  return String(input ?? '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function normalizeCategory(category) {
  return String(category ?? '')
    .split('-')
    .filter(Boolean)
    .join(' / ')
}

function buildDescription(record) {
  const parts = [record['Brand Desc'], record['Product Size'], record['Discount']]
    .map((item) => String(item ?? '').trim())
    .filter(Boolean)
  return parts.join(' | ')
}

function mapRow(record) {
  const productId = String(record['Product ID'] ?? '').trim()
  const brand = String(record.BrandName ?? '').trim()

  if (!productId) return null

  return {
    name: String(record['Product Name'] ?? '').trim() || productId,
    description: buildDescription(record),
    barcode: productId,
    price: toNumber(record.SellPrice, toNumber(record.MRP, 0)),
    category: normalizeCategory(record.Category) || 'Imported',
    stock: 50,
    image_url: null,
    is_active: true,
    import_source: 'message-group-product-csv',
    metadata: {
      brand,
      source_product_id: productId,
      mrp: toNumber(record.MRP, 0),
      currency: String(record.Currancy ?? '').trim() || 'Rs.',
      discount: String(record.Discount ?? '').trim(),
      category_raw: String(record.Category ?? '').trim(),
      size: String(record['Product Size'] ?? '').trim(),
      sku: slugify(`${brand}-${productId}`),
    },
  }
}

async function run() {
  const projectRoot = process.cwd()
  loadEnvFile(path.join(projectRoot, '.env'))

  const datasetPath = process.argv[2]

  if (!datasetPath) {
    throw new Error('Pass the extracted CSV path as the first argument.')
  }

  if (!fs.existsSync(datasetPath)) {
    throw new Error(`Dataset file not found: ${datasetPath}`)
  }

  const supabaseUrl = process.env.VITE_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl) {
    throw new Error('Missing VITE_SUPABASE_URL in .env')
  }

  if (!serviceRoleKey) {
    throw new Error('Missing SUPABASE_SERVICE_ROLE_KEY in your shell environment')
  }

  const csv = fs.readFileSync(datasetPath, 'utf8')
  const [headerRow, ...dataRows] = parseCsv(csv)
  const headers = headerRow.map((item) => item.trim())
  const mapped = dataRows
    .filter((row) => row.some((cell) => String(cell ?? '').trim()))
    .map((row) => Object.fromEntries(headers.map((header, index) => [header, row[index] ?? ''])))
    .map(mapRow)
    .filter(Boolean)

  const supabase = createClient(supabaseUrl, serviceRoleKey)

  const batchSize = 200
  let imported = 0

  for (let index = 0; index < mapped.length; index += batchSize) {
    const batch = mapped.slice(index, index + batchSize)
    const { error } = await supabase.from('products').upsert(batch, { onConflict: 'barcode' })
    if (error) {
      throw error
    }
    imported += batch.length
    console.log(`Imported ${imported}/${mapped.length} products`)
  }

  console.log(`Done. Imported or updated ${mapped.length} products from ${datasetPath}`)
}

run().catch((error) => {
  console.error(error.message || error)
  process.exit(1)
})
