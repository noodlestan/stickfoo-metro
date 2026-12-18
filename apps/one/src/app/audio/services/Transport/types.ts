export type BeatCallback = (scheduledTime: number) => void;

export type TransportService = {
	start: () => void;
	stop: () => void;
	setBpm: (bpm: number) => void;
	scheduleBeat: (callback: BeatCallback) => number;
	unscheduleBeat: (id: number) => void;
};
