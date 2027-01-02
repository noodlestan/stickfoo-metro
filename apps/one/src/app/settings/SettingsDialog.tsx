import type { ModalContext } from '@no-comply/solid-contexts';
import { Button, Display, Flex, ModalDialog } from '@no-comply/standard-ui';
import { type Component, Show } from 'solid-js';

import { MeasureGroup } from '../edit-ui/MeasureGroup';

import { deferDetachedDialogShow } from './deferDetachedDialogShow';
import type { SettingsDialogProps } from './types';

deferDetachedDialogShow();

export const SettingsDialog: Component<SettingsDialogProps> = props => {
	const handleDiscard = (context: ModalContext) => {
		context.close();
		props.onClose();
	};

	return (
		<Show when={props.show}>
			{/* onClose syncs parent state for ESC/backdrop dismissals, which bypass onDiscard. */}
			<ModalDialog labelled size="s" focusable onDiscard={handleDiscard} onClose={props.onClose}>
				{childrenProps => (
					<Flex padding="m" direction="column" gap="l">
						<Display level={2} {...childrenProps.dialog.$label}>
							Settings
						</Display>
						<MeasureGroup />
						<Button variant="secondary" onPress={() => handleDiscard(childrenProps.dialog.context)}>
							Close
						</Button>
					</Flex>
				)}
			</ModalDialog>
		</Show>
	);
};
