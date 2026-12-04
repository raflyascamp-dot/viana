// Canvas text cannot read CSS variables, so resolve the app font (Inter, loaded
// by next/font in app/layout.tsx as --font-inter) at draw time.
export function canvasFont(weight: number, sizePx: number): string {
  let family = "";
  if (typeof document !== "undefined") {
    family = getComputedStyle(document.documentElement)
      .getPropertyValue("--font-inter")
      .trim();
  }
  return `${weight} ${sizePx}px ${family || "Inter"}, system-ui, sans-serif`;
}
