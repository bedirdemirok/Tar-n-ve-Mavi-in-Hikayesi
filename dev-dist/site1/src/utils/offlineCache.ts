const OFFLINE_PAGES_CACHE = 'app-pages-cache';
const OFFLINE_IMAGES_CACHE = 'app-images-cache';
const OFFLINE_STATUS_KEY = 'bizim_defter_offline_cached_count_v1';

export async function warmOfflineAssetCache(assetUrls: string[]): Promise<{
  cachedCount: number;
  totalCount: number;
  swActive: boolean;
}> {
  if (typeof window === 'undefined' || !('caches' in window)) {
    return { cachedCount: 0, totalCount: assetUrls.length, swActive: false };
  }

  const swActive =
    'serviceWorker' in navigator &&
    Boolean(navigator.serviceWorker.controller || (await navigator.serviceWorker.getRegistration()));

  const uniqueSameOriginUrls = Array.from(
    new Set(
      assetUrls.filter(
        (u) => typeof u === 'string' && u.startsWith('/') && !u.startsWith('//')
      )
    )
  );

  if (!navigator.onLine) {
    try {
      const cache = await caches.open(OFFLINE_IMAGES_CACHE);
      const keys = await cache.keys();
      return {
        cachedCount: keys.length,
        totalCount: uniqueSameOriginUrls.length,
        swActive,
      };
    } catch {
      return { cachedCount: 0, totalCount: uniqueSameOriginUrls.length, swActive };
    }
  }

  // Ensure app shell HTML '/' is always stored in app-pages-cache
  try {
    const pagesCache = await caches.open(OFFLINE_PAGES_CACHE);
    const rootReq = new Request('/', { credentials: 'same-origin' });
    const existingRoot = await pagesCache.match(rootReq);
    if (!existingRoot) {
      const res = await fetch(rootReq);
      if (res.ok) {
        await pagesCache.put(rootReq, res.clone());
      }
    }
  } catch {
    // Non-fatal
  }

  let cachedCount = 0;
  try {
    const imageCache = await caches.open(OFFLINE_IMAGES_CACHE);
    for (const url of uniqueSameOriginUrls) {
      try {
        const req = new Request(url, { credentials: 'same-origin' });
        const hit = await imageCache.match(req);
        if (hit) {
          cachedCount++;
          continue;
        }
        const res = await fetch(req);
        if (res.ok) {
          await imageCache.put(req, res.clone());
          cachedCount++;
        }
      } catch {
        // Ignore single asset failure
      }
    }
    try {
      localStorage.setItem(OFFLINE_STATUS_KEY, String(cachedCount));
    } catch {
      // Ignore storage limits
    }
  } catch {
    // Ignore CacheStorage error
  }

  return {
    cachedCount,
    totalCount: uniqueSameOriginUrls.length,
    swActive,
  };
}

export function getLastOfflineCachedCount(): number {
  try {
    const raw = localStorage.getItem(OFFLINE_STATUS_KEY);
    return raw ? Number(raw) || 0 : 0;
  } catch {
    return 0;
  }
}
