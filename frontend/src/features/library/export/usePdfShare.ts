import {useEffect, useState, type RefObject} from 'react';
import {estimateFiles} from './files';
import {estimatePdf} from './pdf';
import type {ExportSnapshot} from './document';

export function usePdfShare(preview: RefObject<HTMLElement | null>, snapshot: ExportSnapshot, title: string) {
  const [result, setResult] = useState<{snapshot: ExportSnapshot; title: string; file?: File; failed?: boolean}>();
  const [attempt, retry] = useState(0);
  const [sharing, setSharing] = useState(false);
  const [shareError, setShareError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    if (preview.current) {
      estimatePdf(preview.current, title, controller.signal).then(file => {
        if (!controller.signal.aborted) setResult({snapshot, title, file});
      }).catch(() => {
        if (!controller.signal.aborted) setResult({snapshot, title, failed:true});
      });
    }
    return () => controller.abort();
  }, [preview, snapshot, title, attempt]);
  const current = result?.snapshot === snapshot && result.title === title ? result : undefined;
  const file = current?.file;
  const native = file && typeof navigator.share === 'function' && navigator.canShare?.({files:[file]});
  async function send() {
    setShareError('');
    if (current?.failed) {
      setResult(undefined);
      retry(attempt + 1);
      return;
    }
    if (!file || sharing) return;
    if (!native) return estimateFiles.download(file, file.name);
    setSharing(true);
    try {
      await navigator.share({files:[file], title});
    } catch (error) {
      if (!(error instanceof Error && error.name === 'AbortError')) {
        setShareError('공유 창을 열지 못했어요. PDF를 기기에 저장할 수 있어요.');
      }
    } finally { setSharing(false); }
  }
  return {
    send, enabled: !sharing && Boolean(file || current?.failed),
    label: current?.failed ? 'PDF 다시 만들기' : !file ? 'PDF 준비 중…' : native ? 'PDF 공유하기' : 'PDF 저장하기',
    error: current?.failed ? 'PDF를 만들지 못했어요.' : shareError,
    download: file && (() => estimateFiles.download(file, file.name)),
  };
}
