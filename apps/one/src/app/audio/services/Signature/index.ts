import { createRoot } from 'solid-js';

import { songService } from '../Song';

import { createSignatureService } from './createSignatureService';

export { createSignatureService } from './createSignatureService';
export { getBeatsFromSignature } from './getBeatsFromSignature';
export {
	DEFAULT_SIG_DIV,
	DEFAULT_SIG_NUM,
	DEFAULT_SIGNATURE,
	DEFAULT_SIGNATURE_EVENTS,
	SUPPORTED_SIG_DIVS,
	SUPPORTED_SIG_NUMS,
} from './constants';
export type { SignatureService, SignatureServiceDependencies, SignatureValue } from './types';

export const signatureService = createRoot(() => createSignatureService({ songService }));
