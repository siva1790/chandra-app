import { LearnSnapshot } from './pages/Learn.jsx'
import { renderToStaticMarkup, renderToString } from 'react-dom/server'
import PublicLearn from './pages/PublicLearn.jsx'
export const renderSnapshot = () => renderToStaticMarkup(<LearnSnapshot />)
export const render = () => renderToString(<PublicLearn />)
