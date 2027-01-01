import { createSignatureService } from './createSignatureService';

export { createSignatureService } from './createSignatureService';
export { getBeatsFromSignature } from './getBeatsFromSignature';
export {
	DEFAULT_SIG_DIV,
	DEFAULT_SIG_NUM,
	SUPPORTED_SIG_DIVS,
	SUPPORTED_SIG_NUMS,
} from './constants';
export type { SignatureService, SignatureValue } from './types';

export const signatureService = createSignatureService();
