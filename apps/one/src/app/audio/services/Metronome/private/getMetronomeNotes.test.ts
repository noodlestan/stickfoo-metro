import { expect, it } from 'vitest';

import type { FooTime } from '../../../types';

import { getMetronomeNotes } from './getMetronomeNotes';

function makeTimeFixture(beat: number, frame = 0): FooTime {
	return { measure: 0, beat, frame };
}

it('WHEN the beat is the first beat it returns C1 at velocity 1', () => {
	const result = getMetronomeNotes(4, 4, makeTimeFixture(0));

	expect(result).toEqual([{ note: 'C1', velocity: 1 }]);
});

it('WHEN the beat is an ordinary beat it returns C2 at velocity 0.5', () => {
	const result = getMetronomeNotes(4, 4, makeTimeFixture(1));

	expect(result).toEqual([{ note: 'C2', velocity: 0.5 }]);
});

it('FOR numerator 5 it accents beats 2 and 4 and not beats 1 and 3', () => {
	const beatOne = getMetronomeNotes(5, 4, makeTimeFixture(1));
	const beatTwo = getMetronomeNotes(5, 4, makeTimeFixture(2));
	const beatThree = getMetronomeNotes(5, 4, makeTimeFixture(3));
	const beatFour = getMetronomeNotes(5, 4, makeTimeFixture(4));

	expect(beatOne).toEqual([{ note: 'C2', velocity: 0.5 }]);
	expect(beatTwo).toEqual([{ note: 'C2', velocity: 1 }]);
	expect(beatThree).toEqual([{ note: 'C2', velocity: 0.5 }]);
	expect(beatFour).toEqual([{ note: 'C2', velocity: 1 }]);
});

it('FOR numerator 7 it accents beats 3 and 5', () => {
	const beatThree = getMetronomeNotes(7, 4, makeTimeFixture(3));
	const beatFive = getMetronomeNotes(7, 4, makeTimeFixture(5));

	expect(beatThree).toEqual([{ note: 'C2', velocity: 1 }]);
	expect(beatFive).toEqual([{ note: 'C2', velocity: 1 }]);
});

it('FOR numerator 12 it accents beats 5 and 10', () => {
	const beatFive = getMetronomeNotes(12, 4, makeTimeFixture(5));
	const beatTen = getMetronomeNotes(12, 4, makeTimeFixture(10));

	expect(beatFive).toEqual([{ note: 'C2', velocity: 1 }]);
	expect(beatTen).toEqual([{ note: 'C2', velocity: 1 }]);
});

it('WHEN div is 8 it returns exactly one note for the beat step', () => {
	const result = getMetronomeNotes(4, 8, makeTimeFixture(1));

	expect(result).toEqual([{ note: 'C2', velocity: 0.5 }]);
});

it('WHEN div is 16 it returns exactly one note for the beat step', () => {
	const result = getMetronomeNotes(4, 16, makeTimeFixture(1));

	expect(result).toEqual([{ note: 'C2', velocity: 0.5 }]);
});

it('WHEN div is 4 it returns exactly one note for the beat step', () => {
	const result = getMetronomeNotes(4, 4, makeTimeFixture(2));

	expect(result).toEqual([{ note: 'C2', velocity: 1 }]);
});

it('WHEN div is 2 it returns exactly one note for the beat step', () => {
	const result = getMetronomeNotes(4, 2, makeTimeFixture(1));

	expect(result).toEqual([{ note: 'C2', velocity: 0.5 }]);
});

it('WHEN the first beat carries a frame it is not the downbeat note', () => {
	const result = getMetronomeNotes(4, 8, makeTimeFixture(0, 0.5));

	expect(result).toEqual([{ note: 'C2', velocity: 0.5 }]);
});
