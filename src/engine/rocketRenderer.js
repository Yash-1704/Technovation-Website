import { isLowEndDevice } from '../utils/device';

function startWorker(canvas, options, callbacks, signal) {
  const worker = new Worker(new URL('./rocket.worker.js', import.meta.url), { type: 'module' });
  const stop = () => worker.terminate();
  signal.addEventListener('abort', stop, { once: true });
  const call = method => (...args) => worker.postMessage({ method, args });
  let metrics;
  return new Promise((resolve, reject) => {
    worker.onerror = reject;
    worker.onmessage = ({ data: { event, data } }) => {
      if (signal.aborted) return;
      if (event === 'unsupported') return reject(new Error('Worker WebGL unavailable'));
      if (event === 'metrics') metrics = data;
      else if (event === 'ready') {
        metrics = data;
        resolve({
          resize: call('resize'),
          setPointer: call('setPointer'),
          setPowerState: call('setPowerState'),
          setScrollProgress: call('setScrollProgress'),
          setTargetORect: call('setTargetORect'),
          setActive: call('setActive'),
          getMetrics() {
            worker.postMessage({ method: 'getMetrics' });
            return metrics;
          },
          dispose: stop,
        });
      } else callbacks[event]?.(data);
    };
    const surface = canvas.transferControlToOffscreen();
    worker.postMessage({ method: 'init', args: [surface, options] }, [surface]);
  }).catch(error => {
    stop();
    throw error;
  });
}

export async function mountRocketRenderer(host, { signal, reducedMotion, ...callbacks }) {
  const measure = () => {
    // On a deep link the hidden stage is scaled to 97%. Keep projection
    // and the landing slot in the same untransformed layout coordinates.
    const { left, top } = host.getBoundingClientRect();
    return { width: host.clientWidth, height: host.clientHeight, left, top, dpr: window.devicePixelRatio || 1 };
  };
  const options = { bounds: measure(), lowEnd: isLowEndDevice(), reducedMotion };
  let canvas = document.createElement('canvas');
  let scene;
  if (typeof Worker !== 'undefined' && canvas.transferControlToOffscreen) {
    try {
      scene = await startWorker(canvas, options, callbacks, signal);
    } catch (error) {
      console.warn('Using the main-thread rocket renderer', error);
      // A transferred canvas cannot be reused for another WebGL context.
      canvas = document.createElement('canvas');
    }
  }
  if (signal.aborted) return null;
  if (!scene) {
    const { initArcRocketHero3D } = await import('./arcRocketHero3D');
    if (signal.aborted) return null;
    scene = initArcRocketHero3D(canvas, { ...options, ...callbacks });
    if (!scene) return null;
  } else {
    callbacks.onReady();
  }
  canvas.className = 'ar-canvas';
  host.appendChild(canvas);
  const observer = new ResizeObserver(() => scene.resize(measure()));
  observer.observe(host);
  signal.addEventListener('abort', () => {
    observer.disconnect();
    scene.dispose();
    canvas.remove();
  }, { once: true });
  return scene;
}
