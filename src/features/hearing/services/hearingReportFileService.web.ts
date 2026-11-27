import { hearingReportLabels, type HearingReportVariant } from '@/features/hearing/constants/hearingSummaryReport';

// Render report HTML into an isolated off-screen iframe so Web print exports the
// formatted A4 report document rather than the enclosing interactive app screen.
function printReportHtml(html: string): Promise<void> {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    throw new Error('브라우저 인쇄 환경에서만 PDF로 저장할 수 있습니다.');
  }
  return new Promise((resolve, reject) => {
    const frame = document.createElement('iframe');
    frame.setAttribute('aria-hidden', 'true');
    frame.style.position = 'fixed';
    frame.style.right = '0';
    frame.style.bottom = '0';
    frame.style.width = '1px';
    frame.style.height = '1px';
    frame.style.border = '0';
    frame.style.pointerEvents = 'none';

    let cleaned = false;
    let printed = false;
    let fallbackTimer: ReturnType<typeof setTimeout> | null = null;
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      if (fallbackTimer) clearTimeout(fallbackTimer);
      frame.onload = null;
      frame.onerror = null;
      frame.remove();
    };
    const fail = () => {
      cleanup();
      reject(new Error('브라우저 PDF 인쇄 미리보기를 열지 못했습니다. 다시 시도해 주세요.'));
    };
    const triggerPrint = () => {
      if (printed || cleaned) return;
      const frameWindow = frame.contentWindow;
      if (!frameWindow) { fail(); return; }
      printed = true;
      const finishPrint = () => {
        frameWindow.removeEventListener('afterprint', finishPrint);
        window.removeEventListener('afterprint', finishPrint);
        cleanup();
      };
      frameWindow.addEventListener('afterprint', finishPrint);
      window.addEventListener('afterprint', finishPrint);
      fallbackTimer = setTimeout(finishPrint, 60000);
      try {
        frameWindow.focus();
        frameWindow.print();
        resolve();
      } catch {
        finishPrint();
        reject(new Error('브라우저 인쇄 창을 열지 못했습니다. 다시 시도해 주세요.'));
      }
    };

    frame.onload = () => { setTimeout(triggerPrint, 30); };
    frame.onerror = fail;
    document.body.appendChild(frame);

    if (typeof frame.srcdoc === 'string') {
      frame.srcdoc = html;
      return;
    }
    const fallbackFrame: HTMLIFrameElement = frame;
    const doc = fallbackFrame.contentDocument || fallbackFrame.contentWindow?.document;
    if (!doc) { fail(); return; }
    doc.open();
    doc.write(html);
    doc.close();
    setTimeout(triggerPrint, 60);
  });
}

export async function exportHearingReport(html: string, variant: HearingReportVariant = 'detailed'): Promise<string> {
  await printReportHtml(html);
  return `${hearingReportLabels[variant]}: 브라우저 인쇄 메뉴에서 ‘PDF로 저장’을 선택해 주세요.${variant === 'summary' ? ' 용지 A4·세로, 배율 100%, 머리글·바닥글 끔을 권장합니다.' : ' 용지 A4·세로 설정을 권장합니다.'} 저장 여부는 브라우저에서 확인하세요.`;
}
