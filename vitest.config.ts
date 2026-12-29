import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    env: {
      AUTO_SEED_DEMO: 'true',
      RAZORPAY_KEY_ID: 'rzp_test_vitest',
      RAZORPAY_KEY_SECRET: 'vitest-key-secret',
      RAZORPAY_WEBHOOK_SECRET: 'vitest-webhook-secret',
    },
    include: ['server/src/tests/**/*.test.ts'],
    testTimeout: 30000,
    hookTimeout: 30000,
  },
});
