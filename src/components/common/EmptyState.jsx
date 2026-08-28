import React from 'react';
import { FileQuestion, FolderOpen, CalendarX2, BellOff, MapPinOff } from 'lucide-react';
import Button from './Button';

export const EmptyState = ({
  icon: CustomIcon,
  iconType = 'default',
  title = 'No items found',
  description = 'There is currently no information to display.',
  actionLabel,
  onAction,
  actionIcon,
  className = ''
}) => {
  const getIcon = () => {
    if (CustomIcon) return <CustomIcon className="w-8 h-8 text-slate-400" />;
    switch (iconType) {
      case 'calendar':
        return <CalendarX2 className="w-8 h-8 text-slate-400" />;
      case 'reminders':
        return <BellOff className="w-8 h-8 text-slate-400" />;
      case 'location':
        return <MapPinOff className="w-8 h-8 text-slate-400" />;
      case 'records':
        return <FolderOpen className="w-8 h-8 text-slate-400" />;
      default:
        return <FileQuestion className="w-8 h-8 text-slate-400" />;
    }
  };

  return (
    <div className={`py-12 px-6 rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/50 flex flex-col items-center justify-center text-center ${className}`}>
      <div className="w-16 h-16 rounded-2xl bg-white border border-slate-200 shadow-sm flex items-center justify-center mb-4">
        {getIcon()}
      </div>
      <h3 className="text-lg font-bold text-slate-800 mb-1">{title}</h3>
      <p className="text-sm text-slate-500 max-w-md mb-6 leading-relaxed">
        {description}
      </p>
      {actionLabel && onAction && (
        <Button
          variant="primary"
          size="md"
          onClick={onAction}
          icon={actionIcon}
        >
          {actionLabel}
        </Button>
      )}
    </div>
  );
};

export default EmptyState;

