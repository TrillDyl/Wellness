import { render } from 'preact'
import './index.css'
import { App } from './app.tsx'
import { requestPersistence } from './data/repository'

// Ask the browser to keep this site's data; Safari grants it to Home Screen apps.
void requestPersistence()

async function start() {
  // Dev only: `?seed` replaces this device's data with sample training, for designing screens.
  if (import.meta.env.DEV && new URLSearchParams(location.search).has('seed')) {
    await (await import('./dev/seed')).seed()
  }
  render(<App />, document.getElementById('app')!)
}

void start()
