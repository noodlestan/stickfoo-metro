// @vitest-environment jsdom
import { render } from 'solid-js/web';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import App from '../../app';
import { installDialogMethodsStub } from '../../test/helpers/browser/installDialogMethodsStub';
import { installMatchMediaStub } from '../../test/helpers/browser/installMatchMediaStub';
import { ToneSamplerDouble } from '../../test/helpers/sampler/ToneSamplerDouble';
import { contextResumeMock } from '../../test/helpers/tone/contextResumeMock';
import { scheduledRepeats } from '../../test/helpers/transport/scheduledRepeats';
import { transportBpmMock } from '../../test/helpers/transport/transportBpmMock';
import { transportHandlers, transportMock } from '../../test/helpers/transport/transportMock';
import { metronomeService } from '../audio/services/Metronome';
import { signatureService } from '../audio/services/Signature';
import { songService } from '../audio/services/Song';
import { DEFAULT_PART_ID } from '../audio/services/SongParts';

const samplerRegistry = vi.hoisted((): { instances: ToneSamplerDouble[] } => ({ instances: [] }));
const transportStartMock = vi.mocked(transportMock.start);

vi.mock('tone', async () => {
	const [samplerDoubles, toneMocks, transportMocks] = await Promise.all([
		import('../../test/helpers/sampler/ToneSamplerDouble'),
		import('../../test/helpers/tone/contextMock'),
		import('../../test/helpers/transport/transportMock'),
	]);

	class RecordingSamplerDouble extends samplerDoubles.ToneSamplerDouble {
		constructor(...args: ConstructorParameters<typeof samplerDoubles.ToneSamplerDouble>) {
			super(...args);
			samplerRegistry.instances.push(this);
		}
	}

	return {
		context: toneMocks.contextMock,
		Sampler: RecordingSamplerDouble,
		getDraw: () => transportMocks.drawMock,
		getTransport: () => transportMocks.transportMock,
	};
});

beforeEach(() => {
	vi.clearAllMocks();
	transportMock.position = '100:0:0';
	transportMock.loop = false;
	transportMock.loopStart = '0:0:0';
	transportMock.loopEnd = '0:0:0';
	transportMock.timeSignature = 4;
	// The singleton tempo effect applies the default BPM at import; do not
	// reset the BPM mock here or nothing re-applies it before the Start test.
});

afterEach(() => {
	metronomeService.stop();
	songService.updatePartSignature(DEFAULT_PART_ID, { num: 4, div: 4 });
	signatureService.setSignature({ num: 4, div: 4 });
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

function getRepeatCallback(interval: string): (scheduledTime: number) => void {
	const repeat = scheduledRepeats.filter(candidate => candidate.interval === interval).at(-1);

	if (repeat === undefined) {
		throw new Error(`Expected a scheduled repeat for interval "${interval}".`);
	}

	return repeat.callback;
}

function tickAt(position: string, scheduledTime: number): void {
	transportMock.position = position;
	getRepeatCallback('4n')(scheduledTime);
}

function refreshAt(position: string): void {
	transportMock.position = position;
	getRepeatCallback('32n')(0);
}

function countRepeats(interval: string): number {
	return scheduledRepeats.filter(candidate => candidate.interval === interval).length;
}

function findSamplerBySource(source: string) {
	const sampler = samplerRegistry.instances.find(candidate =>
		Object.values(candidate.sampleMap).includes(source),
	);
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
		expect(countRepeats('4n')).toBe(1);
	} finally {
		dispose();
		restoreDialogMethods();
		restoreMatchMedia();
	}
});

it('WHEN Start is pressed it plays the expected samples and advances the visible beat', async () => {
	const sampler = findSamplerBySource('/audio/metronome/click.wav');

	expect(sampler.sampleMap).toEqual({
		C1: '/audio/metronome/click.wav',
		C2: '/audio/metronome/wood.mp3',
	});
	sampler.options.onload();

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
		expect(countRepeats('4n')).toBe(1);
		expect(startButton.getAttribute('aria-disabled')).toBe('true');

		startButton.click();
		await flushAsync();
		expect(countRepeats('4n')).toBe(1);

		tickAt('100:0:0', 1.25);
		await flushAsync();
		expect(document.body.textContent).toContain('Beat 1 of 4');
		expect(document.body.textContent).toContain('Playing');
		expect(sampler.triggerAttackReleaseCalls).toEqual([
			{ note: 'C1', duration: '4n', scheduledTime: 1.25, velocity: 1 },
		]);

		tickAt('101:0:0', 1.5);
		await flushAsync();
		expect(document.body.textContent).toContain('Beat 2 of 4');
		expect(sampler.triggerAttackReleaseCalls).toEqual([
			{ note: 'C1', duration: '4n', scheduledTime: 1.25, velocity: 1 },
			{ note: 'C2', duration: '4n', scheduledTime: 1.5, velocity: 0.5 },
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
	const sampler = findSamplerBySource('/audio/metronome/click.wav');
	sampler.options.onload();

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

		tickAt('100:0:0', 1.25);
		tickAt('101:0:0', 1.5);
		await flushAsync();
		expect(document.body.textContent).toContain('Beat 2 of 4');

		findButton('Stop metronome').click();
		await flushAsync();

		expect(metronomeService.isPlaying()).toBe(false);
		expect(document.body.textContent).toContain('Beat 1 of 4');
		expect(document.body.textContent).toContain('Stopped');
		expect(beatStates()).toEqual(['is-current', 'is-upcoming', 'is-upcoming', 'is-upcoming']);
	} finally {
		dispose();
		restoreDialogMethods();
		restoreMatchMedia();
	}
});

it('WHEN scheduled callbacks fire the flash spaces advance, Stop resets to beat one keeping them rendered, and restart reuses the same repeat', async () => {
	const sampler = findSamplerBySource('/audio/metronome/click.wav');
	sampler.options.onload();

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

		tickAt('100:0:0', 1.25);
		await flushAsync();
		expect(beatStates()).toEqual(['is-current', 'is-upcoming', 'is-upcoming', 'is-upcoming']);

		tickAt('101:0:0', 1.5);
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

		expect(countRepeats('4n')).toBe(1);
		tickAt('100:0:0', 2);
		await flushAsync();
		expect(beatStates()).toEqual(['is-current', 'is-upcoming', 'is-upcoming', 'is-upcoming']);
		tickAt('101:0:0', 2.25);
		await flushAsync();
		expect(beatStates()).toEqual(['is-previous', 'is-current', 'is-upcoming', 'is-upcoming']);
	} finally {
		dispose();
		restoreDialogMethods();
		restoreMatchMedia();
	}
});

it('WHEN a signature edit is applied while stopped THEN the display shows the new beat count and pressing Start keeps it', async () => {
	const sampler = findSamplerBySource('/audio/metronome/click.wav');
	sampler.options.onload();

	const restoreMatchMedia = installMatchMediaStub();
	const restoreDialogMethods = installDialogMethodsStub();
	window.history.replaceState(null, '', '/');
	const dispose = render(() => <App />, document.body);

	try {
		await flushAsync();
		expect(document.body.textContent).toContain('Beat 1 of 4');
		expect(document.body.textContent).toContain('Stopped');

		// Mirrors the stopped branch of SettingsForm: configure the part and
		// push the sounding store immediately.
		songService.updatePartSignature(DEFAULT_PART_ID, { num: 3, div: 4 });
		signatureService.setSignature({ num: 3, div: 4 });
		await flushAsync();

		expect(document.body.textContent).toContain('Beat 1 of 3');
		expect(beatStates()).toEqual(['is-current', 'is-upcoming', 'is-upcoming']);

		findButton('Start metronome').click();
		await vi.waitFor(() => {
			expect(metronomeService.isPlaying()).toBe(true);
		});
		await flushAsync();

		expect(document.body.textContent).toContain('Playing');
		expect(document.body.textContent).toContain('Beat 1 of 3');
		expect(beatStates()).toEqual(['is-current', 'is-upcoming', 'is-upcoming']);

		tickAt('100:0:0', 1.25);
		await flushAsync();
		expect(document.body.textContent).toContain('Beat 1 of 3');

		tickAt('101:0:0', 1.5);
		await flushAsync();
		expect(document.body.textContent).toContain('Beat 2 of 3');
		expect(beatStates()).toEqual(['is-previous', 'is-current', 'is-upcoming']);
	} finally {
		dispose();
		restoreDialogMethods();
		restoreMatchMedia();
	}
});

it('WHEN a signature edit is queued while playing THEN Flash keeps the old beat count until loopStart fires', async () => {
	const sampler = findSamplerBySource('/audio/metronome/click.wav');
	sampler.options.onload();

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

		refreshAt('100:0:0');
		await flushAsync();
		expect(document.body.textContent).toContain('Beat 1 of 4');

		refreshAt('101:0:0');
		await flushAsync();
		expect(document.body.textContent).toContain('Beat 2 of 4');
		expect(beatStates()).toEqual(['is-previous', 'is-current', 'is-upcoming', 'is-upcoming']);

		songService.updatePartSignature(DEFAULT_PART_ID, { num: 3, div: 4 });

		refreshAt('102:0:0');
		await flushAsync();
		expect(document.body.textContent).toContain('Beat 3 of 4');
		expect(beatStates()).toEqual(['is-previous', 'is-previous', 'is-current', 'is-upcoming']);

		transportMock.position = '100:0:0';
		for (const handler of transportHandlers.loopStart ?? []) {
			handler(1, 60);
		}
		refreshAt('100:0:0');
		await flushAsync();

		expect(document.body.textContent).toContain('Beat 1 of 3');
		expect(beatStates()).toEqual(['is-current', 'is-upcoming', 'is-upcoming']);
	} finally {
		dispose();
		restoreDialogMethods();
		restoreMatchMedia();
	}
});
