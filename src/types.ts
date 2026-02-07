
export type Category = 'CDD1' | 'CDD2' | 'CDD3' | 'CDD4' | 'CDD5';

export interface DailyData {
  day: number;
  value: number | null;
}

export interface MonthlyData {
  month: string;
  value: number;
}

export interface CategoryData {
  id: Category;
  days: DailyData[];
  monthlyAverages: MonthlyData[];
}

export interface ThresholdConfig {
  id: string;
  label: string;
  value: number;
  color: string; // Tailwind base color name (e.g., 'emerald', 'indigo', 'rose')
}

export interface DashboardState {
  year: number;
  month: number;
  categories: CategoryData[];
}
