// @vitest-environment jsdom
import { expect, it, vi } from 'vitest';

import { APP_SETTINGS_STORAGE_KEY } from './app/shell/appSettings';
import { findButtonsByAccessibleName } from './test/helpers/browser/findButtonByAccessibleName';
import { flushAsync } from './test/helpers/browser/flushAsync';
import { renderApplication } from './test/helpers/browser/renderApplication';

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

it('WHEN App mounts at the default route THEN it renders exactly one heading', async () => {
	const { container, dispose } = await renderApplication({ flush: false });

	try {
		const headings = findHeadings(container);

		expect(headings).toHaveLength(1);
		expect(headings[0]?.textContent).toBe('Metro One');
	} finally {
		dispose();
	}
});

it('WHEN App mounts at the default route THEN it renders one Play control', async () => {
	const { container, dispose } = await renderApplication({ flush: false });

	try {
		const playButtons = findButtonsByAccessibleName(container, 'Play');

		expect(playButtons).toHaveLength(1);
	} finally {
		dispose();
	}
});

it('WHEN App mounts at the default route THEN the location is / and a Visualization landmark is rendered', async () => {
	const { container, dispose } = await renderApplication({ flush: false });

	try {
		const visualizationLandmarks = findLandmarksByAccessibleName(container, 'Visualization');

		expect(window.location.pathname).toBe('/');
		expect(visualizationLandmarks).toHaveLength(1);
		expect(visualizationLandmarks[0]?.getAttribute('aria-label')).toBe('Visualization');
	} finally {
		dispose();
	}
});

it('WHEN App mounts at the default route THEN it renders the default four beat spaces', async () => {
	const { container, dispose } = await renderApplication({ flush: false });

	try {
		expect(findBeatSpaces(container)).toHaveLength(4);
	} finally {
		dispose();
	}
});

it('WHEN Edit is opened and closed it preserves the shell and the Visualization landmark', async () => {
	const { container, dispose } = await renderApplication({ flush: false });

	try {
		const buttonNames = Array.from(
			container.querySelectorAll('button'),
			button => button.textContent?.trim() ?? '',
		);

		expect(buttonNames).toEqual(['Options', 'Play']);

		findButtonsByAccessibleName(container, 'Options')[0]?.click();
		await flushAsync();

		const editButtons = findButtonsByAccessibleName(container, 'Edit');
		expect(editButtons).toHaveLength(1);
		editButtons[0]?.click();
		await flushAsync();

		expect(container.querySelector('[data-edit-ui]')).not.toBeNull();
		expect(container.querySelectorAll('dialog[aria-labelledby]')).toHaveLength(0);
		expect(findLandmarksByAccessibleName(container, 'Visualization')).toHaveLength(0);

		findButtonsByAccessibleName(container, 'Options')[0]?.click();
		await flushAsync();

		findButtonsByAccessibleName(container, 'Visualisation')[0]?.click();
		await flushAsync();

		expect(container.querySelector('[data-edit-ui]')).toBeNull();
		expect(findLandmarksByAccessibleName(container, 'Visualization')).toHaveLength(1);
		expect(findBeatSpaces(container)).toHaveLength(4);
	} finally {
		dispose();
	}
});

it('WHEN About is selected it renders at /about and returns to Visualization at /', async () => {
	const { container, dispose } = await renderApplication({ flush: false });

	try {
		findButtonsByAccessibleName(container, 'Options')[0]?.click();
		await flushAsync();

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

it('WHEN App Settings is opened THEN only the default visualisation preference renders', async () => {
	window.localStorage.removeItem(APP_SETTINGS_STORAGE_KEY);
	const { container, dispose } = await renderApplication({ flush: false });

	try {
		findButtonsByAccessibleName(container, 'Options')[0]?.click();
		await flushAsync();
		findButtonsByAccessibleName(container, 'Settings')[0]?.click();
		await flushAsync();

		const panel = container.querySelector('[data-app-settings]');

		expect(panel).not.toBeNull();
		expect(panel?.textContent).toContain('Default visualisation');
		expect(panel?.textContent).not.toContain('Tempo (BPM)');
		expect(findLandmarksByAccessibleName(container, 'Visualization')).toHaveLength(0);
	} finally {
		window.localStorage.removeItem(APP_SETTINGS_STORAGE_KEY);
		dispose();
	}
});
