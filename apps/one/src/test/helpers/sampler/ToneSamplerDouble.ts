type ToneSamplerMockOptions = {
	onload: () => void;
};

/** @mocks Sampler from `tone` */
export class ToneSamplerDouble {
	readonly sampleMap: Record<string, string | AudioBuffer>;
	readonly options: ToneSamplerMockOptions;
	readonly triggerAttackReleaseCalls: {
		note: string;
		duration: string;
		scheduledTime: number | undefined;
	}[] = [];

	disposed = false;

	constructor(sampleMap: Record<string, string | AudioBuffer>, options: ToneSamplerMockOptions) {
		this.sampleMap = sampleMap;
		this.options = options;
	}

	toDestination(): this {
		return this;
	}

	triggerAttackRelease(note: string, duration: string, scheduledTime?: number): void {
		this.triggerAttackReleaseCalls.push({ note, duration, scheduledTime });
	}

	dispose(): void {
		this.disposed = true;
	}
}
