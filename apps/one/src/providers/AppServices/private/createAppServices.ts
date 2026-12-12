import { useNavigate } from '@solidjs/router';

import type { AppServicesAPI } from '../types';

export function createAppServices(): AppServicesAPI {
	const navigate = useNavigate();

	const home = () => {
		navigate('/');
	};

	const api: AppServicesAPI = {
		navigation: { home },
		status: { isReady: () => true },
	};

	return api;
}
