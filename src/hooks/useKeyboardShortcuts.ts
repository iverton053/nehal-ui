/**
 * useKeyboardShortcuts Hook
 *
 * Connects the keyboard shortcuts service to actual dashboard actions.
 * This hook registers all shortcut actions with their corresponding store functions.
 */

import { useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import keyboardShortcutsService from '../services/keyboardShortcutsService';
import { useAppStore } from '../stores/appStore';
import { useThemeStore } from '../stores/themeStore';
import { useAICopilotStore } from '../stores/aiCopilotStore';
import { useActivityStreamStore } from '../stores/activityStreamStore';

interface UseKeyboardShortcutsOptions {
  onOpenCommandPalette?: () => void;
  onOpenKeyboardShortcuts?: () => void;
  onFocusSearch?: () => void;
}

export const useKeyboardShortcuts = (options: UseKeyboardShortcutsOptions = {}) => {
  const navigate = useNavigate();

  // Store actions
  const {
    toggleSidebar,
    setCommandPaletteOpen,
    addNotification
  } = useAppStore();

  const { toggleMode: toggleTheme } = useThemeStore();
  const { togglePanel: toggleAICopilot, openPanel: openAICopilot } = useAICopilotStore();
  const { toggleVisibility: toggleActivityStream } = useActivityStreamStore();

  // Navigation helper
  const goToSection = useCallback((section: string) => {
    navigate(`/dashboard/${section}`);
  }, [navigate]);

  // Store options in refs to avoid re-registration on every render
  const optionsRef = useRef(options);
  optionsRef.current = options;

  // Register all shortcut actions
  useEffect(() => {
    // === Command Palette ===
    keyboardShortcutsService.updateShortcutAction('open_command_bar', () => {
      if (optionsRef.current.onOpenCommandPalette) {
        optionsRef.current.onOpenCommandPalette();
      } else {
        setCommandPaletteOpen(true);
      }
    });

    // === Help & Shortcuts ===
    keyboardShortcutsService.updateShortcutAction('show_help', () => {
      if (optionsRef.current.onOpenKeyboardShortcuts) {
        optionsRef.current.onOpenKeyboardShortcuts();
      }
    });

    // === Search ===
    keyboardShortcutsService.updateShortcutAction('focus_search', () => {
      if (optionsRef.current.onFocusSearch) {
        optionsRef.current.onFocusSearch();
      } else {
        // Fallback: open command palette as search
        setCommandPaletteOpen(true);
      }
    });

    keyboardShortcutsService.updateShortcutAction('clear_search', () => {
      // Close any open modals/command palette
      setCommandPaletteOpen(false);
    });

    // === Theme ===
    keyboardShortcutsService.updateShortcutAction('toggle_theme', () => {
      toggleTheme();
      addNotification({
        type: 'info',
        title: 'Theme Changed',
        message: 'Theme has been toggled',
        autoClose: true,
        duration: 2000
      });
    });

    // === Sidebar ===
    keyboardShortcutsService.updateShortcutAction('toggle_sidebar', () => {
      toggleSidebar();
    });

    // === AI Copilot ===
    keyboardShortcutsService.updateShortcutAction('toggle_ai_copilot', () => {
      toggleAICopilot();
    });

    keyboardShortcutsService.updateShortcutAction('open_ai_copilot', () => {
      openAICopilot();
    });

    // === Activity Stream ===
    keyboardShortcutsService.updateShortcutAction('toggle_activity_stream', () => {
      toggleActivityStream();
    });

    // === Navigation Shortcuts ===
    keyboardShortcutsService.updateShortcutAction('go_to_overview', () => {
      goToSection('overview');
    });

    keyboardShortcutsService.updateShortcutAction('go_to_crm', () => {
      goToSection('crm');
    });

    keyboardShortcutsService.updateShortcutAction('go_to_analytics', () => {
      goToSection('analytics');
    });

    keyboardShortcutsService.updateShortcutAction('go_to_campaigns', () => {
      goToSection('campaigns');
    });

    keyboardShortcutsService.updateShortcutAction('go_to_email', () => {
      goToSection('email-marketing');
    });

    keyboardShortcutsService.updateShortcutAction('go_to_social', () => {
      goToSection('social-media');
    });

    keyboardShortcutsService.updateShortcutAction('go_to_tasks', () => {
      goToSection('tasks');
    });

    keyboardShortcutsService.updateShortcutAction('go_to_files', () => {
      goToSection('file-manager');
    });

    keyboardShortcutsService.updateShortcutAction('go_to_settings', () => {
      goToSection('settings');
    });

    keyboardShortcutsService.updateShortcutAction('go_to_automations', () => {
      goToSection('automations');
    });

    keyboardShortcutsService.updateShortcutAction('go_to_team', () => {
      goToSection('team');
    });

    keyboardShortcutsService.updateShortcutAction('go_to_reports', () => {
      goToSection('reports');
    });

    keyboardShortcutsService.updateShortcutAction('go_to_communication', () => {
      goToSection('communication');
    });

    keyboardShortcutsService.updateShortcutAction('go_to_notes', () => {
      goToSection('notes');
    });

    // === View Management ===
    keyboardShortcutsService.updateShortcutAction('refresh_all', () => {
      // Refresh the current page
      window.location.reload();
    });

    keyboardShortcutsService.updateShortcutAction('toggle_compact', () => {
      // Toggle compact mode - this would need a dedicated store/state
      document.body.classList.toggle('compact-mode');
      addNotification({
        type: 'info',
        title: 'Compact Mode',
        message: document.body.classList.contains('compact-mode') ? 'Compact mode enabled' : 'Compact mode disabled',
        autoClose: true,
        duration: 2000
      });
    });

    // === Bulk Operations (placeholder - these need actual implementation based on current view) ===
    keyboardShortcutsService.updateShortcutAction('toggle_bulk_mode', () => {
      // Emit custom event for components to handle
      window.dispatchEvent(new CustomEvent('toggle-bulk-mode'));
    });

    keyboardShortcutsService.updateShortcutAction('select_all', () => {
      window.dispatchEvent(new CustomEvent('select-all'));
    });

    keyboardShortcutsService.updateShortcutAction('clear_selection', () => {
      window.dispatchEvent(new CustomEvent('clear-selection'));
    });

    // === Export ===
    keyboardShortcutsService.updateShortcutAction('quick_export_json', () => {
      window.dispatchEvent(new CustomEvent('export-json'));
      addNotification({
        type: 'info',
        title: 'Export',
        message: 'Exporting data as JSON...',
        autoClose: true,
        duration: 2000
      });
    });

    keyboardShortcutsService.updateShortcutAction('quick_export_csv', () => {
      window.dispatchEvent(new CustomEvent('export-csv'));
      addNotification({
        type: 'info',
        title: 'Export',
        message: 'Exporting data as CSV...',
        autoClose: true,
        duration: 2000
      });
    });

  }, [
    goToSection,
    toggleTheme,
    toggleSidebar,
    toggleAICopilot,
    openAICopilot,
    toggleActivityStream,
    setCommandPaletteOpen,
    addNotification
  ]);

  return {
    // Expose service methods for direct access if needed
    getAllShortcuts: keyboardShortcutsService.getAllShortcuts.bind(keyboardShortcutsService),
    getShortcutsByCategory: keyboardShortcutsService.getShortcutsByCategory.bind(keyboardShortcutsService),
    executeShortcut: keyboardShortcutsService.executeShortcut.bind(keyboardShortcutsService),
  };
};

export default useKeyboardShortcuts;
