import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  Search,
  Filter,
  Calendar,
  User,
  Tag,
  Clock,
  CheckCircle2,
  Circle,
  AlertCircle,
  MoreVertical,
  Edit,
  Trash2,
  X,
  ChevronDown,
  Folder,
  Building,
  Flag,
  MessageCircle,
  Timer,
  Square
} from 'lucide-react';
import apiClient from '../../services/api';
import { useCommunicationBridge } from '../../hooks/useCommunicationBridge';
import { useTaskTimer, formatDuration } from '../../hooks/useTaskTimer';
import { useAppStore } from '../../stores';

interface Task {
  _id: string;
  title: string;
  description?: string;
  status: 'todo' | 'in_progress' | 'review' | 'done';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  type: string;
  dueDate?: string;
  assignedTo?: {
    _id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  clientId?: {
    _id: string;
    client_name: string;
    company: string;
  };
  projectId?: {
    _id: string;
    name: string;
    color: string;
  };
  tags: string[];
  position: number;
  createdAt: string;
}

interface Project {
  _id: string;
  name: string;
  description?: string;
  color: string;
  status: string;
  clientId?: {
    _id: string;
    client_name: string;
  };
  taskCounts: {
    total: number;
    todo: number;
    in_progress: number;
    review: number;
    done: number;
  };
}

interface KanbanBoard {
  todo: Task[];
  in_progress: Task[];
  review: Task[];
  done: Task[];
}

const COLUMNS = [
  { id: 'todo', label: 'To Do', icon: Circle, color: 'gray' },
  { id: 'in_progress', label: 'In Progress', icon: Clock, color: 'blue' },
  { id: 'review', label: 'Review', icon: AlertCircle, color: 'yellow' },
  { id: 'done', label: 'Done', icon: CheckCircle2, color: 'green' }
];

const PRIORITY_COLORS = {
  low: 'bg-gray-500/20 text-gray-400',
  medium: 'bg-blue-500/20 text-blue-400',
  high: 'bg-orange-500/20 text-orange-400',
  urgent: 'bg-red-500/20 text-red-400'
};

const TaskManagement: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [board, setBoard] = useState<KanbanBoard>({
    todo: [],
    in_progress: [],
    review: [],
    done: []
  });
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProject, setSelectedProject] = useState<string>('all');
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [draggedTask, setDraggedTask] = useState<Task | null>(null);

  // Mobile detection
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  // Handle action query parameter (for quick create from header NewButton)
  useEffect(() => {
    const actionParam = searchParams.get('action');
    if (actionParam === 'new') {
      setShowTaskModal(true);
      // Clear the param from URL after applying it
      searchParams.delete('action');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);
  const [mobileStatusTask, setMobileStatusTask] = useState<string | null>(null);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Communication Hub integration
  const { createConversationFor, getConversationForEntity, currentUser } = useCommunicationBridge();
  const setActiveSection = useAppStore(state => state.setActiveSection);

  // Task Timer integration
  const {
    hasActiveTimer,
    getActiveTimer,
    startTimer,
    stopTimer,
    activeSessions
  } = useTaskTimer();
  const [timerUpdateKey, setTimerUpdateKey] = useState(0);

  // Update timer display every second
  useEffect(() => {
    if (activeSessions.length > 0) {
      const interval = setInterval(() => {
        setTimerUpdateKey(prev => prev + 1);
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [activeSessions.length]);

  // Open task discussion in Communication Hub
  const handleOpenTaskDiscussion = async (task: Task) => {
    try {
      // Check if conversation already exists
      const existingConv = getConversationForEntity('task', task._id);
      if (existingConv) {
        setActiveSection('communication');
        return;
      }

      // Create new conversation for the task
      const participants = [];
      if (task.assignedTo) {
        participants.push({
          id: task.assignedTo._id,
          name: `${task.assignedTo.firstName} ${task.assignedTo.lastName}`,
          email: task.assignedTo.email,
        });
      }

      await createConversationFor({
        entity: {
          type: 'task',
          id: task._id,
          name: task.title,
        },
        participants,
        initialMessage: `Task discussion started for: ${task.title}`,
      });

      setActiveSection('communication');
    } catch (error) {
      console.error('Error opening task discussion:', error);
    }
  };

  // Handle timer toggle for a task
  const handleTimerToggle = async (task: Task) => {
    const isRunning = hasActiveTimer(task._id);

    if (isRunning) {
      const activeTimer = getActiveTimer(task._id);
      if (activeTimer) {
        await stopTimer(activeTimer.id);
      }
    } else {
      startTimer({
        taskId: task._id,
        taskTitle: task.title,
        description: task.description,
        projectId: task.projectId?._id,
        projectName: task.projectId?.name,
        clientId: task.clientId?._id,
        clientName: task.clientId?.company || task.clientId?.client_name,
        isBillable: true,
      });
    }
  };

  // New task form
  const [newTask, setNewTask] = useState({
    title: '',
    description: '',
    priority: 'medium',
    type: 'task',
    dueDate: '',
    projectId: '',
    tags: ''
  });

  // New project form
  const [newProject, setNewProject] = useState({
    name: '',
    description: '',
    color: '#8B5CF6'
  });

  const fetchBoard = useCallback(async () => {
    try {
      const params: any = {};
      if (selectedProject !== 'all') params.projectId = selectedProject;

      const response = await apiClient.get('/tasks/board/kanban', { params });
      if (response.data.success) {
        setBoard(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching board:', error);
    }
  }, [selectedProject]);

  const fetchProjects = useCallback(async () => {
    try {
      const response = await apiClient.get('/tasks/projects');
      if (response.data.success) {
        setProjects(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching projects:', error);
    }
  }, []);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await Promise.all([fetchBoard(), fetchProjects()]);
      setLoading(false);
    };
    loadData();
  }, [fetchBoard, fetchProjects]);

  const handleDragStart = (task: Task) => {
    setDraggedTask(task);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = async (targetStatus: string) => {
    if (!draggedTask || draggedTask.status === targetStatus) {
      setDraggedTask(null);
      return;
    }

    try {
      await apiClient.patch(`/tasks/${draggedTask._id}/move`, {
        status: targetStatus
      });

      // Update local state
      setBoard(prev => {
        const newBoard = { ...prev };
        // Remove from old column
        newBoard[draggedTask.status as keyof KanbanBoard] =
          newBoard[draggedTask.status as keyof KanbanBoard].filter(t => t._id !== draggedTask._id);
        // Add to new column
        const updatedTask = { ...draggedTask, status: targetStatus as Task['status'] };
        newBoard[targetStatus as keyof KanbanBoard] = [
          ...newBoard[targetStatus as keyof KanbanBoard],
          updatedTask
        ];
        return newBoard;
      });
    } catch (error) {
      console.error('Error moving task:', error);
    }

    setDraggedTask(null);
  };

  // Mobile: Change task status via tap
  const handleMobileStatusChange = async (task: Task, newStatus: string) => {
    if (task.status === newStatus) {
      setMobileStatusTask(null);
      return;
    }

    try {
      await apiClient.patch(`/tasks/${task._id}/move`, { status: newStatus });
      setBoard(prev => {
        const newBoard = { ...prev };
        newBoard[task.status as keyof KanbanBoard] =
          newBoard[task.status as keyof KanbanBoard].filter(t => t._id !== task._id);
        const updatedTask = { ...task, status: newStatus as Task['status'] };
        newBoard[newStatus as keyof KanbanBoard] = [
          ...newBoard[newStatus as keyof KanbanBoard],
          updatedTask
        ];
        return newBoard;
      });
    } catch (error) {
      console.error('Error moving task:', error);
    }
    setMobileStatusTask(null);
  };

  const handleCreateTask = async () => {
    if (!newTask.title.trim()) return;

    try {
      const taskData: any = {
        title: newTask.title,
        description: newTask.description,
        priority: newTask.priority,
        type: newTask.type,
        status: 'todo',
        tags: newTask.tags.split(',').map(t => t.trim()).filter(Boolean)
      };

      if (newTask.dueDate) taskData.due_date = newTask.dueDate;
      if (newTask.projectId) taskData.projectId = newTask.projectId;

      await apiClient.post('/tasks', taskData);

      setShowTaskModal(false);
      setNewTask({
        title: '',
        description: '',
        priority: 'medium',
        type: 'task',
        dueDate: '',
        projectId: '',
        tags: ''
      });
      fetchBoard();
    } catch (error) {
      console.error('Error creating task:', error);
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!confirm('Are you sure you want to delete this task?')) return;

    try {
      await apiClient.delete(`/tasks/${taskId}`);
      fetchBoard();
    } catch (error) {
      console.error('Error deleting task:', error);
    }
  };

  const handleCreateProject = async () => {
    if (!newProject.name.trim()) return;

    try {
      await apiClient.post('/tasks/projects', newProject);
      setShowProjectModal(false);
      setNewProject({ name: '', description: '', color: '#8B5CF6' });
      fetchProjects();
    } catch (error) {
      console.error('Error creating project:', error);
    }
  };

  const filteredBoard = React.useMemo(() => {
    if (!searchTerm) return board;

    const filterTasks = (tasks: Task[]) =>
      tasks.filter(t =>
        t.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        t.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        t.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()))
      );

    return {
      todo: filterTasks(board.todo),
      in_progress: filterTasks(board.in_progress),
      review: filterTasks(board.review),
      done: filterTasks(board.done)
    };
  }, [board, searchTerm]);

  const renderTaskCard = (task: Task) => (
    <motion.div
      key={task._id}
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      draggable={!isMobile}
      onDragStart={() => !isMobile && handleDragStart(task)}
      className={`bg-gray-800 rounded-lg p-4 ${!isMobile ? 'cursor-grab active:cursor-grabbing' : ''} border border-gray-700 hover:border-gray-600 transition-colors ${
        draggedTask?._id === task._id ? 'opacity-50' : ''
      }`}
    >
      {/* Mobile: Status change selector */}
      {isMobile && mobileStatusTask === task._id && (
        <div className="mb-3 p-2 bg-gray-700/50 rounded-lg">
          <p className="text-xs text-gray-400 mb-2">Move to:</p>
          <div className="grid grid-cols-2 gap-2">
            {COLUMNS.map(col => (
              <button
                key={col.id}
                onClick={() => handleMobileStatusChange(task, col.id)}
                className={`p-2 rounded-lg text-xs font-medium transition-colors min-h-[44px] ${
                  task.status === col.id
                    ? 'bg-purple-600 text-white'
                    : 'bg-gray-600 text-gray-300 hover:bg-gray-500'
                }`}
              >
                {col.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Project badge */}
      {task.projectId && (
        <div
          className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-xs mb-2"
          style={{ backgroundColor: `${task.projectId.color}20`, color: task.projectId.color }}
        >
          <Folder className="w-3 h-3" />
          <span>{task.projectId.name}</span>
        </div>
      )}

      {/* Title */}
      <h4 className="text-white font-medium mb-2">{task.title}</h4>

      {/* Description preview */}
      {task.description && (
        <p className="text-gray-400 text-sm mb-3 line-clamp-2">{task.description}</p>
      )}

      {/* Tags */}
      {task.tags.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-3">
          {task.tags.slice(0, 3).map(tag => (
            <span key={tag} className="px-2 py-0.5 bg-gray-700 text-gray-300 text-xs rounded">
              {tag}
            </span>
          ))}
          {task.tags.length > 3 && (
            <span className="text-gray-500 text-xs">+{task.tags.length - 3}</span>
          )}
        </div>
      )}

      {/* Footer */}
      <div className={`flex items-center justify-between ${isMobile ? 'flex-wrap gap-2' : ''}`}>
        <div className="flex items-center space-x-2">
          {/* Priority */}
          <span className={`px-2 py-0.5 rounded text-xs ${PRIORITY_COLORS[task.priority]}`}>
            {task.priority}
          </span>

          {/* Due date */}
          {task.dueDate && (
            <span className={`flex items-center space-x-1 text-xs ${
              new Date(task.dueDate) < new Date() ? 'text-red-400' : 'text-gray-400'
            }`}>
              <Calendar className="w-3 h-3" />
              <span>{new Date(task.dueDate).toLocaleDateString()}</span>
            </span>
          )}
        </div>

        {/* Actions - larger touch targets on mobile */}
        <div className={`flex items-center ${isMobile ? 'space-x-2' : 'space-x-1'}`}>
          {task.assignedTo && (
            <div className={`${isMobile ? 'w-8 h-8' : 'w-6 h-6'} bg-purple-600 rounded-full flex items-center justify-center text-white text-xs`}>
              {task.assignedTo.firstName[0]}
            </div>
          )}
          {/* Mobile: Move button */}
          {isMobile && (
            <button
              onClick={() => setMobileStatusTask(mobileStatusTask === task._id ? null : task._id)}
              className={`p-2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg transition-colors ${
                mobileStatusTask === task._id ? 'bg-purple-600 text-white' : 'text-gray-500 hover:text-purple-400 bg-gray-700/50'
              }`}
              title="Change Status"
            >
              <ChevronDown className="w-5 h-5" />
            </button>
          )}
          <button
            onClick={() => handleOpenTaskDiscussion(task)}
            className={`${isMobile ? 'p-2 min-w-[44px] min-h-[44px] bg-gray-700/50 rounded-lg' : 'p-1'} text-gray-500 hover:text-cyan-400 transition-colors flex items-center justify-center`}
            title="Open Discussion"
          >
            <MessageCircle className={isMobile ? 'w-5 h-5' : 'w-4 h-4'} />
          </button>
          {/* Timer Button */}
          {hasActiveTimer(task._id) ? (
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleTimerToggle(task);
              }}
              className={`flex items-center gap-1 ${isMobile ? 'px-3 py-2 min-h-[44px]' : 'px-1.5 py-0.5'} bg-green-500/20 text-green-400 rounded-lg text-xs hover:bg-green-500/30 transition-colors`}
              title="Stop Timer"
            >
              <Square className={isMobile ? 'w-4 h-4' : 'w-3 h-3'} />
              <span className="font-mono">
                {formatDuration(getActiveTimer(task._id)?.startTime || '')}
              </span>
            </button>
          ) : (
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleTimerToggle(task);
              }}
              className={`${isMobile ? 'p-2 min-w-[44px] min-h-[44px] bg-gray-700/50 rounded-lg' : 'p-1'} text-gray-500 hover:text-green-400 transition-colors flex items-center justify-center`}
              title="Start Timer"
            >
              <Timer className={isMobile ? 'w-5 h-5' : 'w-4 h-4'} />
            </button>
          )}
          <button
            onClick={() => handleDeleteTask(task._id)}
            className={`${isMobile ? 'p-2 min-w-[44px] min-h-[44px] bg-gray-700/50 rounded-lg' : 'p-1'} text-gray-500 hover:text-red-400 transition-colors flex items-center justify-center`}
          >
            <Trash2 className={isMobile ? 'w-5 h-5' : 'w-4 h-4'} />
          </button>
        </div>
      </div>
    </motion.div>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-4 md:space-y-6">
      {/* Header */}
      <div className={`flex ${isMobile ? 'flex-col space-y-3' : 'items-center justify-between'}`}>
        <div>
          <h1 className={`${isMobile ? 'text-2xl' : 'text-3xl'} font-bold text-white`}>Task Management</h1>
          {!isMobile && <p className="text-gray-400 mt-1">Manage projects and track deliverables for your clients</p>}
        </div>
        <div className={`flex items-center ${isMobile ? 'space-x-2' : 'space-x-3'}`}>
          <button
            onClick={() => setShowProjectModal(true)}
            className={`${isMobile ? 'flex-1 px-3 py-3 min-h-[44px]' : 'px-4 py-2'} bg-gray-700 hover:bg-gray-600 text-white rounded-lg flex items-center justify-center space-x-2`}
          >
            <Folder className={isMobile ? 'w-5 h-5' : 'w-4 h-4'} />
            <span className={isMobile ? 'text-sm' : ''}>Project</span>
          </button>
          <button
            onClick={() => setShowTaskModal(true)}
            className={`${isMobile ? 'flex-1 px-3 py-3 min-h-[44px]' : 'px-4 py-2'} bg-purple-600 hover:bg-purple-700 text-white rounded-lg flex items-center justify-center space-x-2`}
          >
            <Plus className={isMobile ? 'w-5 h-5' : 'w-4 h-4'} />
            <span className={isMobile ? 'text-sm' : ''}>Task</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className={`flex ${isMobile ? 'flex-col space-y-3' : 'items-center space-x-4'}`}>
        <div className={`relative ${isMobile ? 'w-full' : 'flex-1 max-w-md'}`}>
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search tasks..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className={`w-full pl-10 pr-4 ${isMobile ? 'py-3 min-h-[44px]' : 'py-2'} bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-purple-500`}
          />
        </div>

        <select
          value={selectedProject}
          onChange={(e) => setSelectedProject(e.target.value)}
          className={`${isMobile ? 'w-full py-3 min-h-[44px]' : 'py-2'} px-4 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-purple-500`}
        >
          <option value="all">All Projects</option>
          {projects.map(project => (
            <option key={project._id} value={project._id}>{project.name}</option>
          ))}
        </select>
      </div>

      {/* Projects Overview */}
      {projects.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {projects.slice(0, 4).map(project => (
            <div
              key={project._id}
              onClick={() => setSelectedProject(project._id)}
              className={`p-4 rounded-lg border cursor-pointer transition-colors ${
                selectedProject === project._id
                  ? 'bg-purple-600/20 border-purple-500'
                  : 'bg-gray-800 border-gray-700 hover:border-gray-600'
              }`}
            >
              <div className="flex items-center space-x-2 mb-2">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: project.color }} />
                <span className="text-white font-medium">{project.name}</span>
              </div>
              <div className="flex items-center space-x-4 text-sm text-gray-400">
                <span>{project.taskCounts.total} tasks</span>
                <span className="text-green-400">{project.taskCounts.done} done</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Kanban Board */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {COLUMNS.map(column => {
          const Icon = column.icon;
          const tasks = filteredBoard[column.id as keyof KanbanBoard];

          return (
            <div
              key={column.id}
              onDragOver={handleDragOver}
              onDrop={() => handleDrop(column.id)}
              className={`bg-gray-900/50 rounded-xl p-4 min-h-[400px] ${
                draggedTask && draggedTask.status !== column.id
                  ? 'ring-2 ring-purple-500/50'
                  : ''
              }`}
            >
              {/* Column Header */}
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-2">
                  <Icon className={`w-5 h-5 text-${column.color}-400`} />
                  <span className="text-white font-medium">{column.label}</span>
                  <span className="px-2 py-0.5 bg-gray-800 text-gray-400 text-xs rounded-full">
                    {tasks.length}
                  </span>
                </div>
              </div>

              {/* Tasks */}
              <div className="space-y-3">
                <AnimatePresence>
                  {tasks.map(task => renderTaskCard(task))}
                </AnimatePresence>

                {tasks.length === 0 && (
                  <div className="text-center py-8 text-gray-500">
                    <p className="text-sm">No tasks</p>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* New Task Modal */}
      <AnimatePresence>
        {showTaskModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-gray-800 rounded-xl p-6 w-full max-w-lg mx-4"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold text-white">New Task</h3>
                <button onClick={() => setShowTaskModal(false)} className="text-gray-400 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Title *</label>
                  <input
                    type="text"
                    value={newTask.title}
                    onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                    className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-purple-500"
                    placeholder="Task title"
                  />
                </div>

                <div>
                  <label className="block text-sm text-gray-400 mb-1">Description</label>
                  <textarea
                    value={newTask.description}
                    onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                    className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-purple-500 resize-none"
                    rows={3}
                    placeholder="Task description"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-gray-400 mb-1">Priority</label>
                    <select
                      value={newTask.priority}
                      onChange={(e) => setNewTask({ ...newTask, priority: e.target.value })}
                      className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-purple-500"
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                      <option value="urgent">Urgent</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm text-gray-400 mb-1">Due Date</label>
                    <input
                      type="date"
                      value={newTask.dueDate}
                      onChange={(e) => setNewTask({ ...newTask, dueDate: e.target.value })}
                      className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-purple-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm text-gray-400 mb-1">Project</label>
                  <select
                    value={newTask.projectId}
                    onChange={(e) => setNewTask({ ...newTask, projectId: e.target.value })}
                    className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-purple-500"
                  >
                    <option value="">No Project</option>
                    {projects.map(project => (
                      <option key={project._id} value={project._id}>{project.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm text-gray-400 mb-1">Tags (comma separated)</label>
                  <input
                    type="text"
                    value={newTask.tags}
                    onChange={(e) => setNewTask({ ...newTask, tags: e.target.value })}
                    className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-purple-500"
                    placeholder="design, urgent, client-review"
                  />
                </div>

                <div className="flex space-x-3 pt-4">
                  <button
                    onClick={() => setShowTaskModal(false)}
                    className="flex-1 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleCreateTask}
                    className="flex-1 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg"
                  >
                    Create Task
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* New Project Modal */}
      <AnimatePresence>
        {showProjectModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-gray-800 rounded-xl p-6 w-full max-w-md mx-4"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold text-white">New Project</h3>
                <button onClick={() => setShowProjectModal(false)} className="text-gray-400 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Project Name *</label>
                  <input
                    type="text"
                    value={newProject.name}
                    onChange={(e) => setNewProject({ ...newProject, name: e.target.value })}
                    className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-purple-500"
                    placeholder="e.g., Website Redesign"
                  />
                </div>

                <div>
                  <label className="block text-sm text-gray-400 mb-1">Description</label>
                  <textarea
                    value={newProject.description}
                    onChange={(e) => setNewProject({ ...newProject, description: e.target.value })}
                    className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-purple-500 resize-none"
                    rows={2}
                    placeholder="Project description"
                  />
                </div>

                <div>
                  <label className="block text-sm text-gray-400 mb-1">Color</label>
                  <div className="flex items-center space-x-2">
                    {['#8B5CF6', '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#EC4899'].map(color => (
                      <button
                        key={color}
                        onClick={() => setNewProject({ ...newProject, color })}
                        className={`w-8 h-8 rounded-full ${
                          newProject.color === color ? 'ring-2 ring-white ring-offset-2 ring-offset-gray-800' : ''
                        }`}
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex space-x-3 pt-4">
                  <button
                    onClick={() => setShowProjectModal(false)}
                    className="flex-1 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleCreateProject}
                    className="flex-1 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg"
                  >
                    Create Project
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default TaskManagement;
