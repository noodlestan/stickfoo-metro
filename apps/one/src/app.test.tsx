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

function renderApp() {
	const container = document.createElement('div');

	document.body.append(container);

	const restoreMatchMedia = installMatchMediaStub();
	const restoreDialogMethods = installDialogMethodsStub();

	window.history.replaceState(null, '', '/');
	const dispose = render(() => <App />, container);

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

function findButtonsByAccessibleName(
	container: HTMLElement,
	accessibleName: string,
): HTMLButtonElement[] {
	return Array.from(container.querySelectorAll<HTMLButtonElement>('button')).filter(candidate => {
		const candidateName = candidate.getAttribute('aria-label') ?? candidate.textContent;

		return candidateName?.trim() === accessibleName;
	});
}

function findHeadings(container: HTMLElement): HTMLElement[] {
	return Array.from(container.querySelectorAll<HTMLElement>('h1, h2, h3, h4, h5, h6'));
}

function findLandmarksByAccessibleName(
	container: HTMLElement,
	accessibleName: string,
): HTMLElement[] {
	return Array.from(container.querySelectorAll<HTMLElement>('main')).filter(
		candidate => candidate.getAttribute('aria-label') === accessibleName,
	);
}

function findBeatSpaces(container: HTMLElement): HTMLElement[] {
	const region = container.querySelector('section[aria-label="Beat spaces"]');

	return region === null ? [] : Array.from(region.querySelectorAll<HTMLElement>('li'));
}

async function flushAsync(): Promise<void> {
	await new Promise<void>(resolve => window.setTimeout(resolve, 0));
	await new Promise<void>(resolve => window.setTimeout(resolve, 0));
}

it('WHEN App mounts at the default route THEN it renders exactly one heading', () => {
	const { container, dispose } = renderApp();

	try {
		const headings = findHeadings(container);

		expect(headings).toHaveLength(1);
		expect(headings[0]?.textContent).toBe('Metro One');
	} finally {
		dispose();
	}
});

it('WHEN App mounts at the default route THEN it renders one Start metronome control', () => {
	const { container, dispose } = renderApp();

	try {
		const startButtons = findButtonsByAccessibleName(container, 'Start metronome');

		expect(startButtons).toHaveLength(1);
	} finally {
		dispose();
	}
});

it('WHEN App mounts at the default route THEN the location is / and a Visualization landmark is rendered', () => {
	const { container, dispose } = renderApp();

	try {
		const visualizationLandmarks = findLandmarksByAccessibleName(container, 'Visualization');

		expect(window.location.pathname).toBe('/');
		expect(visualizationLandmarks).toHaveLength(1);
		expect(visualizationLandmarks[0]?.getAttribute('aria-label')).toBe('Visualization');
	} finally {
		dispose();
	}
});

it('WHEN App mounts at the default route THEN it renders the default four beat spaces', () => {
	const { container, dispose } = renderApp();

	try {
		expect(findBeatSpaces(container)).toHaveLength(4);
	} finally {
		dispose();
	}
});

it('WHEN Settings is opened and closed it preserves the Visualization screen', async () => {
	const { container, dispose } = renderApp();

	try {
		const visualizationLandmarks = findLandmarksByAccessibleName(container, 'Visualization');
		const headings = findHeadings(container);
		const buttons = container.querySelectorAll('button');
		const buttonNames = Array.from(buttons, button => button.textContent?.trim() ?? '');
		const settingsTriggers = findButtonsByAccessibleName(container, 'Settings');
		const aboutTriggers = findButtonsByAccessibleName(container, 'About');

		expect(visualizationLandmarks).toHaveLength(1);
		expect(
			visualizationLandmarks[0]?.querySelector('section[aria-label="Beat spaces"]'),
		).not.toBeNull();
		expect(
			visualizationLandmarks[0]?.querySelector('section[aria-label="Controls"]'),
		).not.toBeNull();
		expect(headings).toHaveLength(1);
		expect(headings[0]?.textContent).toBe('Metro One');
		expect(buttonNames).toEqual(['Start metronome', 'Stop metronome', 'About', 'Settings']);
		expect(settingsTriggers).toHaveLength(1);
		expect(aboutTriggers).toHaveLength(1);
		expect(settingsTriggers[0]?.getAttribute('aria-haspopup')).toBe('dialog');
		expect(settingsTriggers[0]?.getAttribute('aria-expanded')).toBe('false');
		expect(container.querySelectorAll('dialog[aria-labelledby]')).toHaveLength(0);

		settingsTriggers[0]?.focus();
		settingsTriggers[0]?.click();
		await flushAsync();

		const settingsDialogs =
			container.querySelectorAll<HTMLDialogElement>('dialog[aria-labelledby]');
		const settingsDialog = settingsDialogs[0];

		expect(settingsDialogs).toHaveLength(1);
		expect(settingsDialog?.open).toBe(true);
		expect(settingsTriggers[0]?.getAttribute('aria-expanded')).toBe('true');
		const settingsTitle = settingsDialog?.querySelector('[id]');
		expect(settingsTitle?.textContent?.trim()).toBe('Settings');
		expect(settingsDialog?.getAttribute('aria-labelledby')).toBe(settingsTitle?.id);
		const dialogLabels = Array.from(settingsDialog?.querySelectorAll('label') ?? []);
		const tempoLabel = dialogLabels.find(label => label.textContent?.trim() === 'Tempo (BPM)');
		expect(tempoLabel).toBeDefined();
		const tempoInput =
			tempoLabel?.htmlFor === undefined ? null : document.getElementById(tempoLabel.htmlFor);
		expect(tempoInput).toBeInstanceOf(HTMLInputElement);
		const numLabel = dialogLabels.find(label => label.textContent?.trim() === 'Beats per measure');
		expect(numLabel).toBeDefined();
		const divLabel = dialogLabels.find(label => label.textContent?.trim() === 'Beat unit');
		expect(divLabel).toBeDefined();

		const closeButtons =
			settingsDialog === undefined ? [] : findButtonsByAccessibleName(settingsDialog, 'Close');

		expect(closeButtons).toHaveLength(1);
		closeButtons[0]?.click();
		await flushAsync();

		expect(container.querySelectorAll('dialog[aria-labelledby]')).toHaveLength(0);
		expect(settingsTriggers[0]?.getAttribute('aria-expanded')).toBe('false');
		expect(document.activeElement).toBe(settingsTriggers[0]);
		expect(findLandmarksByAccessibleName(container, 'Visualization')).toHaveLength(1);
	} finally {
		dispose();
	}
});

it('WHEN About is selected it renders at /about and returns to Visualization at /', async () => {
	const { container, dispose } = renderApp();

	try {
		const aboutButtons = findButtonsByAccessibleName(container, 'About');

		expect(window.location.pathname).toBe('/');
		expect(findLandmarksByAccessibleName(container, 'Visualization')).toHaveLength(1);
		expect(aboutButtons).toHaveLength(1);
		aboutButtons[0]?.click();
		await flushAsync();

		const aboutLandmarks = findLandmarksByAccessibleName(container, 'About');
		const aboutHeadings = findHeadings(container);
		const returnButtons = findButtonsByAccessibleName(container, 'Back to Visualization');

		expect(window.location.pathname).toBe('/about');
		expect(aboutLandmarks).toHaveLength(1);
		expect(aboutHeadings).toHaveLength(1);
		expect(aboutHeadings[0]?.textContent).toBe('About Metro One');
		expect(aboutLandmarks[0]?.textContent).toContain('Metro One is a metronome application.');
		expect(returnButtons).toHaveLength(1);
		returnButtons[0]?.click();
		await flushAsync();

		const visualizationHeadings = findHeadings(container);

		expect(window.location.pathname).toBe('/');
		expect(findLandmarksByAccessibleName(container, 'Visualization')).toHaveLength(1);
		expect(visualizationHeadings).toHaveLength(1);
		expect(visualizationHeadings[0]?.textContent).toBe('Metro One');
	} finally {
		dispose();
	}
});
