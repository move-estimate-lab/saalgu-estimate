import React from 'react';
import { paint } from '../shared/ui/root';
import { EstimatePage } from './ui/EstimatePage';
import type { EstimatePageModel } from './ui/estimate-page-model';
let revision = 0;
export function renderPage(host: Element, page: EstimatePageModel) {
  paint(host, <EstimatePage key={++revision} page={page} />);
}
