import type { FooMeasure, FooSignature } from '../../../types';
import { getBeatsFromSignature } from '../../Signature/getBeatsFromSignature';

export const makeMeasures = (
	part: string,
	signature: FooSignature,
	startMeasure: number,
	startBeat: number,
	measures: number = 1,
	repeat: number = 1,
	end?: boolean,
): FooMeasure[] => {
	return [...Array(repeat * measures).keys()].map(index => {
		const beats = getBeatsFromSignature(signature);

		return {
			index: startMeasure + index,
			part,
			signature,
			beats,
			startBeat: startBeat + index * beats,
			partIndex: index % measures,
			arrangementIndex: Math.floor(index / measures) % repeat,
			repeat,
			end,
		};
	});
};
