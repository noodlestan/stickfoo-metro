import { render } from 'solid-js/web';

import App from '../../../app';

import { flushAsync } from './flushAsync';
import { installDialogMethodsStub } from './installDialogMethodsStub';
import { installMatchMediaStub } from './installMatchMediaStub';

export async function renderApplication(
	options: { flush?: boolean } = {},
): Promise<{ container: HTMLDivElement; dispose: () => void }> {
	const { flush = true } = options;
	const container = document.createElement('div');

	document.body.append(container);

	const restoreMatchMedia = installMatchMediaStub();
	const restoreDialogMethods = installDialogMethodsStub();

	window.history.replaceState(null, '', '/');
	const dispose = render(() => <App />, container);

	if (flush) {
		await flushAsync();
	}

	return {
		container,
		dispose: () => {
			dispose();
			container.remove();
			restoreDialogMethods();
			restoreMatchMedia();
		},
	};
}
