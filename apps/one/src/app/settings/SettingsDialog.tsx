import type { ModalContext } from '@no-comply/solid-contexts';
import { Button, Display, ModalDialog } from '@no-comply/standard-ui';
import { Show, type Component } from 'solid-js';

import { deferDetachedDialogShow } from './deferDetachedDialogShow';
import { SettingsForm } from './SettingsForm';
import type { SettingsDialogProps } from './types';

deferDetachedDialogShow();

export const SettingsDialog: Component<SettingsDialogProps> = props => {
	function handleDiscard(context: ModalContext): void {
		void context.close();
		props.onClose();
	}

	return (
		<Show when={props.show}>
			<ModalDialog labelled size="s" focusable onDiscard={handleDiscard}>
				{childrenProps => (
					<>
						<Display level={2} {...childrenProps.dialog.$label}>
							Settings
						</Display>
						<SettingsForm />
						<Button variant="secondary" onPress={() => handleDiscard(childrenProps.dialog.context)}>
							Close
						</Button>
					</>
				)}
			</ModalDialog>
		</Show>
	);
};
