import '@fontsource/roboto/latin-400.css';
import '@fontsource/roboto/latin-500.css';
import '@fontsource/roboto/latin-600.css';
import '@fontsource/roboto/latin-700.css';
import '@fontsource/noto-serif/latin-400.css';
import '@fontsource/noto-serif/latin-700.css';
import '@fontsource/noto-sans-tamil/tamil-400.css';
import '@fontsource/noto-sans-tamil/tamil-500.css';
import '@fontsource/noto-sans-tamil/tamil-600.css';
import '@fontsource/noto-sans-tamil/tamil-700.css';
// Article reader
import '@fontsource/crimson-text/latin-400.css';
import '@fontsource/crimson-text/latin-700.css';
import '@fontsource/mukta-malar/tamil-400.css';
import '@fontsource/mukta-malar/latin-400.css';
import '@fontsource/mukta-malar/latin-600.css';
import '@fontsource/poppins/latin-600.css';
import '@fontsource/poppins/latin-700.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/shell.css';
import { render } from 'preact';
import { App } from './app/App';
import './pwa/install';
import { registerServiceWorker } from './pwa/register';

render(<App />, document.getElementById('app')!);
registerServiceWorker();
