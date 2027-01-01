export type ScheduledRepeat = {
	callback: (scheduledTime: number) => void;
	interval: string;
};

/** Collects the repeats scheduled through the Transport double. */
export const scheduledRepeats: ScheduledRepeat[] = [];
