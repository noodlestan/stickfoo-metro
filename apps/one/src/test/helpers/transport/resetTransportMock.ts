import { scheduledRepeats } from './scheduledRepeats';
import { transportBpmMock } from './transportBpmMock';
import { transportHandlers, transportMock, transportTicksMock } from './transportMock';

export function resetTransportMock(
	options: { clearScheduledRepeats?: boolean; resetBpm?: boolean } = {},
): void {
	const { clearScheduledRepeats = true, resetBpm = false } = options;

	if (clearScheduledRepeats) {
		scheduledRepeats.length = 0;

		for (const event of Object.keys(transportHandlers)) {
			delete transportHandlers[event];
		}
	}

	transportMock.position = '100:0:0';
	transportMock.loop = false;
	transportMock.loopStart = '0:0:0';
	transportMock.loopEnd = '0:0:0';
	transportMock.timeSignature = 4;
	transportTicksMock.value = undefined;

	if (resetBpm) {
		transportBpmMock.value = 120;
	}
}
