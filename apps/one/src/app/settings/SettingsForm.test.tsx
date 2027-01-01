// @vitest-environment jsdom
import { ContextRootProvider, createContextRoot } from '@no-comply/solid-contexts';
import { render } from 'solid-js/web';
import { afterEach, expect, it, vi } from 'vitest';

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

function findControl<T extends HTMLElement>(labelText: string): T {
	const label = Array.from(document.querySelectorAll('label')).find(
		candidate => candidate.textContent?.trim() === labelText,
	);
	const control = label?.htmlFor === undefined ? null : document.getElementById(label.htmlFor);
	if (control === null) {
		throw new Error(`Expected the ${labelText} control to be rendered.`);
	}
	return control as T;
}

function setValue(input: HTMLInputElement, value: string): void {
	input.value = value;
	input.dispatchEvent(new Event('input', { bubbles: true }));
}

it('renders the current tempo', () => {
	tempoService.setBpm(140);
	renderForm();
	const input = findControl<HTMLInputElement>('Tempo (BPM)');
	expect(input.value).toBe('140');
});

it('applies a valid tempo', () => {
	renderForm();
	const input = findControl<HTMLInputElement>('Tempo (BPM)');
	setValue(input, '140');
	expect(tempoService.bpm()).toBe(140);
});

it('clamps tempos below and above the MVP range', () => {
	renderForm();
	const input = findControl<HTMLInputElement>('Tempo (BPM)');
	setValue(input, '10');
	expect(tempoService.bpm()).toBe(MIN_BPM);
	setValue(input, '999');
	expect(tempoService.bpm()).toBe(MAX_BPM);
});

it('ignores an empty value', () => {
	tempoService.setBpm(120);
	renderForm();
	const input = findControl<HTMLInputElement>('Tempo (BPM)');
	setValue(input, '');
	expect(tempoService.bpm()).toBe(120);
});

it('applies a valid numerator to the configured signature and updates the sounding signature immediately while stopped', () => {
	renderForm();
	const input = findControl<HTMLInputElement>('Beats per measure');
	setValue(input, '3');
	expect(configuredSignature()).toEqual({ num: 3, div: DEFAULT_SIG_DIV });
	expect(signatureService.num()).toBe(3);
	expect(signatureService.div()).toBe(DEFAULT_SIG_DIV);
});

it('ignores unsupported numerators leaving the configured signature unchanged', () => {
	renderForm();
	const input = findControl<HTMLInputElement>('Beats per measure');
	for (const value of ['13', '0', '2.5']) {
		setValue(input, value);
		expect(configuredSignature()?.num).toBe(DEFAULT_SIG_NUM);
	}
});

it('applies a supported beat unit to the configured signature and updates the sounding signature immediately while stopped', () => {
	renderForm();
	const select = findControl<HTMLSelectElement>('Beat unit');
	select.value = '8';
	select.dispatchEvent(new Event('change', { bubbles: true }));
	expect(configuredSignature()).toEqual({ num: DEFAULT_SIG_NUM, div: 8 });
	expect(signatureService.div()).toBe(8);
	expect(signatureService.num()).toBe(DEFAULT_SIG_NUM);
});

it('applies a valid numerator only to the configured signature while playing', () => {
	transportService.start();
	renderForm();
	const input = findControl<HTMLInputElement>('Beats per measure');
	setValue(input, '3');
	expect(configuredSignature()).toEqual({ num: 3, div: DEFAULT_SIG_DIV });
	expect(signatureService.num()).toBe(DEFAULT_SIG_NUM);
});

it('renders the current signature', () => {
	songService.updatePartSignature(DEFAULT_PART_ID, { num: 6, div: 8 });
	renderForm();
	const numInput = findControl<HTMLInputElement>('Beats per measure');
	const divSelect = findControl<HTMLSelectElement>('Beat unit');
	expect(numInput.value).toBe('6');
	expect(divSelect.value).toBe('8');
});
