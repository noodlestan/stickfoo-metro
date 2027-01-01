// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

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
import { metronomeService } from '../audio/services/Metronome';
import { DEFAULT_SIG_DIV, DEFAULT_SIG_NUM, signatureService } from '../audio/services/Signature';
import { songService } from '../audio/services/Song';
import { DEFAULT_PART_ID } from '../audio/services/SongParts';
import { DEFAULT_BPM, tempoService } from '../audio/services/Tempo';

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
	// The singleton tempo effect applies the default BPM at import; do not
	// reset the BPM mock here or nothing re-applies it before the Start test.
	// The singleton's scheduled repeats/handlers likewise stay registered.
	resetTransportMock({ clearScheduledRepeats: false });
});

afterEach(() => {
	metronomeService.stop();
	songService.updatePartSignature(DEFAULT_PART_ID, { num: 4, div: 4 });
	signatureService.setSignature({ num: 4, div: 4 });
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

function findSettingsTrigger(container: HTMLElement): HTMLButtonElement {
	const trigger = container.querySelector<HTMLButtonElement>('button[aria-haspopup="dialog"]');

	if (trigger === null) {
		throw new Error('Expected the Settings trigger to be rendered.');
	}

	return trigger;
}

function findSettingsDialog(container: HTMLElement): HTMLDialogElement {
	const dialog = container.querySelector<HTMLDialogElement>('dialog[aria-labelledby]');

	if (dialog === null) {
		throw new Error('Expected the Settings dialog to be rendered.');
	}

	return dialog;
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

function loadMetronomeSamples(): ToneSamplerDouble {
	const sampler = findSamplerBySource('/audio/metronome/click.wav');

	sampler.options.onload();

	return sampler;
}

async function startMetronome(): Promise<void> {
	findButton('Start metronome').click();
	await vi.waitFor(() => {
		expect(metronomeService.isPlaying()).toBe(true);
	});
	await flushAsync();
}

it('WHEN Tone startup rejects on Start it surfaces a failure and does not claim playback', async () => {
	contextResumeMock.mockRejectedValueOnce(new Error('startup failed'));
	const { dispose } = await renderApplication();

	try {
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
	}
});

it('WHEN Start is pressed it plays the expected samples and advances the visible beat', async () => {
	const sampler = findSamplerBySource('/audio/metronome/click.wav');

	expect(sampler.sampleMap).toEqual({
		C1: '/audio/metronome/click.wav',
		C2: '/audio/metronome/wood.mp3',
	});
	sampler.options.onload();

	const { dispose } = await renderApplication();

	try {
		await startMetronome();
		const startButton = findButton('Start metronome');

		expect(transportBpmMock.value).toBe(100);
		expect(countRepeats('4n')).toBe(1);
		expect(startButton.getAttribute('aria-disabled')).toBe('true');

		startButton.click();
		await flushAsync();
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

it('WHEN the default route mounts it renders one Visualization landmark with one beat-space region, one controls region, and no visualisation-mode selector', async () => {
	const { dispose } = await renderApplication();

	try {
		const visualizationScreens = document.body.querySelectorAll('main[aria-label="Visualization"]');

		expect(visualizationScreens).toHaveLength(1);
		expect(visualizationScreens[0]?.querySelectorAll('[data-flash-beat-spaces]')).toHaveLength(1);
		expect(visualizationScreens[0]?.querySelectorAll('[data-flash-controls]')).toHaveLength(1);
		expect(visualizationScreens[0]?.querySelector('select')).toBeNull();
		expect(visualizationScreens[0]?.querySelector('[data-visualization-mode]')).toBeNull();
	} finally {
		dispose();
	}
});

it('WHEN scheduled callbacks fire the flash spaces advance through the beats', async () => {
	loadMetronomeSamples();

	const { container, dispose } = await renderApplication();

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

it('WHEN Stop is pressed it halts playback and resets the visible beat to one', async () => {
	loadMetronomeSamples();

	const { container, dispose } = await renderApplication();

	try {
		await startMetronome();

		tickAt('100:0:0', 1.25, 'last');
		tickAt('101:0:0', 1.5, 'last');
		await flushAsync();
		expect(document.body.textContent).toContain('Beat 2 of 4');

		findButton('Stop metronome').click();
		await flushAsync();

		expect(metronomeService.isPlaying()).toBe(false);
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

it('WHEN playback restarts after Stop the same 4n repeat is reused and the flash spaces advance again', async () => {
	loadMetronomeSamples();

	const { container, dispose } = await renderApplication();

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

		findButton('Stop metronome').click();
		await flushAsync();

		expect(metronomeService.isPlaying()).toBe(false);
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
	loadMetronomeSamples();

	const { container, dispose } = await renderApplication();

	try {
		expect(document.body.textContent).toContain('Beat 1 of 4');
		expect(document.body.textContent).toContain('Stopped');

		findSettingsTrigger(container).click();
		await flushAsync();

		const dialog = findSettingsDialog(container);

		setInputValue(findLabelledControl<HTMLInputElement>(dialog, 'Beats per measure'), '3');
		await flushAsync();

		findButtonByAccessibleName(dialog, 'Close').click();
		await flushAsync();

		expect(container.querySelector('dialog[aria-labelledby]')).toBeNull();
		await flushAsync();

		expect(document.body.textContent).toContain('Beat 1 of 3');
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
	loadMetronomeSamples();

	const { container, dispose } = await renderApplication();

	try {
		expect(document.body.textContent).toContain('Beat 1 of 4');
		expect(document.body.textContent).toContain('Stopped');

		findSettingsTrigger(container).click();
		await flushAsync();

		const dialog = findSettingsDialog(container);

		setSelectValue(findLabelledControl<HTMLSelectElement>(dialog, 'Beat unit'), '8');
		await flushAsync();

		findButtonByAccessibleName(dialog, 'Close').click();
		await flushAsync();

		expect(signatureService.div()).toBe(8);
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
	loadMetronomeSamples();

	const { container, dispose } = await renderApplication();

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

		findSettingsTrigger(container).click();
		await flushAsync();

		const playingDialog = findSettingsDialog(container);

		setInputValue(findLabelledControl<HTMLInputElement>(playingDialog, 'Beats per measure'), '3');
		await flushAsync();

		findButtonByAccessibleName(playingDialog, 'Close').click();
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

it('WHEN Settings is opened while stopped THEN editing beats per measure and tempo reaches the services and the Flash beat spaces', async () => {
	const { container, dispose } = await renderApplication();

	try {
		expect(metronomeService.isPlaying()).toBe(false);
		expect(container.querySelector('dialog[aria-labelledby]')).toBeNull();

		findSettingsTrigger(container).click();
		await flushAsync();

		const dialog = findSettingsDialog(container);
		const labelledById = dialog.getAttribute('aria-labelledby');
		const dialogTitle =
			labelledById === null ? null : dialog.ownerDocument.getElementById(labelledById);

		expect(dialog.open).toBe(true);
		expect(dialogTitle?.textContent?.trim()).toBe('Settings');

		const tempoInput = findLabelledControl<HTMLInputElement>(dialog, 'Tempo (BPM)');
		const beatsPerMeasureInput = findLabelledControl<HTMLInputElement>(dialog, 'Beats per measure');
		const beatUnitSelect = findLabelledControl<HTMLSelectElement>(dialog, 'Beat unit');

		expect(tempoInput).toBeInstanceOf(HTMLInputElement);
		expect(beatsPerMeasureInput).toBeInstanceOf(HTMLInputElement);
		expect(beatUnitSelect).toBeInstanceOf(HTMLSelectElement);

		setInputValue(beatsPerMeasureInput, '3');
		await flushAsync();

		expect(signatureService.num()).toBe(3);
		expect(container.querySelectorAll('[data-flash-beat-spaces] li')).toHaveLength(3);
		expect(beatStates(container)).toEqual(['is-current', 'is-upcoming', 'is-upcoming']);

		setInputValue(tempoInput, '140');
		await flushAsync();

		expect(tempoService.bpm()).toBe(140);
		expect(transportBpmMock.value).toBe(140);
		expect(metronomeService.isPlaying()).toBe(false);

		findButtonByAccessibleName(dialog, 'Close').click();
		await flushAsync();

		expect(container.querySelector('dialog[aria-labelledby]')).toBeNull();
		expect(container.querySelectorAll('main[aria-label="Visualization"]')).toHaveLength(1);
	} finally {
		dispose();
		tempoService.setBpm(DEFAULT_BPM);
		songService.updatePartSignature(DEFAULT_PART_ID, {
			num: DEFAULT_SIG_NUM,
			div: DEFAULT_SIG_DIV,
		});
		signatureService.setSignature({ num: DEFAULT_SIG_NUM, div: DEFAULT_SIG_DIV });
	}
});
