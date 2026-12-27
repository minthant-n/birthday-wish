const width = 968;
const height = 514;
export const frames = [56, 596, 1136].map(y => ({ x: 56, y, width, height }));

export function sourceCrop(w: number, h: number, focusX: number, focusY: number) {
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
