import React, { useState, useCallback, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Clock, Sun, Moon, Sunrise, Sunset, Check, X, RefreshCw } from 'lucide-react';

interface DaypartingCalendarProps {
  value: {
    enabled: boolean;
    days_of_week: number[];
    hours_of_day: number[];
    // New: track individual selected slots for proper toggling
    selectedSlots?: string[]; // Format: "day-hour" e.g., "1-14" for Monday 2PM
  };
  onChange: (value: { enabled: boolean; days_of_week: number[]; hours_of_day: number[]; selectedSlots?: string[] }) => void;
  timezone?: string;
}

const DaypartingCalendar: React.FC<DaypartingCalendarProps> = ({
  value,
  onChange,
  timezone = 'Asia/Kolkata'
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [dragMode, setDragMode] = useState<'select' | 'deselect'>('select');

  const days = [
    { id: 0, name: 'Sun', fullName: 'Sunday' },
    { id: 1, name: 'Mon', fullName: 'Monday' },
    { id: 2, name: 'Tue', fullName: 'Tuesday' },
    { id: 3, name: 'Wed', fullName: 'Wednesday' },
    { id: 4, name: 'Thu', fullName: 'Thursday' },
    { id: 5, name: 'Fri', fullName: 'Friday' },
    { id: 6, name: 'Sat', fullName: 'Saturday' }
  ];

  const hours = Array.from({ length: 24 }, (_, i) => i);

  const getHourLabel = (hour: number) => {
    if (hour === 0) return '12 AM';
    if (hour === 12) return '12 PM';
    if (hour < 12) return `${hour} AM`;
    return `${hour - 12} PM`;
  };

  const getTimeIcon = (hour: number) => {
    if (hour >= 5 && hour < 8) return <Sunrise className="w-3 h-3" />;
    if (hour >= 8 && hour < 18) return <Sun className="w-3 h-3" />;
    if (hour >= 18 && hour < 21) return <Sunset className="w-3 h-3" />;
    return <Moon className="w-3 h-3" />;
  };

  // Convert selectedSlots to a Set for O(1) lookup
  const selectedSlotsSet = useMemo(() => {
    // If selectedSlots exists, use it; otherwise derive from days_of_week and hours_of_day
    if (value.selectedSlots && value.selectedSlots.length > 0) {
      return new Set(value.selectedSlots);
    }
    // Legacy: derive from days/hours combination (all combinations)
    const set = new Set<string>();
    value.days_of_week.forEach(day => {
      value.hours_of_day.forEach(hour => {
        set.add(`${day}-${hour}`);
      });
    });
    return set;
  }, [value.selectedSlots, value.days_of_week, value.hours_of_day]);

  const isSlotSelected = (day: number, hour: number) => {
    return selectedSlotsSet.has(`${day}-${hour}`);
  };

  // Update the output format based on selected slots
  const updateFromSlots = (slots: Set<string>) => {
    const slotsArray = Array.from(slots);

    // Extract unique days and hours
    const daysSet = new Set<number>();
    const hoursSet = new Set<number>();

    slotsArray.forEach(slot => {
      const [day, hour] = slot.split('-').map(Number);
      daysSet.add(day);
      hoursSet.add(hour);
    });

    onChange({
      ...value,
      selectedSlots: slotsArray,
      days_of_week: Array.from(daysSet).sort((a, b) => a - b),
      hours_of_day: Array.from(hoursSet).sort((a, b) => a - b)
    });
  };

  const toggleSlot = (day: number, hour: number) => {
    const slotKey = `${day}-${hour}`;
    const newSlots = new Set(selectedSlotsSet);

    if (newSlots.has(slotKey)) {
      newSlots.delete(slotKey);
    } else {
      newSlots.add(slotKey);
    }

    updateFromSlots(newSlots);
  };

  const handleSlotInteraction = (day: number, hour: number, isMouseDown: boolean = false) => {
    if (isMouseDown) {
      setIsDragging(true);
      setDragMode(isSlotSelected(day, hour) ? 'deselect' : 'select');
      toggleSlot(day, hour);
    } else if (isDragging) {
      const slotKey = `${day}-${hour}`;
      const newSlots = new Set(selectedSlotsSet);

      if (dragMode === 'select') {
        newSlots.add(slotKey);
      } else {
        newSlots.delete(slotKey);
      }

      updateFromSlots(newSlots);
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const selectRow = (day: number) => {
    const newSlots = new Set(selectedSlotsSet);
    hours.forEach(hour => {
      newSlots.add(`${day}-${hour}`);
    });
    updateFromSlots(newSlots);
  };

  const deselectRow = (day: number) => {
    const newSlots = new Set(selectedSlotsSet);
    hours.forEach(hour => {
      newSlots.delete(`${day}-${hour}`);
    });
    updateFromSlots(newSlots);
  };

  const toggleRow = (day: number) => {
    const rowFullySelected = hours.every(hour => isSlotSelected(day, hour));
    if (rowFullySelected) {
      deselectRow(day);
    } else {
      selectRow(day);
    }
  };

  const selectColumn = (hour: number) => {
    const newSlots = new Set(selectedSlotsSet);
    days.forEach(day => {
      newSlots.add(`${day.id}-${hour}`);
    });
    updateFromSlots(newSlots);
  };

  const deselectColumn = (hour: number) => {
    const newSlots = new Set(selectedSlotsSet);
    days.forEach(day => {
      newSlots.delete(`${day.id}-${hour}`);
    });
    updateFromSlots(newSlots);
  };

  const toggleColumn = (hour: number) => {
    const columnFullySelected = days.every(day => isSlotSelected(day.id, hour));
    if (columnFullySelected) {
      deselectColumn(hour);
    } else {
      selectColumn(hour);
    }
  };

  const selectAll = () => {
    const newSlots = new Set<string>();
    days.forEach(day => {
      hours.forEach(hour => {
        newSlots.add(`${day.id}-${hour}`);
      });
    });
    updateFromSlots(newSlots);
  };

  const clearAll = () => {
    updateFromSlots(new Set());
  };

  const selectBusinessHours = () => {
    const newSlots = new Set<string>();
    [1, 2, 3, 4, 5].forEach(day => { // Mon-Fri
      [9, 10, 11, 12, 13, 14, 15, 16, 17].forEach(hour => { // 9 AM - 5 PM
        newSlots.add(`${day}-${hour}`);
      });
    });
    updateFromSlots(newSlots);
  };

  const selectPeakHours = () => {
    const newSlots = new Set<string>();
    days.forEach(day => {
      [18, 19, 20, 21, 22].forEach(hour => { // 6 PM - 10 PM
        newSlots.add(`${day.id}-${hour}`);
      });
    });
    updateFromSlots(newSlots);
  };

  const selectWeekends = () => {
    const newSlots = new Set<string>();
    [0, 6].forEach(day => { // Sat-Sun
      hours.forEach(hour => {
        newSlots.add(`${day}-${hour}`);
      });
    });
    updateFromSlots(newSlots);
  };

  const getSelectionStats = () => {
    const totalSlots = 24 * 7;
    const selectedSlots = selectedSlotsSet.size;
    const percentage = Math.round((selectedSlots / totalSlots) * 100);
    return { selectedSlots, totalSlots, percentage };
  };

  const stats = getSelectionStats();

  // Get summary of selected time ranges
  const getSelectedSummary = () => {
    if (selectedSlotsSet.size === 0) return null;

    const selectedDays = new Set<number>();
    const selectedHours = new Set<number>();

    selectedSlotsSet.forEach(slot => {
      const [day, hour] = slot.split('-').map(Number);
      selectedDays.add(day);
      selectedHours.add(hour);
    });

    return {
      days: Array.from(selectedDays).sort((a, b) => a - b),
      hours: Array.from(selectedHours).sort((a, b) => a - b)
    };
  };

  const summary = getSelectedSummary();

  return (
    <div className="space-y-4" onMouseUp={handleMouseUp} onMouseLeave={handleMouseUp}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Clock className="w-5 h-5 text-purple-400" />
          <h4 className="text-lg font-semibold text-white">Ad Scheduling</h4>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => onChange({ ...value, enabled: !value.enabled })}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
              value.enabled ? 'bg-purple-600' : 'bg-gray-600'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                value.enabled ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
          <span className="text-sm text-gray-400">
            {value.enabled ? 'Enabled' : 'Disabled'}
          </span>
        </div>
      </div>

      {value.enabled && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="space-y-4"
        >
          {/* Quick Presets */}
          <div className="flex flex-wrap gap-2">
            <button
              onClick={selectAll}
              className="px-3 py-1.5 bg-gray-700 hover:bg-gray-600 text-white text-sm rounded-lg transition-colors"
            >
              Select All
            </button>
            <button
              onClick={clearAll}
              className="px-3 py-1.5 bg-gray-700 hover:bg-gray-600 text-white text-sm rounded-lg transition-colors"
            >
              Clear All
            </button>
            <button
              onClick={selectBusinessHours}
              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-lg transition-colors"
            >
              Business Hours (9-5 Weekdays)
            </button>
            <button
              onClick={selectPeakHours}
              className="px-3 py-1.5 bg-orange-600 hover:bg-orange-700 text-white text-sm rounded-lg transition-colors"
            >
              Peak Hours (6-10 PM)
            </button>
            <button
              onClick={selectWeekends}
              className="px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white text-sm rounded-lg transition-colors"
            >
              Weekends Only
            </button>
          </div>

          {/* Selection Stats */}
          <div className="p-3 bg-gray-700/50 rounded-lg">
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-400">Coverage</span>
              <span className="text-white font-medium">
                {stats.selectedSlots} / {stats.totalSlots} slots ({stats.percentage}%)
              </span>
            </div>
            <div className="mt-2 h-2 bg-gray-600 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-purple-600 to-blue-500 transition-all duration-300"
                style={{ width: `${stats.percentage}%` }}
              />
            </div>
          </div>

          {/* Instructions */}
          <div className="text-sm text-gray-400">
            <p>Click to toggle slots. Drag to select/deselect multiple. Times shown in {timezone}.</p>
          </div>

          {/* Calendar Grid */}
          <div className="overflow-x-auto select-none">
            <div className="min-w-[800px]">
              {/* Hours Header */}
              <div className="flex">
                <div className="w-16 flex-shrink-0" /> {/* Spacer for day labels */}
                {hours.map(hour => (
                  <button
                    key={hour}
                    onClick={() => toggleColumn(hour)}
                    className="flex-1 min-w-[30px] text-center text-xs text-gray-400 hover:text-white py-1 hover:bg-gray-700/50 transition-colors"
                    title={`Toggle all ${getHourLabel(hour)}`}
                  >
                    {hour % 3 === 0 && (
                      <div className="flex flex-col items-center">
                        {getTimeIcon(hour)}
                        <span className="mt-0.5">{hour}</span>
                      </div>
                    )}
                  </button>
                ))}
              </div>

              {/* Days Rows */}
              {days.map(day => (
                <div key={day.id} className="flex">
                  {/* Day Label */}
                  <button
                    onClick={() => toggleRow(day.id)}
                    className="w-16 flex-shrink-0 text-left text-sm text-gray-300 hover:text-white py-2 px-2 hover:bg-gray-700/50 rounded-l transition-colors"
                    title={`Toggle all ${day.fullName}`}
                  >
                    {day.name}
                  </button>

                  {/* Hour Slots */}
                  {hours.map(hour => {
                    const isSelected = isSlotSelected(day.id, hour);
                    return (
                      <button
                        key={`${day.id}-${hour}`}
                        onMouseDown={() => handleSlotInteraction(day.id, hour, true)}
                        onMouseEnter={() => handleSlotInteraction(day.id, hour, false)}
                        className={`flex-1 min-w-[30px] h-8 border border-gray-700 transition-all ${
                          isSelected
                            ? 'bg-purple-600 hover:bg-purple-500'
                            : 'bg-gray-800 hover:bg-gray-700'
                        }`}
                        title={`${day.fullName} ${getHourLabel(hour)} - ${isSelected ? 'Selected' : 'Not selected'}`}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>

          {/* Legend */}
          <div className="flex items-center space-x-6 text-sm">
            <div className="flex items-center space-x-2">
              <div className="w-4 h-4 bg-purple-600 rounded" />
              <span className="text-gray-300">Ads Running</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-4 h-4 bg-gray-800 border border-gray-700 rounded" />
              <span className="text-gray-300">Ads Paused</span>
            </div>
          </div>

          {/* Selected Summary */}
          {summary && (
            <div className="p-4 bg-purple-900/20 border border-purple-500/30 rounded-lg">
              <h5 className="text-sm font-medium text-purple-400 mb-2">Active Schedule</h5>
              <div className="space-y-1 text-sm text-gray-300">
                <p>
                  <span className="text-gray-400">Days:</span>{' '}
                  {summary.days.map(d => days.find(day => day.id === d)?.name).join(', ')}
                </p>
                <p>
                  <span className="text-gray-400">Hours:</span>{' '}
                  {summary.hours.length === 24
                    ? 'All day (24 hours)'
                    : summary.hours.length > 10
                      ? `${summary.hours.length} hours selected`
                      : summary.hours.map(h => getHourLabel(h)).join(', ')}
                </p>
                <p>
                  <span className="text-gray-400">Total active slots:</span>{' '}
                  {selectedSlotsSet.size} out of 168
                </p>
              </div>
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
};

export default DaypartingCalendar;
