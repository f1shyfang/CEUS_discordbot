import {
  ChannelType,
  EmbedBuilder,
  InteractionContextType,
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder,
  channelMention,
  roleMention,
} from 'discord.js';
import { store } from '../store.js';
import { DEFAULT_MAPPING_KEY, REQUEST_TYPES, typeChoices } from '../lib/requestTypes.js';

const mappingChoices = [...typeChoices(), { name: '📣 Default (pinged for every type)', value: DEFAULT_MAPPING_KEY }];

export const data = new SlashCommandBuilder()
  .setName('config')
  .setDescription('Configure the marketing request bot')
  .setContexts(InteractionContextType.Guild)
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
  .addSubcommand((sub) =>
    sub
      .setName('add-role')
      .setDescription('Ping a role when this type of request is created')
      .addStringOption((opt) =>
        opt.setName('type').setDescription('Request type').setRequired(true).addChoices(...mappingChoices),
      )
      .addRoleOption((opt) => opt.setName('role').setDescription('Role to ping').setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName('remove-role')
      .setDescription('Stop pinging a role for this type of request')
      .addStringOption((opt) =>
        opt.setName('type').setDescription('Request type').setRequired(true).addChoices(...mappingChoices),
      )
      .addRoleOption((opt) => opt.setName('role').setDescription('Role to remove').setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName('channel')
      .setDescription('Post all new requests in one channel (omit the option to clear)')
      .addChannelOption((opt) =>
        opt
          .setName('channel')
          .setDescription('Channel for new request threads')
          .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement),
      ),
  )
  .addSubcommand((sub) => sub.setName('view').setDescription('Show the current configuration'));

export async function execute(interaction) {
  const sub = interaction.options.getSubcommand();
  if (sub === 'add-role') return addRole(interaction);
  if (sub === 'remove-role') return removeRole(interaction);
  if (sub === 'channel') return setChannel(interaction);
  if (sub === 'view') return view(interaction);
}

function mappingLabel(type) {
  return type === DEFAULT_MAPPING_KEY ? 'Default (all types)' : REQUEST_TYPES[type].label;
}

function currentRolesLine(guildId, type) {
  const roles = store.mappings(guildId)[type] ?? [];
  return roles.length > 0 ? roles.map(roleMention).join(' ') : '*none*';
}

async function addRole(interaction) {
  const type = interaction.options.getString('type', true);
  const role = interaction.options.getRole('role', true);
  const added = store.addRole(interaction.guildId, type, role.id);

  await interaction.reply({
    content: added
      ? `✅ ${roleMention(role.id)} will now be pinged for **${mappingLabel(type)}** requests.\nCurrently pinged: ${currentRolesLine(interaction.guildId, type)}`
      : `${roleMention(role.id)} is already pinged for **${mappingLabel(type)}** requests.`,
    flags: MessageFlags.Ephemeral,
    allowedMentions: { parse: [] },
  });
}

async function removeRole(interaction) {
  const type = interaction.options.getString('type', true);
  const role = interaction.options.getRole('role', true);
  const removed = store.removeRole(interaction.guildId, type, role.id);

  await interaction.reply({
    content: removed
      ? `🗑️ ${roleMention(role.id)} will no longer be pinged for **${mappingLabel(type)}** requests.\nCurrently pinged: ${currentRolesLine(interaction.guildId, type)}`
      : `${roleMention(role.id)} wasn’t configured for **${mappingLabel(type)}** requests.`,
    flags: MessageFlags.Ephemeral,
    allowedMentions: { parse: [] },
  });
}

async function setChannel(interaction) {
  const channel = interaction.options.getChannel('channel');
  store.setRequestChannel(interaction.guildId, channel?.id ?? null);

  await interaction.reply({
    content: channel
      ? `📍 New requests will be posted in ${channelMention(channel.id)}.`
      : '📍 Request channel cleared — requests are posted in the channel where the command is run.',
    flags: MessageFlags.Ephemeral,
  });
}

async function view(interaction) {
  const guildId = interaction.guildId;
  const mappings = store.mappings(guildId);

  const lines = Object.entries(REQUEST_TYPES).map(([key, type]) => {
    const roles = mappings[key] ?? [];
    return `${type.emoji} **${type.label}** — ${roles.length > 0 ? roles.map(roleMention).join(' ') : '*none*'}`;
  });

  const defaults = mappings[DEFAULT_MAPPING_KEY] ?? [];
  lines.push(`📣 **Default (all types)** — ${defaults.length > 0 ? defaults.map(roleMention).join(' ') : '*none*'}`);

  const channelId = store.getRequestChannel(guildId);
  lines.push('', `📍 Request channel: ${channelId ? channelMention(channelId) : '*channel where the command is run*'}`);

  const embed = new EmbedBuilder()
    .setColor(0x5865f2)
    .setTitle('⚙️ Marketing request configuration')
    .setDescription(lines.join('\n'));

  await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral, allowedMentions: { parse: [] } });
}
