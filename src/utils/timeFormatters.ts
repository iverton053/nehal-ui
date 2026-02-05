/**
 * Time formatting utilities for the Communication Hub
 */

/**
 * Formats a date to a relative "last seen" string
 * @param date - The date to format
 * @returns A human-readable relative time string
 */
export function formatLastSeen(date: Date | string | number): string {
  const dateObj = date instanceof Date ? date : new Date(date);
  const now = new Date();
  const diff = now.getTime() - dateObj.getTime();

  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return dateObj.toLocaleDateString();
}

/**
 * Formats a date to a short relative time string for messages
 * @param date - The date to format
 * @returns A short relative time string
 */
export function formatMessageTime(date: Date | string | number): string {
  const dateObj = date instanceof Date ? date : new Date(date);
  const now = new Date();
  const diff = now.getTime() - dateObj.getTime();

  if (diff < 60000) return 'now';
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m`;
  if (diff < 86400000) return dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return dateObj.toLocaleDateString();
}

/**
 * Formats a timestamp to a full date/time string
 * @param date - The date to format
 * @returns A full date/time string
 */
export function formatFullDateTime(date: Date | string | number): string {
  const dateObj = date instanceof Date ? date : new Date(date);
  return dateObj.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

/**
 * Formats a date for read receipt tooltips
 * @param date - The date to format
 * @returns A formatted read time string
 */
export function formatReadTime(date: Date | string | number): string {
  const dateObj = date instanceof Date ? date : new Date(date);
  const now = new Date();
  const isToday = dateObj.toDateString() === now.toDateString();

  if (isToday) {
    return `Today at ${dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  }

  return dateObj.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}
