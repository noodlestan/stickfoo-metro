import { expect, it } from 'vitest';

import type { FooTime } from '../../../types';

import { getMetronomeNotes } from './getMetronomeNotes';

function makeTimeFixture(beat: number, frame = 0): FooTime {
	return { measure: 0, beat, frame };
}

it('WHEN the beat is the first beat it returns C1 at velocity 1 with no offset', () => {
	const result = getMetronomeNotes(4, 4, makeTimeFixture(0), 60);

	expect(result).toEqual([{ note: 'C1', velocity: 1, offsetSeconds: 0 }]);
});

it('WHEN the beat is an ordinary beat it returns C2 at velocity 0.5', () => {
	const result = getMetronomeNotes(4, 4, makeTimeFixture(1), 60);

	expect(result).toEqual([{ note: 'C2', velocity: 0.5, offsetSeconds: 0 }]);
});

it('FOR numerator 5 it accents beats 2 and 4 and not beats 1 and 3', () => {
	const beatOne = getMetronomeNotes(5, 4, makeTimeFixture(1), 60);
	const beatTwo = getMetronomeNotes(5, 4, makeTimeFixture(2), 60);
	const beatThree = getMetronomeNotes(5, 4, makeTimeFixture(3), 60);
	const beatFour = getMetronomeNotes(5, 4, makeTimeFixture(4), 60);

	expect(beatOne).toEqual([{ note: 'C2', velocity: 0.5, offsetSeconds: 0 }]);
	expect(beatTwo).toEqual([{ note: 'C2', velocity: 1, offsetSeconds: 0 }]);
	expect(beatThree).toEqual([{ note: 'C2', velocity: 0.5, offsetSeconds: 0 }]);
	expect(beatFour).toEqual([{ note: 'C2', velocity: 1, offsetSeconds: 0 }]);
});

it('FOR numerator 7 it accents beats 3 and 5', () => {
	const beatThree = getMetronomeNotes(7, 4, makeTimeFixture(3), 60);
	const beatFive = getMetronomeNotes(7, 4, makeTimeFixture(5), 60);

	expect(beatThree).toEqual([{ note: 'C2', velocity: 1, offsetSeconds: 0 }]);
	expect(beatFive).toEqual([{ note: 'C2', velocity: 1, offsetSeconds: 0 }]);
});

it('FOR numerator 12 it accents beats 5 and 10', () => {
	const beatFive = getMetronomeNotes(12, 4, makeTimeFixture(5), 60);
	const beatTen = getMetronomeNotes(12, 4, makeTimeFixture(10), 60);

	expect(beatFive).toEqual([{ note: 'C2', velocity: 1, offsetSeconds: 0 }]);
	expect(beatTen).toEqual([{ note: 'C2', velocity: 1, offsetSeconds: 0 }]);
});

it('WHEN div is 8 it adds the halfway subdivision at velocity 0.2', () => {
	const result = getMetronomeNotes(4, 8, makeTimeFixture(1), 60);

	expect(result).toEqual([
		{ note: 'C2', velocity: 0.5, offsetSeconds: 0 },
		{ note: 'C2', velocity: 0.2, offsetSeconds: 0.25 },
	]);
});

it('WHEN div is 16 it adds quarter subdivisions at velocity 0.2', () => {
	const result = getMetronomeNotes(4, 16, makeTimeFixture(1), 60);

	expect(result).toEqual([
		{ note: 'C2', velocity: 0.5, offsetSeconds: 0 },
		{ note: 'C2', velocity: 0.2, offsetSeconds: 0.0625 },
		{ note: 'C2', velocity: 0.2, offsetSeconds: 0.125 },
		{ note: 'C2', velocity: 0.2, offsetSeconds: 0.1875 },
	]);
});

it('WHEN div is 4 it adds no subdivision notes', () => {
	const result = getMetronomeNotes(4, 4, makeTimeFixture(2), 60);

	expect(result).toEqual([{ note: 'C2', velocity: 1, offsetSeconds: 0 }]);
});

it('WHEN div is 2 it adds no subdivision notes', () => {
	const result = getMetronomeNotes(4, 2, makeTimeFixture(1), 60);

	expect(result).toEqual([{ note: 'C2', velocity: 0.5, offsetSeconds: 0 }]);
});

it('WHEN bpm is halved the subdivision offsets double', () => {
	const atSixtyBpm = getMetronomeNotes(4, 8, makeTimeFixture(1), 60);
	const atThirtyBpm = getMetronomeNotes(4, 8, makeTimeFixture(1), 30);

	expect(atSixtyBpm[1]?.offsetSeconds).toBe(0.25);
	expect(atThirtyBpm[1]?.offsetSeconds).toBe(0.5);
});

it('WHEN a subdivision falls on beat 0 it is still C2 at velocity 0.2', () => {
	const result = getMetronomeNotes(4, 8, makeTimeFixture(0), 60);

	expect(result).toEqual([
		{ note: 'C1', velocity: 1, offsetSeconds: 0 },
		{ note: 'C2', velocity: 0.2, offsetSeconds: 0.25 },
	]);
});
