// Registers the app's service worker — but only in production. The stale-while-revalidate
// strategy in public/service-worker.js serves a cached JS bundle immediately on every load;
// in dev mode that means code changes never show up until the SW is manually unregistered.
export default function registerServiceWorker(nodeEnv, navigatorRef, windowRef) {
  if (nodeEnv === 'production' && navigatorRef && 'serviceWorker' in navigatorRef) {
    windowRef.addEventListener('load', () => {
      navigatorRef.serviceWorker.register('/service-worker.js')
        .then(registration => {
          console.log('SW registered: ', registration);
        })
        .catch(registrationError => {
          console.log('SW registration failed: ', registrationError);
        });
    });
  }
}
