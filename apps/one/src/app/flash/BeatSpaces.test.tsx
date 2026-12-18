// @vitest-environment jsdom
import { render } from 'solid-js/web';
import { expect, it } from 'vitest';

import { BeatSpaces } from './BeatSpaces';

function renderBeatSpaces(beatsPerMeasure: number) {
	return render(() => <BeatSpaces beatsPerMeasure={beatsPerMeasure} />, document.body);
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
