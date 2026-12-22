import type { LucideIcon } from 'lucide-react';
import { CircleHelp } from 'lucide-react';

interface EmptyStateProps {
  title: string;
  description: string;
  icon?: LucideIcon;
  compact?: boolean;
}

export function EmptyState({ title, description, icon: Icon = CircleHelp, compact = false }: EmptyStateProps) {
  return (
    <div className={`empty-state${compact ? ' empty-state--compact' : ''}`} role="status">
      <span className="empty-state__icon" aria-hidden="true"><Icon size={18} strokeWidth={1.7} /></span>
      <div>
        <h3>{title}</h3>
        <p>{description}</p>
      </div>
    </div>
  );
}
