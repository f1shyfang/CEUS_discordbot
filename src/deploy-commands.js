import { REST, Routes } from 'discord.js';
import { config, requireConfig } from './config.js';
import * as request from './commands/request.js';
import * as configCommand from './commands/config.js';
import * as help from './commands/help.js';

requireConfig('token', 'clientId');

const body = [request, configCommand, help].map((command) => command.data.toJSON());
const rest = new REST().setToken(config.token);

const route = config.guildId
  ? Routes.applicationGuildCommands(config.clientId, config.guildId)
  : Routes.applicationCommands(config.clientId);

try {
  const result = await rest.put(route, { body });
  const where = config.guildId
    ? `in guild ${config.guildId}`
    : 'globally (can take up to an hour to appear)';
  console.log(`✅ Registered ${result.length} slash command(s) ${where}.`);
} catch (error) {
  console.error('Failed to register commands:', error);
  process.exit(1);
}
