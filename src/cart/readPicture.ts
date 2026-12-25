/**
 * Reads the words in a picture of a cart, on the shopper's own device.
 * It uses Tesseract, an open-source neural network for printed text, in a worker. Its files come from this site and load the first time someone adds a picture, about 7 MB. The picture is never sent anywhere.
 */
import languageData from '@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz?url';
import coreUrl from 'tesseract.js-core/tesseract-core-lstm.wasm.js?url';
import simdCoreUrl from 'tesseract.js-core/tesseract-core-simd-lstm.wasm.js?url';
import workerUrl from 'tesseract.js/dist/worker.min.js?url';
import type { Worker } from 'tesseract.js';

/** One word and where it was. */
export interface Word {
  text: string;
  left: number;
  top: number;
  right: number;
  bottom: number;
  /** How sure the reader is, from 0 to 100. */
  confidence: number;
}

type OnProgress = (part: number) => void;

/** The smallest WebAssembly module that uses SIMD. A browser that accepts it can run the faster reader. */
const SIMD_TEST = new Uint8Array([
  0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15,
  253, 98, 11,
]);
const absolute = (url: string) => new URL(url, location.href).href;

let onProgress: OnProgress = () => {};
let reader: Promise<Worker> | null = null;

/** Started once and kept, so a second picture is quicker. */
function startReader() {
  reader ??= createReader().catch((error: unknown) => {
    // Forgotten, so trying again really tries again.
    reader = null;
    throw error;
  });
  return reader;
}

async function createReader() {
  const { createWorker, OEM, PSM } = await import('tesseract.js').then((m) => m.default ?? m);
  const worker = await createWorker('eng', OEM.LSTM_ONLY, {
    // Tesseract adds its own file name to this address. After a #, the browser leaves that part out.
    langPath: `${absolute(languageData)}#`,
    workerPath: absolute(workerUrl),
    corePath: absolute(WebAssembly.validate(SIMD_TEST) ? simdCoreUrl : coreUrl),
    workerBlobURL: false,
    cacheMethod: 'none',
    logger: (message: { status: string; progress: number }) => {
      if (message.status === 'recognizing text') onProgress(message.progress);
    },
  });
  await worker.setParameters({
    // A cart is words scattered over a page, not paragraphs.
    tessedit_pageseg_mode: PSM.SPARSE_TEXT,
    user_defined_dpi: '300',
  });
  return worker;
}

/** Loads the reader while someone is still choosing what to share. */
export const warmUpReader = () => void startReader().catch(() => {});

/** Large enough to read small print, and no larger. */
function enlarge(image: ImageBitmap) {
  const scale = Math.min(
    2.5,
    Math.max(1, 2600 / image.width),
    5200 / Math.max(image.width, image.height),
  );
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  context.imageSmoothingQuality = 'high';
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return { canvas, scale };
}

const alreadyRead = new WeakMap<Blob, Promise<Word[]>>();

/** Each picture is read once, however many pages it passes through. */
export function readPicture(picture: Blob, progress: OnProgress = () => {}): Promise<Word[]> {
  const earlier = alreadyRead.get(picture);
  if (earlier) return earlier;
  const words = recognize(picture, progress);
  alreadyRead.set(picture, words);
  words.catch(() => alreadyRead.delete(picture));
  return words;
}

async function recognize(picture: Blob, progress: OnProgress): Promise<Word[]> {
  const worker = await startReader();
  const image = await createImageBitmap(picture);
  const { canvas, scale } = enlarge(image);
  onProgress = progress;
  try {
    const { data } = await worker.recognize(canvas, {}, { blocks: true, text: false });
    return (data.blocks ?? [])
      .flatMap((block) => block.paragraphs)
      .flatMap((paragraph) => paragraph.lines)
      .flatMap((line) => line.words)
      .filter((word) => word.text.trim())
      .map(({ text, bbox, confidence }) => ({
        text: text.trim(),
        left: bbox.x0 / scale,
        top: bbox.y0 / scale,
        right: bbox.x1 / scale,
        bottom: bbox.y1 / scale,
        confidence,
      }));
  } finally {
    onProgress = () => {};
    image.close();
  }
}
