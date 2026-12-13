import { useState, useSyncExternalStore } from 'react';
import type { EstimateForm } from '../../../entities/estimate/model/form';
import { stage } from '../../navigation/model/stages';
import { savePlan } from '../../draft/plan-library';
import { readSavedEstimates, subscribeSavedEstimates } from '../read-library';

export function useSaveEstimate(estimate: EstimateForm) {
  const saved = useSyncExternalStore(subscribeSavedEstimates, () => readSavedEstimates(estimate).saved);
  const [error, setError] = useState('');
  function save() {
    try {
      savePlan(estimate, { step: stage.review });
      setError('');
    } catch {
      setError('저장하지 못했어요. 이 기기의 저장 공간을 확인해 주세요.');
    }
  }
  return { saved, error, save };
}
