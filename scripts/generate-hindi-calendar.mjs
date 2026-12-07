import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { createCanvas, loadImage } from 'canvas'
import { PDFDocument } from 'pdf-lib'
import QRCode from 'qrcode'
import { cities } from '../src/cities.js'
import { calendarPdfMonth } from '../src/calendarPdfData.js'
import { A4_HEIGHT, A4_WIDTH, CALENDAR_WEBSITE, PDF_COLORS, calendarPdfLayout } from '../src/calendarPdfLayout.js'

const tithis = ['प्रतिपदा', 'द्वितीया', 'तृतीया', 'चतुर्थी', 'पंचमी', 'षष्ठी', 'सप्तमी', 'अष्टमी', 'नवमी', 'दशमी', 'एकादशी', 'द्वादशी', 'त्रयोदशी', 'चतुर्दशी']
const masas = {
  Chaitra: 'चैत्र', Vaishakha: 'वैशाख', Jyeshtha: 'ज्येष्ठ', Ashadha: 'आषाढ़', Shravana: 'श्रावण',
  Bhadrapada: 'भाद्रपद', Ashwin: 'आश्विन', Kartika: 'कार्तिक', Margashirsha: 'मार्गशीर्ष',
  Pausha: 'पौष', Magha: 'माघ', Phalguna: 'फाल्गुन',
}
const labels = {
  amavasya: 'अमावस्या', purnima: 'पूर्णिमा', pradosh: 'प्रदोष व्रत', 'masik-shivaratri': 'मासिक शिवरात्रि',
  kalashtami: 'कालाष्टमी', 'sankashti-chaturthi': 'संकष्टी चतुर्थी',
  'makar-sankranti-pongal': 'मकर संक्रांति / पोंगल', 'vasant-panchami': 'वसंत पंचमी',
  'maha-shivaratri': 'महाशिवरात्रि', 'holika-dahan': 'होलिका दहन', holi: 'होली',
  'ugadi-gudi-padwa': 'उगादी / गुड़ी पड़वा', 'chaitra-navratri-begins': 'चैत्र नवरात्रि आरंभ',
  'ram-navami': 'राम नवमी', 'mahavir-jayanti': 'महावीर जयंती', 'hanuman-jayanti': 'हनुमान जयंती',
  'akshaya-tritiya': 'अक्षय तृतीया', 'buddha-purnima': 'बुद्ध पूर्णिमा',
  'vat-purnima-vrat': 'वट पूर्णिमा व्रत', 'vat-savitri-vrat': 'वट सावित्री व्रत',
  'guru-purnima': 'गुरु पूर्णिमा', 'nag-panchami': 'नाग पंचमी', 'raksha-bandhan': 'रक्षा बंधन',
  janmashtami: 'जन्माष्टमी', 'ganesh-chaturthi': 'गणेश चतुर्थी', 'sharad-navratri-begins': 'शारदीय नवरात्रि आरंभ',
  'maha-navami': 'महा नवमी', 'dussehra-vijayadashami': 'दशहरा (विजयादशमी)', 'sharad-purnima': 'शरद पूर्णिमा',
  'karwa-chauth': 'करवा चौथ', dhanteras: 'धनतेरस', 'naraka-chaturdashi': 'नरक चतुर्दशी',
  'diwali-deepavali': 'दीपावली', 'govardhan-puja': 'गोवर्धन पूजा', 'bhai-dooj': 'भाई दूज',
  'chhath-puja': 'छठ पूजा', 'dev-diwali-kartik-purnima': 'देव दीपावली / कार्तिक पूर्णिमा',
}
const ekadashi = {
  Saphala: 'सफला', 'Pausha Putrada': 'पौष पुत्रदा', Shattila: 'षट्तिला', Jaya: 'जया', Vijaya: 'विजया',
  Amalaki: 'आमलकी', Papamochani: 'पापमोचनी', Kamada: 'कामदा', Varuthini: 'वरुथिनी', Mohini: 'मोहिनी',
  Apara: 'अपरा', Nirjala: 'निर्जला', Yogini: 'योगिनी', Devshayani: 'देवशयनी', Kamika: 'कामिका',
  'Shravana Putrada': 'श्रावण पुत्रदा', Aja: 'अजा', Parivartini: 'परिवर्तिनी', Indira: 'इंदिरा',
  Papankusha: 'पापांकुशा', Rama: 'रमा', Devutthana: 'देवउठनी', Utpanna: 'उत्पन्ना', Mokshada: 'मोक्षदा',
  Padmini: 'पद्मिनी', Parama: 'परमा',
}
const pradosh = { Bhauma: 'भौम', Budha: 'बुध', Guru: 'गुरु', Shukra: 'शुक्र', Shani: 'शनि', Ravi: 'रवि', Soma: 'सोम' }
const eclipses = {
  'Annular solar eclipse': 'वलयाकार सूर्य ग्रहण',
  'Penumbral lunar eclipse': 'उपच्छाया चंद्र ग्रहण',
  'Total solar eclipse': 'पूर्ण सूर्य ग्रहण',
}
const hindi = {
  brand: 'चंद्र पंचांग', binding: 'ऊपरी बाइंडिंग', notes: 'टिप्पणियाँ',
  yearTitle: '2027 हिंदी कैलेंडर', overview: 'वर्ष एक नज़र में',
  overviewKey: 'सुनहरे रंग की तारीखें प्रमुख त्योहारों और व्रतों को दर्शाती हैं।',
  sunrise: 'स्थानीय सूर्योदय की तिथि', pakshaLegend: 'शु / कृ · शुक्ल / कृष्ण पक्ष',
  monthStart: 'सुनहरा चौखटा · चंद्र मास की शुरुआत',
  eclipseNote: 'ग्रहण की तारीख अधिकतम समय (IST) पर आधारित है। दृश्यता स्थान पर निर्भर है।',
  events: 'त्योहार, व्रत और ग्रहण',
  months: ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'],
  weekdays: ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'],
  shortWeekdays: ['रवि', 'सोम', 'मंग', 'बुध', 'गुरु', 'शुक्र', 'शनि'],
  paksha: ['शु', 'कृ'],
  legend: ['अमावस्या', 'पूर्णिमा', 'त्योहार', 'अनुष्ठान', 'ग्रहण'],
  masa: (name) => name.startsWith('Adhik ') ? 'अधिक ' + masas[name.slice(6)] : masas[name],
  tithi: (day) => day.phase ? labels[day.phase] : tithis[day.tithiNumber - 1],
  event(event) {
    let label = labels[event.id]
    if (event.id === 'ekadashi') {
      const variant = event.name.replace(/ Ekadashi$/, '')
      label = variant === 'Ekadashi' ? 'एकादशी' : ekadashi[variant] && ekadashi[variant] + ' एकादशी'
    } else if (event.id === 'pradosh') {
      const variant = pradosh[event.name.split(' ')[0]]
      if (variant) label = variant + ' ' + labels.pradosh
    } else if (event.id === 'eclipse') {
      label = eclipses[event.name]
    } else if (event.id === 'vat-purnima-vrat' && event.name.startsWith('Adhik ')) {
      label = 'अधिक ' + label
    }
    if (!label) throw new Error('Missing Hindi translation: ' + event.name)
    return label
  },
}

function shapeRuns(image) {
  const imageCanvas = createCanvas(image.width, image.height)
  const pixels = imageCanvas.getContext('2d')
  pixels.drawImage(image, 0, 0)
  const { data } = pixels.getImageData(0, 0, image.width, image.height)
  const runs = []
  for (let row = 0; row < image.height; row++) {
    let start = -1
    for (let col = 0; col <= image.width; col++) {
      const filled = col < image.width && data[(row * image.width + col) * 4 + 3] >= 128
      if (filled && start < 0) start = col
      if (!filled && start >= 0) {
        runs.push([start / image.width, row / image.width, (col - start) / image.width, 1 / image.width])
        start = -1
      }
    }
  }
  return runs
}

function canvasSurface(ctx, images, theme) {
  const paths = Object.fromEntries(Object.entries(images).filter(([kind]) => kind !== 'logo')
    .map(([kind, image]) => [kind, shapeRuns(image)]))
  return {
    box(x, y, w, h, fill, radius, border) {
      ctx.beginPath()
      if (radius) ctx.roundRect(x, y, w, h, radius)
      else ctx.rect(x, y, w, h)
      ctx.fillStyle = fill
      ctx.fill()
      if (border) {
        ctx.strokeStyle = border
        ctx.lineWidth = .85
        ctx.stroke()
      }
    },
    text(value, x, y, size, color, align, bold, max) {
      ctx.font = (bold ? '700 ' : '') + size + 'px "Nirmala UI"'
      ctx.fillStyle = color
      ctx.textAlign = align
      if (max && ctx.measureText(value).width > max) {
        ctx.font = (bold ? '700 ' : '') + (size * max / ctx.measureText(value).width) + 'px "Nirmala UI"'
      }
      ctx.fillText(value, x, y)
    },
    line(x1, y1, x2, y2, color, thickness) {
      ctx.beginPath()
      ctx.moveTo(x1, y1)
      ctx.lineTo(x2, y2)
      ctx.strokeStyle = color
      ctx.lineWidth = thickness
      ctx.stroke()
    },
    circle(x, y, radius, color, filled, dash = []) {
      ctx.beginPath()
      ctx.arc(x, y, filled ? radius : radius - .38, 0, Math.PI * 2)
      if (filled) {
        ctx.fillStyle = color
        ctx.fill()
      } else {
        ctx.setLineDash(dash)
        ctx.strokeStyle = color
        ctx.lineWidth = .75
        ctx.stroke()
        ctx.setLineDash([])
      }
    },
    image(kind, x, y, size) {
      const image = images[kind]
      const h = size * image.height / image.width
      const left = x - size / 2
      const top = y - h / 2
      if (!paths[kind]) {
        ctx.drawImage(image, left, top, size, h)
        return
      }
      ctx.beginPath()
      for (const [px, py, w, h] of paths[kind]) ctx.rect(left + px * size, top + py * size, w * size, h * size)
      ctx.fillStyle = PDF_COLORS[theme][kind === 'eclipse' ? 'red' : 'gold']
      ctx.fill()
    },
    tiles(rectangles, color) {
      ctx.beginPath()
      for (const tile of rectangles) ctx.rect(...tile)
      ctx.fillStyle = color
      ctx.fill()
    },
    link(x, y, width, height, url) {
      ctx.beginTag('Link', "uri='" + url + "' rect=[" + [x, y, width, height].join(' ') + ']')
      ctx.endTag('Link')
    },
  }
}

const city = cities.find(place => place.name === 'Ujjain')
const months = Array.from({ length: 12 }, (_, month) => calendarPdfMonth(month, city, 'purnimant'))
const qr = QRCode.create(CALENDAR_WEBSITE, { errorCorrectionLevel: 'M' }).modules
const destination = new URL('../public/downloads/calendar-2027/', import.meta.url)
const logo = await loadImage(fileURLToPath(new URL('../public/icons/chandra-mark-topbar-96.png', import.meta.url)))
await mkdir(destination, { recursive: true })
for (const theme of ['light', 'dark']) {
  const images = { logo }
  for (const [kind, file] of [['festival', 'festival'], ['event', 'eventstar'], ['eclipse', 'eclipse']]) {
    const url = new URL('../src/assets/calendar-pdf/' + theme + '-' + file + '.png', import.meta.url)
    images[kind] = await loadImage(fileURLToPath(url))
  }
  const canvas = createCanvas(A4_WIDTH, A4_HEIGHT, 'pdf')
  const ctx = canvas.getContext('2d')
  const surface = canvasSurface(ctx, images, theme)
  const edition = 'हिंदी · पूर्णिमांत पंचांग · IST'
  const noteColors = theme === 'dark' ? { note: '#E2EFFA', noteText: '#1D2639', noteLine: '#AFC8E0' } : undefined
  for (let page = 1; page <= 13; page++) {
    if (page > 1) ctx.addPage(A4_WIDTH, A4_HEIGHT)
    ctx.textDrawingMode = 'glyph'
    calendarPdfLayout(surface, { months, page, pageCount: 13, locale: hindi, edition, theme, qr, noteColors })
  }
  const filename = 'Chandra-Panchang-2027-Hindi-Purnimant' + (theme === 'dark' ? '-Dark' : '') + '.pdf'
  const document = await PDFDocument.load(canvas.toBuffer('application/pdf', { title: hindi.yearTitle + ' | ' + edition, author: 'Chandra Panchang' }))
  document.setLanguage('hi-IN')
  for (const page of document.getPages()) {
    page.setSize(A4_WIDTH, A4_HEIGHT)
  }
  await writeFile(new URL(filename, destination), await document.save())
}
