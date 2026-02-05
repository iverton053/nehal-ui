import { motion } from 'framer-motion';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Icon from './Icon';
import LogoutButton from './auth/LogoutButton';
import ClientSwitcher from './ClientSwitcher';
import PinnedSection from './sidebar/PinnedSection';
import RecentSection from './sidebar/RecentSection';
import { sidebarSections, getMobileSidebarSections } from '../utils/constants';
import { PanelLeftClose, PanelLeftOpen, ChevronDown, ChevronUp, Star } from 'lucide-react';
import { useNavigationStore } from '../stores/navigationStore';

interface SidebarProps {
  activeSection: string;
  setActiveSection: (section: string) => void;
  clientData: any;
  isCollapsed?: boolean;
  onToggleCollapse?: (collapsed: boolean) => void;
  isMobile?: boolean;
  onMobileNavigate?: () => void; // Called when navigating on mobile to close sidebar
}

const Sidebar: React.FC<SidebarProps> = ({
  activeSection,
  setActiveSection,
  clientData,
  isCollapsed: externalCollapsed,
  onToggleCollapse,
  isMobile = false,
  onMobileNavigate
}) => {
  const navigate = useNavigate();
  const { pinItem, isPinned, addToRecent } = useNavigationStore();
  const [internalCollapsed, setInternalCollapsed] = useState(false);
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>(
    // Initialize with default expanded states
    Object.fromEntries(
      sidebarSections.map(section => [
        section.id,
        section.defaultExpanded || false
      ])
    )
  );
  const [expandedSubmenus, setExpandedSubmenus] = useState<Record<string, boolean>>({});
  const isCollapsed = externalCollapsed !== undefined ? externalCollapsed : internalCollapsed;

  // Use mobile-filtered sections on mobile devices
  const activeSidebarSections = isMobile ? getMobileSidebarSections() : sidebarSections;

  // Toggle submenu expansion
  const toggleSubmenu = (submenuId: string) => {
    setExpandedSubmenus(prev => ({
      ...prev,
      [submenuId]: !prev[submenuId]
    }));
  };

  // Get color classes based on item color
  const getColorClasses = (color?: string) => {
    const colorMap: Record<string, { bg: string; text: string; activeBg: string }> = {
      purple: { bg: 'from-purple-500/20 to-indigo-500/20', text: 'text-purple-400', activeBg: 'from-purple-600 to-purple-700' },
      blue: { bg: 'from-blue-500/20 to-cyan-500/20', text: 'text-blue-400', activeBg: 'from-blue-600 to-blue-700' },
      green: { bg: 'from-green-500/20 to-emerald-500/20', text: 'text-green-400', activeBg: 'from-green-600 to-green-700' },
      orange: { bg: 'from-orange-500/20 to-amber-500/20', text: 'text-orange-400', activeBg: 'from-orange-600 to-orange-700' },
      cyan: { bg: 'from-cyan-500/20 to-teal-500/20', text: 'text-cyan-400', activeBg: 'from-cyan-600 to-cyan-700' },
      violet: { bg: 'from-violet-500/20 to-purple-500/20', text: 'text-violet-400', activeBg: 'from-violet-600 to-violet-700' },
      gray: { bg: 'from-gray-500/20 to-slate-500/20', text: 'text-gray-400', activeBg: 'from-gray-600 to-gray-700' },
    };
    return colorMap[color || 'purple'] || colorMap.purple;
  };

  // Handle navigation - update URL only, let DashboardLayout sync state
  const handleNavigation = (sectionId: string, itemLabel: string, itemIcon: string) => {
    // Only navigate if we're actually changing sections (prevents redundant navigations)
    if (activeSection === sectionId) return;

    // Navigate to the new URL - DashboardLayout will sync the state from URL
    // DO NOT call setActiveSection here - it causes a race condition/feedback loop
    // that results in screen flickering (URL sync triggers state change, state change triggers URL sync)
    navigate(`/dashboard/${sectionId}`);
    // Track in recent items
    addToRecent({ id: sectionId, label: itemLabel, icon: itemIcon });
    // Close mobile sidebar if on mobile
    if (isMobile && onMobileNavigate) {
      onMobileNavigate();
    }
  };

  // Handle pinning an item
  const handlePin = (e: React.MouseEvent, item: { id: string; label: string; icon: string }) => {
    e.stopPropagation();
    pinItem(item);
  };

  const toggleSidebar = () => {
    const newCollapsed = !isCollapsed;
    if (onToggleCollapse) {
      onToggleCollapse(newCollapsed);
    } else {
      setInternalCollapsed(newCollapsed);
    }
  };

  const toggleSection = (sectionId: string) => {
    setExpandedSections(prev => ({
      ...prev,
      [sectionId]: !prev[sectionId]
    }));
  };

  return (
    <motion.div
      initial={{ x: -300 }}
      animate={{ x: 0 }}
      transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
      className="w-full glass-effect border-r border-white/20 flex flex-col relative premium-shadow h-screen fixed top-0 left-0 overflow-hidden z-40"
      data-tour="sidebar"
    >
      {/* Logo */}
      <div className="p-6 border-b border-gray-700/50">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 relative flex-shrink-0">
              <img
                src="/logo.png"
                alt="Iverton AI Logo"
                className="w-full h-full object-contain rounded-xl"
                onError={(e) => {
                  // Fallback to gradient background with "I" if logo fails to load
                  // SECURITY FIX: Using DOM manipulation instead of innerHTML to prevent potential XSS
                  const target = e.target as HTMLImageElement;
                  target.style.display = 'none';
                  const parent = target.parentElement;
                  if (parent) {
                    parent.className = 'w-10 h-10 bg-gradient-to-br from-purple-500 to-purple-700 rounded-xl flex items-center justify-center relative flex-shrink-0';
                    // Clear existing children safely
                    while (parent.firstChild) {
                      parent.removeChild(parent.firstChild);
                    }
                    // Create elements using DOM API instead of innerHTML
                    const textSpan = document.createElement('span');
                    textSpan.className = 'text-white font-bold text-lg';
                    textSpan.textContent = 'I';
                    const glowDiv = document.createElement('div');
                    glowDiv.className = 'absolute inset-0 bg-purple-500/20 rounded-xl blur-lg animate-pulse';
                    parent.appendChild(textSpan);
                    parent.appendChild(glowDiv);
                  }
                }}
              />
            </div>
            {!isCollapsed && (
              <motion.h1
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1], delay: 0.1 }}
                className="text-xl font-bold text-white"
              >
                Iverton AI
              </motion.h1>
            )}
          </div>
          {/* Collapse Toggle Button */}
          {!isMobile && onToggleCollapse && (
            <motion.button
              onClick={toggleSidebar}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
              className="p-1.5 rounded-lg hover:bg-gray-700/50 text-gray-400 hover:text-purple-400 transition-all"
              title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {isCollapsed ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </motion.button>
          )}
        </div>
      </div>

      {/* Client Switcher */}
      <ClientSwitcher isCollapsed={isCollapsed} />

      {/* Pinned Items */}
      <PinnedSection isCollapsed={isCollapsed} activeSection={activeSection} />

      {/* Recent Items */}
      <RecentSection isCollapsed={isCollapsed} activeSection={activeSection} />

      {/* Navigation */}
      <nav
        className="flex-1 p-4 overflow-y-auto"
        aria-label="Main navigation"
        role="navigation"
        data-tour="sidebar-scroll"
      >
        <div className="space-y-2" role="menu">
          {activeSidebarSections.map((section) => (
            <div key={section.id} data-tour={`section-${section.id}`}>
              {/* Section Header (only for collapsible sections) */}
              {section.isCollapsible && !isCollapsed && (
                <motion.button
                  id={`section-header-${section.id}`}
                  onClick={() => toggleSection(section.id)}
                  className="w-full flex items-center justify-between px-4 py-3 text-gray-300 hover:text-white transition-all rounded-lg hover:bg-gradient-to-r hover:from-purple-600/20 hover:to-indigo-600/20 mb-1 border border-purple-500/20 hover:border-purple-500/40 shadow-sm hover:shadow-md hover:shadow-purple-500/20 group"
                  whileHover={{ scale: 1.02, x: 2 }}
                  whileTap={{ scale: 0.98 }}
                  aria-expanded={expandedSections[section.id]}
                  aria-controls={`section-${section.id}`}
                  aria-label={`${expandedSections[section.id] ? 'Collapse' : 'Expand'} ${section.label} section`}
                >
                  <div className="flex items-center space-x-3">
                    {section.icon && (
                      <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500/20 to-indigo-500/20 flex items-center justify-center group-hover:from-purple-500/30 group-hover:to-indigo-500/30 transition-all">
                        <Icon name={section.icon} className="w-4 h-4 text-purple-400 group-hover:text-purple-300" />
                      </div>
                    )}
                    <span className="text-sm font-semibold uppercase tracking-wider">{section.label}</span>
                  </div>
                  <div className="flex-shrink-0 ml-2 transition-transform group-hover:scale-110">
                    {expandedSections[section.id] ? (
                      <ChevronUp className="w-4 h-4 text-purple-400" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-purple-400" />
                    )}
                  </div>
                </motion.button>
              )}

              {/* Section Items */}
              <div
                id={`section-${section.id}`}
                className={`space-y-1 ${section.isCollapsible && !isCollapsed ? 'ml-4 pl-4 border-l-2 border-purple-500/20' : ''}`}
                role="group"
                aria-label={section.label}
              >
                {section.items.map((item) => {
                  // Show items if: non-collapsible section OR collapsed sidebar OR section is expanded
                  const shouldShowItem = !section.isCollapsible || isCollapsed || expandedSections[section.id];
                  const isPremiumItem = !section.isCollapsible; // Non-collapsible items get premium styling
                  const itemIsPinned = isPinned(item.id);

                  if (!shouldShowItem) return null;

                  // Handle submenu items
                  if (item.isSubmenu && item.subItems) {
                    const isSubmenuExpanded = expandedSubmenus[item.id] || false;
                    const hasActiveChild = item.subItems.some(sub => activeSection === sub.id);

                    return (
                      <div key={item.id}>
                        {/* Submenu Header */}
                        <motion.button
                          whileHover={{ x: !isCollapsed ? 2 : 0 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => toggleSubmenu(item.id)}
                          className={`w-full flex items-center ${
                            isCollapsed ? 'justify-center px-2' : 'justify-between px-4'
                          } py-2.5 rounded-lg transition-all group ${
                            hasActiveChild
                              ? 'bg-orange-500/20 text-orange-300'
                              : 'text-gray-400 hover:text-white hover:bg-gray-700/30'
                          }`}
                          title={isCollapsed ? item.label : undefined}
                        >
                          <div className={`flex items-center ${isCollapsed ? '' : 'space-x-2.5'}`}>
                            <Icon name={item.icon} className="w-4 h-4 flex-shrink-0" />
                            {!isCollapsed && (
                              <span className="text-sm font-medium">{item.label}</span>
                            )}
                          </div>
                          {!isCollapsed && (
                            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isSubmenuExpanded ? 'rotate-180' : ''}`} />
                          )}
                        </motion.button>

                        {/* Submenu Items */}
                        {isSubmenuExpanded && !isCollapsed && (
                          <div className="ml-4 pl-3 border-l border-gray-700/50 mt-1 space-y-0.5">
                            {item.subItems.map((subItem) => {
                              const subItemIsPinned = isPinned(subItem.id);
                              return (
                                <motion.button
                                  key={subItem.id}
                                  whileHover={{ x: 2 }}
                                  whileTap={{ scale: 0.98 }}
                                  onClick={() => handleNavigation(subItem.id, subItem.label, subItem.icon)}
                                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg transition-all group text-sm ${
                                    activeSection === subItem.id
                                      ? 'bg-orange-500/30 text-white'
                                      : 'text-gray-400 hover:text-white hover:bg-gray-700/30'
                                  }`}
                                >
                                  <div className="flex items-center space-x-2">
                                    <Icon name={subItem.icon} className="w-3.5 h-3.5" />
                                    <span>{subItem.label}</span>
                                  </div>
                                  {/* Pin button for subitem */}
                                  {!subItemIsPinned ? (
                                    <button
                                      onClick={(e) => handlePin(e, { id: subItem.id, label: subItem.label, icon: subItem.icon })}
                                      className="opacity-0 group-hover:opacity-100 p-0.5 hover:bg-gray-600/50 rounded transition-all"
                                      title="Pin to quick access"
                                    >
                                      <Star className="w-3 h-3 text-gray-400 hover:text-purple-400" />
                                    </button>
                                  ) : (
                                    <Star className="w-3 h-3 text-purple-400 fill-purple-400" />
                                  )}
                                </motion.button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  }

                  // Regular nav item
                  const itemColors = getColorClasses(item.color);

                  return (
                    <motion.button
                      key={item.id}
                      id={`nav-item-${item.id}`}
                      whileHover={{ scale: isPremiumItem && !isCollapsed ? 1.02 : 1.02, x: isPremiumItem && !isCollapsed ? 2 : section.isCollapsible && !isCollapsed ? 2 : 0 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => handleNavigation(item.id, item.label, item.icon)}
                      role="menuitem"
                      aria-label={`Navigate to ${item.label}`}
                      aria-current={activeSection === item.id ? 'page' : undefined}
                      className={`w-full flex items-center ${
                        isCollapsed ? 'justify-center px-2' : 'justify-between px-4'
                      } py-3 rounded-xl transition-all group relative ${
                        activeSection === item.id
                          ? `bg-gradient-to-r ${itemColors.activeBg} text-white shadow-lg`
                          : isPremiumItem && !isCollapsed
                            ? `text-gray-300 hover:text-white hover:bg-gradient-to-r hover:${itemColors.bg} border border-gray-700/50 hover:border-gray-600 shadow-sm`
                            : 'text-gray-400 hover:text-white hover:bg-gray-700/50'
                      } ${section.isCollapsible && !isCollapsed ? 'text-sm' : ''}`}
                      title={isCollapsed ? item.label : undefined}
                    >
                      <div className={`flex items-center ${isCollapsed ? '' : 'space-x-3'}`}>
                        {isPremiumItem && !isCollapsed ? (
                          <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${itemColors.bg} flex items-center justify-center transition-all`}>
                            <Icon name={item.icon} className={`w-4 h-4 ${itemColors.text}`} />
                          </div>
                        ) : (
                          <Icon name={item.icon} className={`${section.isCollapsible && !isCollapsed ? 'w-4 h-4' : 'w-5 h-5'} flex-shrink-0 transition-transform group-hover:scale-110 ${activeSection === item.id ? '' : itemColors.text}`} />
                        )}
                        {!isCollapsed && (
                          <motion.span
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -10 }}
                            transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
                            className={`font-medium flex-1 text-left ${isPremiumItem ? 'font-semibold' : ''}`}
                          >
                            {item.label}
                          </motion.span>
                        )}
                      </div>

                      {/* Pin button and badge container */}
                      {!isCollapsed && (
                        <div className="flex items-center space-x-2">
                          {/* Badge */}
                          {item.badge && (
                            <span className="px-2 py-1 bg-purple-500/20 text-purple-300 text-xs rounded-full">
                              {item.badge}
                            </span>
                          )}
                          {/* Pin button - show on hover if not already pinned */}
                          {!itemIsPinned && (
                            <button
                              onClick={(e) => handlePin(e, { id: item.id, label: item.label, icon: item.icon })}
                              className="opacity-0 group-hover:opacity-100 p-1 hover:bg-gray-600/50 rounded transition-all"
                              title="Pin to quick access"
                            >
                              <Star className="w-3.5 h-3.5 text-gray-400 hover:text-purple-400" />
                            </button>
                          )}
                          {/* Show filled star if pinned */}
                          {itemIsPinned && (
                            <Star className="w-3.5 h-3.5 text-purple-400 fill-purple-400" />
                          )}
                        </div>
                      )}

                      {/* Tooltip for collapsed state */}
                      {isCollapsed && (
                        <div
                          className="absolute left-full ml-2 px-2 py-1 bg-gray-800 text-white text-sm rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap"
                          style={{ zIndex: 1001 }}
                        >
                          {item.label}
                        </div>
                      )}
                    </motion.button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </nav>

      {/* Logout */}
      <div className="p-4 border-t border-gray-700/50 mt-auto flex-shrink-0">
        <LogoutButton isCollapsed={isCollapsed} />
      </div>
    </motion.div>
  );
};

export default Sidebar;