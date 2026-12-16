import React from 'react';
import { CheckCircle2, Clock, AlertCircle, CalendarCheck2 } from 'lucide-react';

const VARIANTS = {
  paid: {
    icon: CheckCircle2,
    classes: 'bg-pago-container text-pago',
  },
  pending: {
    icon: Clock,
    classes: 'bg-pendente-container text-pendente',
  },
  overdue: {
    icon: AlertCircle,
    classes: 'bg-atrasado-container text-atrasado',
  },
  confirmed: {
    icon: CalendarCheck2,
    classes: 'bg-pago-container text-pago',
  },
  scheduled: {
    icon: Clock,
    classes: 'bg-surface-low text-on-surface-variant',
  },
};

export function StatusBadge({ variant = 'scheduled', label }) {
  const cfg = VARIANTS[variant] || VARIANTS.scheduled;
  const Icon = cfg.icon;
  return (
    <span
      role="status"
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[12px] font-medium ${cfg.classes}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
