/** iPhone, iPad (including iPadOS, which reports itself as a Mac) and iPod touch. */
export function isIos(userAgent: string, platform: string, maxTouchPoints: number): boolean {
  if (/iPad|iPhone|iPod/.test(userAgent)) return true;
  return platform === 'MacIntel' && maxTouchPoints > 1;
}

/** Safari itself: the iOS browsers made by others carry their own token in the user agent. */
export function isIosSafari(userAgent: string, platform: string, maxTouchPoints: number): boolean {
  return (
    isIos(userAgent, platform, maxTouchPoints) && /Safari/.test(userAgent) && !/CriOS|FxiOS|EdgiOS|OPiOS|GSA/.test(userAgent)
  );
}
