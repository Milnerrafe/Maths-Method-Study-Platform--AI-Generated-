export function isSafariBrowser() {
  if (typeof navigator === 'undefined') return false;
  const userAgent = navigator.userAgent;
  return /Safari/.test(userAgent) && !/(Chrome|Chromium|Edg|OPR|CriOS|FxiOS|Android)/.test(userAgent);
}

export function artworkSource(svgSource, pngSource) {
  return isSafariBrowser() ? pngSource : svgSource;
}
