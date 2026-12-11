import { expect, it } from 'vitest';
import App from './app';

it('WHEN the application module is imported it exposes a root component', () => {
	expect(App).toBeTypeOf('function');
});
