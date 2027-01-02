import type { Accessor } from 'solid-js';

import type { ModeService } from '../Mode';
import type { SamplerService } from '../Sampler';
import type { SignatureService } from '../Signature';
import type { TempoService } from '../Tempo';
import type { TransportService } from '../Transport';

export type PatternLaneId = 'click' | 'wood';

export type PatternLane = {
	id: PatternLaneId;
	label: string;
	note: string;
	sample: string;
};

export type PatternCells = Record<PatternLaneId, boolean[]>;

export type PatternServiceDependencies = {
	signatureService: SignatureService;
	tempoService: TempoService;
	samplerService: SamplerService;
	transportService: TransportService;
	modeService: ModeService;
};

export type PatternService = {
	stepsPerMeasure: Accessor<number>;
	isCellOn: (laneId: PatternLaneId, step: number) => boolean;
	toggleCell: (laneId: PatternLaneId, step: number) => void;
};
