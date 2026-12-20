import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { LEARN_PATHS, APP_PATHS, getAppScreen } from '../src/appRoutes.js'

const html = (await readFile(new URL('../dist/panchang/bengaluru/index.html', import.meta.url), 'utf8')).replaceAll('<!-- -->', '')

test('production HTML contains the answer and exact snapshot date before JavaScript', () => {
  assert.match(html, /<h1[^>]*>Bengaluru Panchang<\/h1>/)
  assert.match(html, /Pancha Anga/)
  assert.match(html, /Following moonset|Moonset/)
  assert.match(html, /<time dateTime="\d{4}-\d{2}-\d{2}">/)
  assert.ok(!html.includes('<!--panchang-html-->'))
  const json = html.match(/<script id="panchang-data" type="application\/json">([\s\S]*?)<\/script>/)[1]
  const snapshot = JSON.parse(json)
  assert.ok(snapshot.tithi)
  assert.match(html, new RegExp(snapshot.dateKey))
})

test('public page has a single self canonical and unique metadata', () => {
  assert.equal([...html.matchAll(/rel="canonical"/g)].length, 1)
  assert.match(html, /rel="canonical" href="https:\/\/chandrapanchang.app\/panchang\/bengaluru"/)
  assert.match(html, /<title>Bengaluru Panchang/)
  assert.match(html, /property="og:url" content="https:\/\/chandrapanchang.app\/panchang\/bengaluru"/)
})

test('rendered no-moonrise day still shows its civil-day moonset', async () => {
  const { render } = await import('../dist-ssr/city-panchang.js')
  const { html: markup, data } = render('bengaluru', '2026-12-01')
  const snapshot = JSON.parse(data)
  assert.equal(snapshot.moonrise, null)
  assert.ok(snapshot.moonset)
  assert.ok(markup.includes('No moonrise on this date'))
  assert.ok(markup.includes('12:27 PM'))
  assert.ok(markup.includes('1 Dec'))
  assert.ok(!markup.includes('Following moonset'))
})

test('built local asset references resolve', async () => {
  const assets = [...html.matchAll(/(?:src|href)="(\/assets\/[^"?#]+)"/g)].map(match => match[1])
  assert.ok(assets.length >= 2)
  for (const asset of assets) assert.ok((await readFile(new URL(`../dist${asset}`, import.meta.url))).length)
})

test('public entry does not pull the personalised app or Firebase bundle', () => {
  assert.ok(!/\/assets\/main-/.test(html))
  assert.match(html, /\/assets\/entry-city-panchang-/)
  assert.doesNotMatch(html, /href="\/#settings"/)
  assert.match(html, /href="\/calendar"/)
  assert.match(html, /href="\/learn\/panchang-basics#pancha-anga"/)
})


test('all enabled city pages have local content, unique metadata, and correct snapshots', async () => {
  const { PUBLIC_PANCHANG_CITIES } = await import('../src/publicPanchangCities.js')
  const { getCityPanchang } = await import('../src/cityPanchang.js')
  const config = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url), 'utf8'))
  const sitemap = await readFile(new URL('../dist/sitemap.xml', import.meta.url), 'utf8')
  const robots = await readFile(new URL('../dist/robots.txt', import.meta.url), 'utf8')
  for (const city of PUBLIC_PANCHANG_CITIES) {
    const page = (await readFile(new URL(`../dist${city.path}/index.html`, import.meta.url), 'utf8')).replaceAll('<!-- -->', '')
    const snapshot = JSON.parse(page.match(/<script id="panchang-data" type="application\/json">([\s\S]*?)<\/script>/)[1])
    assert.equal(snapshot.citySlug, city.slug)
    assert.deepEqual(snapshot, getCityPanchang(city.slug, snapshot.dateKey))
    assert.ok(page.includes(`<title>${city.name} Panchang`))
    assert.match(page, new RegExp(`<h1[^>]*>${city.name} Panchang</h1>`))
    assert.ok(page.includes(`rel="canonical" href="https://chandrapanchang.app${city.path}"`))
    assert.ok(page.includes(`${city.lat.toFixed(4)}° N`))
    assert.ok(page.includes('Go to homepage'))
    assert.ok(config.rewrites.some(route => route.source === city.path && route.destination === city.path + '/index.html'))
    assert.ok(sitemap.includes('https://chandrapanchang.app' + city.path))
  }
  assert.equal([...sitemap.matchAll(/<loc>/g)].length, PUBLIC_PANCHANG_CITIES.length + Object.keys(APP_PATHS).length + LEARN_PATHS.length + 1)
  assert.ok(!sitemap.includes('/panchang/unknown'))
  assert.ok(robots.includes('Sitemap: https://chandrapanchang.app/sitemap.xml'))
})

test('each main menu route contains a distinct snapshot and links to the other routes', async () => {
  const config = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url), 'utf8'))
  const sitemap = await readFile(new URL('../dist/sitemap.xml', import.meta.url), 'utf8')
  const robots = await readFile(new URL('../dist/robots.txt', import.meta.url), 'utf8')
  const root = await readFile(new URL('../dist/index.html', import.meta.url), 'utf8')
  const content = {
    panchang: /<h1>Daily Panchang<\/h1>[\s\S]*<dt>Tithi<\/dt>/,
    calendar: /<h1>Hindu Calendar<\/h1>[\s\S]*<tbody><tr>/,
    events: /<h1>Hindu Festivals, Vrats & Eclipses<\/h1>[\s\S]*<ul><li><time /,
    learn: /<h1[^>]*>A Gentle Guide To Panchang Terms<\/h1>/,
    muhurat: /<h1>Muhurat \(Muhurtam\)<\/h1>[\s\S]*Hyderabad · Telugu Amavasyant[\s\S]*Vivaham/,
  }
  const titles = new Set()
  for (const [screen, path] of Object.entries(APP_PATHS)) {
    const page = await readFile(new URL(`../dist${path}/index.html`, import.meta.url), 'utf8')
    const canonical = `https://chandrapanchang.app${path}`
    assert.equal(getAppScreen(path), screen)
    assert.equal(getAppScreen(path + '/'), screen)
    assert.match(page, content[screen])
    assert.equal([...page.matchAll(/rel="canonical"/g)].length, 1)
    assert.ok(page.includes(`rel="canonical" href="${canonical}"`))
    titles.add(page.match(/<title>([^<]+)<\/title>/)[1])
    assert.ok(sitemap.includes(`<loc>${canonical}</loc>`))
    assert.ok(robots.split('\n').includes(`Allow: ${path}`))
    assert.ok(config.rewrites.some(route => route.source === path && route.destination === `${path}/index.html`))
    for (const target of Object.values(APP_PATHS)) assert.ok(page.includes(`href="${target}"`))
    if (screen === 'panchang') assert.equal(root, page)
  }
  assert.equal(titles.size, Object.keys(APP_PATHS).length)
  assert.ok(!sitemap.includes('<loc>https://chandrapanchang.app/</loc>'))
  assert.equal(getAppScreen('/panchang/bengaluru'), undefined)
})

test('each app page has a dark background and shows its snapshot only with JavaScript disabled', async () => {
  const snapshots = {
    '/': /<dt>Tithi<\/dt>/,
    [APP_PATHS.panchang]: /<dt>Tithi<\/dt>/,
    [APP_PATHS.calendar]: /<tbody><tr>[\s\S]*<a href="\/downloads\/calendar-2027\//,
    [APP_PATHS.events]: /<ul><li><time /,
    [APP_PATHS.muhurat]: /Full 2027 Hyderabad ceremony windows in IST[\s\S]*2027-12-31/,
  }
  for (const [path, content] of Object.entries(snapshots)) {
    const page = await readFile(new URL(`../dist${path === '/' ? '' : path}/index.html`, import.meta.url), 'utf8')
    assert.match(page, /<style>html \{ background-color: #0B1020; \}<\/style>/)
    const body = page.match(/<body>\s*([\s\S]*?)\s*<\/body>/)[1]
    const fallback = body.match(/^<div id="root"><\/div>\s*<noscript>(<main[\s\S]*<\/main>)<\/noscript>$/)
    assert.ok(fallback, `${path} should have an empty React root and a noscript fallback`)
    assert.match(fallback[1], content)
  }
})

test('Learn ships all topics and expanded references in the initial document', async () => {
  const html = await readFile(new URL('../dist/learn/index.html', import.meta.url), 'utf8')
  assert.match(html, /<div id="root"><main>/)
  assert.equal([...html.matchAll(/<details[^>]* open/g)].length, 8)
  assert.match(html, /Kimstughna/)
  assert.match(html, /Revati/)
  assert.doesNotMatch(html, /data-open="false"|<button|<noscript>/)
})
