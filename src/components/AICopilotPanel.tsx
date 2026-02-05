/**
 * AICopilotPanel
 *
 * A collapsible right-side panel showing AI insights, suggestions, and chat interface.
 * Always present, proactively helping users with context-aware recommendations.
 */

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Minimize2,
  Maximize2,
  AlertTriangle,
  Lightbulb,
  CheckCircle,
  Send,
  Sparkles,
  ChevronRight,
  TrendingUp,
  TrendingDown,
  Users,
  Mail,
  Target,
  Loader2,
  Trash2
} from 'lucide-react';
import Icon from './Icon';
import { useAICopilotStore } from '../stores/aiCopilotStore';
import { useNavigate } from 'react-router-dom';
import { getAuthToken } from '../utils/authStorage';

interface AICopilotPanelProps {
  isOpen: boolean;
  onClose: () => void;
  onToggle: () => void;
}

interface Insight {
  id: string;
  type: 'attention' | 'opportunity' | 'completed';
  title: string;
  description: string;
  analysis?: string[];
  actions?: { label: string; action: string }[];
  timestamp?: string;
}

interface Message {
  id: string;
  type: 'user' | 'ai';
  content: string;
  timestamp: Date;
}

const AICopilotPanel: React.FC<AICopilotPanelProps> = ({ isOpen, onClose, onToggle }) => {
  const navigate = useNavigate();
  const {
    isMinimized,
    setMinimized,
    chatHistory,
    addMessage,
    isProcessing,
    setProcessing,
    clearChatHistory,
    insights,
    dismissInsight,
    markInsightRead,
  } = useAICopilotStore();

  const [inputValue, setInputValue] = useState('');
  const [quickSuggestions, setQuickSuggestions] = useState<string[]>([
    "What's my best performing campaign?",
    "Show me revenue trends",
    "Which leads should I focus on?"
  ]);
  const inputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Use store insights directly - no mock data
  const displayInsights = insights;

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory]);

  // Fetch quick suggestions based on current section
  useEffect(() => {
    const fetchSuggestions = async () => {
      try {
        const currentSection = window.location.pathname.split('/').pop();
        const response = await fetch(`/api/ai-copilot/suggestions?section=${currentSection}`);
        const data = await response.json();
        if (data.success && data.data?.suggestions) {
          setQuickSuggestions(data.data.suggestions);
        }
      } catch (error) {
        // Keep default suggestions on error
        console.log('Using default suggestions');
      }
    };

    if (isOpen && !isMinimized) {
      fetchSuggestions();
    }
  }, [isOpen, isMinimized]);

  const getInsightIcon = (type: string) => {
    switch (type) {
      case 'attention':
        return <AlertTriangle className="w-4 h-4 text-orange-400" />;
      case 'opportunity':
        return <Lightbulb className="w-4 h-4 text-blue-400" />;
      case 'completed':
        return <CheckCircle className="w-4 h-4 text-green-400" />;
      default:
        return <Sparkles className="w-4 h-4 text-purple-400" />;
    }
  };

  const getInsightBgColor = (type: string) => {
    switch (type) {
      case 'attention':
        return 'bg-orange-500/10 border-orange-500/20';
      case 'opportunity':
        return 'bg-blue-500/10 border-blue-500/20';
      case 'completed':
        return 'bg-green-500/10 border-green-500/20';
      default:
        return 'bg-purple-500/10 border-purple-500/20';
    }
  };

  const handleSendMessage = async () => {
    if (!inputValue.trim() || isProcessing) return;

    // Add user message to store
    addMessage({
      type: 'user',
      content: inputValue.trim(),
    });

    const messageContent = inputValue.trim();
    setInputValue('');
    setProcessing(true);

    try {
      // Call the AI Copilot API
      const response = await fetch('/api/ai-copilot/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${getAuthToken() || ''}`,
        },
        body: JSON.stringify({
          message: messageContent,
          conversationHistory: chatHistory.slice(-10).map(m => ({
            role: m.type === 'user' ? 'user' : 'assistant',
            content: m.content,
          })),
          context: {
            currentSection: window.location.pathname.split('/').pop(),
          },
        }),
      });

      const data = await response.json();

      if (data.success && data.data?.message) {
        addMessage({
          type: 'ai',
          content: data.data.message,
        });
      } else {
        addMessage({
          type: 'ai',
          content: data.error || "I couldn't process that request. Please try again.",
        });
      }
    } catch (error) {
      console.error('AI Copilot error:', error);
      addMessage({
        type: 'ai',
        content: "I'm having trouble connecting to the AI service. Please check your connection and try again. In the meantime, you can explore the dashboard features or check the Knowledge Base for help.",
      });
    } finally {
      setProcessing(false);
    }
  };

  const handleQuickQuestion = (question: string) => {
    setInputValue(question);
    inputRef.current?.focus();
  };

  const handleAction = (action: string, insightId?: string) => {
    // Mark insight as read when action is taken
    if (insightId) {
      markInsightRead(insightId);
    }

    // Navigate to relevant sections based on action
    const actionRoutes: Record<string, string> = {
      'fix-email': '/dashboard/email-marketing',
      'email-marketing': '/dashboard/email-marketing',
      'view-email-analytics': '/dashboard/analytics',
      'draft-follow-up': '/dashboard/email-marketing',
      'view-leads': '/dashboard/crm',
      'crm': '/dashboard/crm',
      'view-changes': '/dashboard/campaigns',
      'ad-campaigns': '/dashboard/campaigns',
      'analytics': '/dashboard/analytics',
      'campaigns': '/dashboard/campaigns',
      'social-media': '/dashboard/social-media',
    };

    const route = actionRoutes[action];
    if (route) {
      navigate(route);
    } else {
      console.log('Action triggered:', action);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ x: 320, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        exit={{ x: 320, opacity: 0 }}
        transition={{ duration: 0.2 }}
        className={`fixed right-0 top-0 h-screen ${
          isMinimized ? 'w-16' : 'w-80'
        } bg-gray-900 border-l border-gray-700 shadow-xl z-40 flex flex-col transition-all duration-200`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-700 bg-gray-800/50">
          {!isMinimized && (
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center overflow-hidden bg-gray-800">
                <img
                  src="/logo.png"
                  alt="AI Assist"
                  className="w-6 h-6 object-contain"
                  onError={(e) => {
                    // Fallback to Sparkles icon if logo fails
                    e.currentTarget.style.display = 'none';
                    e.currentTarget.nextElementSibling?.classList.remove('hidden');
                  }}
                />
                <Sparkles className="w-4 h-4 text-purple-400 hidden" />
              </div>
              <span className="text-white font-semibold">AI Assist</span>
            </div>
          )}
          <div className="flex items-center space-x-1">
            {chatHistory.length > 0 && !isMinimized && (
              <button
                onClick={clearChatHistory}
                className="p-1.5 hover:bg-gray-700 rounded-lg transition-colors"
                title="Clear chat history"
              >
                <Trash2 className="w-4 h-4 text-gray-400" />
              </button>
            )}
            <button
              onClick={() => setMinimized(!isMinimized)}
              className="p-1.5 hover:bg-gray-700 rounded-lg transition-colors"
              title={isMinimized ? 'Expand' : 'Minimize'}
            >
              {isMinimized ? (
                <Maximize2 className="w-4 h-4 text-gray-400" />
              ) : (
                <Minimize2 className="w-4 h-4 text-gray-400" />
              )}
            </button>
            <button
              onClick={onClose}
              className="p-1.5 hover:bg-gray-700 rounded-lg transition-colors"
              title="Close"
            >
              <X className="w-4 h-4 text-gray-400" />
            </button>
          </div>
        </div>

        {!isMinimized && (
          <>
            {/* Insights Section */}
            <div className="flex-1 overflow-y-auto">
              {/* Proactive Insights */}
              <div className="p-4">
                <div className="flex items-center space-x-2 mb-3">
                  <Sparkles className="w-4 h-4 text-purple-400" />
                  <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                    Proactive Insights
                  </span>
                </div>

                <div className="space-y-3">
                  {displayInsights.length === 0 ? (
                    <div className="p-4 rounded-lg border border-gray-700 bg-gray-800/30 text-center">
                      <Lightbulb className="w-8 h-8 text-gray-500 mx-auto mb-2" />
                      <div className="text-sm text-gray-400">No insights yet</div>
                      <div className="text-xs text-gray-500 mt-1">
                        AI Assist will notify you of important updates and opportunities
                      </div>
                    </div>
                  ) : (
                    displayInsights.map((insight) => (
                      <motion.div
                        key={insight.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={`p-3 rounded-lg border ${getInsightBgColor(insight.type)}`}
                      >
                        <div className="flex items-start space-x-2 mb-2">
                          {getInsightIcon(insight.type)}
                          <div className="flex-1">
                            <div className="text-sm font-medium text-white">
                              {insight.title}
                            </div>
                            <div className="text-xs text-gray-400 mt-0.5">
                              {insight.description}
                            </div>
                          </div>
                          <button
                            onClick={() => dismissInsight(insight.id)}
                            className="p-1 hover:bg-gray-700 rounded transition-colors"
                            title="Dismiss"
                          >
                            <X className="w-3 h-3 text-gray-500" />
                          </button>
                        </div>

                        {insight.analysis && (
                          <div className="mt-2 pl-6">
                            <div className="text-xs text-gray-500 mb-1">Analysis:</div>
                            <ul className="space-y-0.5">
                              {insight.analysis.map((item, idx) => (
                                <li key={idx} className="text-xs text-gray-400 flex items-start">
                                  <span className="mr-1.5">•</span>
                                  {item}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {insight.actions && (
                          <div className="flex flex-wrap gap-2 mt-3 pl-6">
                            {insight.actions.map((action, idx) => (
                              <button
                                key={idx}
                                onClick={() => handleAction(action.action, insight.id)}
                                className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors ${
                                  idx === 0
                                    ? 'bg-purple-600 hover:bg-purple-700 text-white'
                                    : 'bg-gray-700 hover:bg-gray-600 text-gray-300'
                                }`}
                              >
                                {action.label}
                              </button>
                            ))}
                          </div>
                        )}
                      </motion.div>
                    ))
                  )}
                </div>
              </div>

              {/* Chat Messages */}
              {chatHistory.length > 0 && (
                <div className="px-4 pb-2">
                  <div className="border-t border-gray-700 pt-3">
                    <div className="space-y-3">
                      {chatHistory.map((message) => (
                        <div
                          key={message.id}
                          className={`flex ${
                            message.type === 'user' ? 'justify-end' : 'justify-start'
                          }`}
                        >
                          <div
                            className={`max-w-[85%] px-3 py-2 rounded-lg text-sm ${
                              message.type === 'user'
                                ? 'bg-purple-600 text-white'
                                : 'bg-gray-700 text-gray-200'
                            }`}
                          >
                            {message.content}
                          </div>
                        </div>
                      ))}
                      {isProcessing && (
                        <div className="flex justify-start">
                          <div className="bg-gray-700 px-3 py-2 rounded-lg">
                            <div className="flex items-center space-x-1">
                              <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                              <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                              <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                            </div>
                          </div>
                        </div>
                      )}
                      <div ref={messagesEndRef} />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Ask AI Assist Section */}
            <div className="border-t border-gray-700 p-4 bg-gray-800/50">
              <div className="flex items-center space-x-2 mb-3">
                <Sparkles className="w-4 h-4 text-purple-400" />
                <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                  Ask AI Assist
                </span>
              </div>

              <div className="relative mb-3">
                <input
                  ref={inputRef}
                  type="text"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                  placeholder="Ask me anything about your data..."
                  className="w-full px-3 py-2.5 pr-10 bg-gray-700 border border-gray-600 rounded-lg text-sm text-white placeholder-gray-400 focus:outline-none focus:border-purple-500 transition-colors"
                  disabled={isProcessing}
                />
                <button
                  onClick={handleSendMessage}
                  disabled={!inputValue.trim() || isProcessing}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-purple-400 disabled:opacity-50 disabled:hover:text-gray-400 transition-colors"
                >
                  {isProcessing ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                </button>
              </div>

              <div className="space-y-1.5">
                <div className="text-xs text-gray-500">Quick questions:</div>
                {quickSuggestions.map((question, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleQuickQuestion(question)}
                    className="w-full text-left px-2.5 py-1.5 text-xs text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors flex items-center"
                  >
                    <ChevronRight className="w-3 h-3 mr-1.5 text-purple-400" />
                    {question}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {/* Minimized State */}
        {isMinimized && (
          <div className="flex-1 flex flex-col items-center py-4 space-y-4">
            <button
              onClick={() => setMinimized(false)}
              className="w-10 h-10 bg-gray-800 border border-gray-700 rounded-lg flex items-center justify-center hover:scale-105 hover:border-purple-500/50 transition-all overflow-hidden"
              title="Open AI Assist"
            >
              <img
                src="/logo.png"
                alt="AI Assist"
                className="w-6 h-6 object-contain"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                  e.currentTarget.nextElementSibling?.classList.remove('hidden');
                }}
              />
              <Sparkles className="w-5 h-5 text-purple-400 hidden" />
            </button>

            {/* Notification badges */}
            <div className="flex flex-col items-center space-y-2">
              <div className="relative">
                <div className="w-8 h-8 bg-orange-500/20 rounded-lg flex items-center justify-center">
                  <AlertTriangle className="w-4 h-4 text-orange-400" />
                </div>
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-orange-500 rounded-full text-[10px] text-white flex items-center justify-center">
                  1
                </span>
              </div>
              <div className="relative">
                <div className="w-8 h-8 bg-blue-500/20 rounded-lg flex items-center justify-center">
                  <Lightbulb className="w-4 h-4 text-blue-400" />
                </div>
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-blue-500 rounded-full text-[10px] text-white flex items-center justify-center">
                  1
                </span>
              </div>
              <div className="w-8 h-8 bg-green-500/20 rounded-lg flex items-center justify-center">
                <CheckCircle className="w-4 h-4 text-green-400" />
              </div>
            </div>
          </div>
        )}
      </motion.div>
    </AnimatePresence>
  );
};

export default AICopilotPanel;
