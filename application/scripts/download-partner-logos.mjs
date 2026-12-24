#!/usr/bin/env node
// scripts/download-partner-logos.mjs
// Downloads M15 RecommendationRail partner logos.
// Run once: `node scripts/download-partner-logos.mjs`
//
// Strategy per partner:
//   1. Try `/favicon.svg` and `/logo.svg` (SVG is best for 24px tiles).
//   2. Scrape homepage `<link rel="icon">` for any SVG entry.
//   3. Fall back to `/apple-touch-icon.png` (typically 180x180 PNG).
//   4. If a sized icon list exists in the homepage, pick the biggest PNG.
//   5. Last resort: `/favicon.ico` (browsers render it in img tags).
//
// Whatever extension wins, the script updates the matching `logoPath` field
// in src/lib/data/external-services.ts so the component picks it up.
//
// Failures are non-fatal — partners without findable logos fall back to
// lucide icons in the rail. The script reports clearly per partner.

import { writeFile, readFile, mkdir } from 'node:fs/promises'
import path from 'node:path'

const PARTNERS = [
  { slug: 'mortgage-broker', domain: 'www.lendi.com.au' },
  { slug: 'building-inspector', domain: 'www.jimsbuildinginspections.com.au' },
  { slug: 'conveyancer-direct', domain: 'www.settleeasy.com.au' },
  { slug: 'home-insurance-compare', domain: 'www.comparethemarket.com.au' },
]

const OUT_DIR = path.resolve('public/images/partners')
const DATA_FILE = path.resolve('src/lib/data/external-services.ts')

const UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 ' +
  '(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'

const FETCH_HEADERS = {
  'User-Agent': UA,
  Accept: 'image/svg+xml,image/png,image/x-icon,image/*;q=0.8,*/*;q=0.5',
}

async function fetchBytes(url) {
  try {
    const res = await fetch(url, { headers: FETCH_HEADERS, redirect: 'follow' })
    if (!res.ok) return null
    const ct = (res.headers.get('content-type') || '').toLowerCase()
    const buffer = Buffer.from(await res.arrayBuffer())
    if (buffer.length < 100) return null
    return { contentType: ct, buffer, finalUrl: res.url }
  } catch {
    return null
  }
}

async function fetchHtml(url) {
  try {
    const res = await fetch(url, {
      headers: { ...FETCH_HEADERS, Accept: 'text/html,application/xhtml+xml' },
      redirect: 'follow',
    })
    if (!res.ok) return null
    return await res.text()
  } catch {
    return null
  }
}

function parseIconLinks(html, baseUrl) {
  const out = []
  const linkRe = /<link\s+([^>]+)>/gi
  let m
  while ((m = linkRe.exec(html)) !== null) {
    const attrs = m[1]
    if (!/rel\s*=\s*["'][^"']*icon[^"']*["']/i.test(attrs)) continue
    const hrefMatch = /href\s*=\s*["']([^"']+)["']/i.exec(attrs)
    if (!hrefMatch) continue
    const typeMatch = /type\s*=\s*["']([^"']+)["']/i.exec(attrs)
    const sizesMatch = /sizes\s*=\s*["']([^"']+)["']/i.exec(attrs)
    try {
      out.push({
        href: new URL(hrefMatch[1], baseUrl).href,
        type: typeMatch ? typeMatch[1] : null,
        sizes: sizesMatch ? sizesMatch[1] : null,
      })
    } catch {
      // bad href URL, skip
    }
  }
  return out
}

function looksSvg(item) {
  return (
    (item.type && item.type.toLowerCase() === 'image/svg+xml') ||
    item.href.toLowerCase().endsWith('.svg')
  )
}

function looksPng(item) {
  return (
    (item.type && item.type.toLowerCase() === 'image/png') ||
    item.href.toLowerCase().endsWith('.png')
  )
}

function biggestPng(icons) {
  const pngs = icons.filter(looksPng)
  pngs.sort((a, b) => {
    const sizeA = a.sizes ? parseInt(a.sizes.split('x')[0], 10) || 0 : 0
    const sizeB = b.sizes ? parseInt(b.sizes.split('x')[0], 10) || 0 : 0
    return sizeB - sizeA
  })
  return pngs[0] || null
}

function contentMatchesExt(contentType, ext) {
  if (ext === 'svg') return contentType.includes('svg')
  if (ext === 'png') return contentType.includes('png')
  if (ext === 'ico') return contentType.includes('icon') || contentType.includes('octet-stream')
  return true
}

async function findLogo(partner) {
  const directCandidates = [
    { url: `https://${partner.domain}/favicon.svg`, ext: 'svg' },
    { url: `https://${partner.domain}/logo.svg`, ext: 'svg' },
    { url: `https://${partner.domain}/apple-touch-icon.png`, ext: 'png' },
    { url: `https://${partner.domain}/apple-touch-icon-180x180.png`, ext: 'png' },
    { url: `https://${partner.domain}/apple-touch-icon-precomposed.png`, ext: 'png' },
    { url: `https://${partner.domain}/favicon.ico`, ext: 'ico' },
  ]

  // 1. Direct candidates
  for (const c of directCandidates) {
    const r = await fetchBytes(c.url)
    if (r && contentMatchesExt(r.contentType, c.ext)) {
      return { ext: c.ext, buffer: r.buffer, source: c.url }
    }
  }

  // 2. Scrape homepage <link rel="icon"> entries
  const homepage = `https://${partner.domain}/`
  const html = await fetchHtml(homepage)
  if (!html) return null
  const icons = parseIconLinks(html, homepage)
  if (icons.length === 0) return null

  // Prefer SVG, then biggest PNG
  const svg = icons.find(looksSvg)
  if (svg) {
    const r = await fetchBytes(svg.href)
    if (r && contentMatchesExt(r.contentType, 'svg')) {
      return { ext: 'svg', buffer: r.buffer, source: svg.href }
    }
  }
  const png = biggestPng(icons)
  if (png) {
    const r = await fetchBytes(png.href)
    if (r && contentMatchesExt(r.contentType, 'png')) {
      return { ext: 'png', buffer: r.buffer, source: png.href }
    }
  }
  return null
}

async function updateDataFile(updates) {
  // updates: { slug: ext }
  let content = await readFile(DATA_FILE, 'utf8')
  for (const [slug, ext] of Object.entries(updates)) {
    const re = new RegExp(
      `(slug:\\s*'${slug}'[^}]*?logoPath:\\s*')[^']+(')`,
      'm'
    )
    const replacement = `$1/images/partners/${slug}.${ext}$2`
    if (!re.test(content)) {
      console.warn(
        `  warn: could not find logoPath line for slug='${slug}' to update`
      )
      continue
    }
    content = content.replace(re, replacement)
  }
  await writeFile(DATA_FILE, content, 'utf8')
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true })
  console.log(`Downloading ${PARTNERS.length} partner logos to ${OUT_DIR}\n`)

  const updates = {}
  const results = []

  for (const partner of PARTNERS) {
    const result = await findLogo(partner)
    if (!result) {
      console.log(`  ${partner.slug}: no logo found — falls back to lucide`)
      results.push({ slug: partner.slug, status: 'fallback' })
      continue
    }
    const outPath = path.join(OUT_DIR, `${partner.slug}.${result.ext}`)
    await writeFile(outPath, result.buffer)
    const sizeKb = (result.buffer.length / 1024).toFixed(1)
    console.log(
      `  ${partner.slug}: saved ${result.ext} (${sizeKb} KB) from ${result.source}`
    )
    updates[partner.slug] = result.ext
    results.push({ slug: partner.slug, status: 'saved', ext: result.ext })
  }

  if (Object.keys(updates).length > 0) {
    await updateDataFile(updates)
    console.log(`\nUpdated logoPath fields in src/lib/data/external-services.ts`)
  }

  console.log('\nSummary:')
  for (const r of results) {
    console.log(`  ${r.slug}: ${r.status}${r.ext ? ` (.${r.ext})` : ''}`)
  }
  console.log(
    '\nNext: pnpm dev → trigger a [[recommend:…]] rail and verify logos render.'
  )
}

main().catch((err) => {
  console.error('Fatal:', err)
  process.exit(1)
})
