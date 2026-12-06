/** Works out whether black or white text is easier to read on a colour. */
export function readableOn(hex: string): string {
  const value = hex.replace("#", "");
  const channel = (start: number) => {
    const part = parseInt(value.slice(start, start + 2), 16) / 255;
    return part <= 0.03928 ? part / 12.92 : Math.pow((part + 0.055) / 1.055, 2.4);
  };
  const luminance = 0.2126 * channel(0) + 0.7152 * channel(2) + 0.0722 * channel(4);
  return luminance > 0.35 ? "#111111" : "#ffffff";
}
