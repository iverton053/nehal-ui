/**
 * Client Profitability Table
 *
 * Sortable, filterable table showing all clients ranked by profitability.
 * Each row shows revenue, costs, profit, margin, and trend data.
 *
 * Created: January 2026
 */

import React, { useState, useMemo } from 'react';
import {
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  TrendingUp,
  TrendingDown,
  Minus,
  Search,
  Filter,
  ChevronRight,
  ExternalLink,
} from 'lucide-react';
import useProfitabilityStore from '../../stores/profitabilityStore';
import {
  formatCurrency,
  formatPercentage,
  getStatusColor,
  getStatusBgColor,
  getStatusLabel,
  ClientProfitability,
  ProfitabilityStatus,
} from '../../types/profitability';

interface Props {
  onClientClick?: (clientId: string) => void;
}

const ClientProfitabilityTable: React.FC<Props> = ({ onClientClick }) => {
  const {
    clientsData,
    loading,
    filters,
    setClientFilters,
  } = useProfitabilityStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  // Filter and search clients
  const filteredClients = useMemo(() => {
    if (!clientsData?.clients) return [];

    let clients = [...clientsData.clients];

    // Apply search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      clients = clients.filter(
        (c) =>
          c.clientName.toLowerCase().includes(query) ||
          c.companyName.toLowerCase().includes(query)
      );
    }

    return clients;
  }, [clientsData?.clients, searchQuery]);

  // Handle sort
  const handleSort = (field: 'profit' | 'margin' | 'revenue' | 'cost' | 'name') => {
    const currentSort = filters.clientFilters.sortBy;
    const currentOrder = filters.clientFilters.sortOrder;

    if (currentSort === field) {
      setClientFilters({
        sortOrder: currentOrder === 'desc' ? 'asc' : 'desc',
      });
    } else {
      setClientFilters({
        sortBy: field,
        sortOrder: 'desc',
      });
    }
  };

  // Render sort indicator
  const renderSortIndicator = (field: string) => {
    if (filters.clientFilters.sortBy !== field) {
      return <ArrowUpDown size={14} className="text-gray-500" />;
    }
    return filters.clientFilters.sortOrder === 'desc' ? (
      <ArrowDown size={14} className="text-primary-400" />
    ) : (
      <ArrowUp size={14} className="text-primary-400" />
    );
  };

  // Render trend indicator
  const renderTrend = (client: ClientProfitability) => {
    const { direction, marginChange } = client.trend;

    if (direction === 'improving') {
      return (
        <span className="flex items-center text-green-400 text-sm">
          <TrendingUp size={14} className="mr-1" />
          +{formatPercentage(Math.abs(marginChange))}
        </span>
      );
    }
    if (direction === 'declining') {
      return (
        <span className="flex items-center text-red-400 text-sm">
          <TrendingDown size={14} className="mr-1" />
          {formatPercentage(marginChange)}
        </span>
      );
    }
    return (
      <span className="flex items-center text-gray-400 text-sm">
        <Minus size={14} className="mr-1" />
        Stable
      </span>
    );
  };

  // Render status badge
  const renderStatusBadge = (status: ProfitabilityStatus) => {
    return (
      <span
        className={`px-2 py-0.5 rounded-full text-xs font-medium ${getStatusBgColor(status)} ${getStatusColor(status)}`}
      >
        {getStatusLabel(status)}
      </span>
    );
  };

  if (loading.clients) {
    return (
      <div className="bg-dark-card rounded-xl border border-dark-border overflow-hidden">
        <div className="p-6 animate-pulse">
          <div className="h-8 bg-dark-hover rounded w-1/4 mb-4" />
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-16 bg-dark-hover rounded" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-dark-card rounded-xl border border-dark-border overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-dark-border">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-semibold text-white">Client Profitability Rankings</h3>
            <p className="text-sm text-gray-500">
              {filteredClients.length} clients | Period: {clientsData?.period.start ? new Date(clientsData.period.start).toLocaleDateString() : '-'} - {clientsData?.period.end ? new Date(clientsData.period.end).toLocaleDateString() : '-'}
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* Search */}
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
              <input
                type="text"
                placeholder="Search clients..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 pr-4 py-2 bg-dark-hover border border-dark-border rounded-lg text-white text-sm placeholder-gray-500 focus:ring-2 focus:ring-primary-500 focus:border-transparent w-48"
              />
            </div>

            {/* Filter Toggle */}
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`p-2 rounded-lg border transition-colors ${
                showFilters
                  ? 'bg-primary-600 border-primary-600 text-white'
                  : 'bg-dark-hover border-dark-border text-gray-400 hover:text-white'
              }`}
            >
              <Filter size={18} />
            </button>
          </div>
        </div>

        {/* Filters (Collapsible) */}
        {showFilters && (
          <div className="flex items-center gap-4 pt-4 border-t border-dark-border">
            <div>
              <label className="text-xs text-gray-500 block mb-1">Status</label>
              <select
                value={filters.clientFilters.status}
                onChange={(e) => setClientFilters({ status: e.target.value as any })}
                className="bg-dark-hover border border-dark-border rounded-lg px-3 py-1.5 text-white text-sm"
              >
                <option value="all">All Statuses</option>
                <option value="active">Active</option>
                <option value="paused">Paused</option>
                <option value="churned">Churned</option>
              </select>
            </div>

            <div>
              <label className="text-xs text-gray-500 block mb-1">Profitability</label>
              <select
                value={filters.clientFilters.profitability}
                onChange={(e) => setClientFilters({ profitability: e.target.value as any })}
                className="bg-dark-hover border border-dark-border rounded-lg px-3 py-1.5 text-white text-sm"
              >
                <option value="all">All</option>
                <option value="healthy">Healthy</option>
                <option value="warning">Warning</option>
                <option value="critical">Critical</option>
                <option value="loss">At Loss</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Summary Row */}
      {clientsData?.summary && (
        <div className="grid grid-cols-5 gap-4 p-4 bg-dark-hover/30 border-b border-dark-border text-sm">
          <div>
            <span className="text-gray-500">Total Clients</span>
            <p className="text-white font-medium">{clientsData.summary.totalClients}</p>
          </div>
          <div>
            <span className="text-gray-500">Total Revenue</span>
            <p className="text-white font-medium">{formatCurrency(clientsData.summary.totalRevenue)}</p>
          </div>
          <div>
            <span className="text-gray-500">Total Costs</span>
            <p className="text-white font-medium">{formatCurrency(clientsData.summary.totalCosts)}</p>
          </div>
          <div>
            <span className="text-gray-500">Total Profit</span>
            <p className={`font-medium ${clientsData.summary.totalProfit >= 0 ? 'text-green-400' : 'text-red-400'}`}>
              {formatCurrency(clientsData.summary.totalProfit)}
            </p>
          </div>
          <div>
            <span className="text-gray-500">Avg. Margin</span>
            <p className="text-white font-medium">{formatPercentage(clientsData.summary.averageMargin)}</p>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-dark-border">
              <th className="text-left p-4">
                <button
                  onClick={() => handleSort('name')}
                  className="flex items-center gap-2 text-gray-400 text-sm font-medium hover:text-white"
                >
                  Client
                  {renderSortIndicator('name')}
                </button>
              </th>
              <th className="text-right p-4">
                <button
                  onClick={() => handleSort('revenue')}
                  className="flex items-center gap-2 text-gray-400 text-sm font-medium hover:text-white ml-auto"
                >
                  Revenue
                  {renderSortIndicator('revenue')}
                </button>
              </th>
              <th className="text-right p-4">
                <button
                  onClick={() => handleSort('cost')}
                  className="flex items-center gap-2 text-gray-400 text-sm font-medium hover:text-white ml-auto"
                >
                  Costs
                  {renderSortIndicator('cost')}
                </button>
              </th>
              <th className="text-right p-4">
                <button
                  onClick={() => handleSort('profit')}
                  className="flex items-center gap-2 text-gray-400 text-sm font-medium hover:text-white ml-auto"
                >
                  Profit
                  {renderSortIndicator('profit')}
                </button>
              </th>
              <th className="text-right p-4">
                <button
                  onClick={() => handleSort('margin')}
                  className="flex items-center gap-2 text-gray-400 text-sm font-medium hover:text-white ml-auto"
                >
                  Margin
                  {renderSortIndicator('margin')}
                </button>
              </th>
              <th className="text-center p-4">
                <span className="text-gray-400 text-sm font-medium">Status</span>
              </th>
              <th className="text-center p-4">
                <span className="text-gray-400 text-sm font-medium">Trend</span>
              </th>
              <th className="p-4 w-10" />
            </tr>
          </thead>
          <tbody>
            {filteredClients.length === 0 ? (
              <tr>
                <td colSpan={8} className="p-8 text-center text-gray-500">
                  No clients found
                </td>
              </tr>
            ) : (
              filteredClients.map((client) => (
                <tr
                  key={client.clientId}
                  className="border-b border-dark-border hover:bg-dark-hover/50 transition-colors cursor-pointer"
                  onClick={() => onClientClick?.(client.clientId)}
                >
                  <td className="p-4">
                    <div>
                      <p className="text-white font-medium">
                        {client.companyName || client.clientName}
                      </p>
                      {client.companyName && client.clientName !== client.companyName && (
                        <p className="text-xs text-gray-500">{client.clientName}</p>
                      )}
                    </div>
                  </td>
                  <td className="p-4 text-right">
                    <p className="text-white">{formatCurrency(client.revenue.total)}</p>
                    <p className="text-xs text-gray-500">
                      Retainer: {formatCurrency(client.revenue.monthlyRetainer)}
                    </p>
                  </td>
                  <td className="p-4 text-right">
                    <p className="text-white">{formatCurrency(client.costs.total)}</p>
                    <p className="text-xs text-gray-500">
                      AI: {formatCurrency(client.costs.ai)}
                    </p>
                  </td>
                  <td className="p-4 text-right">
                    <p className={`font-medium ${client.profit >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                      {formatCurrency(client.profit)}
                    </p>
                  </td>
                  <td className="p-4 text-right">
                    <p className={`font-medium ${getStatusColor(client.profitabilityStatus)}`}>
                      {formatPercentage(client.margin)}
                    </p>
                  </td>
                  <td className="p-4 text-center">
                    {renderStatusBadge(client.profitabilityStatus)}
                  </td>
                  <td className="p-4 text-center">
                    {renderTrend(client)}
                  </td>
                  <td className="p-4">
                    <ChevronRight size={16} className="text-gray-500" />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ClientProfitabilityTable;
