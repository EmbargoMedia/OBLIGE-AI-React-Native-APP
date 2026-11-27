import type { ClinicalReportPdfProps } from './reportHelpers';

export type PdfWorkerRequest =
  | {
      type: 'prewarm';
      fontsDir?: string;
    }
  | {
      type: 'render';
      id: number;
      props: ClinicalReportPdfProps;
      fontsDir?: string;
    };

export type PdfWorkerResponse =
  | {
      type: 'result';
      id: number;
      ok: true;
      buffer: ArrayBuffer;
      learnedTranslations?: Record<string, string>;
    }
  | {
      type: 'result';
      id: number;
      ok: false;
      error: string;
    };

interface WorkerGlobalLike {
  $RefreshReg$?: () => void;
  $RefreshSig$?: () => <T>(type: T) => T;
  addEventListener: (
    type: 'message',
    listener: (event: MessageEvent<PdfWorkerRequest>) => void
  ) => void;
  postMessage: (message: PdfWorkerResponse, transfer?: Transferable[]) => void;
}

const workerScope = globalThis as unknown as WorkerGlobalLike;

// Ensure dev-mode React Fast Refresh globals are safe no-ops in DedicatedWorkerGlobalScope
workerScope.$RefreshReg$ ||= () => {};
workerScope.$RefreshSig$ ||= () => <T>(type: T) => type;

let pdfModulePromise: Promise<typeof import('./ClinicalReportPdfDocument')> | null = null;
let renderQueue: Promise<void> = Promise.resolve();

function loadPdfModule() {
  if (!pdfModulePromise) {
    pdfModulePromise = import('./ClinicalReportPdfDocument');
  }
  return pdfModulePromise;
}

workerScope.addEventListener('message', (event: MessageEvent<PdfWorkerRequest>) => {
  const msg = event.data;
  if (!msg) return;

  if (msg.type === 'prewarm') {
    loadPdfModule()
      .then((mod) => mod.prewarmClinicalPdfFonts(msg.fontsDir))
      .catch((err) => {
        console.warn('[PdfReportWorker] Font prewarm warning:', err);
      });
    return;
  }

  if (msg.type === 'render') {
    const { id, props, fontsDir } = msg;
    renderQueue = renderQueue
      .then(async () => {
        try {
          const mod = await loadPdfModule();
          const { buffer, learnedTranslations } = await mod.generateClinicalReportPdfBuffer(
            props,
            fontsDir
          );
          workerScope.postMessage(
            { type: 'result', id, ok: true, buffer, learnedTranslations },
            [buffer]
          );
        } catch (err) {
          const errorMessage =
            err instanceof Error ? err.message : 'Unknown error while generating PDF in worker';
          workerScope.postMessage({ type: 'result', id, ok: false, error: errorMessage });
        }
      })
      .catch(() => {
        // Keep queue alive across errors
      });
  }
});
