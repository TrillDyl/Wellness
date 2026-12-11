import { render } from 'preact'
import './index.css'
import { App } from './app.tsx'
import { requestPersistence } from './data/repository'

// Ask the browser to keep this site's data; Safari grants it to Home Screen apps.
void requestPersistence()

render(<App />, document.getElementById('app')!)
