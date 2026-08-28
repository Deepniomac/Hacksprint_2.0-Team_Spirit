import React from 'react';

export const Card = ({
  children,
  className = '',
  onClick,
  hoverable = false,
  variant = 'default', // 'default', 'outlined', 'flat', 'urgent', 'success'
  ...props
}) => {
  const baseStyles = 'rounded-2xl transition-all duration-200';

  const variantStyles = {
    default: 'bg-white border border-slate-200/80 shadow-card',
    outlined: 'bg-white border-2 border-slate-200',
    flat: 'bg-slate-100/80 border border-slate-200/60',
    urgent: 'bg-red-50/70 border-2 border-red-200 shadow-sm',
    success: 'bg-emerald-50/70 border border-emerald-200 shadow-sm',
    brand: 'bg-brand-50/60 border border-brand-200/80'
  };

  const hoverStyles = (hoverable || onClick)
    ? 'hover:shadow-card-hover hover:-translate-y-0.5 cursor-pointer active:translate-y-0'
    : '';

  return (
    <div
      className={`${baseStyles} ${variantStyles[variant]} ${hoverStyles} ${className}`}
      onClick={onClick}
      {...props}
    >
      {children}
    </div>
  );
};

export const CardHeader = ({ children, className = '', title, subtitle, action }) => (
  <div className={`p-5 pb-3 border-b border-slate-100 flex items-start justify-between gap-4 ${className}`}>
    {(title || subtitle) ? (
      <div>
        {title && <h3 className="text-lg font-bold text-slate-900 leading-snug">{title}</h3>}
        {subtitle && <p className="text-sm text-slate-500 mt-0.5">{subtitle}</p>}
      </div>
    ) : children}
    {action && <div className="flex-shrink-0">{action}</div>}
  </div>
);

export const CardBody = ({ children, className = '' }) => (
  <div className={`p-5 ${className}`}>{children}</div>
);

export const CardFooter = ({ children, className = '' }) => (
  <div className={`p-4 bg-slate-50/70 border-t border-slate-100 rounded-b-2xl flex items-center justify-between gap-3 ${className}`}>
    {children}
  </div>
);

export default Card;

