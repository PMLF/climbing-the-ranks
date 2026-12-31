/** What a drawing gets from the page, which a picture has to take along. */
const LOOKS = ["fill", "stroke", "color"] as const;

/** Makes a PNG of a drawing on the page, as it is seen there and in its own size. */
export async function pictureOf(drawing: SVGSVGElement): Promise<Blob> {
  const copy = drawing.cloneNode(true) as SVGSVGElement;
  const parts = [drawing, ...drawing.querySelectorAll<SVGElement>("[class]")];
  const copies = [copy, ...copy.querySelectorAll<SVGElement>("[class]")];
  parts.forEach((part, index) => {
    const looks = getComputedStyle(part);
    for (const look of LOOKS) copies[index]!.setAttribute(look, looks.getPropertyValue(look));
    copies[index]!.removeAttribute("class");
  });
  const { width, height } = drawing.viewBox.baseVal;
  const text = new XMLSerializer().serializeToString(copy);
  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(text)}`;
  await image.decode();
  const canvas = document.createElement("canvas");
  Object.assign(canvas, { width, height });
  canvas.getContext("2d")!.drawImage(image, 0, 0, width, height);
  return new Promise((done, failed) =>
    canvas.toBlob((blob) => (blob ? done(blob) : failed(new Error("No picture"))), "image/png"),
  );
}
