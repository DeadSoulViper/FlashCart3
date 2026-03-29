import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { createClient } from '@supabase/supabase-js'

function normalizeBarcode(value) {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
}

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

function parseBarcodeAnnotations(xmlText) {
  const imageBlocks = [...xmlText.matchAll(/<image id="(\d+)" name="([^"]+)"[\s\S]*?<attribute name="Code">([^<]+)<\/attribute>[\s\S]*?<\/image>/g)]

  return imageBlocks.map(([, imageId, imageName, code], index) => ({
    name: `Scan Item ${String(index + 1).padStart(2, '0')}`,
    description: `Barcode sample imported from archive (2).zip (${imageName})`,
    barcode: normalizeBarcode(code),
    price: 199 + index * 25,
    category: 'Barcode Samples',
    stock: 250,
    image_url: null,
    is_active: true,
    import_source: 'barcode-image-annotations',
    metadata: {
      image_id: Number(imageId),
      image_name: imageName,
      dataset: 'archive-2',
      raw_code: code.trim(),
      normalized_barcode: normalizeBarcode(code),
    },
  }))
}

async function run() {
  const projectRoot = process.cwd()
  loadEnvFile(path.join(projectRoot, '.env'))

  const extractedFolder = process.argv[2]

  if (!extractedFolder) {
    throw new Error('Pass the extracted dataset folder path as the first argument.')
  }

  const annotationsPath = path.join(extractedFolder, 'annotations.xml')
  if (!fs.existsSync(annotationsPath)) {
    throw new Error(`annotations.xml not found in ${extractedFolder}`)
  }

  const supabaseUrl = process.env.VITE_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl) throw new Error('Missing VITE_SUPABASE_URL in .env')
  if (!serviceRoleKey) throw new Error('Missing SUPABASE_SERVICE_ROLE_KEY in your shell environment')

  const xml = fs.readFileSync(annotationsPath, 'utf8')
  const products = parseBarcodeAnnotations(xml)
  if (!products.length) throw new Error('No barcode annotations were found in annotations.xml')

  const supabase = createClient(supabaseUrl, serviceRoleKey)

  const { error: removeOldError } = await supabase
    .from('products')
    .delete()
    .in('import_source', ['message-group-product-csv', 'barcode-image-annotations'])

  if (removeOldError) throw removeOldError

  const { error: insertError } = await supabase.from('products').upsert(products, { onConflict: 'barcode' })
  if (insertError) throw insertError

  console.log(`Done. Replaced previous imported dataset with ${products.length} barcode sample products.`)
}

run().catch((error) => {
  console.error(error.message || error)
  process.exit(1)
})
