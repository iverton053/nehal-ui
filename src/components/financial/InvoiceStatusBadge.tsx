import React from 'react';
import { CheckCircle, Clock, Send, XCircle, AlertCircle } from 'lucide-react';

interface InvoiceStatusBadgeProps {
  status: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled' | 'partially_paid';
  size?: 'sm' | 'md' | 'lg';
}

const InvoiceStatusBadge: React.FC<InvoiceStatusBadgeProps> = ({ status, size = 'md' }) => {
  const sizeClasses = {
    sm: 'text-xs px-2 py-0.5',
    md: 'text-sm px-3 py-1',
    lg: 'text-base px-4 py-1.5'
  };

  const iconSize = {
    sm: 12,
    md: 14,
    lg: 16
  };

  const getStatusConfig = () => {
    switch (status) {
      case 'draft':
        return {
          label: 'Draft',
          icon: Clock,
          bgColor: 'bg-gray-500/20',
          textColor: 'text-gray-300',
          borderColor: 'border-gray-500/30'
        };
      case 'sent':
        return {
          label: 'Sent',
          icon: Send,
          bgColor: 'bg-blue-500/20',
          textColor: 'text-blue-400',
          borderColor: 'border-blue-500/30'
        };
      case 'paid':
        return {
          label: 'Paid',
          icon: CheckCircle,
          bgColor: 'bg-green-500/20',
          textColor: 'text-green-400',
          borderColor: 'border-green-500/30'
        };
      case 'overdue':
        return {
          label: 'Overdue',
          icon: AlertCircle,
          bgColor: 'bg-red-500/20',
          textColor: 'text-red-400',
          borderColor: 'border-red-500/30'
        };
      case 'cancelled':
        return {
          label: 'Cancelled',
          icon: XCircle,
          bgColor: 'bg-gray-500/20',
          textColor: 'text-gray-400',
          borderColor: 'border-gray-500/30'
        };
      case 'partially_paid':
        return {
          label: 'Partial',
          icon: CheckCircle,
          bgColor: 'bg-yellow-500/20',
          textColor: 'text-yellow-400',
          borderColor: 'border-yellow-500/30'
        };
      default:
        return {
          label: status,
          icon: Clock,
          bgColor: 'bg-gray-500/20',
          textColor: 'text-gray-300',
          borderColor: 'border-gray-500/30'
        };
    }
  };

  const config = getStatusConfig();
  const Icon = config.icon;

  return (
    <span
      className={`
        inline-flex items-center gap-1.5 rounded-full border font-medium
        ${sizeClasses[size]}
        ${config.bgColor}
        ${config.textColor}
        ${config.borderColor}
      `}
    >
      <Icon size={iconSize[size]} />
      {config.label}
    </span>
  );
};

export default InvoiceStatusBadge;
