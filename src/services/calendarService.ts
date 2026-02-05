/**
 * Calendar Integration Service
 * Handles Google Calendar and Outlook Calendar sync from the frontend
 */

import api from './api';

export interface CalendarEvent {
  id?: string;
  title: string;
  description?: string;
  start: Date;
  end: Date;
  location?: string;
  attendees?: { email: string; name?: string }[];
  allDay?: boolean;
}

export interface CalendarConnection {
  connected: boolean;
  status: string;
  expiresAt: Date | null;
  connectedAt: Date | null;
}

export interface CalendarConfig {
  google: {
    configured: boolean;
    name: string;
  };
  outlook: {
    configured: boolean;
    name: string;
  };
}

class CalendarService {
  /**
   * Get calendar integration configuration status
   */
  async getConfig(): Promise<CalendarConfig> {
    const response = await api.get('/calendar/config');
    return response.data.data;
  }

  /**
   * Get user's calendar connection status
   */
  async getConnections(): Promise<{ google: CalendarConnection; outlook: CalendarConnection }> {
    const response = await api.get('/calendar/connections');
    return response.data.data;
  }

  /**
   * Get Google Calendar OAuth URL
   */
  async getGoogleAuthUrl(): Promise<string> {
    const response = await api.get('/calendar/google/auth');
    return response.data.data.authUrl;
  }

  /**
   * Get Outlook Calendar OAuth URL
   */
  async getOutlookAuthUrl(): Promise<string> {
    const response = await api.get('/calendar/outlook/auth');
    return response.data.data.authUrl;
  }

  /**
   * Get stored tokens for a provider (with auto-refresh if expired)
   */
  async getTokens(provider: 'google' | 'outlook'): Promise<{
    accessToken: string;
    expiresAt?: Date;
    refreshed: boolean;
  }> {
    const response = await api.get(`/calendar/tokens/${provider}`);
    return response.data.data;
  }

  /**
   * Disconnect a calendar provider
   */
  async disconnect(provider: 'google' | 'outlook'): Promise<void> {
    await api.delete(`/calendar/disconnect/${provider}`);
  }

  /**
   * Get calendar events from a connected provider
   */
  async getEvents(
    provider: 'google' | 'outlook',
    options?: {
      startDate?: Date;
      endDate?: Date;
      calendarId?: string;
    }
  ): Promise<CalendarEvent[]> {
    // First get the access token
    const tokenData = await this.getTokens(provider);

    const params = new URLSearchParams({
      provider,
      accessToken: tokenData.accessToken,
    });

    if (options?.startDate) {
      params.append('startDate', options.startDate.toISOString());
    }
    if (options?.endDate) {
      params.append('endDate', options.endDate.toISOString());
    }
    if (options?.calendarId) {
      params.append('calendarId', options.calendarId);
    }

    const response = await api.get(`/calendar/events?${params.toString()}`);
    return response.data.data;
  }

  /**
   * Create a calendar event
   */
  async createEvent(
    provider: 'google' | 'outlook',
    event: CalendarEvent,
    calendarId?: string
  ): Promise<CalendarEvent> {
    // First get the access token
    const tokenData = await this.getTokens(provider);

    const response = await api.post('/calendar/events', {
      provider,
      accessToken: tokenData.accessToken,
      calendarId,
      event: {
        title: event.title,
        description: event.description,
        start: event.start.toISOString(),
        end: event.end.toISOString(),
        location: event.location,
        attendees: event.attendees,
        allDay: event.allDay,
      },
    });

    return response.data.data;
  }

  /**
   * Update a calendar event
   */
  async updateEvent(
    provider: 'google' | 'outlook',
    eventId: string,
    updates: Partial<CalendarEvent>,
    calendarId?: string
  ): Promise<CalendarEvent> {
    const tokenData = await this.getTokens(provider);

    const eventData: any = {};
    if (updates.title) eventData.title = updates.title;
    if (updates.description !== undefined) eventData.description = updates.description;
    if (updates.start) eventData.start = updates.start.toISOString();
    if (updates.end) eventData.end = updates.end.toISOString();
    if (updates.location !== undefined) eventData.location = updates.location;
    if (updates.allDay !== undefined) eventData.allDay = updates.allDay;

    const response = await api.put(`/calendar/events/${eventId}`, {
      provider,
      accessToken: tokenData.accessToken,
      calendarId,
      event: eventData,
    });

    return response.data.data;
  }

  /**
   * Delete a calendar event
   */
  async deleteEvent(
    provider: 'google' | 'outlook',
    eventId: string,
    calendarId?: string
  ): Promise<void> {
    const tokenData = await this.getTokens(provider);

    const params = new URLSearchParams({
      provider,
      accessToken: tokenData.accessToken,
    });
    if (calendarId) {
      params.append('calendarId', calendarId);
    }

    await api.delete(`/calendar/events/${eventId}?${params.toString()}`);
  }

  /**
   * Get list of Google Calendars
   */
  async getGoogleCalendars(): Promise<
    { id: string; name: string; primary?: boolean; accessRole?: string }[]
  > {
    const tokenData = await this.getTokens('google');
    const response = await api.get(
      `/calendar/google/calendars?accessToken=${tokenData.accessToken}`
    );
    return response.data.data;
  }

  /**
   * Sync a meeting to the connected calendar
   */
  async syncMeetingToCalendar(
    provider: 'google' | 'outlook',
    meeting: {
      title: string;
      description?: string;
      startTime: Date;
      endTime: Date;
      location?: string;
      meetingLink?: string;
      participants?: { email: string; name?: string }[];
    }
  ): Promise<CalendarEvent> {
    const description = meeting.description
      ? `${meeting.description}${meeting.meetingLink ? `\n\nMeeting Link: ${meeting.meetingLink}` : ''}`
      : meeting.meetingLink
        ? `Meeting Link: ${meeting.meetingLink}`
        : undefined;

    const calendarEvent: CalendarEvent = {
      title: meeting.title,
      description,
      start: meeting.startTime,
      end: meeting.endTime,
      location: meeting.meetingLink || meeting.location,
      attendees: meeting.participants,
    };

    return this.createEvent(provider, calendarEvent);
  }
}

export const calendarService = new CalendarService();
export default calendarService;
