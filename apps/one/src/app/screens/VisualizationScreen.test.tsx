// @vitest-environment jsdom
import { beforeEach, expect, it, vi } from 'vitest';

import { APP_SETTINGS_STORAGE_KEY } from '../../app/shell/appSettings';
import { findButtonByAccessibleName } from '../../test/helpers/browser/findButtonByAccessibleName';
import { findLabelledControl } from '../../test/helpers/browser/findLabelledControl';
import { flushAsync } from '../../test/helpers/browser/flushAsync';
import { renderApplication } from '../../test/helpers/browser/renderApplication';
import { setInputValue, setSelectValue } from '../../test/helpers/browser/setInputValue';
import { ToneSamplerDouble } from '../../test/helpers/sampler/ToneSamplerDouble';
import { contextResumeMock } from '../../test/helpers/tone/contextResumeMock';
import { refreshAt, tickAt } from '../../test/helpers/transport/getRepeatCallback';
import { resetTransportMock } from '../../test/helpers/transport/resetTransportMock';
import { scheduledRepeats } from '../../test/helpers/transport/scheduledRepeats';
import { transportBpmMock } from '../../test/helpers/transport/transportBpmMock';
import { transportHandlers, transportMock } from '../../test/helpers/transport/transportMock';

const samplerRegistry = vi.hoisted((): { instances: ToneSamplerDouble[] } => ({ instances: [] }));
const transportStartMock = vi.mocked(transportMock.start);

vi.mock('tone', async () => {
	const [toneMocks, transportMocks, recordingSamplerFactories] = await Promise.all([
		import('../../test/helpers/tone/contextMock'),
		import('../../test/helpers/transport/transportMock'),
		import('../../test/helpers/sampler/createRecordingSamplerDoubleClass'),
	]);

	const RecordingSamplerDouble = recordingSamplerFactories.createRecordingSamplerDoubleClass(
		samplerRegistry.instances,
	);

	return {
		context: toneMocks.contextMock,
		Sampler: RecordingSamplerDouble,
		getDraw: () => transportMocks.drawMock,
		getTransport: () => transportMocks.transportMock,
	};
});

beforeEach(() => {
	vi.clearAllMocks();
	// Each mount composes a fresh provider graph, which re-registers repeats
	// and handlers and re-applies the default BPM on mount, so repeats must be
	// cleared per test (the mock's clear is a no-op spy; scheduledRepeats is
	// module-level).
	samplerRegistry.instances.length = 0;
	resetTransportMock();
	window.localStorage.removeItem(APP_SETTINGS_STORAGE_KEY);
});

function beatStates(container: HTMLElement): (string | null)[] {
	return Array.from(container.querySelectorAll('[data-flash-beat-spaces] li'), space =>
		space.getAttribute('data-state'),
	);
}

function findButton(label: string): HTMLButtonElement {
	const button = Array.from(document.body.querySelectorAll<HTMLButtonElement>('button')).find(
		candidate => candidate.textContent?.trim() === label,
	);
	if (button === undefined) {
		throw new Error(`Expected a "${label}" button to be rendered.`);
	}
	return button;
}

async function openEditUI(): Promise<void> {
	findButton('Options').click();
	await flushAsync();
	findButton('Edit').click();
	await flushAsync();
}

async function closeEditUI(): Promise<void> {
	if (document.querySelector('[data-options-bar]') === null) {
		findButton('Options').click();
		await flushAsync();
	}
	findButton('Visualisation').click();
	await flushAsync();
}

async function selectMode(mode: 'metro' | 'pattern'): Promise<void> {
	if (document.querySelector('[data-options-bar]') === null) {
		findButton('Options').click();
		await flushAsync();
	}
	setSelectValue(findLabelledControl<HTMLSelectElement>(document, 'Mode'), mode);
	await flushAsync();
}

function countRepeats(interval: string): number {
	return scheduledRepeats.filter(candidate => candidate.interval === interval).length;
}

function findSamplerBySource(source: string, index = 0) {
	const matches = samplerRegistry.instances.filter(candidate =>
		Object.values(candidate.sampleMap).includes(source),
	);
	const sampler = matches[index];
	if (sampler === undefined) {
		throw new Error(`Expected a sampler loaded with ${source}.`);
	}
	return sampler;
}

function loadMetronomeSamples(): ToneSamplerDouble {
	const sampler = findSamplerBySource('/audio/metronome/click.wav');

	sampler.options.onload();

	return sampler;
}

async function startMetronome(): Promise<void> {
	findButton('Play').click();
	await vi.waitFor(() => {
		expect(document.body.textContent).toContain('Playing');
	});
	await flushAsync();
}

it('WHEN Tone startup rejects on Start it surfaces a failure and does not claim playback', async () => {
	contextResumeMock.mockRejectedValueOnce(new Error('startup failed'));
	const { dispose } = await renderApplication();

	try {
		expect(document.body.textContent).toContain('Beat 1 of 4');
		expect(document.body.textContent).toContain('Stopped');

		findButton('Play').click();
		await flushAsync();

		expect(document.body.textContent).toContain('Failed to start metronome.');
		expect(document.body.textContent).not.toContain('Playing');
		expect(document.body.textContent).toContain('Stopped');
		expect(transportStartMock).not.toHaveBeenCalled();
		expect(countRepeats('4n')).toBe(1);
	} finally {
		dispose();
	}
});

it('WHEN Play is pressed it plays the expected samples and advances the visible beat', async () => {
	const { dispose } = await renderApplication();
	const sampler = findSamplerBySource('/audio/metronome/click.wav');

	expect(sampler.sampleMap).toEqual({
		C1: '/audio/metronome/click.wav',
		C2: '/audio/metronome/wood.mp3',
	});
	sampler.options.onload();

	try {
		await startMetronome();
		const pauseButton = findButton('Pause');

		expect(transportBpmMock.value).toBe(100);
		expect(countRepeats('4n')).toBe(1);

		pauseButton.click();
		await flushAsync();
		expect(document.body.textContent).toContain('Stopped');

		await startMetronome();
		expect(countRepeats('4n')).toBe(1);

		tickAt('100:0:0', 1.25, 'last');
		await flushAsync();
		expect(document.body.textContent).toContain('Beat 1 of 4');
		expect(document.body.textContent).toContain('Playing');
		expect(sampler.triggerAttackReleaseCalls).toEqual([
			{ note: 'C1', duration: '4n', scheduledTime: 1.25, velocity: 1 },
		]);

		tickAt('101:0:0', 1.5, 'last');
		await flushAsync();
		expect(document.body.textContent).toContain('Beat 2 of 4');
		expect(sampler.triggerAttackReleaseCalls).toEqual([
			{ note: 'C1', duration: '4n', scheduledTime: 1.25, velocity: 1 },
			{ note: 'C2', duration: '4n', scheduledTime: 1.5, velocity: 0.5 },
		]);
	} finally {
		dispose();
	}
});

it('WHEN the default route mounts it renders one Visualization landmark with one beat-space region, no controls region, and the Flash default visualisation', async () => {
	const { container, dispose } = await renderApplication();

	try {
		const visualizationScreens = document.body.querySelectorAll('main[aria-label="Visualization"]');

		expect(visualizationScreens).toHaveLength(1);
		expect(visualizationScreens[0]?.querySelectorAll('[data-flash-beat-spaces]')).toHaveLength(1);
		expect(visualizationScreens[0]?.querySelectorAll('[data-flash-controls]')).toHaveLength(0);
		expect(
			container.querySelector('[data-shell-stage]')?.getAttribute('data-visualisation-mode'),
		).toBe('flash');

		findButton('Options').click();
		await flushAsync();

		const visualisationSelect = findLabelledControl<HTMLSelectElement>(document, 'Visualisation');

		expect(
			Array.from(visualisationSelect.querySelectorAll('option'), option => option.value),
		).toEqual(['flash', 'leds']);
	} finally {
		dispose();
	}
});

it('WHEN scheduled callbacks fire the flash spaces advance through the beats', async () => {
	const { container, dispose } = await renderApplication();

	loadMetronomeSamples();

	try {
		expect(beatStates(container)).toEqual([
			'is-current',
			'is-upcoming',
			'is-upcoming',
			'is-upcoming',
		]);

		await startMetronome();

		tickAt('100:0:0', 1.25, 'last');
		await flushAsync();
		expect(beatStates(container)).toEqual([
			'is-current',
			'is-upcoming',
			'is-upcoming',
			'is-upcoming',
		]);

		tickAt('101:0:0', 1.5, 'last');
		await flushAsync();
		expect(beatStates(container)).toEqual([
			'is-previous',
			'is-current',
			'is-upcoming',
			'is-upcoming',
		]);
	} finally {
		dispose();
	}
});

it('WHEN Pause is pressed it halts playback and resets the visible beat to one', async () => {
	const { container, dispose } = await renderApplication();

	loadMetronomeSamples();

	try {
		await startMetronome();

		tickAt('100:0:0', 1.25, 'last');
		tickAt('101:0:0', 1.5, 'last');
		await flushAsync();
		expect(document.body.textContent).toContain('Beat 2 of 4');

		findButton('Pause').click();
		await flushAsync();

		expect(document.body.textContent).toContain('Beat 1 of 4');
		expect(document.body.textContent).toContain('Stopped');
		expect(beatStates(container)).toEqual([
			'is-current',
			'is-upcoming',
			'is-upcoming',
			'is-upcoming',
		]);
	} finally {
		dispose();
	}
});

it('WHEN playback restarts after Pause the same 4n repeat is reused and the flash spaces advance again', async () => {
	const { container, dispose } = await renderApplication();

	loadMetronomeSamples();

	try {
		await startMetronome();

		tickAt('100:0:0', 1.25, 'last');
		await flushAsync();

		tickAt('101:0:0', 1.5, 'last');
		await flushAsync();
		expect(beatStates(container)).toEqual([
			'is-previous',
			'is-current',
			'is-upcoming',
			'is-upcoming',
		]);

		findButton('Pause').click();
		await flushAsync();

		expect(beatStates(container)).toEqual([
			'is-current',
			'is-upcoming',
			'is-upcoming',
			'is-upcoming',
		]);

		await startMetronome();

		expect(countRepeats('4n')).toBe(1);
		tickAt('100:0:0', 2, 'last');
		await flushAsync();
		expect(beatStates(container)).toEqual([
			'is-current',
			'is-upcoming',
			'is-upcoming',
			'is-upcoming',
		]);
		tickAt('101:0:0', 2.25, 'last');
		await flushAsync();
		expect(beatStates(container)).toEqual([
			'is-previous',
			'is-current',
			'is-upcoming',
			'is-upcoming',
		]);
	} finally {
		dispose();
	}
});

it('WHEN a signature edit is applied while stopped THEN the display shows the new beat count and pressing Start keeps it', async () => {
	const { container, dispose } = await renderApplication();

	loadMetronomeSamples();

	try {
		expect(document.body.textContent).toContain('Beat 1 of 4');
		expect(document.body.textContent).toContain('Stopped');

		await openEditUI();

		setInputValue(findLabelledControl<HTMLInputElement>(document, 'Beats per measure'), '3');
		await flushAsync();

		expect(document.body.textContent).toContain('Beat 1 of 3');

		await closeEditUI();
		await flushAsync();

		expect(beatStates(container)).toEqual(['is-current', 'is-upcoming', 'is-upcoming']);

		await startMetronome();

		expect(document.body.textContent).toContain('Playing');
		expect(document.body.textContent).toContain('Beat 1 of 3');
		expect(beatStates(container)).toEqual(['is-current', 'is-upcoming', 'is-upcoming']);

		await vi.waitFor(() => {
			expect(transportMock.loopStart).toBe('100:0:0');
			expect(transportMock.loopEnd).toBe('103:0:0');
		});

		tickAt('100:0:0', 1.25, 'last');
		await flushAsync();
		expect(document.body.textContent).toContain('Beat 1 of 3');

		tickAt('101:0:0', 1.5, 'last');
		await flushAsync();
		expect(document.body.textContent).toContain('Beat 2 of 3');
		expect(beatStates(container)).toEqual(['is-previous', 'is-current', 'is-upcoming']);
	} finally {
		dispose();
	}
});

it('WHEN beat unit is edited while stopped THEN Start keeps four beat spaces and applies the two-quarter loop window', async () => {
	const { container, dispose } = await renderApplication();

	loadMetronomeSamples();

	try {
		expect(document.body.textContent).toContain('Beat 1 of 4');
		expect(document.body.textContent).toContain('Stopped');

		await openEditUI();

		setSelectValue(findLabelledControl<HTMLSelectElement>(document, 'Beat unit'), '8');
		await flushAsync();

		expect(findLabelledControl<HTMLSelectElement>(document, 'Beat unit').value).toBe('8');

		await closeEditUI();
		await flushAsync();

		expect(container.querySelectorAll('[data-flash-beat-spaces] li')).toHaveLength(4);

		await startMetronome();

		await vi.waitFor(() => {
			expect(transportMock.loopStart).toBe('100:0:0');
			expect(transportMock.loopEnd).toBe('102:0:0');
		});
		expect(document.body.textContent).toContain('Playing');
		expect(document.body.textContent).toContain('Beat 1 of 4');
		expect(beatStates(container)).toEqual([
			'is-current',
			'is-upcoming',
			'is-upcoming',
			'is-upcoming',
		]);
	} finally {
		dispose();
	}
});

it('WHEN a signature edit is queued while playing THEN Flash keeps the old beat count until loopStart fires', async () => {
	const { container, dispose } = await renderApplication();

	loadMetronomeSamples();

	try {
		await startMetronome();

		refreshAt('100:0:0', 'last');
		await flushAsync();
		expect(document.body.textContent).toContain('Beat 1 of 4');

		refreshAt('101:0:0', 'last');
		await flushAsync();
		expect(document.body.textContent).toContain('Beat 2 of 4');
		expect(beatStates(container)).toEqual([
			'is-previous',
			'is-current',
			'is-upcoming',
			'is-upcoming',
		]);

		await openEditUI();

		setInputValue(findLabelledControl<HTMLInputElement>(document, 'Beats per measure'), '3');
		await flushAsync();

		await closeEditUI();
		await flushAsync();

		expect(transportMock.loopEnd).toBe('104:0:0');

		refreshAt('102:0:0', 'last');
		await flushAsync();
		expect(document.body.textContent).toContain('Beat 3 of 4');
		expect(beatStates(container)).toEqual([
			'is-previous',
			'is-previous',
			'is-current',
			'is-upcoming',
		]);

		transportMock.position = '100:0:0';
		for (const handler of transportHandlers.loopStart ?? []) {
			handler(1, 60);
		}
		refreshAt('100:0:0', 'last');
		await flushAsync();

		expect(document.body.textContent).toContain('Beat 1 of 3');
		expect(beatStates(container)).toEqual(['is-current', 'is-upcoming', 'is-upcoming']);

		await vi.waitFor(() => {
			expect(transportMock.loopEnd).toBe('103:0:0');
		});
	} finally {
		dispose();
	}
});

it('WHEN Edit is opened while stopped THEN Measure editing reaches the services and the Flash beat spaces', async () => {
	const { container, dispose } = await renderApplication();

	try {
		expect(document.body.textContent).toContain('Stopped');
		expect(container.querySelector('dialog[aria-labelledby]')).toBeNull();

		await openEditUI();

		expect(container.querySelector('[data-edit-ui]')).not.toBeNull();

		const tempoInput = findLabelledControl<HTMLInputElement>(document, 'Tempo (BPM)');
		const beatsPerMeasureInput = findLabelledControl<HTMLInputElement>(
			document,
			'Beats per measure',
		);
		const beatUnitSelect = findLabelledControl<HTMLSelectElement>(document, 'Beat unit');

		expect(tempoInput).toBeInstanceOf(HTMLInputElement);
		expect(beatsPerMeasureInput).toBeInstanceOf(HTMLInputElement);
		expect(beatUnitSelect).toBeInstanceOf(HTMLSelectElement);

		setInputValue(beatsPerMeasureInput, '3');
		await flushAsync();

		setInputValue(tempoInput, '140');
		await flushAsync();

		expect(transportBpmMock.value).toBe(140);
		expect(document.body.textContent).toContain('Stopped');

		await closeEditUI();

		expect(container.querySelectorAll('[data-flash-beat-spaces] li')).toHaveLength(3);
		expect(beatStates(container)).toEqual(['is-current', 'is-upcoming', 'is-upcoming']);
		expect(container.querySelectorAll('main[aria-label="Visualization"]')).toHaveLength(1);
	} finally {
		dispose();
	}
});

it('WHEN Edit is active and an EditUI control holds focus THEN pointer leaving the bar keeps focus and the edit stage', async () => {
	const { container, dispose } = await renderApplication();
	try {
		await openEditUI();

		const tempoInput = findLabelledControl<HTMLInputElement>(document, 'Tempo (BPM)');
		tempoInput.focus();
		expect(document.activeElement).toBe(tempoInput);

		const wrapper = container.querySelector<HTMLElement>('[data-shell-options]');
		expect(wrapper).not.toBeNull();
		wrapper?.dispatchEvent(new MouseEvent('mouseleave'));

		await flushAsync();

		expect(container.querySelector('[data-edit-ui]')).not.toBeNull();
		expect(document.activeElement).toBe(tempoInput);
	} finally {
		dispose();
	}
});

it('WHEN Edit is opened then pointer leaves the bar THEN the bar closes and focus rests in the edit stage', async () => {
	const { container, dispose } = await renderApplication();
	try {
		findButton('Options').click();
		await flushAsync();
		findButton('Edit').click();
		await flushAsync();

		expect(container.querySelector('[data-edit-ui]')).not.toBeNull();

		const editStage = container.querySelector<HTMLElement>('[data-edit-stage]');
		expect(editStage).not.toBeNull();
		expect(document.activeElement).toBe(editStage);

		const wrapper = container.querySelector<HTMLElement>('[data-shell-options]');
		wrapper?.dispatchEvent(new MouseEvent('mouseleave'));
		await flushAsync();

		expect(container.querySelector('[data-options-bar]')).toBeNull();
		expect(container.querySelector('[data-edit-ui]')).not.toBeNull();
		expect(document.activeElement).toBe(editStage);
	} finally {
		dispose();
	}
});

it('WHEN the visualisation is switched while playing THEN LEDs continue the beat stream without restarting playback', async () => {
	const { container, dispose } = await renderApplication();
	const sampler = loadMetronomeSamples();

	try {
		await startMetronome();

		tickAt('100:0:0', 1.25, 'last');
		await flushAsync();
		expect(document.body.textContent).toContain('Beat 1 of 4');

		findButton('Options').click();
		await flushAsync();
		setSelectValue(findLabelledControl<HTMLSelectElement>(document, 'Visualisation'), 'leds');
		await flushAsync();

		expect(
			container.querySelector('[data-shell-stage]')?.getAttribute('data-visualisation-mode'),
		).toBe('leds');
		expect(
			Array.from(container.querySelectorAll('[data-leds] li'), led =>
				led.getAttribute('data-state'),
			),
		).toEqual(['is-current', 'is-upcoming', 'is-upcoming', 'is-upcoming']);

		tickAt('101:0:0', 1.5, 'last');
		await flushAsync();

		expect(document.body.textContent).toContain('Beat 2 of 4');
		expect(
			Array.from(container.querySelectorAll('[data-leds] li'), led =>
				led.getAttribute('data-state'),
			),
		).toEqual(['is-previous', 'is-current', 'is-upcoming', 'is-upcoming']);
		expect(countRepeats('4n')).toBe(1);
		expect(sampler.triggerAttackReleaseCalls).toEqual([
			{ note: 'C1', duration: '4n', scheduledTime: 1.25, velocity: 1 },
			{ note: 'C2', duration: '4n', scheduledTime: 1.5, velocity: 0.5 },
		]);

		setSelectValue(findLabelledControl<HTMLSelectElement>(document, 'Visualisation'), 'flash');
		await flushAsync();

		expect(
			container.querySelector('[data-shell-stage]')?.getAttribute('data-visualisation-mode'),
		).toBe('flash');
		expect(beatStates(container)).toEqual([
			'is-previous',
			'is-current',
			'is-upcoming',
			'is-upcoming',
		]);
		expect(countRepeats('4n')).toBe(1);
	} finally {
		dispose();
	}
});

it('WHEN the drawer is opened THEN the viz squeezes, Flash options apply, and switching to LEDs swaps the drawer contents', async () => {
	const { container, dispose } = await renderApplication();

	try {
		findButton('Options').click();
		await flushAsync();
		findButton('Visualisation options').click();
		await flushAsync();

		const stage = container.querySelector('[data-shell-stage]');
		const drawer = container.querySelector('[data-viz-drawer]');

		expect(stage?.getAttribute('data-drawer-open')).toBe('true');
		expect(drawer).not.toBeNull();

		const closeButton = findButtonByAccessibleName(
			drawer as HTMLElement,
			'Close visualisation options',
		);
		expect(document.activeElement).toBe(closeButton);

		setInputValue(
			findLabelledControl<HTMLInputElement>(drawer as HTMLElement, 'Current beat colour'),
			'#112233',
		);
		await flushAsync();

		expect(
			container
				.querySelector<HTMLOListElement>('[data-flash-beat-spaces] ol')
				?.style.getPropertyValue('--__beat-current'),
		).toBe('#112233');

		setSelectValue(findLabelledControl<HTMLSelectElement>(document, 'Visualisation'), 'leds');
		await flushAsync();

		expect(container.querySelector('[data-viz-drawer]')).not.toBeNull();
		expect(drawer?.textContent).toContain('LED size');
		expect(drawer?.textContent).not.toContain('Current beat colour');

		setInputValue(findLabelledControl<HTMLInputElement>(drawer as HTMLElement, 'LED size'), '48');
		await flushAsync();

		expect(
			container
				.querySelector<HTMLOListElement>('[data-leds]')
				?.style.getPropertyValue('--__led-size'),
		).toBe('48px');

		closeButton.click();
		await flushAsync();

		expect(container.querySelector('[data-viz-drawer]')).toBeNull();
		expect(stage?.getAttribute('data-drawer-open')).toBe('false');
		expect(document.activeElement).toBe(findButton('Visualisation options'));
	} finally {
		dispose();
	}
});

it('WHEN the options bar hides while the drawer is open THEN focus stays in the drawer and closing restores it to the Options toggle', async () => {
	const { container, dispose } = await renderApplication();

	try {
		findButton('Options').click();
		await flushAsync();
		findButton('Visualisation options').click();
		await flushAsync();

		const drawer = container.querySelector('[data-viz-drawer]');
		const closeButton = findButtonByAccessibleName(
			drawer as HTMLElement,
			'Close visualisation options',
		);

		expect(document.activeElement).toBe(closeButton);

		const wrapper = container.querySelector<HTMLElement>('[data-shell-options]');
		wrapper?.dispatchEvent(new MouseEvent('mouseleave'));
		await flushAsync();

		expect(container.querySelector('[data-options-bar]')).toBeNull();
		expect(container.querySelector('[data-viz-drawer]')).not.toBeNull();
		expect(document.activeElement).toBe(closeButton);

		closeButton.click();
		await flushAsync();

		expect(container.querySelector('[data-viz-drawer]')).toBeNull();
		expect(document.activeElement).toBe(findButton('Options'));
	} finally {
		dispose();
	}
});

it('WHEN a stored LEDs default exists THEN the app starts on LEDs', async () => {
	window.localStorage.setItem(
		APP_SETTINGS_STORAGE_KEY,
		JSON.stringify({ defaultVisualisation: 'leds' }),
	);
	const { container, dispose } = await renderApplication();

	try {
		expect(
			container.querySelector('[data-shell-stage]')?.getAttribute('data-visualisation-mode'),
		).toBe('leds');
		expect(container.querySelectorAll('[data-leds] li')).toHaveLength(4);
	} finally {
		dispose();
	}
});

it('WHEN the default visualisation is changed in App Settings THEN it applies now, persists, and the panel has no play options', async () => {
	const { container, dispose } = await renderApplication();

	try {
		findButton('Options').click();
		await flushAsync();
		findButton('Settings').click();
		await flushAsync();

		const panel = container.querySelector('[data-app-settings]') as HTMLElement;

		expect(panel).not.toBeNull();
		expect(panel.textContent).not.toContain('Tempo (BPM)');
		expect(panel.textContent).not.toContain('Beats per measure');
		expect(panel.textContent).not.toContain('Beat unit');

		setSelectValue(findLabelledControl<HTMLSelectElement>(panel, 'Default visualisation'), 'leds');
		await flushAsync();

		expect(window.localStorage.getItem(APP_SETTINGS_STORAGE_KEY)).toBe(
			'{"defaultVisualisation":"leds"}',
		);

		findButtonByAccessibleName(panel, 'Close').click();
		await flushAsync();

		expect(container.querySelector('[data-app-settings]')).toBeNull();
		expect(
			container.querySelector('[data-shell-stage]')?.getAttribute('data-visualisation-mode'),
		).toBe('leds');
	} finally {
		dispose();
	}
});

it('WHEN Pattern mode is selected THEN the grid toggles cells and Pattern playback sounds on step without restarting transport', async () => {
	const { container, dispose } = await renderApplication();
	const metroSampler = findSamplerBySource('/audio/metronome/click.wav');
	const patternSampler = findSamplerBySource('/audio/metronome/click.wav', 1);

	metroSampler.options.onload();
	patternSampler.options.onload();

	try {
		await selectMode('pattern');
		findButton('Edit').click();
		await flushAsync();

		const grid = container.querySelector<HTMLElement>('[data-pattern-grid-editor]');

		expect(grid).not.toBeNull();
		expect(grid?.querySelectorAll('[data-lane="click"]')).toHaveLength(16);
		expect(grid?.querySelectorAll('[data-lane="wood"]')).toHaveLength(16);

		findButtonByAccessibleName(grid as HTMLElement, 'Click step 1').click();
		await flushAsync();
		findButtonByAccessibleName(grid as HTMLElement, 'Wood step 1').click();
		await flushAsync();
		findButtonByAccessibleName(grid as HTMLElement, 'Wood step 4').click();
		await flushAsync();
		findButtonByAccessibleName(grid as HTMLElement, 'Click step 6').click();
		await flushAsync();

		await closeEditUI();

		expect(beatStates(container)).toEqual([
			'is-current',
			'is-upcoming',
			'is-upcoming',
			'is-upcoming',
		]);

		await startMetronome();

		tickAt('100:0:0', 1.25, 'last');
		await flushAsync();

		expect(document.body.textContent).toContain('Beat 1 of 4');
		expect(metroSampler.triggerAttackReleaseCalls).toEqual([]);
		expect(patternSampler.triggerAttackReleaseCalls).toEqual([
			{ note: 'C1', duration: '4n', scheduledTime: 1.25, velocity: 1 },
			{ note: 'C2', duration: '4n', scheduledTime: 1.25, velocity: 1 },
			{ note: 'C2', duration: '4n', scheduledTime: 1.7, velocity: 1 },
		]);
		expect(countRepeats('4n')).toBe(1);

		tickAt('101:0:0', 1.85, 'last');
		await flushAsync();

		expect(document.body.textContent).toContain('Beat 2 of 4');
		expect(beatStates(container)).toEqual([
			'is-previous',
			'is-current',
			'is-upcoming',
			'is-upcoming',
		]);
		expect(patternSampler.triggerAttackReleaseCalls).toEqual([
			{ note: 'C1', duration: '4n', scheduledTime: 1.25, velocity: 1 },
			{ note: 'C2', duration: '4n', scheduledTime: 1.25, velocity: 1 },
			{ note: 'C2', duration: '4n', scheduledTime: 1.7, velocity: 1 },
			{ note: 'C1', duration: '4n', scheduledTime: 2, velocity: 1 },
		]);
		expect(metroSampler.triggerAttackReleaseCalls).toEqual([]);
		expect(countRepeats('4n')).toBe(1);

		transportMock.position = '101:0:2';
		await selectMode('metro');
		tickAt('102:0:0', 2.1, 'last');
		await flushAsync();

		expect(metroSampler.triggerAttackReleaseCalls).toEqual([
			{ note: 'C2', duration: '4n', scheduledTime: 2.1, velocity: 1 },
		]);
		expect(patternSampler.triggerAttackReleaseCalls).toHaveLength(4);
		expect(countRepeats('4n')).toBe(1);
	} finally {
		dispose();
	}
});

it('WHEN Pattern mode is active and the signature is edited while stopped THEN the grid re-derives its steps and out-of-range cells are retained', async () => {
	const { container, dispose } = await renderApplication();
	const patternSampler = findSamplerBySource('/audio/metronome/click.wav', 1);

	patternSampler.options.onload();

	try {
		await selectMode('pattern');
		findButton('Edit').click();
		await flushAsync();

		const grid = () => container.querySelector<HTMLElement>('[data-pattern-grid-editor]');

		expect(grid()?.querySelectorAll('[data-lane="click"]')).toHaveLength(16);

		findButtonByAccessibleName(grid() as HTMLElement, 'Click step 13').click();
		await flushAsync();
		expect(
			findButtonByAccessibleName(grid() as HTMLElement, 'Click step 13').getAttribute(
				'aria-pressed',
			),
		).toBe('true');

		setInputValue(findLabelledControl<HTMLInputElement>(document, 'Beats per measure'), '3');
		await flushAsync();

		expect(grid()?.querySelectorAll('[data-lane="click"]')).toHaveLength(12);
		expect(grid()?.querySelector('[aria-label="Click step 13"]')).toBeNull();

		setInputValue(findLabelledControl<HTMLInputElement>(document, 'Beats per measure'), '4');
		await flushAsync();

		expect(grid()?.querySelectorAll('[data-lane="click"]')).toHaveLength(16);
		expect(
			findButtonByAccessibleName(grid() as HTMLElement, 'Click step 13').getAttribute(
				'aria-pressed',
			),
		).toBe('true');
	} finally {
		dispose();
	}
});
