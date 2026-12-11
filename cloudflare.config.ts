// Read by @sveltejs/adapter-cloudflare (v10+) through the Cloudflare Vite plugin.
// Replaces wrangler.jsonc, which the plugin no longer reads.
export default {
	worker: {
		name: 'compote-ui',
		compatibilityDate: '2025-05-26',
		compatibilityFlags: ['nodejs_als'],
		env: {
			ASSETS: { type: 'assets' }
		}
	}
};
