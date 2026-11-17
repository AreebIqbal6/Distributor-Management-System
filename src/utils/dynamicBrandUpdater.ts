/**
 * Dynamic Brand, Favicon, and PWA Manifest Updater
 * Automatically refreshes the browser tab title, favicon, apple-touch-icon,
 * and PWA manifest link across phones and desktop browsers when the app
 * starts or updates to a new version.
 */

export function updateDynamicBrandAndIcons(
  storeName: string = 'Distributor Management System',
  logoUrl: string = '/logo_transparent.png',
  version: string = '0.5.87'
) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const cleanName = (!storeName || storeName.toLowerCase().includes('shaheen'))
    ? 'Distributor Management System'
    : storeName;

  const cleanLogo = (!logoUrl || logoUrl.toLowerCase().includes('shaheen') || logoUrl === '/logo_old.png')
    ? '/logo_transparent.png'
    : logoUrl;

  // 1. Update Document Title
  const path = window.location.pathname;
  let titlePrefix = cleanName;
  if (path.startsWith('/admin')) {
    titlePrefix = `Admin Dashboard | ${cleanName}`;
  } else if (path === '/booker') {
    titlePrefix = `Shop | ${cleanName}`;
  } else if (path.startsWith('/receipt')) {
    titlePrefix = `Receipt | ${cleanName}`;
  } else if (path.startsWith('/report')) {
    titlePrefix = `Report | ${cleanName}`;
  } else if (path === '/select-role') {
    titlePrefix = `Login | ${cleanName}`;
  }
  document.title = titlePrefix;

  // 2. Cache-busted timestamp for favicon and touch icons
  const versionParam = `v=${version}&t=${Date.now()}`;
  const iconHref = cleanLogo.includes('?') ? `${cleanLogo}&${versionParam}` : `${cleanLogo}?${versionParam}`;

  // 3. Update all favicon and icon tags
  const iconSelectors = [
    'link[rel="icon"]',
    'link[rel="shortcut icon"]',
    'link[rel="apple-touch-icon"]',
    'link[rel="apple-touch-icon-precomposed"]'
  ];

  iconSelectors.forEach(selector => {
    let elem = document.querySelector(selector) as HTMLLinkElement | null;
    if (!elem) {
      elem = document.createElement('link');
      elem.rel = selector.replace('link[rel="', '').replace('"]', '');
      document.head.appendChild(elem);
    }
    elem.href = iconHref;
  });

  // 4. Update Web Manifest link with cache-busting version so mobile browsers re-fetch it
  const manifestElem = document.querySelector('link[rel="manifest"]') as HTMLLinkElement | null;
  if (manifestElem) {
    const isModeAdmin = path.startsWith('/admin');
    const baseManifest = isModeAdmin ? '/manifest-admin.json' : '/manifest.webmanifest';
    manifestElem.href = `${baseManifest}?v=${version}`;
  }
}
