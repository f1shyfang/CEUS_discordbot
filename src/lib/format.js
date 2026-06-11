import { PRIORITIES } from './requestTypes.js';

const THREAD_NAME_LIMIT = 100;

export function truncate(text, max) {
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1)}…`;
}

export function buildThreadName(id, title) {
  return truncate(`${id} | ${title.trim()}`, THREAD_NAME_LIMIT);
}

export function formatPriority(priority) {
  const def = PRIORITIES[priority] ?? PRIORITIES.normal;
  return `${def.emoji} ${def.label}`;
}
