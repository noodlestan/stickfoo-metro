// @vitest-environment jsdom
import { render } from 'solid-js/web';
import { expect, it, vi } from 'vitest';

import App from './app';
import { installDialogMethodsStub } from './test/helpers/browser/installDialogMethodsStub';
import { installMatchMediaStub } from './test/helpers/browser/installMatchMediaStub';

vi.mock('tone', async () => {
	const [samplerMocks, toneMocks, transportMocks] = await Promise.all([
		import('./test/helpers/sampler/ToneSamplerDouble'),
		import('./test/helpers/tone/contextMock'),
		import('./test/helpers/transport/transportMock'),
	]);

	return {
		context: toneMocks.contextMock,
		Sampler: samplerMocks.ToneSamplerDouble,
		getDraw: () => transportMocks.drawMock,
		getTransport: () => transportMocks.transportMock,
	};
});

it('WHEN App mounts at the default route it renders the heading, Start Button, and Visualization', () => {
	const restoreMatchMedia = installMatchMediaStub();
	const restoreDialogMethods = installDialogMethodsStub();
	window.history.replaceState(null, '', '/');
	const dispose = render(() => <App />, document.body);

	try {
		const headings = document.body.querySelectorAll('h1');
		const proofButtons = Array.from(document.body.querySelectorAll('button')).filter(
			button => button.textContent?.trim() === 'Start metronome',
		);
		const visualizationScreens = document.body.querySelectorAll('main[aria-label="Visualization"]');
		const beatSpaces = document.body.querySelectorAll('[data-flash-beat-spaces] li');

		expect(window.location.pathname).toBe('/');
		expect(headings).toHaveLength(1);
		expect(headings[0]?.textContent).toBe('Metro One');
		expect(proofButtons).toHaveLength(1);
		expect(visualizationScreens).toHaveLength(1);
		expect(beatSpaces).toHaveLength(4);
	} finally {
		dispose();
		restoreDialogMethods();
		restoreMatchMedia();
	}
});

it('WHEN Settings is opened and closed it preserves the Visualization screen', async () => {
	const restoreMatchMedia = installMatchMediaStub();
	const restoreDialogMethods = installDialogMethodsStub();
	window.history.replaceState(null, '', '/');
	const dispose = render(() => <App />, document.body);

	try {
		const visualizationScreens = document.body.querySelectorAll('main[aria-label="Visualization"]');
		const headings = document.body.querySelectorAll('h1');
		const buttons = document.body.querySelectorAll('button');
		const buttonNames = Array.from(buttons, button => button.textContent?.trim() ?? '');
		const settingsTriggers = Array.from(buttons).filter(
			button => button.textContent?.trim() === 'Settings',
		);
		const aboutTriggers = Array.from(buttons).filter(
			button => button.textContent?.trim() === 'About',
		);

		expect(visualizationScreens).toHaveLength(1);
		expect(visualizationScreens[0]?.querySelector('[data-flash-beat-spaces]')).not.toBeNull();
		expect(visualizationScreens[0]?.querySelector('[data-flash-controls]')).not.toBeNull();
		expect(Array.from(headings, heading => heading.textContent)).toEqual(['Metro One']);
		expect(buttonNames).toEqual(['Start metronome', 'Stop metronome', 'About', 'Settings']);
		expect(settingsTriggers).toHaveLength(1);
		expect(aboutTriggers).toHaveLength(1);
		expect(settingsTriggers[0]?.getAttribute('aria-haspopup')).toBe('dialog');
		expect(settingsTriggers[0]?.getAttribute('aria-expanded')).toBe('false');
		expect(document.body.querySelectorAll('dialog[aria-labelledby]')).toHaveLength(0);

		settingsTriggers[0]?.focus();
		settingsTriggers[0]?.click();

		const settingsDialogs =
			document.body.querySelectorAll<HTMLDialogElement>('dialog[aria-labelledby]');
		expect(settingsDialogs).toHaveLength(1);
		expect(settingsDialogs[0]?.open).toBe(true);
		expect(settingsTriggers[0]?.getAttribute('aria-expanded')).toBe('true');
		const settingsTitle = settingsDialogs[0]?.querySelector('[id]');
		expect(settingsTitle?.textContent?.trim()).toBe('Settings');
		expect(settingsDialogs[0]?.getAttribute('aria-labelledby')).toBe(settingsTitle?.id);
		const dialogLabels = Array.from(settingsDialogs[0]?.querySelectorAll('label') ?? []);
		const tempoLabel = dialogLabels.find(label => label.textContent?.trim() === 'Tempo (BPM)');
		expect(tempoLabel).toBeDefined();
		const tempoInput =
			tempoLabel?.htmlFor === undefined ? null : document.getElementById(tempoLabel.htmlFor);
		expect(tempoInput).toBeInstanceOf(HTMLInputElement);
		const numLabel = dialogLabels.find(label => label.textContent?.trim() === 'Beats per measure');
		expect(numLabel).toBeDefined();
		const divLabel = dialogLabels.find(label => label.textContent?.trim() === 'Beat unit');
		expect(divLabel).toBeDefined();

		const closeButtons = Array.from(settingsDialogs[0]?.querySelectorAll('button') ?? []).filter(
			button => button.textContent?.trim() === 'Close',
		);
		expect(closeButtons).toHaveLength(1);
		closeButtons[0]?.click();
		await new Promise<void>(resolve => window.setTimeout(resolve, 0));

		expect(document.body.querySelectorAll('dialog[aria-labelledby]')).toHaveLength(0);
		expect(settingsTriggers[0]?.getAttribute('aria-expanded')).toBe('false');
		expect(document.activeElement).toBe(settingsTriggers[0]);
		expect(document.body.querySelectorAll('main[aria-label="Visualization"]')).toHaveLength(1);
	} finally {
		dispose();
		restoreDialogMethods();
		restoreMatchMedia();
	}
});

it('WHEN About is selected it renders at /about and returns to Visualization at /', async () => {
	const restoreMatchMedia = installMatchMediaStub();
	const restoreDialogMethods = installDialogMethodsStub();
	window.history.replaceState(null, '', '/');
	const dispose = render(() => <App />, document.body);

	try {
		const visualizationScreens = document.body.querySelectorAll('main[aria-label="Visualization"]');
		const aboutButtons = Array.from(document.body.querySelectorAll('button')).filter(
			button => button.textContent?.trim() === 'About',
		);

		expect(window.location.pathname).toBe('/');
		expect(visualizationScreens).toHaveLength(1);
		expect(aboutButtons).toHaveLength(1);
		aboutButtons[0]?.click();
		await new Promise<void>(resolve => window.setTimeout(resolve, 0));

		const aboutScreens = document.body.querySelectorAll('main[aria-label="About"]');
		const aboutHeadings = Array.from(document.body.querySelectorAll('h1')).filter(
			heading => heading.textContent?.trim() === 'About Metro One',
		);
		const returnButtons = Array.from(document.body.querySelectorAll('button')).filter(
			button => button.textContent?.trim() === 'Back to Visualization',
		);

		expect(window.location.pathname).toBe('/about');
		expect(aboutScreens).toHaveLength(1);
		expect(aboutHeadings).toHaveLength(1);
		expect(aboutScreens[0]?.textContent).toContain('Metro One is a metronome application.');
		expect(returnButtons).toHaveLength(1);
		returnButtons[0]?.click();
		await new Promise<void>(resolve => window.setTimeout(resolve, 0));

		expect(window.location.pathname).toBe('/');
		expect(document.body.querySelectorAll('main[aria-label="Visualization"]')).toHaveLength(1);
		expect(document.body.querySelectorAll('h1')[0]?.textContent).toBe('Metro One');
	} finally {
		dispose();
		restoreDialogMethods();
		restoreMatchMedia();
	}
});
