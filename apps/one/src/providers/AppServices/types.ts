import type { Accessor } from 'solid-js';

export type AppNavigationAPI = {
	home: () => void;
};

export type AppStatusAPI = {
	isReady: Accessor<boolean>;
};

export type AppServicesAPI = {
	navigation: AppNavigationAPI;
	status: AppStatusAPI;
};
