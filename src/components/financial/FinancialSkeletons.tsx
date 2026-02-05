import React from 'react';
import { motion } from 'framer-motion';

// Base skeleton animation
const shimmer = {
  animate: {
    backgroundPosition: ['200% 0', '-200% 0'],
  },
  transition: {
    duration: 1.5,
    repeat: Infinity,
    ease: 'linear',
  },
};

// Card Skeleton
export const CardSkeleton: React.FC<{ count?: number }> = ({ count = 1 }) => (
  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
    {Array.from({ length: count }).map((_, i) => (
      <motion.div
        key={i}
        className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-6 overflow-hidden"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: i * 0.1 }}
      >
        <div className="flex items-start justify-between mb-4">
          <div
            className="w-12 h-12 rounded-xl bg-gradient-to-r from-gray-700 via-gray-600 to-gray-700 animate-shimmer"
            style={{ backgroundSize: '200% 100%' }}
          />
          <div
            className="w-16 h-6 rounded bg-gradient-to-r from-gray-700 via-gray-600 to-gray-700 animate-shimmer"
            style={{ backgroundSize: '200% 100%' }}
          />
        </div>
        <div
          className="h-4 w-24 mb-2 rounded bg-gradient-to-r from-gray-700 via-gray-600 to-gray-700 animate-shimmer"
          style={{ backgroundSize: '200% 100%' }}
        />
        <div
          className="h-8 w-32 mb-2 rounded bg-gradient-to-r from-gray-700 via-gray-600 to-gray-700 animate-shimmer"
          style={{ backgroundSize: '200% 100%' }}
        />
        <div
          className="h-3 w-20 rounded bg-gradient-to-r from-gray-700 via-gray-600 to-gray-700 animate-shimmer"
          style={{ backgroundSize: '200% 100%' }}
        />
      </motion.div>
    ))}
  </div>
);

// Table Skeleton
export const TableSkeleton: React.FC<{ rows?: number; columns?: number }> = ({
  rows = 5,
  columns = 6,
}) => (
  <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl overflow-hidden">
    {/* Header */}
    <div className="bg-gray-800/50 px-6 py-4 flex gap-4">
      {Array.from({ length: columns }).map((_, i) => (
        <div
          key={i}
          className="h-4 rounded bg-gradient-to-r from-gray-700 via-gray-600 to-gray-700 animate-shimmer"
          style={{ width: `${Math.random() * 50 + 50}px`, backgroundSize: '200% 100%' }}
        />
      ))}
    </div>
    {/* Rows */}
    <div className="divide-y divide-gray-700">
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <motion.div
          key={rowIndex}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: rowIndex * 0.05 }}
          className="px-6 py-4 flex items-center gap-4"
        >
          {Array.from({ length: columns }).map((_, colIndex) => (
            <div
              key={colIndex}
              className="h-4 rounded bg-gradient-to-r from-gray-700 via-gray-600 to-gray-700 animate-shimmer"
              style={{
                width: colIndex === 0 ? '150px' : `${Math.random() * 80 + 40}px`,
                backgroundSize: '200% 100%',
              }}
            />
          ))}
        </motion.div>
      ))}
    </div>
  </div>
);

// Chart Skeleton
export const ChartSkeleton: React.FC<{ height?: number }> = ({ height = 256 }) => (
  <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-6">
    <div className="flex items-center justify-between mb-6">
      <div>
        <div
          className="h-6 w-40 mb-2 rounded bg-gradient-to-r from-gray-700 via-gray-600 to-gray-700 animate-shimmer"
          style={{ backgroundSize: '200% 100%' }}
        />
        <div
          className="h-4 w-56 rounded bg-gradient-to-r from-gray-700 via-gray-600 to-gray-700 animate-shimmer"
          style={{ backgroundSize: '200% 100%' }}
        />
      </div>
      <div className="flex gap-3">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-4 w-16 rounded bg-gradient-to-r from-gray-700 via-gray-600 to-gray-700 animate-shimmer"
            style={{ backgroundSize: '200% 100%' }}
          />
        ))}
      </div>
    </div>
    <div className="flex items-end gap-2" style={{ height }}>
      {Array.from({ length: 12 }).map((_, i) => (
        <motion.div
          key={i}
          initial={{ height: 0 }}
          animate={{ height: `${Math.random() * 80 + 20}%` }}
          transition={{ delay: i * 0.05, duration: 0.5 }}
          className="flex-1 rounded-t bg-gradient-to-r from-gray-700 via-gray-600 to-gray-700 animate-shimmer"
          style={{ backgroundSize: '200% 100%' }}
        />
      ))}
    </div>
    <div className="flex justify-between mt-4">
      {['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map(
        (month) => (
          <span key={month} className="text-xs text-gray-600">
            {month}
          </span>
        )
      )}
    </div>
  </div>
);

// List Skeleton
export const ListSkeleton: React.FC<{ items?: number }> = ({ items = 5 }) => (
  <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl overflow-hidden">
    <div className="divide-y divide-gray-700/50">
      {Array.from({ length: items }).map((_, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: i * 0.05 }}
          className="p-4 flex items-center gap-4"
        >
          <div
            className="w-12 h-12 rounded-lg bg-gradient-to-r from-gray-700 via-gray-600 to-gray-700 animate-shimmer"
            style={{ backgroundSize: '200% 100%' }}
          />
          <div className="flex-1">
            <div
              className="h-4 w-32 mb-2 rounded bg-gradient-to-r from-gray-700 via-gray-600 to-gray-700 animate-shimmer"
              style={{ backgroundSize: '200% 100%' }}
            />
            <div
              className="h-3 w-48 rounded bg-gradient-to-r from-gray-700 via-gray-600 to-gray-700 animate-shimmer"
              style={{ backgroundSize: '200% 100%' }}
            />
          </div>
          <div className="text-right">
            <div
              className="h-4 w-20 mb-1 rounded bg-gradient-to-r from-gray-700 via-gray-600 to-gray-700 animate-shimmer"
              style={{ backgroundSize: '200% 100%' }}
            />
            <div
              className="h-5 w-16 rounded-full bg-gradient-to-r from-gray-700 via-gray-600 to-gray-700 animate-shimmer"
              style={{ backgroundSize: '200% 100%' }}
            />
          </div>
        </motion.div>
      ))}
    </div>
  </div>
);

// Form Skeleton
export const FormSkeleton: React.FC<{ fields?: number }> = ({ fields = 4 }) => (
  <div className="space-y-4">
    {Array.from({ length: fields }).map((_, i) => (
      <motion.div
        key={i}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: i * 0.1 }}
      >
        <div
          className="h-4 w-24 mb-2 rounded bg-gradient-to-r from-gray-700 via-gray-600 to-gray-700 animate-shimmer"
          style={{ backgroundSize: '200% 100%' }}
        />
        <div
          className="h-10 w-full rounded-lg bg-gradient-to-r from-gray-700 via-gray-600 to-gray-700 animate-shimmer"
          style={{ backgroundSize: '200% 100%' }}
        />
      </motion.div>
    ))}
    <div className="flex gap-3 pt-4">
      <div
        className="h-10 w-24 rounded-lg bg-gradient-to-r from-gray-700 via-gray-600 to-gray-700 animate-shimmer"
        style={{ backgroundSize: '200% 100%' }}
      />
      <div
        className="h-10 w-32 rounded-lg bg-gradient-to-r from-gray-700 via-gray-600 to-gray-700 animate-shimmer"
        style={{ backgroundSize: '200% 100%' }}
      />
    </div>
  </div>
);

// Summary Stats Skeleton
export const SummaryStatsSkeleton: React.FC = () => (
  <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-6">
    <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
      {Array.from({ length: 4 }).map((_, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: i * 0.1 }}
          className="text-center"
        >
          <div
            className="h-3 w-20 mx-auto mb-2 rounded bg-gradient-to-r from-gray-700 via-gray-600 to-gray-700 animate-shimmer"
            style={{ backgroundSize: '200% 100%' }}
          />
          <div
            className="h-8 w-24 mx-auto rounded bg-gradient-to-r from-gray-700 via-gray-600 to-gray-700 animate-shimmer"
            style={{ backgroundSize: '200% 100%' }}
          />
        </motion.div>
      ))}
    </div>
  </div>
);

// Dashboard Skeleton (combines multiple skeletons)
export const DashboardSkeleton: React.FC = () => (
  <div className="space-y-6">
    <CardSkeleton count={4} />
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <ChartSkeleton />
      <ListSkeleton items={5} />
    </div>
    <TableSkeleton rows={5} columns={5} />
  </div>
);

// Export all skeletons
export default {
  CardSkeleton,
  TableSkeleton,
  ChartSkeleton,
  ListSkeleton,
  FormSkeleton,
  SummaryStatsSkeleton,
  DashboardSkeleton,
};
