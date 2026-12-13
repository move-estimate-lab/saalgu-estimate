import { createContext, useContext } from 'react';
import type { CaseSession } from '../model/case-edits';

export const CaseSessionContext = createContext<CaseSession | null>(null);

export function useCaseSession() {
  const session = useContext(CaseSessionContext);
  if (!session) throw Error('Missing consultation workspace');
  return session;
}
