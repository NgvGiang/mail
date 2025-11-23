import React, { ButtonHTMLAttributes } from 'react';
import { RefreshIcon } from './Icons';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'icon';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  loadingText?: string;
  icon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  className = '',
  variant = 'primary',
  size = 'md',
  isLoading = false,
  loadingText,
  icon,
  disabled,
  ...props
}) => {
  const baseStyles = "inline-flex items-center justify-center font-semibold transition-all duration-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-950 disabled:opacity-50 disabled:cursor-not-allowed";
  
  const variants = {
    primary: "relative overflow-hidden text-white shadow-lg shadow-indigo-900/30 group",
    secondary: "bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-900/30 border border-transparent",
    ghost: "bg-transparent hover:bg-gray-800 text-gray-400 hover:text-white",
    icon: "text-gray-400 hover:text-indigo-400 transition-colors p-0 bg-transparent hover:bg-transparent shadow-none"
  };

  const sizes = {
    sm: "px-3 py-1.5 text-xs",
    md: "px-6 py-3 text-sm",
    lg: "px-8 py-4 text-base"
  };

  const variantStyles = variants[variant];
  const sizeStyles = variant === 'icon' ? '' : sizes[size];

  return (
    <button
      disabled={isLoading || disabled}
      className={`${baseStyles} ${variantStyles} ${sizeStyles} ${className}`}
      {...props}
    >
      {variant === 'primary' && (
        <div className="absolute inset-0 bg-gradient-to-r from-indigo-500 via-purple-500 to-indigo-500 animate-gradient-x opacity-80 group-hover:opacity-100 transition-opacity"></div>
      )}
      
      <div className={`relative flex items-center justify-center space-x-2 ${variant === 'primary' ? 'bg-gray-900 w-full h-full rounded-xl px-6 py-4 group-hover:bg-opacity-90 transition-all' : ''}`}>
        {isLoading ? (
          <>
            <RefreshIcon className="w-5 h-5 animate-spin" />
            {loadingText && <span>{loadingText}</span>}
          </>
        ) : (
          <>
            {icon && <span className={children ? "" : ""}>{icon}</span>}
            {children && <span>{children}</span>}
          </>
        )}
      </div>
    </button>
  );
};
