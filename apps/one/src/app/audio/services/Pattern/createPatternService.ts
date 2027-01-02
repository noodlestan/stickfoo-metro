import { createSignal } from 'solid-js';

import type { FooTime } from '../../types';
import { createTransportSchedule } from '../Transport/createTransportSchedule';

import {
	PATTERN_LANES,
	PATTERN_MAX_STEPS,
	PATTERN_SAMPLE_MAP,
	PATTERN_STEPS_PER_BEAT,
	PATTERN_VELOCITY,
} from './constants';
import type {
	PatternCells,
	PatternLaneId,
	PatternService,
	PatternServiceDependencies,
} from './types';

function createEmptyCells(): PatternCells {
	return {
		click: Array.from({ length: PATTERN_MAX_STEPS }, () => false),
		wood: Array.from({ length: PATTERN_MAX_STEPS }, () => false),
	};
}

export function createPatternService(dependencies: PatternServiceDependencies): PatternService {
	const { signatureService, tempoService, samplerService, transportService, modeService } =
		dependencies;

	const { sampler } = samplerService.createSampler({ map: PATTERN_SAMPLE_MAP });
	const [cells, setCells] = createSignal<PatternCells>(createEmptyCells());

	const stepsPerMeasure = (): number => signatureService.num() * PATTERN_STEPS_PER_BEAT;

	const tick = (currentTime: number, time: FooTime): void => {
		const div = signatureService.div();
		const stepDuration = 60 / (tempoService.bpm() * div);
		const totalSteps = stepsPerMeasure();
		const currentCells = cells();

		for (let beatStep = 0; beatStep < PATTERN_STEPS_PER_BEAT; beatStep += 1) {
			const step = time.beat * PATTERN_STEPS_PER_BEAT + beatStep;

			if (step >= totalSteps) {
				break;
			}

			const scheduledTime = currentTime + beatStep * stepDuration;

			for (const lane of PATTERN_LANES) {
				if (currentCells[lane.id][step]) {
					sampler.triggerAttackRelease(lane.note, `${div}n`, scheduledTime, PATTERN_VELOCITY);
				}
			}
		}
	};

	createTransportSchedule(transportService, tick, 'beat', () => modeService.mode() === 'pattern');

	function isCellOn(laneId: PatternLaneId, step: number): boolean {
		if (step < 0 || step >= PATTERN_MAX_STEPS) {
			return false;
		}

		return cells()[laneId][step] ?? false;
	}

	function toggleCell(laneId: PatternLaneId, step: number): void {
		if (step < 0 || step >= PATTERN_MAX_STEPS) {
			return;
		}

		setCells(currentCells => ({
			...currentCells,
			[laneId]: currentCells[laneId].map((value, index) => (index === step ? !value : value)),
		}));
	}

	return {
		stepsPerMeasure,
		isCellOn,
		toggleCell,
	};
}
