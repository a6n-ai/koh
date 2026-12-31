// Video files of one loop, made in the browser: the server has no video encoder.
import font from "@fontsource-variable/geist/files/geist-latin-wght-normal.woff2?url";
import { draw, loopSeconds, sized, type Loaded, type Picks } from "./avatar";
import type { Measure } from "./render";
import { zip } from "./zip";

export type Kind = "frames" | "webm" | "mp4";
export const KINDS: Record<Kind, { label: string; ext: string }> = {
  frames: { label: "PNG frames (.zip)", ext: "zip" },
  webm: { label: "WebM", ext: "webm" },
  mp4: { label: "MP4", ext: "mp4" },
};
const FPS = 30;

// An SVG drawn as an image cannot use the page's fonts, so letters carry theirs.
async function fontFace(): Promise<string> {
  const data = await (await fetch(font)).blob();
  const url = await new Promise<string>((done) => {
    const reader = new FileReader();
    reader.onload = () => done(reader.result as string);
    reader.readAsDataURL(data);
  });
  return `<style>@font-face{font-family:Geist;font-weight:100 900;src:url(${url}) format("woff2")}</style>`;
}

function measurer(): { box: Measure; done: () => void } {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("style", "position:absolute;width:0;height:0;overflow:hidden");
  document.body.append(svg);
  return {
    box: (markup) => {
      svg.innerHTML = `<g>${markup}</g>`;
      return (svg.firstElementChild as SVGGElement).getBBox();
    },
    done: () => svg.remove(),
  };
}

export async function exportVideo(style: Loaded, picks: Picks, kind: Kind, size: number, progress: (done: number) => void): Promise<Blob> {
  const loop = loopSeconds(style, picks);
  const count = Math.round(loop * FPS);
  const canvas = Object.assign(document.createElement("canvas"), { width: size, height: size });
  const context = canvas.getContext("2d")!;
  // MP4 has no transparency to offer. Kit and Mono are their background: without it they turn into black marks.
  const transparent = kind !== "mp4" && !["icon", "initials"].some((part) => part in style.def.components);
  const { box, done } = measurer();
  let face: string | undefined;

  async function paint(i: number) {
    let svg = sized(draw(style, { ...picks, t: ((i * loop) / count).toFixed(3) }, { box, transparent }), size);
    if (svg.includes("<text")) svg = svg.replace("<defs>", `${(face ??= await fontFace())}<defs>`);
    const image = new Image();
    image.src = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    try {
      await image.decode();
      context.clearRect(0, 0, size, size);
      if (kind === "mp4") {
        context.fillStyle = "#fff";
        context.fillRect(0, 0, size, size);
      }
      context.drawImage(image, 0, 0, size, size);
    } finally {
      URL.revokeObjectURL(image.src);
    }
    progress((i + 1) / count);
  }

  try {
    if (kind === "frames") {
      const files: [string, Uint8Array][] = [];
      for (let i = 0; i < count; i++) {
        await paint(i);
        const png = await new Promise<Blob>((ok, fail) => canvas.toBlob((b) => (b ? ok(b) : fail(new Error("could not write a frame"))), "image/png"));
        files.push([`${String(i).padStart(4, "0")}.png`, new Uint8Array(await png.arrayBuffer())]);
      }
      return zip(files);
    }
    const { BufferTarget, CanvasSource, Mp4OutputFormat, Output, QUALITY_HIGH, WebMOutputFormat, canEncodeVideo } = await import("mediabunny");
    const codec = kind === "webm" ? "vp9" : "avc";
    if (!(await canEncodeVideo(codec, { width: size, height: size }))) throw new Error("This browser cannot make that format. Try Chrome, or take the PNG frames.");
    const target = new BufferTarget();
    const output = new Output({ format: kind === "webm" ? new WebMOutputFormat() : new Mp4OutputFormat(), target });
    const source = new CanvasSource(canvas, { codec, bitrate: QUALITY_HIGH, ...(transparent && { alpha: "keep" as const }) });
    output.addVideoTrack(source, { frameRate: FPS });
    await output.start();
    for (let i = 0; i < count; i++) {
      await paint(i);
      await source.add(i / FPS, 1 / FPS);
    }
    await output.finalize();
    return new Blob([target.buffer!], { type: `video/${kind}` });
  } finally {
    done();
  }
}
