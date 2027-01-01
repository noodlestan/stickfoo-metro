import { ToneSamplerDouble } from './ToneSamplerDouble';

export function createRecordingSamplerDoubleClass(
	instances: ToneSamplerDouble[],
): typeof ToneSamplerDouble {
	return class RecordingSamplerDouble extends ToneSamplerDouble {
		constructor(...args: ConstructorParameters<typeof ToneSamplerDouble>) {
			super(...args);
			instances.push(this);
		}
	};
}
