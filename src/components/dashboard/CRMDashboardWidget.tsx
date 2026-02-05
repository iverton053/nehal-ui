import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Target,
  Clock,
  CheckCircle,
  AlertCircle,
  ChevronRight,
  Plus,
  Phone,
  Mail,
  Calendar,
  Activity,
  UserPlus,
  Briefcase,
  ArrowUpRight,
  RefreshCw,
  Loader2
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { API_BASE_URL, getAuthHeaders } from '../../config/api';
import { useComprehensiveClientStore } from '../../stores/comprehensiveClientStore';

interface PipelineStage {
  name: string;
  count: number;
  value: number;
  color: string;
}

interface RecentContact {
  id: string;
  name: string;
  email: string;
  company?: string;
  lifecycleStage: string;
  leadScore: number;
  lastActivity?: string;
  createdAt: string;
}

interface CRMTask {
  id: string;
  subject: string;
  contactName?: string;
  dueDate: string;
  priority: 'low' | 'medium' | 'high';
  type: 'call' | 'email' | 'meeting' | 'task';
  completed: boolean;
}

interface CRMStats {
  totalContacts: number;
  contactsGrowth: number;
  newContactsThisWeek: number;
  activeDeals: number;
  dealsValue: number;
  tasksOverdue: number;
  tasksDueToday: number;
  avgLeadScore: number;
  conversionRate: number;
}

interface CRMDashboardWidgetProps {
  onViewAll?: () => void;
  onContactClick?: (contactId: string) => void;
  compact?: boolean;
}

const CRMDashboardWidget: React.FC<CRMDashboardWidgetProps> = ({
  onViewAll,
  onContactClick,
  compact = false
}) => {
  const navigate = useNavigate();
  const { selectedClient } = useComprehensiveClientStore();
  const clientId = selectedClient?.id;

  const [stats, setStats] = useState<CRMStats | null>(null);
  const [recentContacts, setRecentContacts] = useState<RecentContact[]>([]);
  const [upcomingTasks, setUpcomingTasks] = useState<CRMTask[]>([]);
  const [pipelineStages, setPipelineStages] = useState<PipelineStage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'contacts' | 'tasks'>('overview');

  // Fetch CRM data
  useEffect(() => {
    const fetchCRMData = async () => {
      setIsLoading(true);
      setError(null);

      try {
        // Fetch contacts stats
        const contactsResponse = await fetch(
          `${API_BASE_URL}/crm/contacts?limit=5&sortBy=createdAt&sortOrder=desc${clientId ? `&clientId=${clientId}` : ''}`,
          {
            headers: getAuthHeaders(),
            credentials: 'include'
          }
        );

        if (contactsResponse.ok) {
          const contactsData = await contactsResponse.json();
          const contacts = contactsData.data?.contacts || contactsData.contacts || [];
          const total = contactsData.data?.total || contactsData.total || contacts.length;

          // Transform to recent contacts
          setRecentContacts(contacts.slice(0, 5).map((c: any) => ({
            id: c._id || c.id,
            name: `${c.firstName || ''} ${c.lastName || ''}`.trim() || c.email,
            email: c.email,
            company: c.company,
            lifecycleStage: c.lifecycleStage || 'lead',
            leadScore: c.leadScore || 0,
            lastActivity: c.lastActivityDate,
            createdAt: c.createdAt
          })));

          // Calculate stats from contacts
          const oneWeekAgo = new Date();
          oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

          const newThisWeek = contacts.filter((c: any) =>
            new Date(c.createdAt) >= oneWeekAgo
          ).length;

          const avgScore = contacts.length > 0
            ? contacts.reduce((sum: number, c: any) => sum + (c.leadScore || 0), 0) / contacts.length
            : 0;

          setStats({
            totalContacts: total,
            contactsGrowth: total > 0 ? Math.round((newThisWeek / total) * 100) : 0,
            newContactsThisWeek: newThisWeek,
            activeDeals: 0, // Deals managed in external CRM
            dealsValue: 0,
            tasksOverdue: 0,
            tasksDueToday: 0,
            avgLeadScore: Math.round(avgScore),
            conversionRate: 0
          });

          // Set pipeline stages based on lifecycle stages
          const stageCounts: Record<string, number> = {};
          contacts.forEach((c: any) => {
            const stage = c.lifecycleStage || 'lead';
            stageCounts[stage] = (stageCounts[stage] || 0) + 1;
          });

          setPipelineStages([
            { name: 'Subscriber', count: stageCounts['subscriber'] || 0, value: 0, color: 'bg-gray-500' },
            { name: 'Lead', count: stageCounts['lead'] || 0, value: 0, color: 'bg-blue-500' },
            { name: 'MQL', count: stageCounts['mql'] || 0, value: 0, color: 'bg-purple-500' },
            { name: 'SQL', count: stageCounts['sql'] || 0, value: 0, color: 'bg-indigo-500' },
            { name: 'Opportunity', count: stageCounts['opportunity'] || 0, value: 0, color: 'bg-yellow-500' },
            { name: 'Customer', count: stageCounts['customer'] || 0, value: 0, color: 'bg-green-500' }
          ].filter(s => s.count > 0));
        }

        // Fetch tasks (if endpoint exists)
        try {
          const tasksResponse = await fetch(
            `${API_BASE_URL}/crm/tasks?limit=5&status=pending${clientId ? `&clientId=${clientId}` : ''}`,
            {
              headers: getAuthHeaders(),
              credentials: 'include'
            }
          );

          if (tasksResponse.ok) {
            const tasksData = await tasksResponse.json();
            const tasks = tasksData.data?.tasks || tasksData.tasks || [];

            setUpcomingTasks(tasks.slice(0, 5).map((t: any) => ({
              id: t._id || t.id,
              subject: t.subject || t.title,
              contactName: t.contactName,
              dueDate: t.dueDate,
              priority: t.priority || 'medium',
              type: t.type || 'task',
              completed: t.completed || false
            })));

            // Update task stats
            const today = new Date();
            today.setHours(0, 0, 0, 0);

            const overdue = tasks.filter((t: any) =>
              !t.completed && new Date(t.dueDate) < today
            ).length;

            const dueToday = tasks.filter((t: any) => {
              const dueDate = new Date(t.dueDate);
              dueDate.setHours(0, 0, 0, 0);
              return !t.completed && dueDate.getTime() === today.getTime();
            }).length;

            setStats(prev => prev ? {
              ...prev,
              tasksOverdue: overdue,
              tasksDueToday: dueToday
            } : null);
          }
        } catch {
          // Tasks endpoint might not exist, that's okay
        }

      } catch (err) {
        console.error('Error fetching CRM data:', err);
        setError('Failed to load CRM data');
      } finally {
        setIsLoading(false);
      }
    };

    fetchCRMData();
  }, [clientId]);

  const handleNavigateToCRM = () => {
    if (onViewAll) {
      onViewAll();
    } else {
      navigate('/crm');
    }
  };

  const handleContactClick = (contactId: string) => {
    if (onContactClick) {
      onContactClick(contactId);
    } else {
      navigate(`/crm/contacts/${contactId}`);
    }
  };

  const getLifecycleColor = (stage: string) => {
    const colors: Record<string, string> = {
      subscriber: 'bg-gray-500',
      lead: 'bg-blue-500',
      mql: 'bg-purple-500',
      sql: 'bg-indigo-500',
      opportunity: 'bg-yellow-500',
      customer: 'bg-green-500',
      evangelist: 'bg-pink-500'
    };
    return colors[stage] || 'bg-gray-500';
  };

  const getTaskIcon = (type: string) => {
    switch (type) {
      case 'call': return Phone;
      case 'email': return Mail;
      case 'meeting': return Calendar;
      default: return CheckCircle;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'text-red-400';
      case 'medium': return 'text-yellow-400';
      default: return 'text-gray-400';
    }
  };

  if (isLoading) {
    return (
      <div className="glass-effect rounded-xl p-6 border border-gray-700">
        <div className="flex items-center justify-center h-48">
          <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="glass-effect rounded-xl p-6 border border-gray-700">
        <div className="flex flex-col items-center justify-center h-48 text-center">
          <AlertCircle className="w-8 h-8 text-red-400 mb-2" />
          <p className="text-red-400">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-2 text-sm text-purple-400 hover:text-purple-300"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  // Compact view for sidebar widgets
  if (compact) {
    return (
      <div className="glass-effect rounded-xl p-4 border border-gray-700">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-purple-400" />
            <h3 className="font-semibold text-white">CRM</h3>
          </div>
          <button
            onClick={handleNavigateToCRM}
            className="text-purple-400 hover:text-purple-300"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="text-center p-2 bg-gray-800/50 rounded-lg">
            <p className="text-xl font-bold text-white">{stats?.totalContacts || 0}</p>
            <p className="text-xs text-gray-400">Contacts</p>
          </div>
          <div className="text-center p-2 bg-gray-800/50 rounded-lg">
            <p className="text-xl font-bold text-green-400">+{stats?.newContactsThisWeek || 0}</p>
            <p className="text-xs text-gray-400">This Week</p>
          </div>
        </div>

        {upcomingTasks.length > 0 && (
          <div className="mt-3 pt-3 border-t border-gray-700">
            <p className="text-xs text-gray-400 mb-2">Next Task</p>
            <div className="flex items-center gap-2">
              <Clock className="w-3 h-3 text-yellow-400" />
              <span className="text-sm text-white truncate">{upcomingTasks[0].subject}</span>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="glass-effect rounded-xl border border-gray-700 overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-gray-700 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-purple-600/20 rounded-lg">
            <Users className="w-5 h-5 text-purple-400" />
          </div>
          <div>
            <h3 className="font-semibold text-white">CRM Overview</h3>
            <p className="text-xs text-gray-400">
              {selectedClient?.name || 'All Clients'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleNavigateToCRM}
            className="flex items-center gap-1 px-3 py-1.5 text-sm text-purple-400 hover:bg-purple-600/20 rounded-lg transition-colors"
          >
            View All
            <ArrowUpRight className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-4 gap-4 p-4 border-b border-gray-700">
        <div className="text-center">
          <div className="flex items-center justify-center gap-1">
            <span className="text-2xl font-bold text-white">{stats?.totalContacts || 0}</span>
            {(stats?.contactsGrowth || 0) > 0 && (
              <TrendingUp className="w-4 h-4 text-green-400" />
            )}
          </div>
          <p className="text-xs text-gray-400">Total Contacts</p>
        </div>

        <div className="text-center">
          <div className="flex items-center justify-center gap-1">
            <span className="text-2xl font-bold text-green-400">+{stats?.newContactsThisWeek || 0}</span>
          </div>
          <p className="text-xs text-gray-400">New This Week</p>
        </div>

        <div className="text-center">
          <div className="flex items-center justify-center gap-1">
            <span className="text-2xl font-bold text-purple-400">{stats?.avgLeadScore || 0}</span>
          </div>
          <p className="text-xs text-gray-400">Avg Lead Score</p>
        </div>

        <div className="text-center">
          <div className="flex items-center justify-center gap-1">
            <span className={`text-2xl font-bold ${(stats?.tasksOverdue || 0) > 0 ? 'text-red-400' : 'text-gray-400'}`}>
              {stats?.tasksOverdue || 0}
            </span>
            {(stats?.tasksOverdue || 0) > 0 && (
              <AlertCircle className="w-4 h-4 text-red-400" />
            )}
          </div>
          <p className="text-xs text-gray-400">Overdue Tasks</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-700">
        {['overview', 'contacts', 'tasks'].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab as any)}
            className={`flex-1 px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === tab
                ? 'text-purple-400 border-b-2 border-purple-400'
                : 'text-gray-400 hover:text-gray-300'
            }`}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="p-4">
        <AnimatePresence mode="wait">
          {activeTab === 'overview' && (
            <motion.div
              key="overview"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-4"
            >
              {/* Pipeline Stages */}
              <div>
                <h4 className="text-sm font-medium text-gray-300 mb-3">Contact Pipeline</h4>
                {pipelineStages.length > 0 ? (
                  <div className="space-y-2">
                    {pipelineStages.map((stage) => (
                      <div key={stage.name} className="flex items-center gap-3">
                        <div className={`w-3 h-3 rounded-full ${stage.color}`} />
                        <span className="text-sm text-gray-300 flex-1">{stage.name}</span>
                        <span className="text-sm font-medium text-white">{stage.count}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-400">No contacts yet</p>
                )}
              </div>

              {/* Quick Actions */}
              <div className="pt-4 border-t border-gray-700">
                <h4 className="text-sm font-medium text-gray-300 mb-3">Quick Actions</h4>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => navigate('/crm?action=add')}
                    className="flex items-center justify-center gap-2 px-3 py-2 bg-purple-600/20 text-purple-400 rounded-lg hover:bg-purple-600/30 transition-colors text-sm"
                  >
                    <UserPlus className="w-4 h-4" />
                    Add Contact
                  </button>
                  <button
                    onClick={() => navigate('/crm?tab=import')}
                    className="flex items-center justify-center gap-2 px-3 py-2 bg-indigo-600/20 text-indigo-400 rounded-lg hover:bg-indigo-600/30 transition-colors text-sm"
                  >
                    <Briefcase className="w-4 h-4" />
                    Import
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'contacts' && (
            <motion.div
              key="contacts"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-2"
            >
              {recentContacts.length > 0 ? (
                recentContacts.map((contact) => (
                  <div
                    key={contact.id}
                    onClick={() => handleContactClick(contact.id)}
                    className="flex items-center gap-3 p-3 bg-gray-800/50 rounded-lg hover:bg-gray-700/50 cursor-pointer transition-colors"
                  >
                    <div className="w-10 h-10 bg-purple-600/20 rounded-full flex items-center justify-center">
                      <span className="text-purple-400 font-medium">
                        {contact.name.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-white truncate">{contact.name}</p>
                      <p className="text-xs text-gray-400 truncate">{contact.email}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${getLifecycleColor(contact.lifecycleStage)}`} />
                      <span className="text-xs text-gray-400">{contact.leadScore}</span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8">
                  <Users className="w-8 h-8 text-gray-600 mx-auto mb-2" />
                  <p className="text-sm text-gray-400">No contacts yet</p>
                  <button
                    onClick={() => navigate('/crm?action=add')}
                    className="mt-2 text-sm text-purple-400 hover:text-purple-300"
                  >
                    Add your first contact
                  </button>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'tasks' && (
            <motion.div
              key="tasks"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-2"
            >
              {upcomingTasks.length > 0 ? (
                upcomingTasks.map((task) => {
                  const TaskIcon = getTaskIcon(task.type);
                  const isOverdue = new Date(task.dueDate) < new Date() && !task.completed;

                  return (
                    <div
                      key={task.id}
                      className={`flex items-center gap-3 p-3 rounded-lg transition-colors ${
                        isOverdue
                          ? 'bg-red-900/20 border border-red-500/30'
                          : 'bg-gray-800/50 hover:bg-gray-700/50'
                      }`}
                    >
                      <div className={`p-2 rounded-lg ${
                        task.completed
                          ? 'bg-green-600/20'
                          : isOverdue
                          ? 'bg-red-600/20'
                          : 'bg-gray-700'
                      }`}>
                        <TaskIcon className={`w-4 h-4 ${
                          task.completed
                            ? 'text-green-400'
                            : isOverdue
                            ? 'text-red-400'
                            : 'text-gray-400'
                        }`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className={`text-sm font-medium truncate ${
                          task.completed ? 'text-gray-400 line-through' : 'text-white'
                        }`}>
                          {task.subject}
                        </p>
                        {task.contactName && (
                          <p className="text-xs text-gray-400 truncate">{task.contactName}</p>
                        )}
                      </div>
                      <div className="text-right">
                        <p className={`text-xs ${isOverdue ? 'text-red-400' : 'text-gray-400'}`}>
                          {new Date(task.dueDate).toLocaleDateString()}
                        </p>
                        <div className={`w-2 h-2 rounded-full ml-auto mt-1 ${getPriorityColor(task.priority)}`} />
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-8">
                  <CheckCircle className="w-8 h-8 text-green-500 mx-auto mb-2" />
                  <p className="text-sm text-gray-400">No pending tasks</p>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default CRMDashboardWidget;
