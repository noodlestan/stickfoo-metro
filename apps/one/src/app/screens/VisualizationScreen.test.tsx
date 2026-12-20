// @vitest-environment jsdom
import { render } from 'solid-js/web';
import { getTransport } from 'tone';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import App from '../../app';
import { installDialogMethodsStub } from '../../test/helpers/browser/installDialogMethodsStub';
import { installMatchMediaStub } from '../../test/helpers/browser/installMatchMediaStub';
import { toneSamplerMockInstances } from '../../test/helpers/sampler';
import { contextResumeMock } from '../../test/helpers/tone/toneMock';
import { scheduledBeats, transportBpmMock } from '../../test/helpers/transport';
import { metronomeService } from '../audio/services/Metronome';

const transportMock = getTransport();
const transportStartMock = vi.mocked(transportMock.start);

vi.mock('tone', async () => {
	const [samplerMocks, transportMocks, toneMocks] = await Promise.all([
		import('../../test/helpers/sampler'),
		import('../../test/helpers/transport'),
		import('../../test/helpers/tone/toneMock'),
	]);
	const transportMock = transportMocks.createToneTransportMock();

	return {
		...toneMocks,
		Sampler: samplerMocks.ToneSamplerDouble,
		getTransport: () => transportMock,
	};
});

beforeEach(() => {
	vi.clearAllMocks();
	scheduledBeats.length = 0;
	transportBpmMock.value = 120;
});

afterEach(() => {
	metronomeService.stop();
});

function beatStates(): (string | null)[] {
	return Array.from(document.body.querySelectorAll('[data-flash-beat-spaces] li'), space =>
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

async function flushAsync(): Promise<void> {
	await new Promise<void>(resolve => window.setTimeout(resolve, 0));
	await new Promise<void>(resolve => window.setTimeout(resolve, 0));
}

function findSamplerBySource(source: string) {
	const sampler = toneSamplerMockInstances.find(candidate => candidate.sampleMap.C4 === source);
	if (sampler === undefined) {
		throw new Error(`Expected a sampler loaded with ${source}.`);
	}
	return sampler;
}

it('WHEN Tone startup rejects on Start it surfaces a failure and does not claim playback', async () => {
	contextResumeMock.mockRejectedValueOnce(new Error('startup failed'));
	const restoreMatchMedia = installMatchMediaStub();
	const restoreDialogMethods = installDialogMethodsStub();
	window.history.replaceState(null, '', '/');
	const dispose = render(() => <App />, document.body);

	try {
		await flushAsync();
		expect(document.body.textContent).toContain('Beat 1 of 4');
		expect(document.body.textContent).toContain('Stopped');

		findButton('Start metronome').click();
		await flushAsync();

		expect(document.body.textContent).toContain('Failed to start metronome.');
		expect(document.body.textContent).not.toContain('Playing');
		expect(document.body.textContent).toContain('Stopped');
		expect(metronomeService.isPlaying()).toBe(false);
		expect(transportStartMock).not.toHaveBeenCalled();
		expect(scheduledBeats).toHaveLength(0);
	} finally {
		dispose();
		restoreDialogMethods();
		restoreMatchMedia();
	}
});

it('WHEN Start is pressed it plays the expected samples and advances the visible beat', async () => {
	const ordinarySampler = findSamplerBySource('/audio/metronome/wood.mp3');
	const measureStartSampler = findSamplerBySource('/audio/metronome/click.wav');

	expect(ordinarySampler.sampleMap).toEqual({ C4: '/audio/metronome/wood.mp3' });
	expect(measureStartSampler.sampleMap).toEqual({ C4: '/audio/metronome/click.wav' });
	ordinarySampler.options.onload();
	measureStartSampler.options.onload();

	const restoreMatchMedia = installMatchMediaStub();
	const restoreDialogMethods = installDialogMethodsStub();
	window.history.replaceState(null, '', '/');
	const dispose = render(() => <App />, document.body);

	try {
		await flushAsync();
		const startButton = findButton('Start metronome');
		startButton.click();
		await vi.waitFor(() => {
			expect(metronomeService.isPlaying()).toBe(true);
		});
		await flushAsync();

		expect(transportBpmMock.value).toBe(100);
		expect(scheduledBeats).toHaveLength(1);
		expect(startButton.getAttribute('aria-disabled')).toBe('true');

		startButton.click();
		await flushAsync();
		expect(scheduledBeats).toHaveLength(1);

		const scheduledBeat = scheduledBeats[0];
		if (scheduledBeat === undefined) {
			throw new Error('Expected a scheduled beat after Start.');
		}

		scheduledBeat.callback(1.25);
		await flushAsync();
		expect(document.body.textContent).toContain('Beat 1 of 4');
		expect(document.body.textContent).toContain('Playing');
		expect(measureStartSampler.triggerAttackReleaseCalls).toEqual([
			{ note: 'C4', duration: '8n', scheduledTime: 1.25 },
		]);

		scheduledBeat.callback(1.5);
		await flushAsync();
		expect(document.body.textContent).toContain('Beat 2 of 4');
		expect(ordinarySampler.triggerAttackReleaseCalls).toEqual([
			{ note: 'C4', duration: '8n', scheduledTime: 1.5 },
		]);
	} finally {
		dispose();
		restoreDialogMethods();
		restoreMatchMedia();
	}
});

it('WHEN the default route mounts it renders one Visualization landmark with one beat-space region, one controls region, and no visualisation-mode selector', () => {
	const restoreMatchMedia = installMatchMediaStub();
	const restoreDialogMethods = installDialogMethodsStub();
	window.history.replaceState(null, '', '/');
	const dispose = render(() => <App />, document.body);

	try {
		const visualizationScreens = document.body.querySelectorAll('main[aria-label="Visualization"]');

		expect(visualizationScreens).toHaveLength(1);
		expect(visualizationScreens[0]?.querySelectorAll('[data-flash-beat-spaces]')).toHaveLength(1);
		expect(visualizationScreens[0]?.querySelectorAll('[data-flash-controls]')).toHaveLength(1);
		expect(visualizationScreens[0]?.querySelector('select')).toBeNull();
		expect(visualizationScreens[0]?.querySelector('[data-visualization-mode]')).toBeNull();
	} finally {
		dispose();
		restoreDialogMethods();
		restoreMatchMedia();
	}
});

it('WHEN Stop is pressed it halts playback and resets the visible beat to one', async () => {
	const ordinarySampler = findSamplerBySource('/audio/metronome/wood.mp3');
	const measureStartSampler = findSamplerBySource('/audio/metronome/click.wav');
	ordinarySampler.options.onload();
	measureStartSampler.options.onload();

	const restoreMatchMedia = installMatchMediaStub();
	const restoreDialogMethods = installDialogMethodsStub();
	window.history.replaceState(null, '', '/');
	const dispose = render(() => <App />, document.body);

	try {
		await flushAsync();
		findButton('Start metronome').click();
		await vi.waitFor(() => {
			expect(metronomeService.isPlaying()).toBe(true);
		});
		await flushAsync();

		const scheduledBeat = scheduledBeats[0];
		if (scheduledBeat === undefined) {
			throw new Error('Expected a scheduled beat after Start.');
		}
		scheduledBeat.callback(1.25);
		scheduledBeat.callback(1.5);
		await flushAsync();
		expect(document.body.textContent).toContain('Beat 2 of 4');

		findButton('Stop metronome').click();
		await flushAsync();

		expect(metronomeService.isPlaying()).toBe(false);
		expect(document.body.textContent).toContain('Beat 1 of 4');
		expect(document.body.textContent).toContain('Stopped');
	} finally {
		dispose();
		restoreDialogMethods();
		restoreMatchMedia();
	}
});

it('WHEN scheduled callbacks fire the flash spaces advance, Stop resets to beat one keeping them rendered, and restart schedules one new beat', async () => {
	const ordinarySampler = findSamplerBySource('/audio/metronome/wood.mp3');
	const measureStartSampler = findSamplerBySource('/audio/metronome/click.wav');
	ordinarySampler.options.onload();
	measureStartSampler.options.onload();

	const restoreMatchMedia = installMatchMediaStub();
	const restoreDialogMethods = installDialogMethodsStub();
	window.history.replaceState(null, '', '/');
	const dispose = render(() => <App />, document.body);

	try {
		await flushAsync();
		expect(beatStates()).toEqual(['is-current', 'is-upcoming', 'is-upcoming', 'is-upcoming']);

		findButton('Start metronome').click();
		await vi.waitFor(() => {
			expect(metronomeService.isPlaying()).toBe(true);
		});
		await flushAsync();

		const scheduledBeat = scheduledBeats[0];
		if (scheduledBeat === undefined) {
			throw new Error('Expected a scheduled beat after Start.');
		}

		scheduledBeat.callback(1.25);
		await flushAsync();
		expect(beatStates()).toEqual(['is-current', 'is-upcoming', 'is-upcoming', 'is-upcoming']);

		scheduledBeat.callback(1.5);
		await flushAsync();
		expect(beatStates()).toEqual(['is-previous', 'is-current', 'is-upcoming', 'is-upcoming']);

		findButton('Stop metronome').click();
		await flushAsync();

		expect(metronomeService.isPlaying()).toBe(false);
		expect(beatStates()).toEqual(['is-current', 'is-upcoming', 'is-upcoming', 'is-upcoming']);

		findButton('Start metronome').click();
		await vi.waitFor(() => {
			expect(metronomeService.isPlaying()).toBe(true);
		});
		await flushAsync();

		expect(scheduledBeats).toHaveLength(2);
		const restartedBeat = scheduledBeats[1];
		if (restartedBeat === undefined) {
			throw new Error('Expected a scheduled beat after restart.');
		}
		restartedBeat.callback(2);
		await flushAsync();
		expect(beatStates()).toEqual(['is-current', 'is-upcoming', 'is-upcoming', 'is-upcoming']);
		restartedBeat.callback(2.25);
		await flushAsync();
		expect(beatStates()).toEqual(['is-previous', 'is-current', 'is-upcoming', 'is-upcoming']);
	} finally {
		dispose();
		restoreDialogMethods();
		restoreMatchMedia();
	}
});
