import { createCurrentMeasureService } from '../../../app/audio/services/CurrentMeasure';
import { createMetronomeService } from '../../../app/audio/services/Metronome';
import { createModeService } from '../../../app/audio/services/Mode';
import { createPatternService } from '../../../app/audio/services/Pattern';
import { createSamplerService } from '../../../app/audio/services/Sampler';
import { createSignatureService } from '../../../app/audio/services/Signature';
import { DEFAULT_SONG, createSongService } from '../../../app/audio/services/Song';
import { createSongPartsService } from '../../../app/audio/services/SongParts';
import { createTempoService } from '../../../app/audio/services/Tempo';
import { createTimelineService } from '../../../app/audio/services/Timeline';
import { createToneService } from '../../../app/audio/services/Tone';
import { createTransportService } from '../../../app/audio/services/Transport';
import type { AudioServices } from '../types';

export function createAudioServices(): AudioServices {
	const songPartsService = createSongPartsService();
	const songService = createSongService({ songPartsService });

	songService.setData(DEFAULT_SONG);

	const signatureService = createSignatureService({ songService });
	const timelineService = createTimelineService({ songService, signatureService });
	const tempoService = createTempoService();
	const toneService = createToneService();
	const samplerService = createSamplerService();
	const modeService = createModeService();
	const transportService = createTransportService({
		timelineService,
		tempoService,
	});

	// Transport emits the sounding signature at its sync boundaries; the
	// provider composition is the single owner that writes the store.
	transportService.onSoundingSignature(signature => {
		signatureService.setSignature(signature);
	});
	// Factory construction rewinds before any listener can subscribe; prime
	// the initial stopped state through the guarded stopped-edit sync.
	transportService.syncSoundingSignature();

	transportService.setLoopOn(songService.loop().on);

	const metronomeService = createMetronomeService({
		toneService,
		signatureService,
		samplerService,
		transportService,
		modeService,
	});
	const patternService = createPatternService({
		signatureService,
		tempoService,
		samplerService,
		transportService,
		modeService,
	});
	const currentMeasureService = createCurrentMeasureService({ transportService });

	return {
		songPartsService,
		songService,
		signatureService,
		timelineService,
		tempoService,
		toneService,
		samplerService,
		modeService,
		transportService,
		metronomeService,
		patternService,
		currentMeasureService,
	};
}
