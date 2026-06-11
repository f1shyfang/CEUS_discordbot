import { fileURLToPath } from 'node:url';

try {
  process.loadEnvFile();
} catch {
  // .env is optional — variables may come from the shell or host environment
}

export const config = {
  token: process.env.DISCORD_TOKEN ?? '',
  clientId: process.env.DISCORD_CLIENT_ID ?? '',
  guildId: process.env.DISCORD_GUILD_ID || null,
  dataFile: process.env.DATA_FILE || fileURLToPath(new URL('../data/store.json', import.meta.url)),
};

const ENV_NAMES = { token: 'DISCORD_TOKEN', clientId: 'DISCORD_CLIENT_ID' };

export function requireConfig(...keys) {
  const missing = keys.filter((key) => !config[key]);
  if (missing.length > 0) {
    const names = missing.map((key) => ENV_NAMES[key] ?? key).join(', ');
    console.error(`Missing required environment variable(s): ${names}.`);
    console.error('Copy .env.example to .env and fill them in (see README.md).');
    process.exit(1);
  }
}
