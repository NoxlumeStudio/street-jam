// STREET JAM — PWA Lifecycle Manager
// Handles install prompt, iOS/Android/PC environment detection, landscape lock,
// safe non-interruptive auto-updates, and offline readiness status.

export function isPwaStandalone() {
  if (typeof window === 'undefined') return false;
  return Boolean(
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.matchMedia?.('(display-mode: fullscreen)').matches ||
    window.matchMedia?.('(display-mode: minimal-ui)').matches ||
    window.navigator?.standalone === true
  );
}

export function isIOSDevice() {
  if (typeof navigator === 'undefined') return false;
  return /iPhone|iPad|iPod/i.test(navigator.userAgent || '') ||
    (navigator.platform === 'MacIntel' && (navigator.maxTouchPoints || 0) > 1);
}

export function isAndroidDevice() {
  if (typeof navigator === 'undefined') return false;
  return /Android/i.test(navigator.userAgent || '');
}

export function isSmartphoneDevice() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isIPad = /iPad/i.test(ua) || (navigator.platform === 'MacIntel' && (navigator.maxTouchPoints || 0) > 1);
  if (isIPad) return false;
  const isPhoneUA = /iPhone|iPod|Android.*Mobile|Windows Phone/i.test(ua);
  const coarse = Boolean(window.matchMedia?.('(pointer: coarse)').matches);
  const minScreen = Math.min(window.screen?.width || window.innerWidth, window.screen?.height || window.innerHeight);
  return isPhoneUA || (coarse && minScreen > 0 && minScreen <= 560);
}

export function isSmartphonePwa() {
  return isPwaStandalone() && isSmartphoneDevice();
}

export async function tryLockLandscape() {
  try {
    if (typeof screen !== 'undefined' && screen.orientation && typeof screen.orientation.lock === 'function') {
      await screen.orientation.lock('landscape');
      return true;
    }
  } catch {
    // Expected on iOS Safari, desktop browsers, or non-fullscreen contexts
  }
  return false;
}

export function createPwaController({
  isSafeToNotifyUpdate = () => true,
  onStateChange = () => {},
  onUpdateReady = () => {},
  onOfflineProgress = () => {}
} = {}) {
  let deferredPrompt = null;
  let registration = null;
  let waitingWorker = null;
  let updateAvailable = false;
  let isInstalled = isPwaStandalone();
  let isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
  let swVersion = null;
  let offlineProgress = { cached: 0, total: 0, ready: false };
  let lastUpdateCheckAt = 0;
  let reloadingForUpdate = false;
  let warmingRequested = false;

  const snapshot = () => ({
    isStandalone: isPwaStandalone(),
    isSmartphone: isSmartphoneDevice(),
    isSmartphonePwa: isSmartphonePwa(),
    isIOS: isIOSDevice(),
    isAndroid: isAndroidDevice(),
    isInstalled: isInstalled || isPwaStandalone(),
    hasNativeInstallPrompt: Boolean(deferredPrompt),
    isOnline,
    updateAvailable,
    swVersion,
    offlineProgress: { ...offlineProgress }
  });

  const emitState = () => {
    try {
      onStateChange(snapshot());
    } catch {}
  };

  const notifyIfSafe = () => {
    if (updateAvailable && isSafeToNotifyUpdate()) {
      try {
        onUpdateReady(snapshot());
      } catch {}
    }
  };

  const requestAssetWarming = worker => {
    if (warmingRequested || !isOnline) return;
    const target = worker || registration?.active || navigator.serviceWorker?.controller;
    if (!target) return;
    warmingRequested = true;
    setTimeout(() => {
      try {
        target.postMessage({ type: 'WARM_OFFLINE_ASSETS' });
      } catch {}
    }, 1200);
  };

  const markWaiting = worker => {
    if (!worker) return;
    waitingWorker = worker;
    updateAvailable = true;
    emitState();
    notifyIfSafe();
  };

  const trackInstalling = worker => {
    if (!worker) return;
    worker.addEventListener('statechange', () => {
      if (worker.state === 'installed' && navigator.serviceWorker?.controller) {
        markWaiting(worker);
      } else if (worker.state === 'activated') {
        requestAssetWarming(worker);
      }
    });
  };

  async function checkForUpdate(force = false) {
    if (!registration || !isOnline) return false;
    const now = Date.now();
    if (!force && now - lastUpdateCheckAt < 45000) return false;
    lastUpdateCheckAt = now;
    try {
      await registration.update();
      if (registration.waiting) {
        markWaiting(registration.waiting);
        return true;
      }
    } catch {
      // Offline or transient network failure: stay safely on current cached version
    }
    return false;
  }

  function applyPendingUpdate() {
    const worker = waitingWorker || registration?.waiting;
    if (!worker) return false;
    try {
      worker.postMessage({ type: 'SKIP_WAITING' });
      return true;
    } catch {
      return false;
    }
  }

  async function triggerInstall() {
    if (isPwaStandalone()) {
      return { status: 'already-installed' };
    }
    if (deferredPrompt) {
      const promptEvent = deferredPrompt;
      deferredPrompt = null;
      emitState();
      try {
        await promptEvent.prompt();
        const choice = await promptEvent.userChoice;
        if (choice?.outcome === 'accepted') {
          isInstalled = true;
          emitState();
          return { status: 'accepted' };
        }
        return { status: 'dismissed' };
      } catch {
        return { status: 'manual-guide' };
      }
    }
    if (isIOSDevice()) {
      return { status: 'ios-guide' };
    }
    return { status: 'manual-guide' };
  }

  async function registerServiceWorker() {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return null;
    try {
      // Relative ./sw.js with scope ./ guarantees GitHub Pages subdirectory isolation
      // and never interferes with sibling games on the same domain.
      registration = await navigator.serviceWorker.register('./sw.js', {
        scope: './',
        updateViaCache: 'none'
      });

      if (registration.waiting) {
        markWaiting(registration.waiting);
      }
      if (registration.installing) {
        trackInstalling(registration.installing);
      }
      registration.addEventListener('updatefound', () => {
        trackInstalling(registration.installing);
      });

      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (reloadingForUpdate) return;
        // Only reload automatically when an explicit safe update handoff was initiated
        if (waitingWorker || updateAvailable) {
          reloadingForUpdate = true;
          window.location.reload();
        }
      });

      navigator.serviceWorker.addEventListener('message', event => {
        const msg = event.data;
        if (!msg || typeof msg !== 'object') return;
        if (msg.type === 'OFFLINE_CACHE_PROGRESS') {
          offlineProgress = {
            cached: msg.cached || 0,
            total: msg.total || 0,
            ready: Boolean(msg.ready)
          };
          if (msg.version) swVersion = msg.version;
          try {
            onOfflineProgress({ ...offlineProgress, version: swVersion });
          } catch {}
          emitState();
        } else if (msg.type === 'SW_ACTIVATED' || msg.type === 'SW_STATUS') {
          if (msg.version) swVersion = msg.version;
          emitState();
        }
      });

      const activeWorker = registration.active || navigator.serviceWorker.controller;
      if (activeWorker) {
        try {
          activeWorker.postMessage({ type: 'GET_SW_STATUS' });
        } catch {}
        requestAssetWarming(activeWorker);
      }

      if (isOnline) {
        checkForUpdate(true);
      }
      return registration;
    } catch {
      // Gracefully continue as standard web game if SW registration fails
      return null;
    }
  }

  function init() {
    if (typeof window === 'undefined') return;

    window.addEventListener('beforeinstallprompt', e => {
      e.preventDefault();
      deferredPrompt = e;
      emitState();
    });

    window.addEventListener('appinstalled', () => {
      isInstalled = true;
      deferredPrompt = null;
      emitState();
    });

    const displayModes = ['(display-mode: standalone)', '(display-mode: fullscreen)', '(display-mode: minimal-ui)'];
    for (const q of displayModes) {
      window.matchMedia?.(q)?.addEventListener?.('change', () => {
        isInstalled = isPwaStandalone();
        if (isSmartphonePwa()) tryLockLandscape();
        emitState();
      });
    }

    window.addEventListener('online', () => {
      isOnline = true;
      emitState();
      checkForUpdate(true);
      if (!offlineProgress.ready) {
        warmingRequested = false;
        requestAssetWarming();
      }
    });

    window.addEventListener('offline', () => {
      isOnline = false;
      emitState();
    });

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        if (isSmartphonePwa()) tryLockLandscape();
        checkForUpdate(false);
        notifyIfSafe();
      }
    });

    if (isSmartphonePwa()) {
      tryLockLandscape();
    }

    emitState();
    registerServiceWorker();
  }

  return {
    init,
    getState: snapshot,
    triggerInstall,
    checkForUpdate,
    applyPendingUpdate,
    notifyIfSafe
  };
}
