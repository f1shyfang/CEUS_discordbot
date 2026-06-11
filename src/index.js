import { Client, Collection, Events, GatewayIntentBits, MessageFlags } from 'discord.js';
import { config, requireConfig } from './config.js';
import * as request from './commands/request.js';
import * as configCommand from './commands/config.js';
import * as help from './commands/help.js';

requireConfig('token');

const commands = new Collection();
for (const command of [request, configCommand, help]) {
  commands.set(command.data.name, command);
}

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

client.once(Events.ClientReady, (readyClient) => {
  console.log(`✅ Logged in as ${readyClient.user.tag}`);
  console.log(`   Serving ${readyClient.guilds.cache.size} server(s).`);
});

client.on(Events.InteractionCreate, async (interaction) => {
  try {
    if (interaction.isChatInputCommand()) {
      const command = commands.get(interaction.commandName);
      if (command) await command.execute(interaction);
      return;
    }
    if (interaction.isModalSubmit() && interaction.customId.startsWith(request.MODAL_PREFIX)) {
      await request.handleModal(interaction);
    }
  } catch (error) {
    console.error('Interaction failed:', error);
    if (!interaction.isRepliable()) return;
    const message = {
      content: '⚠️ Something went wrong handling that. Check the bot logs.',
      flags: MessageFlags.Ephemeral,
    };
    if (interaction.deferred || interaction.replied) {
      await interaction.followUp(message).catch(() => {});
    } else {
      await interaction.reply(message).catch(() => {});
    }
  }
});

process.on('unhandledRejection', (error) => {
  console.error('Unhandled rejection:', error);
});

client.login(config.token);
