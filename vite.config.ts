import { defineConfig, loadEnv } from 'vite'
import path from 'path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'

const requiredEnv = [
  'VITE_API_URL',
  'VITE_DNS_LOOKUP_URL',
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_DATABASE_URL',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_STORAGE_BUCKET',
  'VITE_FIREBASE_MESSAGING_SENDER_ID',
  'VITE_FIREBASE_APP_ID',
  'VITE_FIREBASE_MEASUREMENT_ID',
  'VITE_FIREBASE_FUNCTIONS_REGION',
]

// Stop here rather than ship a site that cannot reach Firebase or the API.
function assertEnv(mode: string) {
  const env = loadEnv(mode, __dirname)
  const missing = requiredEnv.filter((name) => !env[name]?.trim())
  if (missing.length > 0) {
    throw new Error(`Missing environment variables: ${missing.join(', ')}. See .env.example.`)
  }
}

export default defineConfig(({ mode, isPreview }) => {
  if (!isPreview) assertEnv(mode)

  return {
    plugins: [
      react(),
      tailwindcss(),
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    assetsInclude: ['**/*.svg', '**/*.csv'],
    define: {
      // Vercel sets VERCEL=1 during its builds. Its analytics scripts only exist there (JD_FUNC_027).
      __ON_VERCEL__: JSON.stringify(process.env.VERCEL === '1'),
    },
    server: {
      port: 5173,
      open: true,
    },
  }
})
