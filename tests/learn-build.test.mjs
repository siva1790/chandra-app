import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { LEARN_PATHS, getAppScreen, festivalArticlePath } from '../src/appRoutes.js'
import { learnDates, learnFestivalYears } from '../src/learnDates.js'
import articles from '../src/learnArticles.json' with { type: 'json' }
import { readFile } from 'node:fs/promises'
import { LEARN_PATH, isPublicLearnPath } from '../src/publicLearn.js'

const html = (await readFile(new URL(`../dist${LEARN_PATH}/index.html`, import.meta.url), 'utf8')).replaceAll('<!-- -->', '')
test('Learn serves all eight topics as native accordions before JavaScript', () => {
  assert.match(html, /A Gentle Guide To Panchang Terms/)
  assert.match(html, /What you’ll learn/)
  assert.match(html, /8 topics · Learn at your own pace/)
  assert.match(html, /Compare the Amavasyant and Purnimant calendar traditions/)
  for (const id of ['basics', 'pancha-anga', 'daily-timings', 'nakshatra', 'month-year', 'navagraha', 'festivals-events', 'calendar-system']) {
    assert.match(html, new RegExp(`<details id="${id}"[^>]*>[\\s\\S]*?<summary`))
  }
  assert.equal([...html.matchAll(/<summary\b/g)].length, 8)
  assert.match(html, /Your selected city sets sunrise/)
  assert.match(html, /During Krishna Paksha/)
  assert.ok(!html.includes('<!--learn-html-->'))
  assert.ok(!html.includes('aria-label="Learning sections"'))
})
test('Learn has independent canonical and share metadata', () => {
  assert.equal([...html.matchAll(/rel="canonical"/g)].length, 1)
  assert.ok(html.includes(`rel="canonical" href="https://chandrapanchang.app${LEARN_PATH}"`))
  assert.match(html, /<title>Panchang Basics/)
  assert.ok(html.includes(`property="og:url" content="https://chandrapanchang.app${LEARN_PATH}"`))
  assert.match(html, /name="description" content="Understand Tithi/)
})
test('Learn assets exist and the entry excludes the personalized app and Firebase', async () => {
  assert.ok(!/\/assets\/main-/.test(html))
  const assets = [...html.matchAll(/(?:src|href)="(\/assets\/[^"?#]+)"/g)].map(match => match[1])
  assert.ok(assets.some(asset => asset.endsWith('.js')))
  for (const asset of assets) {
    const content = await readFile(new URL(`../dist${asset}`, import.meta.url), 'utf8')
    assert.ok(content.length)
    if (asset.endsWith('.js')) assert.ok(!/firestore\.googleapis|firebaseinstallations\.googleapis/.test(content))
  }
})
test('Learn routing, canonical variants and sitemap entry are published together', async () => {
  const config = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url), 'utf8'))
  assert.ok(config.rewrites.some(route => route.source === LEARN_PATH && route.destination === `${LEARN_PATH}/index.html`))
  for (const suffix of ['/', '/index.html']) {
    assert.ok(config.redirects.some(route => route.source === LEARN_PATH + suffix && route.destination === LEARN_PATH && route.permanent))
    assert.equal(isPublicLearnPath(LEARN_PATH + suffix), true)
  }
  assert.equal(isPublicLearnPath('/learn/unknown'), false)
  const sitemap = await readFile(new URL('../dist/sitemap.xml', import.meta.url), 'utf8')
  assert.ok(sitemap.includes(`https://chandrapanchang.app${LEARN_PATH}`))
  assert.ok(!sitemap.includes('#learn'))
})

test('Learn has crawlable, illustrated, independently shareable articles', () => {
  const read = path => readFileSync(path, 'utf8')
  const sitemap = read('dist/sitemap.xml')
  const { rewrites } = JSON.parse(read('vercel.json'))
  const directory = read('dist/learn/festivals/index.html')
  assert.ok(read('dist/learn/index.html').includes('href="/learn/festivals"'))
  assert.equal(articles.length, 7)
  assert.deepEqual(LEARN_PATHS, ['/learn/festivals', ...articles.map(a => '/learn/' + a.slug)])
  for (const path of LEARN_PATHS) {
    const html = read('dist' + path + '/index.html')
    assert.equal(getAppScreen(path), 'learn')
    assert.ok(rewrites.some(r => r.source === path && r.destination === path + '/index.html'))
    assert.ok(sitemap.includes(path + '</loc>'))
    assert.ok(html.includes('rel="canonical" href="https://chandrapanchang.app' + path + '"'))
    if (path === '/learn/festivals') continue
    const article = articles.find(a => path === '/learn/' + a.slug)
    assert.ok(directory.includes('href="' + path + '"'))
    assert.ok(html.includes(article.body.at(-1).slice(0, 25)))
    assert.ok(html.includes(article.sources[0][1].split('?')[0]))
    assert.ok(html.includes('/illustrations/' + article.slug + '.svg'))
    assert.match(read('dist/illustrations/' + article.slug + '.svg'), /<svg/)
  }
})

test('Bengaluru Learn dates span skipped years and distinguish both days of Holi', () => {
  const dates = (slug, day = '2026-12-20') => learnDates(slug, day, { lat: 12.9716, lon: 77.5946 })
  assert.deepEqual(dates('vaikunta-ekadashi'), ['2026-12-20', '2028-01-08'])
  assert.deepEqual(dates('vaikunta-ekadashi', '2026-12-21'), ['2028-01-08'])
  assert.deepEqual(dates('holika-dahan'), ['2027-03-21'])
  assert.deepEqual(dates('holi'), ['2027-03-22'])
  assert.ok(dates('holi', '2027-03-23')[0].startsWith('2028-'))
})

test('Every Learn article cites only Indian government websites', () => {
  for (const { slug, sources } of articles) {
    assert.ok(sources.length, slug)
    const page = readFileSync('dist/learn/' + slug + '/index.html', 'utf8')
    const list = page.split('Sources and further reading</h2>')[1].split('</ul>')[0]
    const links = [...list.matchAll(/href="([^"]+)"/g)].map(match => match[1].replaceAll('&amp;', '&'))
    assert.deepEqual(links, sources.map(([, href]) => href), slug)
    for (const [, href] of sources) {
      const url = new URL(href)
      assert.equal(url.protocol, 'https:', href)
      assert.ok(url.hostname.endsWith('.gov.in'), href)
    }
  }
})

test('Learn shows both following calendar years immediately before sources', () => {
  const city = { lat: 12.9716, lon: 77.5946 }
  assert.deepEqual(learnFestivalYears('holika-dahan', '2026-12-21', city), [
    { year: 2027, dates: ['2027-03-21'] },
    { year: 2028, dates: ['2028-03-10'] },
  ])
  assert.deepEqual(learnFestivalYears('vaikunta-ekadashi', '2026-12-21', city)[0].dates, [])
  assert.equal(learnFestivalYears('holi', '2027-01-01', city)[0].dates[0], '2028-03-11')
  for (const { slug } of articles) {
    const html = readFileSync('dist/learn/' + slug + '/index.html', 'utf8')
    const section = html.split('class="ll-year-dates">')[1].split('<h2>Sources and further reading')[0]
    assert.equal(section.match(/<strong>/g)?.length, 2, slug)
  }
})

test('Festival links use event IDs and distinguish related observances', () => {
  const ids = ['makar-sankranti-pongal', 'maha-shivaratri', 'holika-dahan', 'holi', 'buddha-purnima', 'diwali-deepavali', 'ekadashi']
  const paths = ids.map(id => festivalArticlePath({ id, type: 'major' }))
  assert.deepEqual(paths.sort(), articles.map(a => '/learn/' + a.slug).sort())
  for (const id of ['masik-shivaratri', 'dev-diwali-kartik-purnima', 'purnima', 'ekadashi']) {
    assert.equal(festivalArticlePath({ id, type: 'observance' }), undefined)
  }
})
