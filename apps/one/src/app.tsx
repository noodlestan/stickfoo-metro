import { SystemContextProvider } from '@no-comply/solid-contexts';
import { Router } from '@solidjs/router';

import { AppRoot } from './app/index';

export default function App() {
	return (
		<SystemContextProvider>
			<Router root={AppRoot} />
		</SystemContextProvider>
	);
}
