import type { FooSignature } from '../../types';

export const getBeatsFromSignature = (signature: FooSignature): number =>
	signature.num / (signature.div / 4);
