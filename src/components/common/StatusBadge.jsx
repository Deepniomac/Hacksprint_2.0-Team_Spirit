import React from 'react';
import { 
  CheckCircle2, 
  AlertTriangle, 
  AlertOctagon, 
  Clock, 
  XCircle, 
  Activity, 
  Check,
  ShieldCheck
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

export const StatusBadge = ({
  status, // 'GREEN', 'YELLOW', 'RED', 'Confirmed', 'Requested', 'Completed', 'Cancelled', 'normal', 'elevated', 'low'
  label,
  size = 'md',
  className = ''
}) => {
  const { t } = useLanguage();
  const normalized = (status || '').toUpperCase();

  const configs = {
    // Care priorities
    GREEN: {
      bg: 'bg-emerald-50 text-emerald-800 border-emerald-300 ring-emerald-600/20',
      icon: CheckCircle2,
      translationKey: 'status.green',
      defaultLabel: 'Routine / Self-Care',
      dotColor: 'bg-emerald-500'
    },
    YELLOW: {
      bg: 'bg-amber-50 text-amber-800 border-amber-300 ring-amber-600/20',
      icon: AlertTriangle,
      translationKey: 'status.yellow',
      defaultLabel: 'Consultation Recommended',
      dotColor: 'bg-amber-500'
    },
    RED: {
      bg: 'bg-red-50 text-red-800 border-red-300 ring-red-600/20 animate-pulse',
      icon: AlertOctagon,
      translationKey: 'status.red',
      defaultLabel: 'Urgent Medical Attention Needed',
      dotColor: 'bg-red-500'
    },

    // Appointment statuses
    CONFIRMED: {
      bg: 'bg-blue-50 text-blue-800 border-blue-300 ring-blue-600/20',
      icon: ShieldCheck,
      translationKey: 'status.confirmed',
      defaultLabel: 'Confirmed',
      dotColor: 'bg-blue-500'
    },
    REQUESTED: {
      bg: 'bg-purple-50 text-purple-800 border-purple-300 ring-purple-600/20',
      icon: Clock,
      translationKey: 'status.requested',
      defaultLabel: 'Requested',
      dotColor: 'bg-purple-500'
    },
    COMPLETED: {
      bg: 'bg-slate-100 text-slate-800 border-slate-300 ring-slate-600/20',
      icon: Check,
      translationKey: 'status.completed',
      defaultLabel: 'Completed',
      dotColor: 'bg-slate-500'
    },
    CANCELLED: {
      bg: 'bg-rose-50 text-rose-700 border-rose-300 ring-rose-600/20',
      icon: XCircle,
      translationKey: 'status.cancelled',
      defaultLabel: 'Cancelled',
      dotColor: 'bg-rose-500'
    },

    // Lab biomarkers
    NORMAL: {
      bg: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      icon: CheckCircle2,
      translationKey: 'status.normal',
      defaultLabel: 'Normal',
      dotColor: 'bg-emerald-500'
    },
    ELEVATED: {
      bg: 'bg-amber-50 text-amber-800 border-amber-200',
      icon: AlertTriangle,
      translationKey: 'status.elevated',
      defaultLabel: 'Elevated (High)',
      dotColor: 'bg-amber-500'
    },
    LOW: {
      bg: 'bg-sky-50 text-sky-800 border-sky-200',
      icon: Activity,
      translationKey: 'status.low',
      defaultLabel: 'Low',
      dotColor: 'bg-sky-500'
    }
  };

  const config = configs[normalized] || configs.NORMAL;
  const Icon = config.icon;
  const text = label || t(config.translationKey, config.defaultLabel);

  const sizeClasses = {
    sm: 'text-xs px-2.5 py-0.5 gap-1.5 font-medium border rounded-full',
    md: 'text-sm px-3.5 py-1 gap-2 font-semibold border rounded-full',
    lg: 'text-base px-4 py-1.5 gap-2.5 font-bold border-2 rounded-xl'
  };

  return (
    <span
      className={`inline-flex items-center select-none shadow-sm ${config.bg} ${sizeClasses[size]} ${className}`}
      role="status"
    >
      <Icon className={size === 'lg' ? 'w-5 h-5 flex-shrink-0' : 'w-4 h-4 flex-shrink-0'} />
      <span>{text}</span>
    </span>
  );
};

export default StatusBadge;
