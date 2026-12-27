const escape = (s) => s.replaceAll('\0', '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Case-insensitive matches for text a visitor typed. */
export const contains = (s) => new RegExp(escape(s), 'i');
export const equalsIgnoreCase = (s) => new RegExp('^' + escape(s) + '$', 'i');

const DAY = 86400000, DHAKA = 6 * 3600000; // Bangladesh is UTC+6 all year
/** Midnight in Bangladesh, `days` from today. */
export const dhakaDay = (days = 0) => new Date(Math.floor((Date.now() + DHAKA) / DAY) * DAY - DHAKA + days * DAY);
