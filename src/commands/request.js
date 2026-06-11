import {
  ActionRowBuilder,
  ChannelType,
  InteractionContextType,
  MessageFlags,
  ModalBuilder,
  PermissionFlagsBits,
  SlashCommandBuilder,
  TextInputBuilder,
  TextInputStyle,
  ThreadAutoArchiveDuration,
  roleMention,
  userMention,
} from 'discord.js';
import { store } from '../store.js';
import { PRIORITIES, REQUEST_TYPES, typeChoices } from '../lib/requestTypes.js';
import { buildThreadName, formatPriority, truncate } from '../lib/format.js';
import { requestEmbed, requestListEmbed } from '../lib/embeds.js';

export const MODAL_PREFIX = 'mreq:create';

const priorityChoices = Object.entries(PRIORITIES).map(([value, priority]) => ({
  name: `${priority.emoji} ${priority.label}`,
  value,
}));

export const data = new SlashCommandBuilder()
  .setName('request')
  .setDescription('Marketing requests')
  .setContexts(InteractionContextType.Guild)
  .addSubcommand((sub) =>
    sub
      .setName('create')
      .setDescription('File a new marketing request (opens a form)')
      .addStringOption((opt) =>
        opt
          .setName('type')
          .setDescription('What kind of request is this?')
          .setRequired(true)
          .addChoices(...typeChoices()),
      )
      .addStringOption((opt) =>
        opt
          .setName('priority')
          .setDescription('How urgent is it? (default: Normal)')
          .addChoices(...priorityChoices),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('close')
      .setDescription('Close a request and archive its thread')
      .addStringOption((opt) =>
        opt.setName('id').setDescription('Request ID, e.g. SOC-3 (not needed inside the request thread)'),
      ),
  )
  .addSubcommand((sub) => sub.setName('list').setDescription('List open marketing requests'));

export async function execute(interaction) {
  const sub = interaction.options.getSubcommand();
  if (sub === 'create') return create(interaction);
  if (sub === 'close') return close(interaction);
  if (sub === 'list') return list(interaction);
}

async function create(interaction) {
  const type = interaction.options.getString('type', true);
  const priority = interaction.options.getString('priority') ?? 'normal';
  const typeDef = REQUEST_TYPES[type];

  const modal = new ModalBuilder()
    .setCustomId(`${MODAL_PREFIX}:${type}:${priority}`)
    .setTitle(truncate(`New ${typeDef.label} request`, 45));

  const title = new TextInputBuilder()
    .setCustomId('title')
    .setLabel('Title')
    .setStyle(TextInputStyle.Short)
    .setRequired(true)
    .setMaxLength(80)
    .setPlaceholder('Short, descriptive title');

  const description = new TextInputBuilder()
    .setCustomId('description')
    .setLabel('Brief / description')
    .setStyle(TextInputStyle.Paragraph)
    .setRequired(true)
    .setMaxLength(2000)
    .setPlaceholder('What do you need? Goals, audience, copy, formats…');

  const deadline = new TextInputBuilder()
    .setCustomId('deadline')
    .setLabel('Deadline (optional)')
    .setStyle(TextInputStyle.Short)
    .setRequired(false)
    .setMaxLength(100)
    .setPlaceholder('e.g. Fri 20 Jun, before the launch event');

  const links = new TextInputBuilder()
    .setCustomId('links')
    .setLabel('Links / assets (optional)')
    .setStyle(TextInputStyle.Short)
    .setRequired(false)
    .setMaxLength(500)
    .setPlaceholder('Drive folder, brand kit, examples…');

  modal.addComponents(
    new ActionRowBuilder().addComponents(title),
    new ActionRowBuilder().addComponents(description),
    new ActionRowBuilder().addComponents(deadline),
    new ActionRowBuilder().addComponents(links),
  );

  await interaction.showModal(modal);
}

export async function handleModal(interaction) {
  const [, , type, priority] = interaction.customId.split(':');
  const typeDef = REQUEST_TYPES[type];
  if (!typeDef || !interaction.inGuild()) return;

  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  const guildId = interaction.guildId;
  const title = interaction.fields.getTextInputValue('title').trim();
  const description = interaction.fields.getTextInputValue('description').trim();
  const deadline = interaction.fields.getTextInputValue('deadline').trim() || null;
  const links = interaction.fields.getTextInputValue('links').trim() || null;

  const channel = await resolveRequestChannel(interaction);
  if (!channel) {
    return interaction.editReply(
      'I need a regular text channel to post this in. Run the command in a text channel, or have an admin set one with `/config channel`.',
    );
  }

  const id = store.nextRequestId(guildId, type);
  const request = {
    id,
    type,
    title,
    description,
    deadline,
    links,
    priority,
    status: 'open',
    requesterId: interaction.user.id,
    channelId: channel.id,
    messageId: null,
    threadId: null,
    createdAt: Date.now(),
  };

  const starter = await channel.send({ embeds: [requestEmbed(request, interaction.user.tag)] });
  const thread = await starter.startThread({
    name: buildThreadName(id, title),
    autoArchiveDuration: ThreadAutoArchiveDuration.OneWeek,
    reason: `Marketing request ${id} by ${interaction.user.tag}`,
  });

  const roleIds = store.rolesFor(guildId, type);
  const header =
    roleIds.length > 0
      ? roleIds.map((roleId) => roleMention(roleId)).join(' ')
      : '⚠️ No team roles are configured for this type yet — an admin can set them with `/config add-role`.';
  const intro = [
    header,
    `📣 New **${typeDef.label}** request from ${userMention(interaction.user.id)} — brief is in the message above.`,
    `Priority: ${formatPriority(priority)}${deadline ? ` • Deadline: ${deadline}` : ''}`,
    'When it’s done, run `/request close` here.',
  ].join('\n');

  await thread.send({
    content: intro,
    allowedMentions: { roles: roleIds, users: [interaction.user.id] },
  });

  request.messageId = starter.id;
  request.threadId = thread.id;
  store.createRequest(guildId, request);

  await interaction.editReply(`✅ Request **${id}** created → ${thread}`);
}

async function resolveRequestChannel(interaction) {
  const configuredId = store.getRequestChannel(interaction.guildId);
  if (configuredId) {
    const configured = await interaction.client.channels.fetch(configuredId).catch(() => null);
    if (configured && isThreadable(configured) && configured.guildId === interaction.guildId) {
      return configured;
    }
  }
  const current = interaction.channel;
  return current && isThreadable(current) ? current : null;
}

function isThreadable(channel) {
  return channel.type === ChannelType.GuildText || channel.type === ChannelType.GuildAnnouncement;
}

async function close(interaction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  const guildId = interaction.guildId;
  const idOption = interaction.options.getString('id');
  const request = idOption
    ? store.getRequest(guildId, idOption)
    : interaction.channel?.isThread()
      ? store.findByThread(guildId, interaction.channel.id)
      : null;

  if (!request) {
    return interaction.editReply(
      idOption
        ? `No request found with ID \`${idOption.toUpperCase()}\`.`
        : 'Run this inside a request thread, or pass an ID: `/request close id:SOC-3`.',
    );
  }
  if (request.status === 'closed') {
    return interaction.editReply(`Request **${request.id}** is already closed.`);
  }

  const canClose =
    request.requesterId === interaction.user.id ||
    interaction.memberPermissions?.has(PermissionFlagsBits.ManageThreads);
  if (!canClose) {
    return interaction.editReply('Only the requester or someone with **Manage Threads** can close this request.');
  }

  const closed = store.updateRequest(guildId, request.id, {
    status: 'closed',
    closedAt: Date.now(),
    closedById: interaction.user.id,
  });

  try {
    const parent = await interaction.client.channels.fetch(closed.channelId);
    const starter = await parent.messages.fetch(closed.messageId);
    const requester = await interaction.client.users.fetch(closed.requesterId).catch(() => null);
    await starter.edit({ embeds: [requestEmbed(closed, requester?.tag ?? 'unknown')] });
  } catch {
    // Starter message may have been deleted — closing still succeeds.
  }

  await interaction.editReply(`🔒 Request **${closed.id}** closed.`);

  const thread = await interaction.client.channels.fetch(closed.threadId).catch(() => null);
  if (thread?.isThread()) {
    await thread.send(`🔒 Closed by ${userMention(interaction.user.id)}.`).catch(() => {});
    await thread.setArchived(true, `Request ${closed.id} closed`).catch(() => {});
  }
}

async function list(interaction) {
  const open = store.openRequests(interaction.guildId);
  await interaction.reply({ embeds: [requestListEmbed(open)], flags: MessageFlags.Ephemeral });
}
