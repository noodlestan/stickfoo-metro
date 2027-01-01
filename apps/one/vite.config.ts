import solid from 'vite-plugin-solid';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	plugins: [solid()],
	optimizeDeps: {
		exclude: [
			'@no-comply/solid-accessibility',
			'@no-comply/solid-composables',
			'@no-comply/solid-contexts',
			'@no-comply/solid-dev-tools',
			'@no-comply/solid-primitives',
			'@no-comply/standard-ui',
		],
	},
	css: {
		preprocessorOptions: {
			scss: {
				additionalData: `@use "@no-comply/standard-ui/scss/globals.scss" as *;`,
			},
		},
	},
	test: {
		environment: 'node',
		coverage: {
			include: [
				'src/app.tsx',
				'src/app/**/*.ts',
				'src/app/**/*.tsx',
				'src/providers/**/*.ts',
				'src/providers/**/*.tsx',
			],
			exclude: ['src/**/*.test.ts', 'src/**/*.test.tsx', 'src/test/**', 'src/**/types.ts'],
		},
	},
});
