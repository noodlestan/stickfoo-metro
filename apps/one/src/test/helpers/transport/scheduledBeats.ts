export type ScheduledBeat = {
	callback: (scheduledTime: number) => void;
	interval: string;
};

/** Collects the beats scheduled through the Transport double. */
export const scheduledBeats: ScheduledBeat[] = [];
