import { type Component } from 'solid-js';

import styles from './EditUI.module.scss';
import { MeasureGroup } from './MeasureGroup';
import { OptionGroup } from './OptionGroup';

// Single mode-specific grid-editor slot for Metro. The editor arrives with
// the Metro Accents Editor milestone; the slot renders nothing in Phase #3.
export const MetroGridEditorSlot: Component = () => null;

export const EditUI: Component = () => {
	return (
		<div class={styles.EditUI} data-edit-ui>
			<OptionGroup title="Measure" expandedByDefault>
				<MeasureGroup />
			</OptionGroup>
			<MetroGridEditorSlot />
		</div>
	);
};
