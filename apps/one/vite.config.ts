import solid from 'vite-plugin-solid';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	plugins: [solid()],
	optimizeDeps: {
		exclude: [
			'@no-comply/solid-accessibility',
			'@no-comply/solid-composables',
			'@no-comply/solid-contexts',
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
			provider: 'v8',
			reporter: ['text', 'text-summary'],
			include: ['src/**/*.ts', 'src/**/*.tsx'],
			exclude: [
				'src/**/*.test.ts',
				'src/**/*.test.tsx',
				'src/test/**',
				'src/**/types.ts',
				'src/index.ts',
			],
			thresholds: {
				lines: 90,
				functions: 90,
				branches: 70,
				statements: 90,
			},
		},
	},
});
