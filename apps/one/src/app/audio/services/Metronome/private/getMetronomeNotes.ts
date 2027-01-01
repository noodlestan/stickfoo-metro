import type { FooTime } from '../../../types';

export type MetronomeNote = {
	note: string;
	velocity: number;
	offsetSeconds: number;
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

export const getMetronomeNotes = (
	num: number,
	div: number,
	time: FooTime,
	bpm: number,
): MetronomeNote[] => {
	const { beat } = time;
	const accents = steps[num]?.accents || [];

	let subdivisionFrames: number[] = [];

	if (div === 8) {
		subdivisionFrames = [0.5];
	} else if (div === 16) {
		subdivisionFrames = [0.25, 0.5, 0.75];
	}

	const frames = [0, ...subdivisionFrames];

	return frames.map(frame => {
		const isFirst = beat === 0 && frame === 0;
		const note = isFirst ? 'C1' : 'C2';
		let velocity = 0.5;

		if (isFirst) {
			velocity = 1;
		} else if (frame > 0) {
			velocity = 0.2;
		} else if (accents.includes(beat)) {
			velocity = 1;
		}

		const offsetSeconds = frame * (4 / div) * (60 / bpm);

		return { note, velocity, offsetSeconds };
	});
};
