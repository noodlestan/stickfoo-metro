// @vitest-environment jsdom
import { ContextRootProvider, createContextRoot } from '@no-comply/solid-contexts';
import { render } from 'solid-js/web';
import { afterEach, expect, it } from 'vitest';

import { DEFAULT_BPM, MAX_BPM, MIN_BPM, tempoService } from '../audio/services/Tempo';
import { SettingsForm } from './SettingsForm';

let dispose: (() => void) | undefined;

afterEach(() => {
	dispose?.();
	dispose = undefined;
	document.body.innerHTML = '';
	tempoService.setBpm(DEFAULT_BPM);
});

function renderForm(): HTMLInputElement {
	const root = createContextRoot();
	dispose = render(
		() => (
			<ContextRootProvider root={root}>
				<SettingsForm />
			</ContextRootProvider>
		),
		document.body,
	);
	const label = Array.from(document.querySelectorAll('label')).find(
		candidate => candidate.textContent?.trim() === 'Tempo (BPM)',
	);
	const input = label?.htmlFor === undefined ? null : document.getElementById(label.htmlFor);
	if (!(input instanceof HTMLInputElement)) {
		throw new Error('Expected the Tempo (BPM) input to be rendered.');
	}
	return input;
}

function setValue(input: HTMLInputElement, value: string): void {
	input.value = value;
	input.dispatchEvent(new Event('input', { bubbles: true }));
}

it('renders the current tempo', () => {
	tempoService.setBpm(140);
	const input = renderForm();
	expect(input.value).toBe('140');
});

it('applies a valid tempo', () => {
	const input = renderForm();
	setValue(input, '140');
	expect(tempoService.bpm()).toBe(140);
});

it('clamps tempos below and above the MVP range', () => {
	const input = renderForm();
	setValue(input, '10');
	expect(tempoService.bpm()).toBe(MIN_BPM);
	setValue(input, '999');
	expect(tempoService.bpm()).toBe(MAX_BPM);
});

it('ignores an empty value', () => {
	tempoService.setBpm(120);
	const input = renderForm();
	setValue(input, '');
	expect(tempoService.bpm()).toBe(120);
});
