import React from 'react';
import { ChevronRight, Home } from 'lucide-react';
import { motion } from 'framer-motion';
import { sidebarSections } from '../../utils/constants';

interface BreadcrumbItem {
  id: string;
  label: string;
  icon?: string;
}

interface BreadcrumbsProps {
  activeSection: string;
  onNavigate: (sectionId: string) => void;
  className?: string;
}

const Breadcrumbs: React.FC<BreadcrumbsProps> = ({
  activeSection,
  onNavigate,
  className = ''
}) => {
  // Build breadcrumb path based on active section
  const getBreadcrumbPath = (): BreadcrumbItem[] => {
    const path: BreadcrumbItem[] = [
      { id: 'overview', label: 'Home' }
    ];

    if (activeSection === 'overview') {
      return path;
    }

    // Find the section and its parent category
    for (const section of sidebarSections) {
      const item = section.items.find(item => item.id === activeSection);
      if (item) {
        // Add parent category if it's a collapsible section
        if (section.isCollapsible && section.label) {
          path.push({
            id: section.id,
            label: section.label,
            icon: section.icon
          });
        }
        // Add the current item
        path.push({
          id: item.id,
          label: item.label,
          icon: item.icon
        });
        break;
      }
    }

    return path;
  };

  const breadcrumbPath = getBreadcrumbPath();

  if (breadcrumbPath.length <= 1) {
    return null; // Don't show breadcrumbs on home/overview
  }

  return (
    <nav
      aria-label="Breadcrumb navigation"
      className={`flex items-center space-x-1 text-sm ${className}`}
    >
      <ol className="flex items-center space-x-1" role="list">
        {breadcrumbPath.map((item, index) => {
          const isLast = index === breadcrumbPath.length - 1;
          const isFirst = index === 0;

          return (
            <li key={item.id} className="flex items-center">
              {index > 0 && (
                <ChevronRight
                  className="w-4 h-4 text-gray-500 mx-1 flex-shrink-0"
                  aria-hidden="true"
                />
              )}

              {isLast ? (
                <span
                  className="text-purple-300 font-medium"
                  aria-current="page"
                >
                  {item.label}
                </span>
              ) : (
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => onNavigate(item.id === 'overview' ? 'overview' : item.id)}
                  className="flex items-center space-x-1 text-gray-400 hover:text-white transition-colors focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 focus:ring-offset-gray-900 rounded px-1"
                >
                  {isFirst && (
                    <Home className="w-4 h-4" aria-hidden="true" />
                  )}
                  <span className="hover:underline">{item.label}</span>
                </motion.button>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};

export default Breadcrumbs;
