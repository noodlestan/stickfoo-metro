import { createTempoService } from './createTempoService';

export { createTempoService } from './createTempoService';
export { DEFAULT_BPM, MAX_BPM, MIN_BPM } from './constants';
export type { TempoService } from './types';

export const tempoService = createTempoService();
