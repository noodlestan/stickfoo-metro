import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { createServer } from 'vite';
import solid from 'vite-plugin-solid';

const appRoot = fileURLToPath(new URL('..', import.meta.url));

it('WHEN the root component is rendered it exposes exactly one Metro One heading', async () => {
	const server = await createServer({
		appType: 'custom',
		configFile: false,
		plugins: [solid({ ssr: true, solid: { generate: 'ssr' } })],
		root: appRoot,
		server: { middlewareMode: true },
	});

	try {
		const { default: App } = await server.ssrLoadModule('/src/app.tsx');
		const { renderToString } = (await server.ssrLoadModule(
			'solid-js/web',
		)) as typeof import('solid-js/web');
		const markup = renderToString(() => App());
		const headings = markup.match(/<h1(?:\s[^>]*)?>[\s\S]*?<\/h1>/g) ?? [];

		expect(headings).toEqual(['<h1>Metro One</h1>']);
	} finally {
		await server.close();
	}
});
