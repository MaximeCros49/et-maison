
import { CategoryData, ThresholdConfig } from './types';

export const MONTHS = [
  'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 
  'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'
];

export const CATEGORIES: ('CDD1' | 'CDD2' | 'CDD3' | 'CDD4' | 'CDD5')[] = [
  'CDD1', 'CDD2', 'CDD3', 'CDD4', 'CDD5'
];

// Centralisation des couleurs de base
export const COLOR_MAP: Record<string, string> = {
  emerald: '#00ff11', // Excellent
  green: '#75ff7e',   // Cible Atteinte
  lime: '#9ff95a',    // Attention
  rose: '#f5a59d',    // Hors Cible
  indigo: '#6366f1',
  amber: '#f59e0b',
  sky: '#0ea5e9',
  violet: '#8b5cf6',
  slate: '#64748b',
  orange: '#f97316'
};

export const DEFAULT_THRESHOLDS: ThresholdConfig[] = [
  { id: 'excellence', label: 'Excellent', value: 9, color: '#00ff11' },
  { id: 'target', label: 'Cible Atteinte', value: 10, color: '#75ff7e' },
  { id: 'attention', label: 'Attention', value: 11, color: '#9ff95a' },
  { id: 'horsCible', label: 'Hors Cible', value: 11, color: '#f5a59d' }
];

export const INITIAL_DATA: CategoryData[] = CATEGORIES.map((id) => {
  return {
    id,
    days: Array.from({ length: 31 }, (_, i) => ({
      day: i + 1,
      value: 13.0 
    })),
    monthlyAverages: MONTHS.map((month) => ({
      month,
      value: 13.0 
    }))
  };
});
