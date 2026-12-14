import dotenv from 'dotenv';

let envLoaded = false;

/**
 * Load configuration from this process's own environment (and a local .env
 * in development) only. Secrets must come from the hosting platform's
 * secret store injected into this process — never harvested from other
 * processes' environments.
 */
export function ensureEnvironmentLoaded(): void {
  if (envLoaded) return;
  envLoaded = true;
  dotenv.config({ quiet: true });
}

// Auto-run on import
ensureEnvironmentLoaded();
