import dotenv from 'dotenv';

/** Loaded before the server by "npm run demo": labelled sample data in its own database, never the real one. */
dotenv.config({ quiet: true });
const uri = new URL(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/');
uri.pathname = '/kommineni_demo';
Object.assign(process.env, {
  NODE_ENV: 'development',
  MONGODB_URI: uri.toString(),
  AUTO_SEED_DEMO: 'true',
  PORT: process.env.DEMO_PORT || '3001',
  DISABLE_HMR: 'true',
  // Real money must never move in the demo.
  RAZORPAY_KEY_ID: '',
  RAZORPAY_KEY_SECRET: '',
  RAZORPAY_WEBHOOK_SECRET: '',
});
