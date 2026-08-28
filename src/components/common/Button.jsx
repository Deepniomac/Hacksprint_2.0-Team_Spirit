import React from 'react';
import { Loader2 } from 'lucide-react';

export const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  loadingText,
  icon: Icon,
  iconPosition = 'left',
  className = '',
  disabled = false,
  ...props
}) => {
  const baseStyles = 'inline-flex items-center justify-center font-medium rounded-xl transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 active:scale-[0.98] disabled:opacity-60 disabled:pointer-events-none touch-target select-none';

  const variantStyles = {
    primary: 'bg-brand-600 hover:bg-brand-700 text-white shadow-sm hover:shadow focus:ring-brand-500',
    secondary: 'bg-brand-50 hover:bg-brand-100 text-brand-800 border border-brand-200 focus:ring-brand-400',
    danger: 'bg-red-600 hover:bg-red-700 text-white shadow-sm hover:shadow-emergency focus:ring-red-500',
    outline: 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 focus:ring-brand-500 shadow-sm',
    ghost: 'bg-transparent hover:bg-slate-100 text-slate-700 focus:ring-slate-300'
  };

  const sizeStyles = {
    sm: 'text-sm px-3.5 py-1.5 min-h-[38px] gap-1.5',
    md: 'text-base px-5 py-2.5 min-h-[46px] gap-2',
    lg: 'text-lg px-6 py-3.5 min-h-[52px] gap-2.5 font-semibold'
  };

  return (
    <button
      className={`${baseStyles} ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? (
        <>
          <Loader2 className="w-5 h-5 animate-spin" />
          <span>{loadingText || children}</span>
        </>
      ) : (
        <>
          {Icon && iconPosition === 'left' && <Icon className="w-5 h-5 flex-shrink-0" />}
          <span>{children}</span>
          {Icon && iconPosition === 'right' && <Icon className="w-5 h-5 flex-shrink-0" />}
        </>
      )}
    </button>
  );
};

export default Button;

