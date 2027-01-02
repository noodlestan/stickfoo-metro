import type { CurrentMeasureService } from '../../app/audio/services/CurrentMeasure/types';
import type { MetronomeService } from '../../app/audio/services/Metronome/types';
import type { ModeService } from '../../app/audio/services/Mode/types';
import type { PatternService } from '../../app/audio/services/Pattern/types';
import type { SamplerService } from '../../app/audio/services/Sampler/types';
import type { SignatureService } from '../../app/audio/services/Signature/types';
import type { SongService } from '../../app/audio/services/Song/types';
import type { SongPartsService } from '../../app/audio/services/SongParts/types';
import type { TempoService } from '../../app/audio/services/Tempo/types';
import type { TimelineService } from '../../app/audio/services/Timeline/types';
import type { ToneService } from '../../app/audio/services/Tone/types';
import type { TransportService } from '../../app/audio/services/Transport/types';

export type AudioServices = {
	songPartsService: SongPartsService;
	songService: SongService;
	signatureService: SignatureService;
	timelineService: TimelineService;
	tempoService: TempoService;
	toneService: ToneService;
	samplerService: SamplerService;
	modeService: ModeService;
	transportService: TransportService;
	metronomeService: MetronomeService;
	patternService: PatternService;
	currentMeasureService: CurrentMeasureService;
};
