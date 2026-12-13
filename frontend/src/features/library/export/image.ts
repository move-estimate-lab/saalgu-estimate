import { ActionError } from '../../../shared/model/action-error';
import html2canvas from 'html2canvas';

// Use the print/preview markup at a fixed reading width, independent of the phone viewport.
export async function estimateImage(preview: HTMLElement): Promise<Blob> {
  const sheet = preview.cloneNode(true) as HTMLElement;
  sheet.className = 'export-document export-image';
  sheet.setAttribute('aria-hidden', 'true');
  document.body.append(sheet);
  try {
    await document.fonts.ready;
    const scale = Math.min(2, 8192 / sheet.offsetHeight);
    if (scale < 0.8) throw new ActionError('내용이 길어요. PDF나 텍스트로 저장해 주세요.');
    const canvas = await html2canvas(sheet, {
      scale, backgroundColor: '#ffffff', logging: false,
      ignoreElements: element => element.parentNode === document.body && element !== sheet,
    });
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob(blob =>
      blob ? resolve(blob) : reject(Error('이미지를 저장하지 못했어요. 다시 시도해 주세요.')), 'image/png'));
  } finally {
    sheet.remove();
  }
}
