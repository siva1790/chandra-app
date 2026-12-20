import { LearnSnapshot } from './pages/Learn.jsx'
import { renderToStaticMarkup, renderToString } from 'react-dom/server'
import PublicLearn from './pages/PublicLearn.jsx'
import LearnLibrary from './pages/LearnLibrary.jsx'
export const renderSnapshot = (path, today, location) => renderToStaticMarkup(
  <LearnLibrary path={path} today={today} location={location} snapshot><LearnSnapshot /></LearnLibrary>
)
export const render = () => renderToString(<PublicLearn />)
