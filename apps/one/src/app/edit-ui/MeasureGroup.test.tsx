// @vitest-environment jsdom
import { ContextRootProvider, createContextRoot } from '@no-comply/solid-contexts';
import { render } from 'solid-js/web';
import { afterEach, expect, it, vi } from 'vitest';

import { AudioServicesProvider, useAudioServices } from '../../providers/AudioServices';
import type { AudioServices } from '../../providers/AudioServices';
import { findLabelledControl } from '../../test/helpers/browser/findLabelledControl';
import { flushAsync } from '../../test/helpers/browser/flushAsync';
import { setInputValue, setSelectValue } from '../../test/helpers/browser/setInputValue';
import { DEFAULT_SIG_DIV, DEFAULT_SIG_NUM } from '../audio/services/Signature';
import { DEFAULT_PART_ID } from '../audio/services/SongParts';
import { MAX_BPM, MIN_BPM } from '../audio/services/Tempo';
import type { FooSignature } from '../audio/types';

import { MeasureGroup } from './MeasureGroup';

vi.mock('tone', async () => {
	const [toneMocks, transportMocks, samplerMocks] = await Promise.all([
		import('../../test/helpers/tone/contextMock'),
		import('../../test/helpers/transport/transportMock'),
		import('../../test/helpers/sampler/ToneSamplerDouble'),
	]);

	return {
		context: toneMocks.contextMock,
		Sampler: samplerMocks.ToneSamplerDouble,
		getDraw: () => transportMocks.drawMock,
		getTransport: () => transportMocks.transportMock,
	};
});

let dispose: (() => void) | undefined;
let services: AudioServices | undefined;

function CaptureServices(): null {
	services = useAudioServices();

	return null;
}

function audioServices(): AudioServices {
	if (services === undefined) {
		throw new Error('Expected MeasureGroup tests to render inside AudioServicesProvider.');
	}

	return services;
}

afterEach(() => {
	dispose?.();
	dispose = undefined;
	document.body.innerHTML = '';
	services = undefined;
});

function configuredSignature(): FooSignature | undefined {
	return audioServices()
		.songPartsService.parts()
		.find(part => part.id === DEFAULT_PART_ID)?.signature;
}

function renderForm(): void {
	const root = createContextRoot();
	dispose = render(
		() => (
			<ContextRootProvider root={root}>
				<AudioServicesProvider>
					<CaptureServices />
					<MeasureGroup />
				</AudioServicesProvider>
			</ContextRootProvider>
		),
		document.body,
	);
}

it('renders the current tempo', async () => {
	renderForm();
	const { tempoService } = audioServices();

	tempoService.setBpm(140);
	await flushAsync();

	const input = findLabelledControl<HTMLInputElement>(document, 'Tempo (BPM)');

	expect(input.value).toBe('140');
});

it('applies a valid tempo', () => {
	renderForm();
	const { tempoService } = audioServices();
	const input = findLabelledControl<HTMLInputElement>(document, 'Tempo (BPM)');

	setInputValue(input, '140');
	expect(tempoService.bpm()).toBe(140);
});

it('clamps tempos below and above the MVP range', () => {
	renderForm();
	const { tempoService } = audioServices();
	const input = findLabelledControl<HTMLInputElement>(document, 'Tempo (BPM)');

	setInputValue(input, '10');
	expect(tempoService.bpm()).toBe(MIN_BPM);
	setInputValue(input, '999');
	expect(tempoService.bpm()).toBe(MAX_BPM);
});

it('ignores an empty value', () => {
	renderForm();
	const { tempoService } = audioServices();

	tempoService.setBpm(120);

	const input = findLabelledControl<HTMLInputElement>(document, 'Tempo (BPM)');

	setInputValue(input, '');
	expect(tempoService.bpm()).toBe(120);
});

it('applies a valid numerator to the configured signature and updates the sounding signature immediately while stopped', () => {
	renderForm();
	const { signatureService } = audioServices();
	const input = findLabelledControl<HTMLInputElement>(document, 'Beats per measure');

	setInputValue(input, '3');
	expect(configuredSignature()).toEqual({ num: 3, div: DEFAULT_SIG_DIV });
	expect(signatureService.num()).toBe(3);
	expect(signatureService.div()).toBe(DEFAULT_SIG_DIV);
});

it('ignores unsupported numerators leaving the configured signature unchanged', () => {
	renderForm();
	const input = findLabelledControl<HTMLInputElement>(document, 'Beats per measure');

	for (const value of ['13', '0', '2.5']) {
		setInputValue(input, value);
		expect(configuredSignature()?.num).toBe(DEFAULT_SIG_NUM);
	}
});

it('applies a supported beat unit to the configured signature and updates the sounding signature immediately while stopped', () => {
	renderForm();
	const { signatureService } = audioServices();
	const select = findLabelledControl<HTMLSelectElement>(document, 'Beat unit');

	setSelectValue(select, '8');
	expect(configuredSignature()).toEqual({ num: DEFAULT_SIG_NUM, div: 8 });
	expect(signatureService.div()).toBe(8);
	expect(signatureService.num()).toBe(DEFAULT_SIG_NUM);
});

it('applies a valid numerator only to the configured signature while playing', () => {
	renderForm();
	const { signatureService, transportService } = audioServices();

	transportService.start();

	const input = findLabelledControl<HTMLInputElement>(document, 'Beats per measure');

	setInputValue(input, '3');
	expect(configuredSignature()).toEqual({ num: 3, div: DEFAULT_SIG_DIV });
	expect(signatureService.num()).toBe(DEFAULT_SIG_NUM);
});

it('WHEN rendered while stopped it reflects the current tempo and the configured and sounding signature', () => {
	renderForm();
	const { signatureService, songService, tempoService } = audioServices();

	tempoService.setBpm(140);
	songService.updatePartSignature(DEFAULT_PART_ID, { num: 6, div: 8 });
	signatureService.setSignature({ num: 6, div: 8 });

	const tempoInput = findLabelledControl<HTMLInputElement>(document, 'Tempo (BPM)');
	const numInput = findLabelledControl<HTMLInputElement>(document, 'Beats per measure');
	const divSelect = findLabelledControl<HTMLSelectElement>(document, 'Beat unit');

	expect(tempoInput.value).toBe('140');
	expect(numInput.value).toBe('6');
	expect(divSelect.value).toBe('8');
	expect(configuredSignature()).toEqual({ num: 6, div: 8 });
	expect(signatureService.num()).toBe(6);
	expect(signatureService.div()).toBe(8);
});

it('WHEN a non-finite tempo value is entered it leaves the tempo unchanged', () => {
	renderForm();
	const { tempoService } = audioServices();

	tempoService.setBpm(120);

	const input = findLabelledControl<HTMLInputElement>(document, 'Tempo (BPM)');

	setInputValue(input, '1e999');

	expect(tempoService.bpm()).toBe(120);
});

it('WHEN an unsupported numerator is entered from a non-default signature it leaves the configured and sounding signature unchanged', () => {
	renderForm();
	const { signatureService, songService } = audioServices();

	songService.updatePartSignature(DEFAULT_PART_ID, { num: 6, div: DEFAULT_SIG_DIV });
	signatureService.setSignature({ num: 6, div: DEFAULT_SIG_DIV });

	const input = findLabelledControl<HTMLInputElement>(document, 'Beats per measure');

	for (const value of ['13', '0', '2.5']) {
		setInputValue(input, value);

		expect(configuredSignature()).toEqual({ num: 6, div: DEFAULT_SIG_DIV });
		expect(signatureService.num()).toBe(6);
		expect(signatureService.div()).toBe(DEFAULT_SIG_DIV);
	}
});

it('WHEN a supported beat unit is selected while playing it updates only the configured signature', () => {
	renderForm();
	const { signatureService, transportService } = audioServices();

	transportService.start();

	const select = findLabelledControl<HTMLSelectElement>(document, 'Beat unit');

	setSelectValue(select, '8');

	expect(configuredSignature()).toEqual({ num: DEFAULT_SIG_NUM, div: 8 });
	expect(signatureService.div()).toBe(DEFAULT_SIG_DIV);
	expect(signatureService.num()).toBe(DEFAULT_SIG_NUM);
});

it('WHEN an unsupported beat unit is selected it leaves the configured and sounding signature unchanged', () => {
	renderForm();
	const { signatureService, songService } = audioServices();

	songService.updatePartSignature(DEFAULT_PART_ID, { num: DEFAULT_SIG_NUM, div: 8 });
	signatureService.setSignature({ num: DEFAULT_SIG_NUM, div: 8 });

	const select = findLabelledControl<HTMLSelectElement>(document, 'Beat unit');

	setSelectValue(select, '3');

	expect(configuredSignature()).toEqual({ num: DEFAULT_SIG_NUM, div: 8 });
	expect(signatureService.num()).toBe(DEFAULT_SIG_NUM);
	expect(signatureService.div()).toBe(8);
});
