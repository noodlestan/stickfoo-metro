import { type Accessor } from 'solid-js';

export type TempoService = {
	bpm: Accessor<number>;
	setBpm: (bpm: number) => void;
};
