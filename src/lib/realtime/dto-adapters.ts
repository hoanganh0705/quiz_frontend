export interface NormalizedBadge {
  id: string;
  name: string;
  description?: string;
  iconUrl?: string;
  earnedAt?: string;
  progress?: number;
  [extra: string]: unknown;
}
