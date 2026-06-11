import { EmbedBuilder } from 'discord.js';
import { REQUEST_TYPES } from './requestTypes.js';
import { formatPriority, truncate } from './format.js';

const CLOSED_COLOR = 0x9e9e9e;
const BRAND_COLOR = 0x5865f2;

export function requestEmbed(request, requesterTag) {
  const type = REQUEST_TYPES[request.type];
  const closed = request.status === 'closed';
  const embed = new EmbedBuilder()
    .setColor(closed ? CLOSED_COLOR : type.color)
    .setTitle(truncate(`${type.emoji} ${request.id} — ${request.title}`, 256))
    .setDescription(truncate(request.description, 4000))
    .addFields(
      { name: 'Type', value: type.label, inline: true },
      { name: 'Priority', value: formatPriority(request.priority), inline: true },
      { name: 'Deadline', value: request.deadline || '—', inline: true },
    )
    .setFooter({ text: `Status: ${closed ? 'Closed' : 'Open'} • Requested by ${requesterTag}` })
    .setTimestamp(request.createdAt);

  if (request.links) {
    embed.addFields({ name: 'Links / Assets', value: truncate(request.links, 1024) });
  }
  return embed;
}

export function requestListEmbed(requests) {
  const lines = requests.slice(0, 20).map((request) => {
    const type = REQUEST_TYPES[request.type];
    const due = request.deadline ? ` • due ${request.deadline}` : '';
    const created = `<t:${Math.floor(request.createdAt / 1000)}:R>`;
    return `${type?.emoji ?? '📌'} **${request.id}** <#${request.threadId}> — ${formatPriority(request.priority)}${due} • ${created}`;
  });
  const overflow = requests.length > 20 ? `\n…and ${requests.length - 20} more.` : '';

  return new EmbedBuilder()
    .setColor(BRAND_COLOR)
    .setTitle('📋 Open marketing requests')
    .setDescription(requests.length === 0 ? 'No open requests. 🎉' : lines.join('\n') + overflow);
}
