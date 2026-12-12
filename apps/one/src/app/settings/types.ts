export type SettingsDialogProps = {
	show: boolean;
	onClose: () => void;
};

export type SettingsTriggerProps = {
	isExpanded: boolean;
	onOpen: () => void;
};
