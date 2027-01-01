import type { FooMeasure, SignatureTrackEvent } from '../../../types';
import { getBeatsFromSignature } from '../../Signature/getBeatsFromSignature';
import { PRE_ROLL_PART_ID } from '../../SongParts/constants';
import { TRANSPORT_BEAT_OFFSET } from '../../Transport/constants';
import { TIMELINE_NUM_PRE_ROLL_MEASURES } from '../constants';

import { makeMeasures } from './makeMeasures';

export const makePreRollMeasures = (signatureEvents: SignatureTrackEvent[]): FooMeasure[] => {
	const { signature } = signatureEvents[0] as SignatureTrackEvent;
	const beats = getBeatsFromSignature(signature);
	const repeatPreRoll = TIMELINE_NUM_PRE_ROLL_MEASURES;
	const startBeat = TRANSPORT_BEAT_OFFSET - beats * repeatPreRoll;
	const preRollMeasures: FooMeasure[] = makeMeasures(
		PRE_ROLL_PART_ID,
		signature,
		-repeatPreRoll,
		startBeat,
		repeatPreRoll,
		1,
	);

	return preRollMeasures;
};
