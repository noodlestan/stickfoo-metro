// @vitest-environment jsdom
import { render } from 'solid-js/web';
import { expect, it } from 'vitest';

import { BeatSpaces, type FlashBeatOptions } from './BeatSpaces';

function renderBeatSpaces(
	beatsPerMeasure: number,
	currentBeat?: number,
	options?: FlashBeatOptions,
) {
	const container = document.createElement('div');

	document.body.append(container);

	const dispose = render(
		() => (
			<BeatSpaces beatsPerMeasure={beatsPerMeasure} currentBeat={currentBeat} options={options} />
		),
		container,
	);

	return {
		container,
		dispose: () => {
			dispose();
			container.remove();
		},
	};
}

function beatStates(container: HTMLElement) {
	return Array.from(container.querySelectorAll('li'), space => space.getAttribute('data-state'));
}

it('WHEN 4 beats are configured it renders 4 spaces numbered from 1', () => {
	const { container, dispose } = renderBeatSpaces(4);

	try {
		const spaces = container.querySelectorAll('li');

		expect(spaces).toHaveLength(4);
		expect(Array.from(spaces, space => space.textContent)).toEqual(['1', '2', '3', '4']);
	} finally {
		dispose();
	}
});

it('WHEN 3 beats are configured it renders 3 spaces numbered from 1', () => {
	const { container, dispose } = renderBeatSpaces(3);

	try {
		const spaces = container.querySelectorAll('li');

		expect(spaces).toHaveLength(3);
		expect(Array.from(spaces, space => space.textContent)).toEqual(['1', '2', '3']);
	} finally {
		dispose();
	}
});

it('WHEN 12 beats are configured it renders 12 spaces numbered from 1', () => {
	const { container, dispose } = renderBeatSpaces(12);

	try {
		const spaces = container.querySelectorAll('li');

		expect(spaces).toHaveLength(12);
		expect(Array.from(spaces, space => space.textContent)).toEqual([
			'1',
			'2',
			'3',
			'4',
			'5',
			'6',
			'7',
			'8',
			'9',
			'10',
			'11',
			'12',
		]);
	} finally {
		dispose();
	}
});

it('WHEN the current beat is 1 it marks beat 1 as current and the rest as upcoming', () => {
	const { container, dispose } = renderBeatSpaces(4, 1);

	try {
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

it('WHEN the current beat is 3 it marks beats 1 and 2 as previous, 3 as current, and 4 as upcoming', () => {
	const { container, dispose } = renderBeatSpaces(4, 3);

	try {
		expect(beatStates(container)).toEqual([
			'is-previous',
			'is-previous',
			'is-current',
			'is-upcoming',
		]);
	} finally {
		dispose();
	}
});

it('WHEN the current beat is 4 it marks beats 1 to 3 as previous and 4 as current', () => {
	const { container, dispose } = renderBeatSpaces(4, 4);

	try {
		expect(beatStates(container)).toEqual([
			'is-previous',
			'is-previous',
			'is-previous',
			'is-current',
		]);
	} finally {
		dispose();
	}
});

it('WHEN no current beat is supplied it marks beat 1 as current', () => {
	const { container, dispose } = renderBeatSpaces(4);

	try {
		expect(beatStates(container)[0]).toBe('is-current');
	} finally {
		dispose();
	}
});

it('WHEN beats are rendered the list exposes the beat count as a --__beats custom property', () => {
	const { container, dispose } = renderBeatSpaces(12);

	try {
		const list = container.querySelector('ol');

		expect(list?.getAttribute('aria-label')).toBe('Beats');
		expect(list?.style.getPropertyValue('--__beats')).toBe('12');
	} finally {
		dispose();
	}
});

it('WHEN no options are supplied it exposes the current Flash values as custom properties', () => {
	const { container, dispose } = renderBeatSpaces(4);

	try {
		const list = container.querySelector('ol');

		expect(list?.style.getPropertyValue('--__beat-current')).toBe('#ffffff');
		expect(list?.style.getPropertyValue('--__beat-previous')).toBe('#808080');
		expect(list?.style.getPropertyValue('--__beat-upcoming')).toBe('#000000');
		expect(list?.style.getPropertyValue('--__beat-number-colour')).toBe('#ff0000');
		expect(list?.style.getPropertyValue('--__beat-number-weight')).toBe('700');
		expect(list?.style.getPropertyValue('--__beat-number-vmin')).toBe('70');
	} finally {
		dispose();
	}
});

it('WHEN options are supplied it exposes them as custom properties', () => {
	const { container, dispose } = renderBeatSpaces(4, 1, {
		currentColour: '#112233',
		previousColour: '#808080',
		upcomingColour: '#000000',
		numberColour: '#ff0000',
		numberWeight: 400,
		numberScaleVmin: 100,
	});

	try {
		const list = container.querySelector('ol');

		expect(list?.style.getPropertyValue('--__beat-current')).toBe('#112233');
		expect(list?.style.getPropertyValue('--__beat-number-weight')).toBe('400');
		expect(list?.style.getPropertyValue('--__beat-number-vmin')).toBe('100');
	} finally {
		dispose();
	}
});
