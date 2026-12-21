import { type Accessor, type Setter, createSignal } from 'solid-js';
import { Sampler } from 'tone';

import {
	MEASURE_START_SAMPLE_SLOT,
	ORDINARY_SAMPLE_SLOT,
	SAMPLE_DURATION,
	SAMPLE_NOTE,
} from './constants';
import { type SampleSlot, type SampleSource, type SamplerService } from './types';

type SampleSlotState = {
	sampler: Sampler | undefined;
	isReady: Accessor<boolean>;
	setReady: Setter<boolean>;
};

type SamplerServiceDependencies = {
	Sampler?: typeof Sampler;
};

export function createSamplerService({
	Sampler: SamplerImpl = Sampler,
}: SamplerServiceDependencies = {}): SamplerService {
	const [ordinaryIsReady, setOrdinaryIsReady] = createSignal(false);
	const [measureStartIsReady, setMeasureStartIsReady] = createSignal(false);
	const slots: Record<SampleSlot, SampleSlotState> = {
		[ORDINARY_SAMPLE_SLOT]: {
			sampler: undefined,
			isReady: ordinaryIsReady,
			setReady: setOrdinaryIsReady,
		},
		[MEASURE_START_SAMPLE_SLOT]: {
			sampler: undefined,
			isReady: measureStartIsReady,
			setReady: setMeasureStartIsReady,
		},
	};

	function loadSample(slot: SampleSlot, source: SampleSource): void {
		const slotState = slots[slot];
		slotState.setReady(false);

		const state: { currentSampler: Sampler | undefined } = { currentSampler: undefined };
		const onload = () => {
			if (state.currentSampler === undefined || slotState.sampler !== state.currentSampler) {
				return;
			}

			slotState.setReady(true);
		};
		const sampleMap = { [SAMPLE_NOTE]: source };
		const samplerOptions = { onload };
		const sampler = new SamplerImpl(sampleMap, samplerOptions);
		const previousSampler = slotState.sampler;
		state.currentSampler = sampler;
		slotState.sampler = sampler;

		sampler.toDestination();
		previousSampler?.dispose();
	}

	function isSampleReady(slot: SampleSlot): boolean {
		return slots[slot].isReady();
	}

	function playSample(beat: number, scheduledTime?: number): void {
		let selectedSlot: SampleSlot = ORDINARY_SAMPLE_SLOT;
		if (beat === 1 && isSampleReady(MEASURE_START_SAMPLE_SLOT)) {
			selectedSlot = MEASURE_START_SAMPLE_SLOT;
		}

		const slotState = slots[selectedSlot];
		if (!slotState.isReady()) {
			return;
		}

		const sampler = slotState.sampler;
		if (sampler === undefined) {
			return;
		}

		sampler.triggerAttackRelease(SAMPLE_NOTE, SAMPLE_DURATION, scheduledTime);
	}

	return {
		loadSample,
		isSampleReady,
		playSample,
	};
}
