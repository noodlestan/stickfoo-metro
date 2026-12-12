// @vitest-environment jsdom
import { render } from 'solid-js/web';
import { expect, it } from 'vitest';

import App from './app';
import { installMatchMediaStub } from './test/helpers/browser/installMatchMediaStub';

it('WHEN the root component is rendered it exposes one Visualization screen, heading, and Button', () => {
	const restoreMatchMedia = installMatchMediaStub();
	const dispose = render(() => <App />, document.body);

	try {
		const visualizationScreens = document.body.querySelectorAll('main[aria-label="Visualization"]');
		const headings = document.body.querySelectorAll('h1');
		const buttons = document.body.querySelectorAll('button');
		const buttonNames = Array.from(buttons, button => button.textContent?.trim() ?? '');

		expect(visualizationScreens).toHaveLength(1);
		expect(visualizationScreens[0]?.querySelector('[data-visualization-content]')).not.toBeNull();
		expect(Array.from(headings, heading => heading.textContent)).toEqual(['Metro One']);
		expect(buttons).toHaveLength(1);
		expect(buttonNames).toEqual(['Start metronome']);
	} finally {
		dispose();
		restoreMatchMedia();
	}
});
