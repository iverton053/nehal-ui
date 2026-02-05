import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { motion } from 'framer-motion';
import Sidebar from '../Sidebar';
import TopHeader from '../TopHeader';
import CommandBar from '../CommandBar';
import AICopilotPanel from '../AICopilotPanel';
import ActivityStream from '../ActivityStream';
import AddWidgetModal from '../modals/AddWidgetModal';
import { useUserStore, useAppStore } from '../../stores';
import { useWidgetStore } from '../../stores/widgetStore';
import { useAICopilotStore } from '../../stores/aiCopilotStore';
import { useActivityStreamStore } from '../../stores/activityStreamStore';
import { availableWidgetTypes } from '../../utils/constants';
import { getDefaultWidgetContent } from '../../utils/widgetDefaults';

interface DashboardLayoutProps {
  children: React.ReactNode;
  clientData?: any;
}

const DashboardLayout: React.FC<DashboardLayoutProps> = ({ children, clientData: propClientData }) => {
  const { user } = useUserStore();
  const {
    activeSection,
    commandPaletteOpen,
    setCommandPaletteOpen,
    addWidgetModalOpen,
    setAddWidgetModalOpen,
    getUnreadCount,
  } = useAppStore();

  const { isPanelOpen: isAICopilotOpen, isMinimized: isAICopilotMinimized, togglePanel: toggleAICopilot, closePanel: closeAICopilot } = useAICopilotStore();
  const { isVisible: isActivityStreamVisible, toggleVisibility: toggleActivityStream } = useActivityStreamStore();

  const [currentTime, setCurrentTime] = useState(new Date());
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const { addWidget, loadFromStorage } = useWidgetStore();

  // Initialize widgets from storage on first load
  useEffect(() => {
    loadFromStorage();
  }, [loadFromStorage]);

  // Optimized time update using requestAnimationFrame
  useEffect(() => {
    let animationId: number;
    let lastSecond = Math.floor(Date.now() / 1000);

    const updateTime = () => {
      const currentSecond = Math.floor(Date.now() / 1000);
      if (currentSecond !== lastSecond) {
        setCurrentTime(new Date());
        lastSecond = currentSecond;
      }
      animationId = requestAnimationFrame(updateTime);
    };

    animationId = requestAnimationFrame(updateTime);
    return () => cancelAnimationFrame(animationId);
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setCommandPaletteOpen(true);
      }
      if (e.key === 'Escape') {
        setCommandPaletteOpen(false);
        setAddWidgetModalOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [setCommandPaletteOpen, setAddWidgetModalOpen]);

  const handleAddWidget = useCallback((widgetType: string) => {
    const widgetTitles = {
      stats: 'Performance Stats',
      chart: 'Analytics Chart',
      automation: 'Automation Status',
      text: 'Text Widget',
      custom: 'Custom Widget'
    };

    addWidget({
      type: widgetType,
      title: widgetTitles[widgetType as keyof typeof widgetTitles] || widgetType,
      content: getDefaultWidgetContent(widgetType),
      size: 'standard',
      isVisible: true
    });
    setAddWidgetModalOpen(false);
  }, [addWidget, setAddWidgetModalOpen]);

  if (!user) {
    return null;
  }

  const clientData = useMemo(() => propClientData || user, [propClientData, user]);
  const unreadNotifications = useMemo(() => getUnreadCount(), [getUnreadCount]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-indigo-900">
      {/* Background Effects - Static gradients to prevent flickering */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 -left-1/4 w-[800px] h-[800px] bg-gradient-to-r from-purple-600/15 via-violet-600/10 to-fuchsia-600/12 rounded-full blur-3xl"></div>
        <div className="absolute bottom-1/4 -right-1/4 w-[600px] h-[600px] bg-gradient-to-r from-blue-600/10 via-indigo-600/15 to-purple-600/12 rounded-full blur-3xl"></div>
        <div className="absolute top-1/2 left-1/2 w-[400px] h-[400px] bg-gradient-to-r from-violet-600/8 to-purple-600/12 rounded-full blur-2xl"></div>
      </div>

      {/* Fixed Sidebar */}
      <div className={`${sidebarCollapsed ? 'w-20' : 'w-64'} transition-[width] duration-300 fixed top-0 left-0 h-screen z-40`}>
        <Sidebar
          activeSection={activeSection}
          setActiveSection={() => {}} // Will be handled by routing in future
          clientData={clientData}
          isCollapsed={sidebarCollapsed}
          onToggleCollapse={setSidebarCollapsed}
        />
      </div>

      {/* Main Content with Left Margin */}
      <div className={`${sidebarCollapsed ? 'ml-20' : 'ml-64'} ${isAICopilotOpen ? (isAICopilotMinimized ? 'mr-16' : 'mr-80') : ''} transition-[margin] duration-300 min-h-screen flex flex-col relative`}>
        <TopHeader
          activeSection={activeSection}
          currentTime={currentTime}
          setShowCommandPalette={setCommandPaletteOpen}
          notifications={unreadNotifications}
          clientData={clientData}
        />

        <main className={`flex-1 p-4 sm:p-6 overflow-auto ${isActivityStreamVisible ? 'pb-16' : ''}`}>
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </div>

      {/* Activity Stream */}
      <ActivityStream
        isVisible={isActivityStreamVisible}
        onToggle={toggleActivityStream}
        sidebarCollapsed={sidebarCollapsed}
        isAICopilotOpen={isAICopilotOpen}
        isAICopilotMinimized={isAICopilotMinimized}
      />

      {/* AI Copilot Panel */}
      <AICopilotPanel
        isOpen={isAICopilotOpen}
        onClose={closeAICopilot}
        onToggle={toggleAICopilot}
      />

      {/* Modals */}
      <CommandBar
        isOpen={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
      />

      <AddWidgetModal
        isOpen={addWidgetModalOpen}
        onClose={() => setAddWidgetModalOpen(false)}
        onAddWidget={handleAddWidget}
        availableWidgets={availableWidgetTypes}
      />
    </div>
  );
};

export default DashboardLayout;