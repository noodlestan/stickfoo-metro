// @vitest-environment jsdom
import { render } from 'solid-js/web';
import { expect, it } from 'vitest';

import { BeatSpaces } from './BeatSpaces';

function renderBeatSpaces(beatsPerMeasure: number, currentBeat?: number) {
	return render(
		() => <BeatSpaces beatsPerMeasure={beatsPerMeasure} currentBeat={currentBeat} />,
		document.body,
	);
}

function beatStates() {
	return Array.from(document.body.querySelectorAll('li'), space =>
		space.getAttribute('data-state'),
	);
}

it('WHEN 4 beats are configured it renders 4 spaces numbered from 1', () => {
	const dispose = renderBeatSpaces(4);

	try {
		const spaces = document.body.querySelectorAll('li');

		expect(spaces).toHaveLength(4);
		expect(Array.from(spaces, space => space.textContent)).toEqual(['1', '2', '3', '4']);
	} finally {
		dispose();
		document.body.innerHTML = '';
	}
});

it('WHEN 3 beats are configured it renders 3 spaces numbered from 1', () => {
	const dispose = renderBeatSpaces(3);

	try {
		const spaces = document.body.querySelectorAll('li');

		expect(spaces).toHaveLength(3);
		expect(Array.from(spaces, space => space.textContent)).toEqual(['1', '2', '3']);
	} finally {
		dispose();
		document.body.innerHTML = '';
	}
});

it('WHEN 12 beats are configured it renders 12 spaces numbered from 1', () => {
	const dispose = renderBeatSpaces(12);

	try {
		const spaces = document.body.querySelectorAll('li');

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
		document.body.innerHTML = '';
	}
});

it('WHEN the current beat is 1 it marks beat 1 as current and the rest as upcoming', () => {
	const dispose = renderBeatSpaces(4, 1);

	try {
		expect(beatStates()).toEqual(['is-current', 'is-upcoming', 'is-upcoming', 'is-upcoming']);
	} finally {
		dispose();
		document.body.innerHTML = '';
	}
});

it('WHEN the current beat is 3 it marks beats 1 and 2 as previous, 3 as current, and 4 as upcoming', () => {
	const dispose = renderBeatSpaces(4, 3);

	try {
		expect(beatStates()).toEqual(['is-previous', 'is-previous', 'is-current', 'is-upcoming']);
	} finally {
		dispose();
		document.body.innerHTML = '';
	}
});

it('WHEN the current beat is 4 it marks beats 1 to 3 as previous and 4 as current', () => {
	const dispose = renderBeatSpaces(4, 4);

	try {
		expect(beatStates()).toEqual(['is-previous', 'is-previous', 'is-previous', 'is-current']);
	} finally {
		dispose();
		document.body.innerHTML = '';
	}
});

it('WHEN no current beat is supplied it marks beat 1 as current', () => {
	const dispose = renderBeatSpaces(4);

	try {
		expect(beatStates()[0]).toBe('is-current');
	} finally {
		dispose();
		document.body.innerHTML = '';
	}
});

it('WHEN beats are rendered the list exposes the beat count as a --beats custom property', () => {
	const dispose = renderBeatSpaces(12);

	try {
		const list = document.body.querySelector('ol');

		expect(list?.style.getPropertyValue('--beats')).toBe('12');
	} finally {
		dispose();
		document.body.innerHTML = '';
	}
});
