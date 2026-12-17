export type BeatCallback = (scheduledTime: number) => void;

export type TransportService = {
	start: () => void;
	stop: () => void;
	scheduleBeat: (callback: BeatCallback) => number;
	unscheduleBeat: (id: number) => void;
};
