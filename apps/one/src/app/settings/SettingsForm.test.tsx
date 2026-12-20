// @vitest-environment jsdom
import { ContextRootProvider, createContextRoot } from '@no-comply/solid-contexts';
import { render } from 'solid-js/web';
import { afterEach, expect, it } from 'vitest';

import { DEFAULT_SIG_DIV, DEFAULT_SIG_NUM, signatureService } from '../audio/services/Signature';
import { DEFAULT_BPM, MAX_BPM, MIN_BPM, tempoService } from '../audio/services/Tempo';

import { SettingsForm } from './SettingsForm';

let dispose: (() => void) | undefined;

afterEach(() => {
	dispose?.();
	dispose = undefined;
	document.body.innerHTML = '';
	tempoService.setBpm(DEFAULT_BPM);
	signatureService.setSignature({ num: DEFAULT_SIG_NUM, div: DEFAULT_SIG_DIV });
});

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

it('applies a valid numerator', () => {
	renderForm();
	const input = findControl<HTMLInputElement>('Beats per measure');
	setValue(input, '3');
	expect(signatureService.num()).toBe(3);
});

it('ignores unsupported numerators', () => {
	renderForm();
	const input = findControl<HTMLInputElement>('Beats per measure');
	for (const value of ['13', '0', '2.5']) {
		setValue(input, value);
		expect(signatureService.num()).toBe(DEFAULT_SIG_NUM);
	}
});

it('applies a supported beat unit', () => {
	renderForm();
	const select = findControl<HTMLSelectElement>('Beat unit');
	select.value = '8';
	select.dispatchEvent(new Event('change', { bubbles: true }));
	expect(signatureService.div()).toBe(8);
});

it('renders the current signature', () => {
	signatureService.setSignature({ num: 6, div: 8 });
	renderForm();
	const numInput = findControl<HTMLInputElement>('Beats per measure');
	const divSelect = findControl<HTMLSelectElement>('Beat unit');
	expect(numInput.value).toBe('6');
	expect(divSelect.value).toBe('8');
});
