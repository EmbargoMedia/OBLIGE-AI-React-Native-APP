import { Language } from '../../types';
import {
  exportRuntimeCacheSnapshot,
  importRuntimeCacheEntries,
} from '../../lib/autoTranslate';
import { ClinicalReportPdfProps, getFontsBaseUrl } from './reportHelpers';
import type { PdfWorkerRequest, PdfWorkerResponse } from './pdfReport.worker';

interface PendingJob {
  lang: Language;
  resolve: (buffer: ArrayBuffer) => void;
  reject: (err: Error) => void;
}

let sharedWorker: Worker | null = null;
let workerFailed = false;
let prewarmSent = false;
let nextRequestId = 1;
const pendingJobs = new Map<number, PendingJob>();

function getOrCreatePdfWorker(): Worker | null {
  if (workerFailed || typeof Worker === 'undefined') {
    return null;
  }
  if (sharedWorker) {
    return sharedWorker;
  }

  try {
    const worker = new Worker(new URL('./pdfReport.worker.ts', import.meta.url), {
      type: 'module',
    });

    worker.onmessage = (event: MessageEvent<PdfWorkerResponse>) => {
      const data = event.data;
      if (!data || data.type !== 'result') return;
      const job = pendingJobs.get(data.id);
      if (!job) return;
      pendingJobs.delete(data.id);

      if (data.ok) {
        if (data.learnedTranslations) {
          importRuntimeCacheEntries(job.lang, data.learnedTranslations);
        }
        job.resolve(data.buffer);
      } else {
        job.reject(new Error(data.error));
      }
    };

    worker.onerror = (event: ErrorEvent) => {
      console.warn('[pdfWorkerClient] Worker encountered an error, falling back:', event.message);
      workerFailed = true;
      sharedWorker = null;
      const err = new Error(event.message || 'PDF Web Worker failed');
      pendingJobs.forEach((job) => job.reject(err));
      pendingJobs.clear();
      worker.terminate();
    };

    sharedWorker = worker;
    return worker;
  } catch (err) {
    console.warn('[pdfWorkerClient] Could not initialize Web Worker, using async fallback:', err);
    workerFailed = true;
    return null;
  }
}

/**
 * Silently initializes the background PDF Web Worker and preloads + parses the Pretendard TTF fonts
 * off the main UI thread so that opening the PDF preview or clicking Save PDF is near-instantaneous.
 */
export function prewarmClinicalPdfWorker(): void {
  if (prewarmSent) return;
  const worker = getOrCreatePdfWorker();
  if (!worker) return;

  prewarmSent = true;
  const msg: PdfWorkerRequest = {
    type: 'prewarm',
    fontsDir: getFontsBaseUrl(),
  };
  worker.postMessage(msg);
}

/**
 * Renders the clinical report PDF completely off the main browser UI thread via a dedicated Web Worker
 * (with automatic async fallback if Web Workers are unavailable).
 */
export async function renderClinicalReportPdfInWorker(
  props: ClinicalReportPdfProps
): Promise<Blob> {
  const activeLang: Language = props.language || props.demographics.language || 'en';
  const enrichedProps: ClinicalReportPdfProps = {
    ...props,
    language: activeLang,
    translationDictionary:
      props.translationDictionary ?? exportRuntimeCacheSnapshot(activeLang),
  };

  const fontsDir = getFontsBaseUrl();
  const worker = getOrCreatePdfWorker();

  if (worker) {
    try {
      const buffer = await new Promise<ArrayBuffer>((resolve, reject) => {
        const id = nextRequestId++;
        pendingJobs.set(id, { lang: activeLang, resolve, reject });
        const msg: PdfWorkerRequest = {
          type: 'render',
          id,
          props: enrichedProps,
          fontsDir,
        };
        worker.postMessage(msg);
      });
      return new Blob([buffer], { type: 'application/pdf' });
    } catch (workerErr) {
      console.warn('[pdfWorkerClient] Falling back to async main-thread PDF generation:', workerErr);
    }
  }

  const mod = await import('./ClinicalReportPdfDocument');
  return mod.generateClinicalReportPdfBlob(enrichedProps, fontsDir);
}
