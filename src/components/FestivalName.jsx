import { festivalArticlePath } from '../appRoutes.js'
import './FestivalName.css'

export default function FestivalName({ event }) {
  const href = festivalArticlePath(event)
  return href
    ? <a className="festival-article-link" href={href} aria-label={`Read about ${event.name}`}>{event.name}</a>
    : event.name
}
