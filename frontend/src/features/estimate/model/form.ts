import type { EstimateForm } from '../../../entities/estimate/model/form';

export type FormBinding = 'data-field' | 'data-call';
export type FormSurface = 'estimate' | 'consultation';
export type BoundEstimateField = { data: EstimateForm; attr: FormBinding };
