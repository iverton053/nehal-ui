/**
 * API Field Transformation Utility
 *
 * Handles conversion between frontend (camelCase) and backend (snake_case) field names.
 * Use these utilities when sending requests to or receiving responses from the API.
 */

/**
 * Convert a string from camelCase to snake_case
 */
export function toSnakeCase(str: string): string {
  return str.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
}

/**
 * Convert a string from snake_case to camelCase
 */
export function toCamelCase(str: string): string {
  return str.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
}

/**
 * Deep convert object keys from camelCase to snake_case
 * Use when sending data to the backend API
 */
export function toSnakeCaseKeys<T>(obj: T): T {
  if (obj === null || obj === undefined) {
    return obj;
  }

  if (Array.isArray(obj)) {
    return obj.map((item) => toSnakeCaseKeys(item)) as T;
  }

  if (typeof obj === 'object' && obj !== null) {
    const result: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(obj)) {
      const snakeKey = toSnakeCase(key);
      result[snakeKey] = toSnakeCaseKeys(value);
    }
    return result as T;
  }

  return obj;
}

/**
 * Deep convert object keys from snake_case to camelCase
 * Use when receiving data from the backend API
 */
export function toCamelCaseKeys<T>(obj: T): T {
  if (obj === null || obj === undefined) {
    return obj;
  }

  if (Array.isArray(obj)) {
    return obj.map((item) => toCamelCaseKeys(item)) as T;
  }

  if (typeof obj === 'object' && obj !== null) {
    const result: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(obj)) {
      const camelKey = toCamelCase(key);
      result[camelKey] = toCamelCaseKeys(value);
    }
    return result as T;
  }

  return obj;
}

/**
 * Field mapping configuration for specific transformations
 * Maps frontend field names to backend field names
 */
export const FIELD_MAPPINGS: Record<string, string> = {
  // Notification settings
  emailNotifications: 'email',
  pushNotifications: 'push',
  desktopNotifications: 'desktop',

  // Dashboard settings
  widgetRefreshInterval: 'refresh_interval',

  // User fields
  firstName: 'first_name',
  lastName: 'last_name',

  // Common fields
  createdAt: 'created_at',
  updatedAt: 'updated_at',
  deletedAt: 'deleted_at',
  userId: 'user_id',
  agencyId: 'agency_id',
  clientId: 'client_id',
  teamId: 'team_id',
};

/**
 * Reverse field mapping (backend to frontend)
 */
export const REVERSE_FIELD_MAPPINGS: Record<string, string> = Object.entries(
  FIELD_MAPPINGS
).reduce((acc, [frontend, backend]) => {
  acc[backend] = frontend;
  return acc;
}, {} as Record<string, string>);

/**
 * Transform object using specific field mappings (frontend to backend)
 * Use for fields that don't follow standard snake_case conversion
 */
export function transformToBackend<T extends Record<string, unknown>>(
  obj: T,
  customMappings?: Record<string, string>
): Record<string, unknown> {
  const mappings = { ...FIELD_MAPPINGS, ...customMappings };
  const result: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(obj)) {
    const backendKey = mappings[key] || toSnakeCase(key);
    result[backendKey] = value !== null && typeof value === 'object' && !Array.isArray(value)
      ? transformToBackend(value as Record<string, unknown>, customMappings)
      : value;
  }

  return result;
}

/**
 * Transform object using specific field mappings (backend to frontend)
 * Use for fields that don't follow standard camelCase conversion
 */
export function transformToFrontend<T extends Record<string, unknown>>(
  obj: T,
  customMappings?: Record<string, string>
): Record<string, unknown> {
  const mappings = { ...REVERSE_FIELD_MAPPINGS, ...customMappings };
  const result: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(obj)) {
    const frontendKey = mappings[key] || toCamelCase(key);
    result[frontendKey] = value !== null && typeof value === 'object' && !Array.isArray(value)
      ? transformToFrontend(value as Record<string, unknown>, customMappings)
      : value;
  }

  return result;
}

/**
 * Transform notification settings specifically
 * Handles the nested structure of notification preferences
 */
export function transformNotificationSettings(settings: {
  emailNotifications?: boolean;
  pushNotifications?: boolean;
  desktopNotifications?: boolean;
}): {
  email?: boolean;
  push?: boolean;
  desktop?: boolean;
} {
  return {
    ...(settings.emailNotifications !== undefined && { email: settings.emailNotifications }),
    ...(settings.pushNotifications !== undefined && { push: settings.pushNotifications }),
    ...(settings.desktopNotifications !== undefined && { desktop: settings.desktopNotifications }),
  };
}

/**
 * Transform dashboard settings specifically
 * Handles refresh interval conversion (milliseconds to seconds)
 */
export function transformDashboardSettings(settings: {
  widgetRefreshInterval?: number;
}): {
  refresh_interval?: number;
} {
  return {
    ...(settings.widgetRefreshInterval !== undefined && {
      refresh_interval: Math.floor(settings.widgetRefreshInterval / 1000),
    }),
  };
}

/**
 * Parse backend response and transform to frontend format
 */
export function parseApiResponse<T>(response: unknown): T {
  if (response && typeof response === 'object') {
    return toCamelCaseKeys(response) as T;
  }
  return response as T;
}

/**
 * Prepare request payload for backend
 */
export function prepareApiPayload<T>(payload: T): unknown {
  if (payload && typeof payload === 'object') {
    return toSnakeCaseKeys(payload);
  }
  return payload;
}
