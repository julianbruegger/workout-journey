import {defineConfig} from '@playwright/test'
import {existsSync} from 'node:fs'

// Keep both the new checks and the existing test suite on the isolated app.
const baseURL = 'http://127.0.0.1:3000'
process.env.JOURNEY_URL = baseURL
export default defineConfig({
  testDir: '../..',
  testMatch: ['**/tests/*.spec.ts', '**/scripts/soc/*.spec.ts'],
  workers: 2,
  outputDir: '../../test-results/soc',
  snapshotPathTemplate: '{testDir}/docs/soc/baseline/{arg}{ext}',
  updateSnapshots: 'none',
  use: {
    baseURL,
    browserName:'chromium',
    launchOptions: {
      executablePath: process.env.SOC_CHROMIUM || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
    },
  },
  webServer: {
    command:'node server.mjs',
    url:baseURL+'/api/health',
    reuseExistingServer:false,
    gracefulShutdown: {signal:'SIGTERM', timeout:5000},
  },
})
