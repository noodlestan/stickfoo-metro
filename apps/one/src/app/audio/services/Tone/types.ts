import { type Accessor } from 'solid-js';

export type ToneService = {
	isReady: Accessor<boolean>;
	start: () => Promise<void>;
};
