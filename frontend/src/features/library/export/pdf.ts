import html2canvas from 'html2canvas';
import { PDFDocument, PageSizes, rgb } from 'pdf-lib';

// Capture the same read-only document as the preview. Pick page breaks on the
// laid-out content before rendering so a long inventory never needs one giant canvas.
export async function estimatePdf(preview: HTMLElement, title: string, signal: AbortSignal) {
  const sheet = preview.cloneNode(true) as HTMLElement;
  sheet.className = 'export-document export-pdf-sheet';
  sheet.setAttribute('aria-hidden', 'true');
  document.body.append(sheet);
  try {
    await document.fonts.ready;
    signal.throwIfAborted();
    const pdf = await PDFDocument.create();
    pdf.setTitle(title);
    const [width, height] = PageSizes.A4;
    const margin = 40;
    const ratio = (width - margin * 2) / sheet.offsetWidth;
    const pageHeight = Math.floor((height - margin * 2) / ratio);
    const origin = sheet.getBoundingClientRect().top;
    const breaks = [...sheet.querySelectorAll('h2,.review-pricing,.export-row,.stop,.summary-row,tbody tr,.cargo-remark')]
      .map(el => Math.ceil(el.getBoundingClientRect().bottom - origin))
      .sort((a, b) => a - b);
    const header = sheet.querySelector('thead')?.getBoundingClientRect();
    const lastItem = sheet.querySelector('tbody tr:last-child')?.getBoundingClientRect();
    const headerTop = header ? Math.floor(header.top - origin) : 0;
    const headerHeight = header ? Math.ceil(header.bottom - origin) - headerTop : 0;
    const total = sheet.offsetHeight;

    async function capture(top: number, sliceHeight: number) {
      const canvas = await html2canvas(sheet, {
        y: top, height: sliceHeight, width: sheet.offsetWidth, scale: 2,
        logging: false, backgroundColor: '#ffffff',
        ignoreElements: el => el.parentNode === document.body && el !== sheet,
      });
      try {
        signal.throwIfAborted();
        const png = await new Promise<Blob>((resolve, reject) =>
          canvas.toBlob(blob => blob ? resolve(blob) : reject(Error('PDF를 만들지 못했어요.')), 'image/png'));
        return await pdf.embedPng(await png.arrayBuffer());
      } finally { canvas.width = canvas.height = 0; }
    }
    let repeatedHeader: Awaited<ReturnType<typeof capture>> | undefined;
    for (let top = 0; top < total;) {
      signal.throwIfAborted();
      const insideList = header && lastItem && top >= headerTop + headerHeight && top < Math.ceil(lastItem.bottom - origin);
      const inset = insideList ? headerHeight : 0;
      const limit = Math.min(top + pageHeight - inset, total);
      const end = limit === total ? total : breaks.filter(y => y > top && y <= limit).pop() || limit;
      const page = pdf.addPage(PageSizes.A4);
      if (insideList) {
        repeatedHeader ??= await capture(headerTop, headerHeight);
        page.drawImage(repeatedHeader, {x:margin, y:height-margin-inset*ratio,
          width:width-2*margin, height:inset*ratio});
      }
      const image = await capture(top, end - top);
      page.drawImage(image, {x:margin, y:height-margin-(inset+end-top)*ratio,
        width:width-2*margin, height:(end-top)*ratio});
      top = end;
    }
    const pages = pdf.getPages();
    pages.forEach((page, index) => page.drawText((index + 1) + ' / ' + pages.length,
      {x: width - 62, y: 19, size: 9, color: rgb(.36,.36,.36)}));
    return new File([new Uint8Array(await pdf.save())], title + '.pdf', {type:'application/pdf'});
  } finally {
    sheet.remove();
  }
}
