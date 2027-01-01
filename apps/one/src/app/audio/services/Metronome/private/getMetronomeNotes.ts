import type { FooTime } from '../../../types';

export type MetronomeNote = {
	note: string;
	velocity: number;
};

const steps = [
	undefined,
	undefined,
	undefined,
	{ accents: [1] }, // 3
	{ accents: [2] }, // 4
	{ accents: [2, 4] }, // 5
	{ accents: [3] }, // 6
	{ accents: [3, 5] }, // 7
	{ accents: [3, 6] }, // 8
	{ accents: [4, 7] }, // 9
	{ accents: [4, 8] }, // 10
	{ accents: [5, 8] }, // 11
	{ accents: [5, 10] }, // 12
	{ accents: [6, 11] }, // 13
	{ accents: [6, 12] }, // 14
	{ accents: [4, 10, 13] }, // 15
	{ accents: [4, 10, 14] }, // 16
];

export const getMetronomeNotes = (num: number, div: number, time: FooTime): MetronomeNote[] => {
	const { beat, frame } = time;
	const accents = steps[num]?.accents || [];

	if (beat === 0 && frame === 0) {
		return [{ note: 'C1', velocity: 1 }];
	}

	return [{ note: 'C2', velocity: accents.includes(beat) ? 1 : 0.5 }];
};
