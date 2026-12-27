export const frames = [56, 596, 1136].map(y => ({ x: 56, y, width: 968, height: 514 }));

export const layouts = {
  classic: frames,
  polaroid: [
    { x: 90, y: 92, width: 736, height: 414 },
    { x: 254, y: 620, width: 736, height: 414 },
    { x: 94, y: 1142, width: 736, height: 414 },
  ],
  scrapbook: [
    { x: 86, y: 110, width: 908, height: 770 },
    { x: 76, y: 980, width: 436, height: 624 },
    { x: 568, y: 968, width: 436, height: 624 },
  ],
  minimal: [
    { x: 72, y: 80, width: 596, height: 1544 },
    { x: 686, y: 80, width: 322, height: 763 },
    { x: 686, y: 861, width: 322, height: 763 },
  ],
};
export type StripStyle = keyof typeof layouts;
export const styles = Object.keys(layouts) as StripStyle[];

export function sourceCrop(w: number, h: number, focusX: number, focusY: number, { width, height } = frames[0]) {
  const scale = Math.min(w / width, h / height);
  const cropWidth = Math.min(w, width * scale);
  const cropHeight = Math.min(h, height * scale);
  return {
    x: (w - cropWidth) * focusX,
    y: (h - cropHeight) * focusY,
    width: cropWidth,
    height: cropHeight,
  };
}
