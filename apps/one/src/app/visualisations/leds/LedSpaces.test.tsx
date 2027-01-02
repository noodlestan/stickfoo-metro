// @vitest-environment jsdom
import { render } from 'solid-js/web';
import { expect, it } from 'vitest';

import { LedSpaces, type LedSpacesProps } from './LedSpaces';

function renderLedSpaces(props: LedSpacesProps) {
	const container = document.createElement('div');

	document.body.append(container);

	const dispose = render(() => <LedSpaces {...props} />, container);

	return {
		container,
		dispose: () => {
			dispose();
			container.remove();
		},
	};
}

function ledStates(container: HTMLElement) {
	return Array.from(container.querySelectorAll('[data-leds] li'), led =>
		led.getAttribute('data-state'),
	);
}

it('WHEN 4 beats are configured it renders 4 LEDs with beat 1 lit by default', () => {
	const { container, dispose } = renderLedSpaces({ beatsPerMeasure: 4 });

	try {
		expect(ledStates(container)).toEqual([
			'is-current',
			'is-upcoming',
			'is-upcoming',
			'is-upcoming',
		]);
	} finally {
		dispose();
	}
});

it('WHEN the current beat is 3 it marks beats 1 and 2 as previous and 3 as current', () => {
	const { container, dispose } = renderLedSpaces({ beatsPerMeasure: 4, currentBeat: 3 });

	try {
		expect(ledStates(container)).toEqual([
			'is-previous',
			'is-previous',
			'is-current',
			'is-upcoming',
		]);
	} finally {
		dispose();
	}
});

it('WHEN no options are supplied it exposes the pinned default LED custom properties', () => {
	const { container, dispose } = renderLedSpaces({ beatsPerMeasure: 3 });

	try {
		const list = container.querySelector('ol');

		expect(list?.getAttribute('aria-label')).toBe('LEDs');
		expect(list?.style.getPropertyValue('--__led-size')).toBe('32px');
		expect(list?.style.getPropertyValue('--__led-gap')).toBe('12px');
		expect(list?.style.getPropertyValue('--__led-on')).toBe('#ffffff');
		expect(list?.style.getPropertyValue('--__led-off')).toBe('#3a3a3a');
		expect(container.textContent).not.toContain('Loops:');
	} finally {
		dispose();
	}
});

it('WHEN the loop-count readout is shown it renders the supplied loop count', () => {
	const { container, dispose } = renderLedSpaces({
		beatsPerMeasure: 4,
		loopCount: 2,
		options: {
			ledSize: 32,
			ledSpacing: 12,
			onColour: '#ffffff',
			offColour: '#3a3a3a',
			showLoopCount: true,
		},
	});

	try {
		expect(container.textContent).toContain('Loops: 2');
	} finally {
		dispose();
	}
});
