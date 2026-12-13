import { actionErrorMessage } from '../../../shared/model/action-error';
import {useRef, useState} from 'react';
import {estimateDocument, estimateText, type ExportSnapshot} from './document';
import {estimateFiles} from './files';
import {estimateImage} from './image';

export function useEstimateExport(snapshot: ExportSnapshot) {
  const [includePrice, setIncludePrice] = useState(false);
  const doc = estimateDocument(snapshot, {includePrice});
  const preview = useRef<HTMLElement>(null);
  const [message, setMessage] = useState('');
  async function save(format: 'png' | 'txt' | 'pdf') {
    setMessage('');
    try {
      if (!preview.current) return;
      if (format === 'pdf') {
        estimateFiles.printPreview(preview.current);
        return;
      }
      const blob = format === 'png'
        ? await estimateImage(preview.current)
        : new Blob(['\uFEFF', estimateText(doc)], {type: 'text/plain;charset=utf-8'});
      estimateFiles.download(blob, doc.title + '.' + format);
    } catch (error) {
      setMessage(actionErrorMessage(error, '파일을 저장하지 못했어요. 다시 시도해 주세요.'));
    }
  }
  async function copy() {
    setMessage('');
    try {
      await navigator.clipboard.writeText(estimateText(doc));
    } catch {
      const selection = window.getSelection();
      if (preview.current && selection) {
        const range = document.createRange();
        range.selectNodeContents(preview.current);
        selection.removeAllRanges();
        selection.addRange(range);
      }
      setMessage('아래 견적을 복사하거나 텍스트 문서로 저장해 주세요.');
    }
  }
  function changePrice(included: boolean) {
    setIncludePrice(included);
    setMessage('');
  }
  return {doc, preview, save, copy, message, price: {included: includePrice, change: changePrice}};
}
