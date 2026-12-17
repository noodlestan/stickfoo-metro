type ToneSamplerMockOptions = {
	onload: () => void;
};

type ToneSamplerMockInstance = {
	sampleMap: Record<string, string | AudioBuffer>;
	options: ToneSamplerMockOptions;
	triggerAttackReleaseCalls: { note: string; duration: string }[];
	disposed: boolean;
	toDestination: () => ToneSamplerMockInstance;
	triggerAttackRelease: (note: string, duration: string) => void;
	dispose: () => void;
};

export const toneSamplerMockInstances: ToneSamplerMockInstance[] = [];

/** @mocks Sampler from `tone` */
export function createToneSamplerMock() {
	return {
		Sampler: class {
			readonly sampleMap: Record<string, string | AudioBuffer>;
			readonly options: ToneSamplerMockOptions;
			readonly triggerAttackReleaseCalls: { note: string; duration: string }[] = [];
			disposed = false;

			constructor(
				sampleMap: Record<string, string | AudioBuffer>,
				options: ToneSamplerMockOptions,
			) {
				this.sampleMap = sampleMap;
				this.options = options;
				toneSamplerMockInstances.push(this);
			}

			toDestination(): ToneSamplerMockInstance {
				return this;
			}

			triggerAttackRelease(note: string, duration: string): void {
				this.triggerAttackReleaseCalls.push({ note, duration });
			}

			dispose(): void {
				this.disposed = true;
			}
		},
	};
}
