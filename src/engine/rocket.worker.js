import { initArcRocketHero3D } from './arcRocketHero3D';

let scene;
let wasWaking = false;
let lastRipple = 0;
const send = (event, data) => self.postMessage({ event, data });

self.onmessage = ({ data: { method, args } }) => {
  if (method === 'init') {
    const [canvas, options] = args;
    if (typeof requestAnimationFrame !== 'function') return send('unsupported');
    scene = initArcRocketHero3D(canvas, {
      ...options,
      onReady: () => send('ready', scene.getMetrics()),
      onFlightProgress: p => send('onFlightProgress', p),
      onWake(state) {
        if (state.active || wasWaking) send('onWake', state);
        wasWaking = state.active;
      },
      onShockwave(state) {
        if (state.dp !== lastRipple) send('onShockwave', state);
        lastRipple = state.dp;
      },
    });
    if (!scene) send('unsupported');
  } else if (method === 'getMetrics') {
    send('metrics', scene.getMetrics());
  } else {
    scene[method](...args);
  }
};

self.onunhandledrejection = () => send('unsupported');
