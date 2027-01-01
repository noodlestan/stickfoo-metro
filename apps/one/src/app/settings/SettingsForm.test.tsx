// @vitest-environment jsdom
import { ContextRootProvider, createContextRoot } from '@no-comply/solid-contexts';
import { render } from 'solid-js/web';
import { afterEach, expect, it, vi } from 'vitest';

import { findLabelledControl } from '../../test/helpers/browser/findLabelledControl';
import { setInputValue, setSelectValue } from '../../test/helpers/browser/setInputValue';
import { DEFAULT_SIG_DIV, DEFAULT_SIG_NUM, signatureService } from '../audio/services/Signature';
import { songService } from '../audio/services/Song';
import { DEFAULT_PART_ID, songPartsService } from '../audio/services/SongParts';
import { DEFAULT_BPM, MAX_BPM, MIN_BPM, tempoService } from '../audio/services/Tempo';
import { transportService } from '../audio/services/Transport';
import type { FooSignature } from '../audio/types';

import { SettingsForm } from './SettingsForm';

vi.mock('tone', async () => {
	const { drawMock, transportMock: mockedTransport } =
		await import('../../test/helpers/transport/transportMock');

	return { getDraw: () => drawMock, getTransport: () => mockedTransport };
});

let dispose: (() => void) | undefined;

afterEach(() => {
	dispose?.();
	dispose = undefined;
	document.body.innerHTML = '';
	transportService.stop();
	tempoService.setBpm(DEFAULT_BPM);
	songService.updatePartSignature(DEFAULT_PART_ID, {
		num: DEFAULT_SIG_NUM,
		div: DEFAULT_SIG_DIV,
	});
	signatureService.setSignature({ num: DEFAULT_SIG_NUM, div: DEFAULT_SIG_DIV });
});

function configuredSignature(): FooSignature | undefined {
	return songPartsService.parts().find(part => part.id === DEFAULT_PART_ID)?.signature;
}

function renderForm(): void {
	const root = createContextRoot();
	dispose = render(
		() => (
			<ContextRootProvider root={root}>
				<SettingsForm />
			</ContextRootProvider>
		),
		document.body,
	);
}

it('renders the current tempo', () => {
	tempoService.setBpm(140);
	renderForm();
	const input = findLabelledControl<HTMLInputElement>(document, 'Tempo (BPM)');
	expect(input.value).toBe('140');
});

it('applies a valid tempo', () => {
	renderForm();
	const input = findLabelledControl<HTMLInputElement>(document, 'Tempo (BPM)');
	setInputValue(input, '140');
	expect(tempoService.bpm()).toBe(140);
});

it('clamps tempos below and above the MVP range', () => {
	renderForm();
	const input = findLabelledControl<HTMLInputElement>(document, 'Tempo (BPM)');
	setInputValue(input, '10');
	expect(tempoService.bpm()).toBe(MIN_BPM);
	setInputValue(input, '999');
	expect(tempoService.bpm()).toBe(MAX_BPM);
});

it('ignores an empty value', () => {
	tempoService.setBpm(120);
	renderForm();
	const input = findLabelledControl<HTMLInputElement>(document, 'Tempo (BPM)');
	setInputValue(input, '');
	expect(tempoService.bpm()).toBe(120);
});

it('applies a valid numerator to the configured signature and updates the sounding signature immediately while stopped', () => {
	renderForm();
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
	const select = findLabelledControl<HTMLSelectElement>(document, 'Beat unit');
	setSelectValue(select, '8');
	expect(configuredSignature()).toEqual({ num: DEFAULT_SIG_NUM, div: 8 });
	expect(signatureService.div()).toBe(8);
	expect(signatureService.num()).toBe(DEFAULT_SIG_NUM);
});

it('applies a valid numerator only to the configured signature while playing', () => {
	transportService.start();
	renderForm();
	const input = findLabelledControl<HTMLInputElement>(document, 'Beats per measure');
	setInputValue(input, '3');
	expect(configuredSignature()).toEqual({ num: 3, div: DEFAULT_SIG_DIV });
	expect(signatureService.num()).toBe(DEFAULT_SIG_NUM);
});

it('WHEN rendered while stopped it reflects the current tempo and the configured and sounding signature', () => {
	tempoService.setBpm(140);
	songService.updatePartSignature(DEFAULT_PART_ID, { num: 6, div: 8 });
	signatureService.setSignature({ num: 6, div: 8 });

	renderForm();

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
	tempoService.setBpm(120);

	renderForm();

	const input = findLabelledControl<HTMLInputElement>(document, 'Tempo (BPM)');

	setInputValue(input, '1e999');

	expect(tempoService.bpm()).toBe(120);
});

it('WHEN an unsupported numerator is entered from a non-default signature it leaves the configured and sounding signature unchanged', () => {
	songService.updatePartSignature(DEFAULT_PART_ID, { num: 6, div: DEFAULT_SIG_DIV });
	signatureService.setSignature({ num: 6, div: DEFAULT_SIG_DIV });

	renderForm();

	const input = findLabelledControl<HTMLInputElement>(document, 'Beats per measure');

	for (const value of ['13', '0', '2.5']) {
		setInputValue(input, value);

		expect(configuredSignature()).toEqual({ num: 6, div: DEFAULT_SIG_DIV });
		expect(signatureService.num()).toBe(6);
		expect(signatureService.div()).toBe(DEFAULT_SIG_DIV);
	}
});

it('WHEN a supported beat unit is selected while playing it updates only the configured signature', () => {
	transportService.start();

	renderForm();

	const select = findLabelledControl<HTMLSelectElement>(document, 'Beat unit');

	setSelectValue(select, '8');

	expect(configuredSignature()).toEqual({ num: DEFAULT_SIG_NUM, div: 8 });
	expect(signatureService.div()).toBe(DEFAULT_SIG_DIV);
	expect(signatureService.num()).toBe(DEFAULT_SIG_NUM);
});

it('WHEN an unsupported beat unit is selected it leaves the configured and sounding signature unchanged', () => {
	songService.updatePartSignature(DEFAULT_PART_ID, { num: DEFAULT_SIG_NUM, div: 8 });
	signatureService.setSignature({ num: DEFAULT_SIG_NUM, div: 8 });

	renderForm();

	const select = findLabelledControl<HTMLSelectElement>(document, 'Beat unit');

	setSelectValue(select, '3');

	expect(configuredSignature()).toEqual({ num: DEFAULT_SIG_NUM, div: 8 });
	expect(signatureService.num()).toBe(DEFAULT_SIG_NUM);
	expect(signatureService.div()).toBe(8);
});
