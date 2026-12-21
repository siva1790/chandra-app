import CalendarOptionsPanel from '../components/CalendarOptionsPanel.jsx'
import { useMemo, useState } from 'react'
import { ArrowLeft, ArrowUpRight, BookOpen, CalendarDays, ChevronDown, ChevronRight, MapPin, Search, Share2, Sun } from 'lucide-react'
import { pickerDateFromKey } from '../civilDate.js'
import { learnDates, learnFestivalYears } from '../learnDates.js'
import articles from '../learnArticles.json'
import './LearnLibrary.css'

const directory = '/learn/festivals'
const topics = [
  { href: '/learn', label: 'Panchang basics', Icon: BookOpen },
  { href: directory, label: 'Festivals and events', Icon: Sun },
]

function LearnTopics({ path, snapshot }) {
  const current = topics.find(topic => topic.href === path) ?? topics.find(topic => topic.href === directory)
  const links = <nav aria-label="Learn topics" className="ll-topics">
    {topics.map(({ href, label, Icon }) => (
      <a key={href} href={href} aria-current={href === path ? 'page' : href === current.href ? 'location' : undefined}>
        <Icon size={18} aria-hidden="true" />
        <span>{label}</span>
        <ChevronRight size={16} aria-hidden="true" />
      </a>
    ))}
  </nav>

  return <div className="ll-panel">
    {snapshot ? links : (
      <CalendarOptionsPanel title="Topics" traditionName={current.label} tabletInitiallyOpen={false}>
        {links}
      </CalendarOptionsPanel>
    )}
  </div>
}

const months = Array.from({ length: 12 }, (_, i) => new Date(2027, i, 1).toLocaleString('en-IN', { month: 'long' }))
const categories = [...new Set(articles.flatMap(a => a.categories))]
const formatDate = (key, long) => pickerDateFromKey(key).toLocaleDateString('en-IN', {
  weekday: long ? 'long' : undefined, day: 'numeric', month: long ? 'long' : 'short', year: 'numeric',
})

function FestivalList({ events, city, today, snapshot }) {
  const [query, search] = useState('')
  const [category, filter] = useState('')
  const [month, setMonth] = useState('')
  const results = events.filter(a => (!category || a.categories.includes(category))
    && (!month || Number(a.dates[0]?.slice(5, 7)) === Number(month))
    && [a.title, a.keywords, a.summary].join(' ').toLowerCase().includes(query.toLowerCase().trim()))
  return <>
    <div className="ll-row"><h1>Festivals and events</h1><span><MapPin size={16} />{city}</span></div>
    {!snapshot && <div className="ll-tools">
      <label><Search size={18} /><input type="search" placeholder="Search festivals and events" aria-label="Search festivals and events" value={query} onChange={e => search(e.target.value)} /></label>
      <label><select aria-label="Filter by type" value={category} onChange={e => filter(e.target.value)}>
        <option value="">All types</option>{categories.map(c => <option key={c}>{c}</option>)}
      </select><ChevronDown size={16} /></label>
      <label><select aria-label="Filter by upcoming month" value={month} onChange={e => setMonth(e.target.value)}>
        <option value="">All months</option>{months.map((m,i) => <option key={m} value={i+1}>{m}</option>)}
      </select><ChevronDown size={16} /></label>
    </div>}
    <div className="ll-row ll-count"><span role="status">{results.length} {results.length === 1 ? 'article' : 'articles'}</span>By upcoming date</div>
    <div className="ll-cards">{results.map(({ slug, dates: [date], title, summary }) =>
      <a key={slug} href={'/learn/' + slug}>
        <img src={'/illustrations/' + slug + '.svg'} alt="" />
        <div><span><CalendarDays size={16} />{date ? (!snapshot && date === today ? 'Today · ' : '') + formatDate(date) : 'Date unavailable'}</span>
          <h2>{title}<ArrowUpRight size={17} /></h2><p>{summary}</p>
        </div>
      </a>)}</div>
    {!results.length && <p>No matching articles. <button onClick={() => { search(''); filter(''); setMonth('') }}>Clear filters</button></p>}
  </>
}

function Story({ article, today, city, snapshot }) {
  const { title, slug, dates, years, body, sources } = article
  const [message, setMessage] = useState('')
  async function share() {
    const url = window.location.origin + '/learn/' + slug
    try {
      if (navigator.share) await navigator.share({ title, url })
      else {
        await navigator.clipboard.writeText(url)
        setMessage('Link copied')
      }
    } catch (error) {
      if (error.name !== 'AbortError') setMessage(url)
    }
  }
  const related = slug === 'holi' ? 'holika-dahan' : slug === 'holika-dahan' ? 'holi' : null
  const back = <a href={directory}><ArrowLeft size={17} /> Festivals and events</a>
  return <>
    <div className="ll-row">{back}{!snapshot && <button onClick={share}><Share2 size={17} /> Share</button>}</div>
    <div role="status">{message}</div>
    <article><img src={'/illustrations/' + slug + '.svg'} alt="" />
      <div><h1>{title}</h1>
        <div className="ll-dates">
          {dates.map((date,i) => <time key={date} dateTime={date}><CalendarDays size={18} />
            {!snapshot && date === today ? 'Today' : i ? 'Next' : 'Upcoming'} · {formatDate(date, true)}</time>)}
          {!dates.length && 'Date unavailable'}
          <small>{city} · IST</small>
        </div>
        {body.map(line => line.startsWith('#') ? <h2 key={line}>{line.slice(1)}</h2> : <p key={line}>{line}</p>)}
        {related && <a href={'/learn/' + related}>Read also · {articles.find(a => a.slug === related).title}</a>}
        <h2>Festival dates in {city}</h2>
        <div className="ll-year-dates">
          {years.map(({ year, dates }) => (
            <div key={year}>
              <strong>{title} {year}:</strong>{' '}
              {dates.length ? dates.map((date, index) => (
                <span key={date}>{index > 0 && ' and '}<time dateTime={date}>
                  {pickerDateFromKey(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
                </time></span>
              )) : 'No observance this year'}
            </div>
          ))}
        </div>
        <h2>Sources and further reading</h2>
        <ul>{sources.map(([name,url]) => <li key={url}><a href={url}>{name}</a></li>)}</ul>
        {back}
      </div>
    </article>
  </>
}

export default function LearnLibrary({ path, today, location, snapshot = false, children }) {
  const basics = path === '/learn'
  const { city, lat, lon } = location
  const events = useMemo(() => basics ? [] : articles
    .filter(a => path === directory || path === '/learn/' + a.slug)
    .map(a => ({
      ...a,
      dates: learnDates(a.slug, today, { lat, lon }),
      years: path === directory ? undefined : learnFestivalYears(a.slug, today, { lat, lon }),
    }))
    .sort((a,b) => (a.dates[0] ?? 'z').localeCompare(b.dates[0] ?? 'z')), [basics, path, today, lat, lon])
  return <div className="learn-library wide-app-page mx-auto">
    <div className="ll-title">Learn</div>
    <div className="ll-layout">
      <LearnTopics path={path} snapshot={snapshot} />
      <div className="ll-content">
        {basics ? children : path === directory
          ? <FestivalList events={events} city={city} today={today} snapshot={snapshot} />
          : <Story article={events[0]} city={city} today={today} snapshot={snapshot} />}
      </div>
    </div>
  </div>
}
