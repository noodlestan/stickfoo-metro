import './styles/layers.css';
import './styles/reset.css';
import { render } from 'solid-js/web';

import App from './app';

const rootElement = document.getElementById('root');

if (rootElement === null) {
	throw new Error('The application root element was not found.');
}

render(() => <App />, rootElement);
