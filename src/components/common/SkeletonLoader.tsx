import React from 'react';

interface SkeletonLoaderProps {
  variant?: 'text' | 'title' | 'card' | 'circle' | 'rectangle';
  width?: string;
  height?: string;
  className?: string;
  count?: number;
}

const SkeletonLoader: React.FC<SkeletonLoaderProps> = ({
  variant = 'text',
  width,
  height,
  className = '',
  count = 1,
}) => {
  const getVariantClasses = () => {
    switch (variant) {
      case 'title':
        return 'skeleton skeleton-title';
      case 'card':
        return 'skeleton skeleton-card';
      case 'circle':
        return 'skeleton rounded-full';
      case 'rectangle':
        return 'skeleton';
      case 'text':
      default:
        return 'skeleton skeleton-text';
    }
  };

  const baseClasses = getVariantClasses();
  const style: React.CSSProperties = {};

  if (width) style.width = width;
  if (height) style.height = height;

  return (
    <>
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className={`${baseClasses} ${className}`}
          style={style}
        />
      ))}
    </>
  );
};

// Preset skeleton components
export const SkeletonCard: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`glass-effect rounded-2xl p-6 ${className}`}>
    <SkeletonLoader variant="title" width="60%" className="mb-4" />
    <SkeletonLoader variant="text" count={3} className="mb-2" />
    <div className="flex space-x-4 mt-6">
      <SkeletonLoader variant="circle" width="40px" height="40px" />
      <SkeletonLoader variant="circle" width="40px" height="40px" />
      <SkeletonLoader variant="circle" width="40px" height="40px" />
    </div>
  </div>
);

export const SkeletonStats: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`glass-effect rounded-xl p-4 ${className}`}>
    <div className="flex items-center justify-between">
      <div className="flex-1">
        <SkeletonLoader variant="text" width="40%" className="mb-2" />
        <SkeletonLoader variant="title" width="60%" />
      </div>
      <SkeletonLoader variant="circle" width="48px" height="48px" />
    </div>
  </div>
);

export const SkeletonTable: React.FC<{ rows?: number; className?: string }> = ({
  rows = 5,
  className = '',
}) => (
  <div className={`glass-effect rounded-2xl p-6 ${className}`}>
    <SkeletonLoader variant="title" width="30%" className="mb-6" />
    <div className="space-y-4">
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="flex items-center space-x-4">
          <SkeletonLoader variant="circle" width="32px" height="32px" />
          <div className="flex-1">
            <SkeletonLoader variant="text" width="80%" />
          </div>
          <SkeletonLoader variant="rectangle" width="60px" height="24px" />
        </div>
      ))}
    </div>
  </div>
);

export const SkeletonChart: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`glass-effect rounded-2xl p-6 ${className}`}>
    <SkeletonLoader variant="title" width="40%" className="mb-6" />
    <div className="flex items-end justify-between space-x-2 h-48">
      {Array.from({ length: 7 }).map((_, index) => (
        <SkeletonLoader
          key={index}
          variant="rectangle"
          width="100%"
          height={`${Math.random() * 60 + 40}%`}
        />
      ))}
    </div>
    <div className="flex justify-between mt-4">
      <SkeletonLoader variant="text" width="10%" />
      <SkeletonLoader variant="text" width="10%" />
      <SkeletonLoader variant="text" width="10%" />
      <SkeletonLoader variant="text" width="10%" />
      <SkeletonLoader variant="text" width="10%" />
      <SkeletonLoader variant="text" width="10%" />
      <SkeletonLoader variant="text" width="10%" />
    </div>
  </div>
);

export default SkeletonLoader;
