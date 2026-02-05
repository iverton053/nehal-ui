import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  Video,
  Phone,
  Plus,
  ChevronLeft,
  ChevronRight,
  Settings,
  Bell,
  X,
  Edit,
  Trash2,
  Copy,
  ExternalLink,
  FileText,
  Calendar as CalendarIcon,
  Save,
  Loader2
} from 'lucide-react';
import { EnhancedBadge, StatusIndicator, PriorityIndicator } from '../ui/EnhancedVisualHierarchy';
import { useMeetingsIntegration } from '../../hooks/useMeetingsIntegration';
import { notificationService } from '../../services/notificationService';
import { calendarService } from '../../services/calendarService';
import { communicationCrmSyncService } from '../../services/communicationCrmSyncService';

interface Meeting {
  id: string;
  title: string;
  description?: string;
  startTime: Date;
  endTime: Date;
  type: 'video' | 'phone' | 'in-person';
  status: 'scheduled' | 'confirmed' | 'cancelled' | 'completed' | 'ongoing';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  participants: Array<{
    id: string;
    name: string;
    email: string;
    role: 'team' | 'client';
    status: 'pending' | 'accepted' | 'declined';
    isOrganizer?: boolean;
  }>;
  location?: string;
  meetingLink?: string;
  notes?: string;
  meetingNotes?: Array<{
    id: string;
    content: string;
    timestamp: Date;
    author: string;
  }>;
  recordings?: Array<{
    id: string;
    filename: string;
    duration: string;
    size: string;
    url: string;
    timestamp: Date;
  }>;
  isRecording?: boolean;
  hasScreenShare?: boolean;
  calendarIntegration?: {
    googleCalendar?: boolean;
    outlookCalendar?: boolean;
    calendarId?: string;
  };
  template?: {
    id: string;
    name: string;
    agenda: string[];
    defaultDuration: number;
  };
  agenda?: string[];
  recurringPattern?: 'none' | 'daily' | 'weekly' | 'monthly';
}

interface MeetingSchedulerProps {
  onMeetingChange: (count: number) => void;
}

const MeetingScheduler: React.FC<MeetingSchedulerProps> = ({ onMeetingChange }) => {
  // Integration hook - replaces meetings state and mock data
  const {
    meetings,
    meetingTemplates,
    createMeeting,
    updateMeeting,
    deleteMeeting,
    addMeetingNote,
    updateMeetingStatus,
    currentUser,
    isLoading,
    error,
    clearError,
  } = useMeetingsIntegration();

  // UI state (keep in component)
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<'calendar' | 'list'>('calendar');
  const [showNewMeetingModal, setShowNewMeetingModal] = useState(false);
  const [selectedMeeting, setSelectedMeeting] = useState<Meeting | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [newMeeting, setNewMeeting] = useState({
    title: '',
    description: '',
    date: '',
    time: '',
    duration: '60',
    type: 'video' as const,
    participants: '',
    meetingLink: '',
    template: '',
    calendarSync: true,
    agenda: [''] as string[]
  });
  const [showMeetingNotes, setShowMeetingNotes] = useState(false);
  const [currentNote, setCurrentNote] = useState('');
  const [selectedMeetingForNotes, setSelectedMeetingForNotes] = useState<Meeting | null>(null);

  // Track onMeetingChange callback in ref to avoid dependency issues
  const onMeetingChangeRef = useRef(onMeetingChange);
  onMeetingChangeRef.current = onMeetingChange;

  // Update meeting count when meetings change
  // IMPORTANT: Do NOT include onMeetingChange in deps - it's unstable and causes cascading re-renders
  useEffect(() => {
    onMeetingChangeRef.current(meetings.filter(m => m.status === 'scheduled' || m.status === 'confirmed').length);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meetings]);

  // Track which meetings have had reminders sent to avoid duplicates
  const sentRemindersRef = useRef<Set<string>>(new Set());

  // Automatic meeting reminders - check every minute for meetings starting soon
  useEffect(() => {
    const checkUpcomingMeetings = () => {
      const now = new Date();
      const fifteenMinutesFromNow = new Date(now.getTime() + 15 * 60 * 1000);
      const thirtyMinutesFromNow = new Date(now.getTime() + 30 * 60 * 1000);

      meetings.forEach((meeting) => {
        if (meeting.status !== 'scheduled' && meeting.status !== 'confirmed') return;

        const meetingStart = new Date(meeting.startTime);
        const reminderKey15 = `${meeting.id}-15min`;
        const reminderKey30 = `${meeting.id}-30min`;

        // 15-minute reminder (high priority)
        if (
          meetingStart > now &&
          meetingStart <= fifteenMinutesFromNow &&
          !sentRemindersRef.current.has(reminderKey15)
        ) {
          notificationService.add({
            type: 'info',
            title: 'Meeting Starting Soon!',
            message: `"${meeting.title}" starts in 15 minutes`,
            priority: 'high',
            icon: 'Clock',
            category: 'meeting',
            persistent: true,
            actions: meeting.meetingLink ? [
              {
                label: 'Join Now',
                action: () => window.open(meeting.meetingLink, '_blank'),
                style: 'primary'
              }
            ] : undefined
          });
          sentRemindersRef.current.add(reminderKey15);
        }

        // 30-minute reminder (medium priority)
        if (
          meetingStart > fifteenMinutesFromNow &&
          meetingStart <= thirtyMinutesFromNow &&
          !sentRemindersRef.current.has(reminderKey30)
        ) {
          notificationService.add({
            type: 'info',
            title: 'Meeting Reminder',
            message: `"${meeting.title}" starts in 30 minutes`,
            priority: 'medium',
            icon: 'Calendar',
            category: 'meeting',
            actions: meeting.meetingLink ? [
              {
                label: 'View Meeting',
                action: () => window.open(meeting.meetingLink, '_blank'),
                style: 'secondary'
              }
            ] : undefined
          });
          sentRemindersRef.current.add(reminderKey30);
        }
      });
    };

    // Check immediately on mount and when meetings change
    checkUpcomingMeetings();

    // Check every minute
    const intervalId = setInterval(checkUpcomingMeetings, 60 * 1000);

    return () => clearInterval(intervalId);
  }, [meetings]);

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString([], { 
      weekday: 'short',
      month: 'short',
      day: 'numeric'
    });
  };

  const getMeetingTypeIcon = (type: string) => {
    switch (type) {
      case 'video': return <Video className="w-4 h-4" />;
      case 'phone': return <Phone className="w-4 h-4" />;
      case 'in-person': return <MapPin className="w-4 h-4" />;
      default: return <Calendar className="w-4 h-4" />;
    }
  };

  const getMeetingTypeColor = (type: string) => {
    switch (type) {
      case 'video': return 'blue';
      case 'phone': return 'green';
      case 'in-person': return 'purple';
      default: return 'gray';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'confirmed': return 'success';
      case 'scheduled': return 'warning';
      case 'cancelled': return 'error';
      case 'completed': return 'info';
      default: return 'default';
    }
  };

  const filteredMeetings = meetings.filter(meeting => {
    if (filterStatus === 'all') return true;
    return meeting.status === filterStatus;
  });

  const upcomingMeetings = filteredMeetings
    .filter(meeting => meeting.startTime > new Date())
    .sort((a, b) => a.startTime.getTime() - b.startTime.getTime());

  const todaysMeetings = filteredMeetings.filter(meeting => {
    const today = new Date();
    const meetingDate = meeting.startTime;
    return meetingDate.toDateString() === today.toDateString();
  });

  // Compute meeting statistics from actual data
  const meetingStats = useMemo(() => {
    const now = new Date();
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - now.getDay());
    weekStart.setHours(0, 0, 0, 0);

    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    // Meetings this week
    const thisWeek = meetings.filter(m => m.startTime >= weekStart);

    // Meetings this month
    const thisMonth = meetings.filter(m => m.startTime >= monthStart);

    // Average duration (in minutes) of completed meetings
    const completedMeetings = meetings.filter(m => m.status === 'completed');
    const avgDuration = completedMeetings.length > 0
      ? Math.round(
          completedMeetings.reduce((sum, m) => {
            const durationMs = new Date(m.endTime).getTime() - new Date(m.startTime).getTime();
            return sum + durationMs / 60000;
          }, 0) / completedMeetings.length
        )
      : 0;

    // Attendance rate (accepted participants / total invited)
    const totalInvited = meetings.reduce((sum, m) => sum + (m.participants?.length || 0), 0);
    const totalAccepted = meetings.reduce((sum, m) => {
      return sum + (m.participants?.filter(p => p.status === 'accepted').length || 0);
    }, 0);
    const attendanceRate = totalInvited > 0 ? Math.round((totalAccepted / totalInvited) * 100) : 0;

    return {
      thisWeek: thisWeek.length,
      thisMonth: thisMonth.length,
      avgDuration,
      attendanceRate,
    };
  }, [meetings]);

  const handleJoinMeeting = async (meeting: Meeting) => {
    if (meeting.meetingLink) {
      // Update meeting status to in-progress if it's starting time
      const now = new Date();
      if (now >= meeting.startTime && now <= meeting.endTime) {
        try {
          await updateMeetingStatus(meeting.id, 'ongoing');
        } catch (error) {
          console.error('Failed to update meeting status:', error);
        }
      }

      window.open(meeting.meetingLink, '_blank');
    } else {
      alert('Meeting link not available');
    }
  };


  // Calendar sync handler
  const handleSyncWithCalendar = async (meeting: Meeting, provider: 'google' | 'outlook') => {
    try {
      // Check if calendar is connected
      const connections = await calendarService.getConnections();
      const isConnected = provider === 'google' ? connections.google.connected : connections.outlook.connected;

      if (!isConnected) {
        // Prompt user to connect their calendar
        const authUrl = provider === 'google'
          ? await calendarService.getGoogleAuthUrl()
          : await calendarService.getOutlookAuthUrl();

        notificationService.add({
          type: 'info',
          title: 'Calendar Not Connected',
          message: `Please connect your ${provider === 'google' ? 'Google' : 'Outlook'} Calendar to sync meetings.`,
          priority: 'medium',
          icon: 'Calendar',
          actions: [
            {
              label: 'Connect Now',
              action: () => window.open(authUrl, '_blank'),
              style: 'primary'
            }
          ]
        });
        return;
      }

      // Sync meeting to calendar
      await calendarService.syncMeetingToCalendar(provider, {
        title: meeting.title,
        description: meeting.description,
        startTime: meeting.startTime,
        endTime: meeting.endTime,
        location: meeting.location,
        meetingLink: meeting.meetingLink,
        participants: meeting.participants.map(p => ({
          email: p.email,
          name: p.name
        }))
      });

      // Update the meeting with calendar sync flag
      await updateMeeting(meeting.id, {
        calendarIntegration: {
          ...meeting.calendarIntegration,
          [provider === 'google' ? 'googleCalendar' : 'outlookCalendar']: true,
        }
      });

      await addMeetingNote(meeting.id, `[Synced to ${provider === 'google' ? 'Google' : 'Outlook'} Calendar]`, currentUser?.name || 'System');

      // Show success notification
      notificationService.addSuccess(
        'Calendar Synced',
        `Meeting "${meeting.title}" synced to ${provider === 'google' ? 'Google' : 'Outlook'} Calendar`
      );
    } catch (error: any) {
      console.error('Failed to sync with calendar:', error);

      // Check if it's a connection error
      if (error.response?.status === 404 || error.response?.data?.data?.needsReconnect) {
        notificationService.addError(
          'Calendar Connection Required',
          `Please connect your ${provider === 'google' ? 'Google' : 'Outlook'} Calendar in Settings to sync meetings.`
        );
      } else {
        notificationService.addError(
          'Sync Failed',
          `Failed to sync with ${provider === 'google' ? 'Google' : 'Outlook'} Calendar. Please try again.`
        );
      }
    }
  };

  // Template handler
  const handleApplyTemplate = (templateId: string) => {
    const template = meetingTemplates.find(t => t.id === templateId);
    if (template) {
      setNewMeeting(prev => ({
        ...prev,
        template: templateId,
        duration: template.duration?.toString() || prev.duration,
        type: template.type || prev.type,
        agenda: template.agenda?.length ? template.agenda : prev.agenda,
      }));
    }
  };

  // Meeting note handler
  const handleAddMeetingNoteLocal = async (meetingId: string, note: string) => {
    if (!note.trim()) return;
    try {
      await addMeetingNote(meetingId, note.trim(), currentUser?.name || 'Unknown');
      setCurrentNote('');
      alert('Note added successfully!');
    } catch (error) {
      console.error('Failed to add meeting note:', error);
      alert('Failed to add note. Please try again.');
    }
  };


  // Confirm meeting handler
  const handleConfirmMeeting = async (meetingId: string) => {
    try {
      await updateMeetingStatus(meetingId, 'confirmed');
    } catch (error) {
      console.error('Failed to confirm meeting:', error);
    }
  };

  const handleCopyMeetingLink = (meeting: Meeting) => {
    if (meeting.meetingLink) {
      navigator.clipboard.writeText(meeting.meetingLink);
      alert('Meeting link copied to clipboard!');
    } else {
      alert('No meeting link available to copy');
    }
  };

  const handleDeleteMeeting = async (meetingId: string) => {
    if (confirm('Are you sure you want to delete this meeting?')) {
      try {
        await deleteMeeting(meetingId);
        alert('Meeting deleted successfully');
      } catch (error) {
        console.error('Failed to delete meeting:', error);
      }
    }
  };

  const handleRescheduleMeeting = (meeting: Meeting) => {
    setSelectedMeeting(meeting);
    setNewMeeting({
      title: meeting.title,
      description: meeting.description || '',
      date: meeting.startTime.toISOString().split('T')[0],
      time: meeting.startTime.toTimeString().slice(0, 5),
      duration: Math.round((meeting.endTime.getTime() - meeting.startTime.getTime()) / 60000).toString(),
      type: meeting.type,
      participants: meeting.participants.map(p => p.email).join(', '),
      meetingLink: meeting.meetingLink || ''
    });
    setShowNewMeetingModal(true);
  };

  const handleSendReminder = async (meetingId: string) => {
    try {
      const meeting = meetings.find(m => m.id === meetingId);
      if (meeting) {
        // Send dashboard notification to all participants
        const participantNames = meeting.participants.map(p => p.name).join(', ');
        const meetingTime = formatTime(meeting.startTime);
        const meetingDate = formatDate(meeting.startTime);

        // Add notification to dashboard
        notificationService.add({
          type: 'info',
          title: 'Meeting Reminder',
          message: `Reminder: "${meeting.title}" scheduled for ${meetingDate} at ${meetingTime} with ${participantNames}`,
          priority: 'medium',
          icon: 'Calendar',
          category: 'meeting',
          actions: [
            {
              label: 'View Meeting',
              action: () => {
                if (meeting.meetingLink) {
                  window.open(meeting.meetingLink, '_blank');
                }
              },
              style: 'primary'
            }
          ]
        });

        await addMeetingNote(meetingId, '[Reminder sent to all participants]', currentUser?.name || 'System');

        // Also send success notification
        notificationService.addSuccess('Reminder Sent', `Reminder sent for "${meeting.title}"`);
      }
    } catch (error) {
      console.error('Failed to send reminder:', error);
      notificationService.addError('Reminder Failed', 'Failed to send meeting reminder. Please try again.');
    }
  };

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const days = [];
    
    // Add empty cells for days from previous month
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null);
    }
    
    // Add days of current month
    for (let day = 1; day <= daysInMonth; day++) {
      days.push(new Date(year, month, day));
    }
    
    return days;
  };

  const getMeetingsForDate = (date: Date) => {
    return meetings.filter(meeting => {
      const meetingDate = meeting.startTime;
      return meetingDate.toDateString() === date.toDateString();
    });
  };

  const isToday = (date: Date) => {
    const today = new Date();
    return date.toDateString() === today.toDateString();
  };

  const isSelected = (date: Date) => {
    return date.toDateString() === selectedDate.toDateString();
  };

  const handleCreateMeeting = async () => {
    if (!newMeeting.title || !newMeeting.date || !newMeeting.time) {
      alert('Please fill in required fields');
      return;
    }

    try {
      const startDateTime = new Date(`${newMeeting.date}T${newMeeting.time}`);
      const endDateTime = new Date(startDateTime.getTime() + parseInt(newMeeting.duration) * 60000);

      const meetingData = {
        title: newMeeting.title,
        description: newMeeting.description,
        startTime: startDateTime,
        endTime: endDateTime,
        type: newMeeting.type,
        status: 'scheduled' as const,
        priority: 'medium' as const,
        participants: newMeeting.participants.split(',').map((email, index) => ({
          id: `participant-${index}`,
          name: email.trim().split('@')[0],
          email: email.trim(),
          role: 'client' as const,
          status: 'pending' as const,
          isOrganizer: index === 0
        })),
        meetingLink: newMeeting.meetingLink || `https://meet.google.com/${Math.random().toString(36).substr(2, 9)}`,
        recurringPattern: 'none' as const,
        calendarIntegration: {
          googleCalendar: newMeeting.calendarSync,
          outlookCalendar: false
        },
        agenda: newMeeting.agenda.filter(item => item.trim()),
        template: newMeeting.template ? meetingTemplates.find(t => t.id === newMeeting.template) : undefined
      };

      await createMeeting(meetingData);

      // Sync meeting to CRM for client participants
      const clientParticipant = meetingData.participants.find(p => p.role === 'client');
      if (clientParticipant) {
        communicationCrmSyncService.onMeetingScheduled({
          email: clientParticipant.email,
          meetingId: `meeting-${Date.now()}`,
          title: meetingData.title,
          scheduledTime: meetingData.startTime.toISOString(),
          attendees: meetingData.participants.map(p => p.email)
        }).catch(err => console.warn('CRM sync for meeting failed:', err));
      }

      // Auto-sync with Google Calendar if enabled
      if (newMeeting.calendarSync) {
        try {
          const connections = await calendarService.getConnections();
          if (connections.google.connected) {
            await calendarService.syncMeetingToCalendar('google', {
              title: meetingData.title,
              description: meetingData.description,
              startTime: meetingData.startTime,
              endTime: meetingData.endTime,
              meetingLink: meetingData.meetingLink,
              participants: meetingData.participants.map(p => ({
                email: p.email,
                name: p.name
              }))
            });
            notificationService.addSuccess(
              'Meeting Scheduled',
              `"${meetingData.title}" created and synced to Google Calendar`
            );
          } else {
            notificationService.addSuccess(
              'Meeting Scheduled',
              `"${meetingData.title}" created successfully`
            );
          }
        } catch (calendarError) {
          console.warn('Calendar sync failed, but meeting was created:', calendarError);
          notificationService.addSuccess(
            'Meeting Scheduled',
            `"${meetingData.title}" created (calendar sync skipped)`
          );
        }
      } else {
        notificationService.addSuccess(
          'Meeting Scheduled',
          `"${meetingData.title}" created successfully`
        );
      }

      // Reset form
      setNewMeeting({
        title: '',
        description: '',
        date: '',
        time: '',
        duration: '60',
        type: 'video',
        participants: '',
        meetingLink: '',
        template: '',
        calendarSync: true,
        agenda: ['']
      });

      setShowNewMeetingModal(false);
    } catch (error) {
      console.error('Failed to create meeting:', error);
    }
  };

  return (
    <div className="space-y-6">
      {/* Error Display */}
      {error && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <p className="text-red-400">{error}</p>
            <button
              onClick={clearError}
              className="text-red-400 hover:text-red-300"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Loading State */}
      {isLoading && (
        <div className="flex items-center justify-center py-8">
          <div className="flex items-center space-x-3">
            <Loader2 className="w-6 h-6 text-purple-500 animate-spin" />
            <span className="text-gray-400">Loading meetings...</span>
          </div>
        </div>
      )}

      {/* Header Controls */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setViewMode('calendar')}
              className={`px-4 py-2 rounded-lg font-medium transition-all ${
                viewMode === 'calendar'
                  ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30'
                  : 'text-gray-400 hover:text-white hover:bg-gray-700/30'
              }`}
            >
              <Calendar className="w-4 h-4 mr-2 inline" />
              Calendar
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setViewMode('list')}
              className={`px-4 py-2 rounded-lg font-medium transition-all ${
                viewMode === 'list'
                  ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30'
                  : 'text-gray-400 hover:text-white hover:bg-gray-700/30'
              }`}
            >
              <Users className="w-4 h-4 mr-2 inline" />
              List
            </motion.button>
          </div>

          <div className="flex items-center space-x-2">
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-3 py-2 bg-gray-700/50 border border-gray-600/50 rounded-lg text-white text-sm focus:outline-none focus:border-purple-500"
            >
              <option value="all">All Status</option>
              <option value="scheduled">Scheduled</option>
              <option value="confirmed">Confirmed</option>
              <option value="cancelled">Cancelled</option>
              <option value="completed">Completed</option>
            </select>
          </div>
        </div>

        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setShowNewMeetingModal(true)}
          className="flex items-center space-x-2 px-4 py-2 bg-purple-500 hover:bg-purple-600 text-white rounded-lg font-medium transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Schedule Meeting</span>
        </motion.button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {viewMode === 'calendar' ? (
            /* Calendar View */
            <div className="relative overflow-hidden rounded-xl p-6 bg-gradient-to-br from-gray-800/80 via-gray-800/60 to-gray-900/50 border border-gray-700/50">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-white">
                  {currentDate.toLocaleDateString([], { month: 'long', year: 'numeric' })}
                </h2>
                <div className="flex items-center space-x-2 bg-gray-800/50 p-1 rounded-lg">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1))}
                    className="p-2 text-gray-400 hover:text-white hover:bg-gray-700/50 rounded-md transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setCurrentDate(new Date())}
                    className="px-3 py-1.5 text-sm text-purple-400 hover:text-purple-300 hover:bg-purple-500/10 font-medium rounded-md transition-colors"
                  >
                    Today
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1))}
                    className="p-2 text-gray-400 hover:text-white hover:bg-gray-700/50 rounded-md transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </motion.button>
                </div>
              </div>

              {/* Interactive Calendar */}
              <div className="bg-gray-900/40 rounded-xl p-4 border border-gray-700/30">
                {/* Weekday Headers */}
                <div className="grid grid-cols-7 gap-2 mb-4">
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                    <div key={day} className="text-center text-xs font-semibold text-gray-500 py-2 uppercase tracking-wide">
                      {day}
                    </div>
                  ))}
                </div>

                {/* Calendar Days */}
                <div className="grid grid-cols-7 gap-2">
                  {getDaysInMonth(currentDate).map((date, index) => {
                    if (!date) {
                      return <div key={index} className="h-10" />;
                    }

                    const dayMeetings = getMeetingsForDate(date);

                    return (
                      <motion.div
                        key={date.getDate()}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setSelectedDate(date)}
                        className={`
                          h-10 flex items-center justify-center text-sm font-medium cursor-pointer rounded-lg transition-all
                          ${isToday(date) ? 'bg-gradient-to-br from-purple-500 to-purple-600 text-white shadow-lg shadow-purple-500/20' : 'hover:bg-gray-700/50'}
                          ${isSelected(date) && !isToday(date) ? 'ring-2 ring-purple-400/60 bg-purple-500/10' : ''}
                          ${dayMeetings.length > 0 ? 'relative' : ''}
                        `}
                      >
                        <span className={isToday(date) ? 'text-white font-semibold' : 'text-gray-300'}>
                          {date.getDate()}
                        </span>
                        {dayMeetings.length > 0 && (
                          <div className="absolute -top-1 -right-1 w-4 h-4 bg-gradient-to-r from-red-500 to-red-600 rounded-full flex items-center justify-center text-[10px] text-white font-bold shadow-md">
                            {dayMeetings.length}
                          </div>
                        )}
                      </motion.div>
                    );
                  })}
                </div>

                {/* Selected Date Info */}
                {selectedDate && (
                  <div className="mt-4 pt-4 border-t border-gray-700/50">
                    <h4 className="text-white font-medium mb-2">
                      {formatDate(selectedDate)}
                    </h4>
                    {getMeetingsForDate(selectedDate).length > 0 ? (
                      <div className="space-y-2">
                        {getMeetingsForDate(selectedDate).map((meeting) => (
                          <div key={meeting.id} className="flex items-center space-x-2 text-sm">
                            <div className={`w-2 h-2 rounded-full bg-${getMeetingTypeColor(meeting.type)}-400`} />
                            <span className="text-gray-300 truncate">
                              {formatTime(meeting.startTime)} - {meeting.title}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-gray-400 text-sm">No meetings scheduled</p>
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* List View */
            <div className="space-y-4">
              {upcomingMeetings.length > 0 ? (
                upcomingMeetings.map((meeting) => (
                  <motion.div
                    key={meeting.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="glass-effect rounded-xl p-6 border border-white/10 hover:border-purple-500/30 transition-all"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-start space-x-4">
                          <div className={`p-3 rounded-lg bg-${getMeetingTypeColor(meeting.type)}-500/20 text-${getMeetingTypeColor(meeting.type)}-400`}>
                            {getMeetingTypeIcon(meeting.type)}
                          </div>
                          
                          <div className="flex-1 space-y-2">
                            <div className="flex items-center space-x-3">
                              <h3 className="text-lg font-semibold text-white">{meeting.title}</h3>
                              <PriorityIndicator priority={meeting.priority} size="sm" />
                              <EnhancedBadge variant={getStatusColor(meeting.status)} size="sm">
                                {meeting.status}
                              </EnhancedBadge>
                            </div>
                            
                            {meeting.description && (
                              <p className="text-gray-400 text-sm">{meeting.description}</p>
                            )}
                            
                            <div className="flex items-center space-x-4 text-sm text-gray-400">
                              <div className="flex items-center space-x-1">
                                <Clock className="w-4 h-4" />
                                <span>{formatDate(meeting.startTime)} at {formatTime(meeting.startTime)}</span>
                              </div>
                              <div className="flex items-center space-x-1">
                                <Users className="w-4 h-4" />
                                <span>{meeting.participants.length} participants</span>
                              </div>
                            </div>

                            <div className="flex items-center space-x-2">
                              {meeting.participants.slice(0, 3).map((participant) => (
                                <div
                                  key={participant.id}
                                  className="w-6 h-6 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white text-xs font-medium"
                                  title={participant.name}
                                >
                                  {participant.name.charAt(0)}
                                </div>
                              ))}
                              {meeting.participants.length > 3 && (
                                <div className="w-6 h-6 rounded-full bg-gray-600 flex items-center justify-center text-white text-xs">
                                  +{meeting.participants.length - 3}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2 ml-4">
                        {/* Meeting Controls */}
                        {meeting.status === 'ongoing' && (
                          <>
                            <motion.button
                              whileHover={{ scale: 1.05 }}
                              whileTap={{ scale: 0.95 }}
                              onClick={() => {
                                setSelectedMeetingForNotes(meeting);
                                setShowMeetingNotes(true);
                              }}
                              className="p-2 text-gray-400 hover:text-green-400 hover:bg-green-500/10 rounded-lg transition-colors"
                              title="Meeting notes"
                            >
                              <FileText className="w-4 h-4" />
                            </motion.button>
                          </>
                        )}

                        {/* Calendar Sync */}
                        {!meeting.calendarIntegration?.googleCalendar && (
                          <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => handleSyncWithCalendar(meeting, 'google')}
                            className="p-2 text-gray-400 hover:text-blue-400 hover:bg-blue-500/10 rounded-lg transition-colors"
                            title="Sync with Google Calendar"
                          >
                            <CalendarIcon className="w-4 h-4" />
                          </motion.button>
                        )}

                        {meeting.status === 'scheduled' && (
                          <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => handleSendReminder(meeting.id)}
                            className="p-2 text-yellow-400 hover:text-yellow-300 hover:bg-yellow-500/10 rounded-lg transition-colors"
                            title="Send reminder"
                          >
                            <Bell className="w-4 h-4" />
                          </motion.button>
                        )}

                        {meeting.meetingLink && (
                          <>
                            <motion.button
                              whileHover={{ scale: 1.05 }}
                              whileTap={{ scale: 0.95 }}
                              onClick={() => handleJoinMeeting(meeting)}
                              className="px-3 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg text-sm font-medium transition-colors flex items-center space-x-1"
                            >
                              <ExternalLink className="w-3 h-3" />
                              <span>Join</span>
                            </motion.button>
                            <motion.button
                              whileHover={{ scale: 1.05 }}
                              whileTap={{ scale: 0.95 }}
                              onClick={() => handleCopyMeetingLink(meeting)}
                              className="p-2 text-gray-400 hover:text-white hover:bg-gray-700/30 rounded-lg transition-colors"
                              title="Copy meeting link"
                            >
                              <Copy className="w-4 h-4" />
                            </motion.button>
                          </>
                        )}

                        <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => handleRescheduleMeeting(meeting)}
                          className="p-2 text-gray-400 hover:text-white hover:bg-gray-700/30 rounded-lg transition-colors"
                          title="Reschedule meeting"
                        >
                          <Edit className="w-4 h-4" />
                        </motion.button>

                        <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => handleDeleteMeeting(meeting.id)}
                          className="p-2 text-gray-400 hover:text-red-400 hover:bg-red-900/10 rounded-lg transition-colors"
                          title="Delete meeting"
                        >
                          <Trash2 className="w-4 h-4" />
                        </motion.button>
                      </div>
                    </div>
                  </motion.div>
                ))
              ) : (
                <div className="glass-effect rounded-xl p-12 border border-white/10 text-center">
                  <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-white font-medium mb-2">No upcoming meetings</h3>
                  <p className="text-gray-400 text-sm mb-4">Schedule your first meeting to get started</p>
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setShowNewMeetingModal(true)}
                    className="px-4 py-2 bg-purple-500 hover:bg-purple-600 text-white rounded-lg font-medium transition-colors"
                  >
                    Schedule Meeting
                  </motion.button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Today's Meetings */}
          <div className="glass-effect rounded-xl p-6 border border-white/10">
            <h3 className="text-lg font-semibold text-white mb-4">Today's Schedule</h3>
            {todaysMeetings.length > 0 ? (
              <div className="space-y-3">
                {todaysMeetings.map((meeting) => (
                  <div key={meeting.id} className="flex items-center space-x-3 p-3 bg-gray-700/30 rounded-lg">
                    <div className={`p-2 rounded bg-${getMeetingTypeColor(meeting.type)}-500/20 text-${getMeetingTypeColor(meeting.type)}-400`}>
                      {getMeetingTypeIcon(meeting.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-white text-sm font-medium truncate">{meeting.title}</h4>
                      <p className="text-gray-400 text-xs">{formatTime(meeting.startTime)}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-4">
                <Clock className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                <p className="text-gray-400 text-sm">No meetings today</p>
              </div>
            )}
          </div>

          {/* Meeting Stats */}
          <div className="glass-effect rounded-xl p-6 border border-white/10">
            <h3 className="text-lg font-semibold text-white mb-4">Meeting Stats</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-gray-400 text-sm">This Week</span>
                <span className="text-white font-medium">{meetingStats.thisWeek}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-400 text-sm">This Month</span>
                <span className="text-white font-medium">{meetingStats.thisMonth}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-400 text-sm">Avg Duration</span>
                <EnhancedBadge variant="info" size="sm">
                  {meetingStats.avgDuration > 0 ? `${meetingStats.avgDuration} min` : 'N/A'}
                </EnhancedBadge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-400 text-sm">Attendance Rate</span>
                <EnhancedBadge variant={meetingStats.attendanceRate >= 80 ? 'success' : meetingStats.attendanceRate >= 50 ? 'warning' : 'error'} size="sm">
                  {meetingStats.attendanceRate > 0 ? `${meetingStats.attendanceRate}%` : 'N/A'}
                </EnhancedBadge>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="glass-effect rounded-xl p-6 border border-white/10">
            <h3 className="text-lg font-semibold text-white mb-4">Quick Actions</h3>
            <div className="space-y-3">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => {
                  const instantMeetingLink = `https://meet.google.com/${Math.random().toString(36).substr(2, 9)}`;
                  window.open(instantMeetingLink, '_blank');
                  alert('Instant meeting started!');
                }}
                className="w-full flex items-center space-x-3 p-3 text-left bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/30 rounded-lg transition-all"
              >
                <Video className="w-4 h-4 text-blue-400" />
                <span className="text-white font-medium">Start Instant Meeting</span>
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setShowNewMeetingModal(true)}
                className="w-full flex items-center space-x-3 p-3 text-left bg-green-500/10 hover:bg-green-500/20 border border-green-500/30 rounded-lg transition-all"
              >
                <Calendar className="w-4 h-4 text-green-400" />
                <span className="text-white font-medium">Schedule for Later</span>
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => alert('Meeting preferences would open here with settings for default duration, notifications, recording options, and integration preferences.')}
                className="w-full flex items-center space-x-3 p-3 text-left bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/30 rounded-lg transition-all"
              >
                <Settings className="w-4 h-4 text-purple-400" />
                <span className="text-white font-medium">Meeting Preferences</span>
              </motion.button>
            </div>
          </div>
        </div>
      </div>

      {/* New Meeting Modal Placeholder */}
      <AnimatePresence>
        {showNewMeetingModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
            onClick={() => setShowNewMeetingModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              onClick={(e) => e.stopPropagation()}
              className="glass-effect rounded-xl p-6 border border-white/10 max-w-2xl w-full max-h-[80vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-white">{selectedMeeting ? 'Update Meeting' : 'Schedule New Meeting'}</h2>
                <button
                  onClick={() => {
                    setShowNewMeetingModal(false);
                    setSelectedMeeting(null);
                    setNewMeeting({
                      title: '',
                      description: '',
                      date: '',
                      time: '',
                      duration: '60',
                      type: 'video',
                      participants: '',
                      meetingLink: '',
                      template: '',
                      calendarSync: true,
                      agenda: ['']
                    });
                  }}
                  className="p-2 text-gray-400 hover:text-white hover:bg-gray-700/30 rounded-lg transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              
              <div className="space-y-6">
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Meeting Title *</label>
                    <input
                      type="text"
                      value={newMeeting.title}
                      onChange={(e) => setNewMeeting(prev => ({ ...prev, title: e.target.value }))}
                      placeholder="Enter meeting title"
                      className="w-full px-3 py-2 bg-gray-700/50 border border-gray-600/50 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-purple-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Description</label>
                    <textarea
                      value={newMeeting.description}
                      onChange={(e) => setNewMeeting(prev => ({ ...prev, description: e.target.value }))}
                      placeholder="Meeting description (optional)"
                      rows={3}
                      className="w-full px-3 py-2 bg-gray-700/50 border border-gray-600/50 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-purple-500 resize-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">Date *</label>
                      <input
                        type="date"
                        value={newMeeting.date}
                        onChange={(e) => setNewMeeting(prev => ({ ...prev, date: e.target.value }))}
                        className="w-full px-3 py-2 bg-gray-700/50 border border-gray-600/50 rounded-lg text-white focus:outline-none focus:border-purple-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">Time *</label>
                      <input
                        type="time"
                        value={newMeeting.time}
                        onChange={(e) => setNewMeeting(prev => ({ ...prev, time: e.target.value }))}
                        className="w-full px-3 py-2 bg-gray-700/50 border border-gray-600/50 rounded-lg text-white focus:outline-none focus:border-purple-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">Duration (minutes)</label>
                      <select
                        value={newMeeting.duration}
                        onChange={(e) => setNewMeeting(prev => ({ ...prev, duration: e.target.value }))}
                        className="w-full px-3 py-2 bg-gray-700/50 border border-gray-600/50 rounded-lg text-white focus:outline-none focus:border-purple-500"
                      >
                        <option value="30">30 minutes</option>
                        <option value="60">1 hour</option>
                        <option value="90">1.5 hours</option>
                        <option value="120">2 hours</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">Meeting Type</label>
                      <select
                        value={newMeeting.type}
                        onChange={(e) => setNewMeeting(prev => ({ ...prev, type: e.target.value as any }))}
                        className="w-full px-3 py-2 bg-gray-700/50 border border-gray-600/50 rounded-lg text-white focus:outline-none focus:border-purple-500"
                      >
                        <option value="video">Video Call</option>
                        <option value="phone">Phone Call</option>
                        <option value="in-person">In Person</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Participants (emails, comma-separated)</label>
                    <input
                      type="text"
                      value={newMeeting.participants}
                      onChange={(e) => setNewMeeting(prev => ({ ...prev, participants: e.target.value }))}
                      placeholder="john@example.com, jane@example.com"
                      className="w-full px-3 py-2 bg-gray-700/50 border border-gray-600/50 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-purple-500"
                    />
                  </div>

                  {/* Meeting Template */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Meeting Template</label>
                    <select
                      value={newMeeting.template}
                      onChange={(e) => {
                        setNewMeeting(prev => ({ ...prev, template: e.target.value }));
                        if (e.target.value) {
                          handleApplyTemplate(e.target.value);
                        }
                      }}
                      className="w-full px-3 py-2 bg-gray-700/50 border border-gray-600/50 rounded-lg text-white focus:outline-none focus:border-purple-500"
                    >
                      <option value="">No template (custom agenda)</option>
                      {meetingTemplates.map(template => (
                        <option key={template.id} value={template.id}>{template.name}</option>
                      ))}
                    </select>
                  </div>

                  {/* Meeting Agenda */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Meeting Agenda</label>
                    <div className="space-y-2">
                      {newMeeting.agenda.map((item, index) => (
                        <div key={index} className="flex items-center space-x-2">
                          <input
                            type="text"
                            value={item}
                            onChange={(e) => {
                              const newAgenda = [...newMeeting.agenda];
                              newAgenda[index] = e.target.value;
                              setNewMeeting(prev => ({ ...prev, agenda: newAgenda }));
                            }}
                            placeholder={`Agenda item ${index + 1}`}
                            className="flex-1 px-3 py-2 bg-gray-700/50 border border-gray-600/50 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-purple-500"
                          />
                          <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => {
                              const newAgenda = newMeeting.agenda.filter((_, i) => i !== index);
                              setNewMeeting(prev => ({ ...prev, agenda: newAgenda }));
                            }}
                            className="p-2 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-colors"
                            title="Remove item"
                          >
                            <X className="w-3 h-3" />
                          </motion.button>
                        </div>
                      ))}
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => {
                          setNewMeeting(prev => ({ ...prev, agenda: [...prev.agenda, ''] }));
                        }}
                        className="w-full px-3 py-2 border-2 border-dashed border-gray-600 rounded-lg text-gray-400 hover:text-white hover:border-gray-500 transition-all"
                      >
                        + Add agenda item
                      </motion.button>
                    </div>
                  </div>

                  {/* Advanced Options */}
                  <div className="space-y-3 p-4 bg-gray-700/30 rounded-lg">
                    <h4 className="text-sm font-medium text-gray-300">Advanced Options</h4>

                    <div className="flex items-center space-x-3">
                      <input
                        type="checkbox"
                        id="calendarSync"
                        checked={newMeeting.calendarSync}
                        onChange={(e) => setNewMeeting(prev => ({ ...prev, calendarSync: e.target.checked }))}
                        className="rounded border-gray-600 text-purple-500 focus:ring-purple-500"
                      />
                      <label htmlFor="calendarSync" className="text-sm text-gray-300 flex items-center space-x-2">
                        <CalendarIcon className="w-4 h-4" />
                        <span>Sync with Google Calendar</span>
                      </label>
                    </div>
                  </div>

                  {newMeeting.type === 'video' && (
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">Meeting Link (optional)</label>
                      <input
                        type="url"
                        value={newMeeting.meetingLink}
                        onChange={(e) => setNewMeeting(prev => ({ ...prev, meetingLink: e.target.value }))}
                        placeholder="https://meet.google.com/xyz-abc-def"
                        className="w-full px-3 py-2 bg-gray-700/50 border border-gray-600/50 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-purple-500"
                      />
                      <p className="text-xs text-gray-400 mt-1">Leave empty to auto-generate a meeting link</p>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-end space-x-3 pt-4 border-t border-gray-600">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setShowNewMeetingModal(false)}
                    className="px-4 py-2 text-gray-400 hover:text-white hover:bg-gray-700/30 rounded-lg transition-colors"
                  >
                    Cancel
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={async () => {
                      if (selectedMeeting) {
                        // Update existing meeting
                        const startDateTime = new Date(`${newMeeting.date}T${newMeeting.time}`);
                        const endDateTime = new Date(startDateTime.getTime() + parseInt(newMeeting.duration) * 60000);

                        try {
                          await updateMeeting(selectedMeeting.id, {
                            title: newMeeting.title,
                            description: newMeeting.description,
                            startTime: startDateTime,
                            endTime: endDateTime,
                            type: newMeeting.type,
                            meetingLink: newMeeting.meetingLink || selectedMeeting.meetingLink,
                            participants: newMeeting.participants.split(',').map((email, index) => ({
                              id: `participant-${index}`,
                              name: email.trim().split('@')[0],
                              email: email.trim(),
                              role: 'client' as const,
                              status: 'pending' as const,
                              isOrganizer: index === 0
                            }))
                          });
                          setSelectedMeeting(null);
                          setShowNewMeetingModal(false);
                          // Reset form
                          setNewMeeting({
                            title: '',
                            description: '',
                            date: '',
                            time: '',
                            duration: '60',
                            type: 'video',
                            participants: '',
                            meetingLink: '',
                            template: '',
                            calendarSync: true,
                            agenda: ['']
                          });
                          alert('Meeting updated successfully!');
                        } catch (error) {
                          console.error('Failed to update meeting:', error);
                          alert('Failed to update meeting. Please try again.');
                        }
                      } else {
                        handleCreateMeeting();
                      }
                    }}
                    disabled={!newMeeting.title || !newMeeting.date || !newMeeting.time}
                    className="px-4 py-2 bg-purple-500 hover:bg-purple-600 disabled:bg-gray-600 disabled:cursor-not-allowed text-white rounded-lg font-medium transition-colors"
                  >
                    {selectedMeeting ? 'Update Meeting' : 'Schedule Meeting'}
                  </motion.button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Meeting Notes Modal */}
      <AnimatePresence>
        {showMeetingNotes && selectedMeetingForNotes && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
            onClick={() => setShowMeetingNotes(false)}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              onClick={(e) => e.stopPropagation()}
              className="glass-effect rounded-xl p-6 border border-white/10 max-w-2xl w-full max-h-[80vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-white flex items-center space-x-2">
                  <FileText className="w-5 h-5" />
                  <span>Meeting Notes - {selectedMeetingForNotes.title}</span>
                </h2>
                <button
                  onClick={() => setShowMeetingNotes(false)}
                  className="p-2 text-gray-400 hover:text-white hover:bg-gray-700/30 rounded-lg transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Existing Notes */}
              <div className="space-y-4 mb-6">
                <h3 className="text-lg font-medium text-white">Meeting Notes</h3>
                {selectedMeetingForNotes.meetingNotes && selectedMeetingForNotes.meetingNotes.length > 0 ? (
                  <div className="space-y-3">
                    {selectedMeetingForNotes.meetingNotes.map((note) => (
                      <div key={note.id} className="p-4 bg-gray-700/30 rounded-lg">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-medium text-purple-400">{note.author}</span>
                          <span className="text-xs text-gray-400">
                            {note.timestamp.toLocaleString()}
                          </span>
                        </div>
                        <p className="text-gray-300">{note.content}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-400 text-center py-4">No notes yet. Add your first note below.</p>
                )}
              </div>

              {/* Add New Note */}
              <div className="space-y-4">
                <h3 className="text-lg font-medium text-white">Add Note</h3>
                <div className="space-y-3">
                  <textarea
                    value={currentNote}
                    onChange={(e) => setCurrentNote(e.target.value)}
                    placeholder="Enter your meeting note..."
                    rows={4}
                    className="w-full px-3 py-2 bg-gray-700/50 border border-gray-600/50 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-purple-500 resize-none"
                  />
                  <div className="flex items-center justify-end space-x-3">
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setCurrentNote('')}
                      className="px-4 py-2 text-gray-400 hover:text-white hover:bg-gray-700/30 rounded-lg transition-colors"
                    >
                      Clear
                    </motion.button>
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => handleAddMeetingNoteLocal(selectedMeetingForNotes.id, currentNote)}
                      disabled={!currentNote.trim()}
                      className="px-4 py-2 bg-purple-500 hover:bg-purple-600 disabled:bg-gray-600 disabled:cursor-not-allowed text-white rounded-lg font-medium transition-colors flex items-center space-x-2"
                    >
                      <Save className="w-4 h-4" />
                      <span>Add Note</span>
                    </motion.button>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
};

export default MeetingScheduler;