import { EmbedBuilder, MessageFlags, SlashCommandBuilder } from 'discord.js';
import { REQUEST_TYPES } from '../lib/requestTypes.js';

export const data = new SlashCommandBuilder().setName('help').setDescription('How to use the marketing request bot');

export async function execute(interaction) {
  const types = Object.values(REQUEST_TYPES)
    .map((type) => `${type.emoji} ${type.label}`)
    .join(' • ');

  const embed = new EmbedBuilder()
    .setColor(0x5865f2)
    .setTitle('📬 Marketing request bot')
    .setDescription('File marketing requests as threads — the right team gets pinged automatically.')
    .addFields(
      {
        name: '/request create',
        value: 'Pick a type and priority, fill in the form. A thread is opened and the configured team roles are pinged in it.',
      },
      {
        name: '/request close [id]',
        value: 'Close a request and archive its thread. Run it inside the thread, or pass an ID like `SOC-3`. Requester or **Manage Threads** only.',
      },
      { name: '/request list', value: 'See all open requests.' },
      {
        name: '/config (admins)',
        value: '`add-role` / `remove-role` map team roles to request types (or to *Default* for every type). `channel` routes all requests to one channel. `view` shows the setup.',
      },
      { name: 'Request types', value: types },
    );

  await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
}
