export const REQUEST_TYPES = {
  'social-media': { label: 'Social Media', code: 'SOC', emoji: '📱', color: 0x1da1f2 },
  'graphic-design': { label: 'Graphic Design', code: 'DES', emoji: '🎨', color: 0xe91e63 },
  video: { label: 'Video / Motion', code: 'VID', emoji: '🎬', color: 0xe53935 },
  'email-campaign': { label: 'Email Campaign', code: 'EML', emoji: '📧', color: 0x34a853 },
  'press-release': { label: 'Press / PR', code: 'PR', emoji: '📰', color: 0x8e24aa },
  'event-promo': { label: 'Event Promotion', code: 'EVT', emoji: '🎟️', color: 0xfb8c00 },
  website: { label: 'Website / Landing Page', code: 'WEB', emoji: '🌐', color: 0x00acc1 },
  other: { label: 'Other', code: 'OTH', emoji: '📌', color: 0x607d8b },
};

export const DEFAULT_MAPPING_KEY = 'default';

export const PRIORITIES = {
  low: { label: 'Low', emoji: '🟢' },
  normal: { label: 'Normal', emoji: '🔵' },
  high: { label: 'High', emoji: '🟠' },
  urgent: { label: 'Urgent', emoji: '🔴' },
};

export function typeChoices() {
  return Object.entries(REQUEST_TYPES).map(([value, type]) => ({
    name: `${type.emoji} ${type.label}`,
    value,
  }));
}
