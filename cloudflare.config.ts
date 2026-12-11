// Read by @sveltejs/adapter-cloudflare (v10+) through the Cloudflare Vite plugin.
// Replaces wrangler.jsonc, which the plugin no longer reads.
export default {
	worker: {
		name: 'compote-ui',
		compatibilityDate: '2026-12-10',
		compatibilityFlags: ['nodejs_als'],
		env: {
			ASSETS: { type: 'assets' }
		}
	}
};
