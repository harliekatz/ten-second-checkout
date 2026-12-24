/** The extension is for computers, so phones and tablets aren't offered it. An iPad says it's a Mac, but has a touch screen. */
export const isDesktop = () =>
  !/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) &&
  !(/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
