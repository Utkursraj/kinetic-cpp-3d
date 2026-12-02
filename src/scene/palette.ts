import { EdgeVisualState, NodeVisualState } from '../algorithms/types';

export const STATE_PALETTE: Record<
  NodeVisualState,
  {
    color: string;
    emissive: string;
    label: string;
    badgeText: string;
    darkBadgeText: string;
  }
> = {
  idle: {
    color: '#CBD5E1',
    emissive: '#000000',
    label: 'Unvisited',
    badgeText: 'text-slate-600',
    darkBadgeText: 'dark:text-slate-300',
  },
  comparing: {
    color: '#F59E0B',
    emissive: '#B45309',
    label: 'Comparing',
    badgeText: 'text-amber-700',
    darkBadgeText: 'dark:text-amber-400',
  },
  pointer: {
    color: '#2563EB',
    emissive: '#1D4ED8',
    label: 'Pointer / Active',
    badgeText: 'text-blue-700',
    darkBadgeText: 'dark:text-blue-400',
  },
  visited: {
    color: '#10B981',
    emissive: '#047857',
    label: 'Visited / Sorted',
    badgeText: 'text-emerald-700',
    darkBadgeText: 'dark:text-emerald-400',
  },
  swap: {
    color: '#EF4444',
    emissive: '#B91C1C',
    label: 'Swap / Conflict',
    badgeText: 'text-red-700',
    darkBadgeText: 'dark:text-red-400',
  },
};

export const EDGE_PALETTE: Record<EdgeVisualState, string> = {
  idle: '#94A3B8',
  comparing: '#F59E0B',
  active: '#2563EB',
  visited: '#10B981',
  rejected: '#EF4444',
};
