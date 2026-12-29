// Entry point for hosts that run `node server.js` inside the server/ folder (Render's Root Directory).
// The app itself is ../server.ts, which reads .env and dist/ from the project folder.
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
await import('../server.ts');
