import React, { useState, useCallback } from 'react';

interface RippleButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  rippleColor?: string;
}

interface Ripple {
  x: number;
  y: number;
  size: number;
  id: number;
}

const RippleButton: React.FC<RippleButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  rippleColor = 'rgba(255, 255, 255, 0.4)',
  className = '',
  onClick,
  ...props
}) => {
  const [ripples, setRipples] = useState<Ripple[]>([]);

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      const button = e.currentTarget;
      const rect = button.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height);
      const x = e.clientX - rect.left - size / 2;
      const y = e.clientY - rect.top - size / 2;
      const newRipple: Ripple = {
        x,
        y,
        size,
        id: Date.now(),
      };

      setRipples((prev) => [...prev, newRipple]);

      // Remove ripple after animation
      setTimeout(() => {
        setRipples((prev) => prev.filter((ripple) => ripple.id !== newRipple.id));
      }, 600);

      // Call original onClick
      if (onClick) {
        onClick(e);
      }
    },
    [onClick]
  );

  const getVariantClasses = () => {
    const baseClasses = 'relative overflow-hidden transition-all duration-200';

    switch (variant) {
      case 'primary':
        return `${baseClasses} bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white shadow-lg hover:shadow-xl hover:shadow-purple-500/50`;
      case 'secondary':
        return `${baseClasses} bg-gray-700 hover:bg-gray-600 text-white shadow-md hover:shadow-lg`;
      case 'ghost':
        return `${baseClasses} bg-transparent hover:bg-white/10 text-white border border-white/20 hover:border-white/30`;
      case 'danger':
        return `${baseClasses} bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white shadow-lg hover:shadow-xl hover:shadow-red-500/50`;
      default:
        return baseClasses;
    }
  };

  const getSizeClasses = () => {
    switch (size) {
      case 'sm':
        return 'px-3 py-1.5 text-sm rounded-lg';
      case 'lg':
        return 'px-6 py-3 text-lg rounded-xl';
      case 'md':
      default:
        return 'px-4 py-2 text-base rounded-lg';
    }
  };

  return (
    <button
      className={`ripple-container ${getVariantClasses()} ${getSizeClasses()} ${className} font-medium transform hover:scale-105 active:scale-95`}
      onClick={handleClick}
      {...props}
    >
      {ripples.map((ripple) => (
        <span
          key={ripple.id}
          className="ripple-effect"
          style={{
            left: ripple.x,
            top: ripple.y,
            width: ripple.size,
            height: ripple.size,
            background: rippleColor,
          }}
        />
      ))}
      <span className="relative z-10">{children}</span>
    </button>
  );
};

export default RippleButton;
