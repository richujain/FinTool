import registerServiceWorker from './registerServiceWorker';

// Root cause of a real bug (2026-07-11): the service worker was being registered
// unconditionally, including in `npm start` dev mode. public/service-worker.js uses a
// stale-while-revalidate fetch strategy that serves the CACHED JS bundle immediately on
// every load — so in dev, code changes never appeared until the SW was manually
// unregistered, no matter how many times the source was fixed and the dev server reloaded.

function makeNavigatorWithServiceWorker() {
  return { serviceWorker: { register: jest.fn().mockResolvedValue({}) } };
}

function makeWindow() {
  const listeners = {};
  return {
    addEventListener: jest.fn((event, cb) => { listeners[event] = cb; }),
    fireLoad: () => listeners.load && listeners.load(),
  };
}

describe('registerServiceWorker', () => {
  test('does NOT register in development', () => {
    const navigatorRef = makeNavigatorWithServiceWorker();
    const windowRef = makeWindow();

    registerServiceWorker('development', navigatorRef, windowRef);

    expect(windowRef.addEventListener).not.toHaveBeenCalled();
    expect(navigatorRef.serviceWorker.register).not.toHaveBeenCalled();
  });

  test('does NOT register in test env', () => {
    const navigatorRef = makeNavigatorWithServiceWorker();
    const windowRef = makeWindow();

    registerServiceWorker('test', navigatorRef, windowRef);

    expect(windowRef.addEventListener).not.toHaveBeenCalled();
    expect(navigatorRef.serviceWorker.register).not.toHaveBeenCalled();
  });

  test('DOES register in production, after window load fires', () => {
    const navigatorRef = makeNavigatorWithServiceWorker();
    const windowRef = makeWindow();

    registerServiceWorker('production', navigatorRef, windowRef);
    expect(navigatorRef.serviceWorker.register).not.toHaveBeenCalled(); // not yet — waits for load

    windowRef.fireLoad();
    expect(navigatorRef.serviceWorker.register).toHaveBeenCalledWith('/service-worker.js');
  });

  test('does NOT throw in production when the browser has no serviceWorker support', () => {
    const navigatorRef = {}; // no serviceWorker key
    const windowRef = makeWindow();

    expect(() => registerServiceWorker('production', navigatorRef, windowRef)).not.toThrow();
    expect(windowRef.addEventListener).not.toHaveBeenCalled();
  });
});
