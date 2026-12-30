import {defineConfig} from '@playwright/test'

// Show failed assertions on the GitHub check even without a log download.
export default defineConfig({
  reporter: process.env.GITHUB_ACTIONS === 'true' ? [['dot'], ['github']] : undefined,
})
