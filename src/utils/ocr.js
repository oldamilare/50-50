// Reads receipt photos on the user's own device with PaddleOCR (free, open
// source). The photo is never uploaded. The engine is about 14 MB, downloads
// only when someone first scans, and is then kept by the browser.

const ENGINE = 'https://cdn.jsdelivr.net/npm/@paddleocr/paddleocr-js@0.4.2/dist/assets/worker-entry-C9UNuyOJ.js';
const RUNTIME = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.24.3/dist/';
const MODELS = { det: 'PP-OCRv6_tiny_det', rec: 'PP-OCRv6_tiny_rec' };
const FIND_SIDE = 1440; // size of the copy used for finding the lines
const START_TIMEOUT = 180000;
const READ_TIMEOUT = 90000;

let engine = null;

const createEngine = () => {
  // Browsers only start workers from the same site, so a one-line local
  // worker imports the engine.
  const url = URL.createObjectURL(new Blob([`import ${JSON.stringify(ENGINE)};`], { type: 'text/javascript' }));
  const worker = new Worker(url, { type: 'module' });
  const waiting = new Map();
  let nextId = 1;

  const stop = (error) => {
    waiting.forEach(({ reject }) => reject(error));
    waiting.clear();
    worker.terminate();
    URL.revokeObjectURL(url);
    engine = null;
  };

  worker.onmessage = ({ data }) => {
    if (data?.kind !== 'worker-transport-response') return;
    const call = waiting.get(data.requestId);
    if (!call) return;
    waiting.delete(data.requestId);
    if (data.status === 'success') call.resolve(data.payload);
    else call.reject(new Error(data.error?.message || 'Scan failed'));
  };
  worker.onerror = (event) => stop(new Error(event.message || 'The scanner could not start'));

  const request = (type, payload, timeout, transfer = []) => new Promise((resolve, reject) => {
    const requestId = nextId;
    nextId += 1;
    const timer = setTimeout(() => stop(new Error('The scanner took too long')), timeout);
    const settle = (done) => (value) => { clearTimeout(timer); done(value); };
    waiting.set(requestId, { resolve: settle(resolve), reject: settle(reject) });
    worker.postMessage({ kind: 'worker-transport-request', type, payload, requestId }, transfer);
  });

  const model = (name) => ({ url: new URL(`/ocr/${name}.tar`, window.location.origin).href });
  const ready = request('init', {
    options: {
      pipelineConfig: {
        pipelineName: 'OCR',
        raw: {},
        warnings: [],
        unsupportedFeatures: [],
        modelSelection: { textDetectionModelName: MODELS.det, textRecognitionModelName: MODELS.rec },
        assets: { det: model(MODELS.det), rec: model(MODELS.rec) },
        runtimeDefaults: {},
        pipelineBatchSize: 1,
        textDetectionBatchSize: 1,
        textRecognitionBatchSize: 6,
      },
      ortOptions: { backend: 'wasm', wasmPaths: RUNTIME, disableWasmProxy: true },
    },
  }, START_TIMEOUT);
  ready.catch((error) => stop(error));

  return { ready, request };
};

// Starts the engine download early; resolves when it is ready to read.
export const startEngine = () => {
  engine ??= createEngine();
  return engine.ready;
};

// Reads the text in a canvas. Returns pieces of { text, score, poly }.
export const readCanvas = async (canvas) => {
  await startEngine();
  const imageBitmap = await createImageBitmap(canvas);
  const [result] = await engine.request(
    'predict',
    { sources: [{ kind: 'imageBitmap', imageBitmap }], params: { text_det_limit_type: 'max', text_det_limit_side_len: FIND_SIDE } },
    READ_TIMEOUT,
    [imageBitmap],
  );
  return result.items;
};
