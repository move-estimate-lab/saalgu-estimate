import type { ReactNode } from 'react';

export interface EstimatePageModel {
  surface: 'chat' | 'document';
  logo: string;
  step: number;
  editing: boolean;
  back: boolean;
  contacting: boolean;
  caseUrl?: string;
  callbackReview?: boolean;
  content: ReactNode;
}
