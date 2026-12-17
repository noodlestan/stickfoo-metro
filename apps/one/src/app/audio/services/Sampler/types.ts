export type SampleSlot = 'ordinary' | 'measure-start';

export type SampleSource = string | AudioBuffer;

export type SamplerService = {
	loadSample: (slot: SampleSlot, source: SampleSource) => void;
	isSampleReady: (slot: SampleSlot) => boolean;
	playSample: (beat: number, scheduledTime?: number) => void;
};
