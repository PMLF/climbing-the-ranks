import { SITE_URL } from "@/lib/site";
import { soundTrack } from "../sound";

/** What is written over the picture, as on the screen. */
export interface Sign {
  caption: string;
  result: string;
}

/** Best first: phones and message apps open MP4 everywhere, and WebM not always. */
const KINDS = [
  "video/mp4;codecs=avc1.640028,mp4a.40.2",
  "video/mp4;codecs=avc1.42E028,mp4a.40.2",
  "video/webm;codecs=vp9,opus",
  "video/webm",
  // Without saying what is in it, some browsers fill it with what phones do not play.
  "video/mp4",
] as const;
const LONGEST_SIDE = 1280;
const FRAMES = 30;
const BITS = 8_000_000;
/** The game, by where it is. */
const GAME = SITE_URL.replace(/^https?:\/\//, "");
/** The most of the width that words can take, with what is around them. */
const WIDEST = 0.94;

const kind = () => KINDS.find((one) => MediaRecorder.isTypeSupported(one));

export const canFilm = (): boolean =>
  typeof MediaRecorder !== "undefined" &&
  "captureStream" in HTMLCanvasElement.prototype &&
  kind() !== undefined;

/**
 * Makes a video of a picture that is being drawn, with what is heard. It never leaves the device.
 * The frames go through a canvas of its own, which keeps its size when the screen turns.
 */
export class Film {
  private readonly canvas = document.createElement("canvas");
  private readonly pen: CanvasRenderingContext2D;
  private readonly recorder: MediaRecorder;
  private readonly sound = soundTrack();
  private readonly parts: Blob[] = [];
  /** Pixels of the video for each one of the screen. */
  private readonly unit: number;
  private readonly look: CSSStyleDeclaration;
  private kept = false;
  /** The video, or null if it was given up. */
  readonly made: Promise<Blob | null>;

  /** Throws when the browser cannot make one. */
  constructor(
    private readonly source: HTMLCanvasElement,
    private readonly sign: Sign,
  ) {
    const scale = Math.min(1, LONGEST_SIDE / Math.max(source.width, source.height));
    // Video only comes in even sizes.
    const even = (side: number) => 2 * Math.round((side * scale) / 2);
    this.canvas.width = even(source.width);
    this.canvas.height = even(source.height);
    this.unit = this.canvas.width / source.clientWidth;
    this.look = getComputedStyle(source);
    this.pen = this.canvas.getContext("2d")!;
    const stream = this.canvas.captureStream(FRAMES);
    if (this.sound) stream.addTrack(this.sound.track);
    this.recorder = new MediaRecorder(stream, { mimeType: kind(), videoBitsPerSecond: BITS });
    this.recorder.ondataavailable = ({ data }) => void this.parts.push(data);
    this.made = new Promise((done) => {
      this.recorder.onstop = () => {
        for (const track of stream.getTracks()) track.stop();
        this.sound?.stop();
        const video = new Blob(this.parts, { type: this.recorder.mimeType.split(";")[0] });
        done(this.kept && video.size > 0 ? video : null);
      };
    });
    this.recorder.start();
  }

  /** Adds what has just been drawn. Has to be called right after drawing it. */
  add(settled: boolean): void {
    const { pen, canvas, unit, sign } = this;
    pen.drawImage(this.source, 0, 0, canvas.width, canvas.height);
    this.label(sign.caption, { size: 14, x: 12, y: 26, align: "left" });
    this.label(GAME, {
      size: 12,
      x: canvas.width / unit - 12,
      y: canvas.height / unit - 24,
      align: "right",
    });
    if (settled) {
      const middle = canvas.width / unit / 2;
      this.label(sign.result, {
        size: 24,
        x: middle,
        y: canvas.height / unit / 5,
        align: "center",
      });
    }
  }

  /** Dark words on a light pill, as on the screen. In pixels of the screen. */
  private label(
    words: string,
    {
      size,
      x,
      y,
      align,
    }: { size: number; x: number; y: number; align: "left" | "right" | "center" },
  ): void {
    const { pen, unit, look } = this;
    const write = (scale: number) => {
      pen.font = `700 ${size * unit * scale}px ${look.fontFamily}`;
      const wide = pen.measureText(words).width;
      return { wide, tall: size * 1.9 * unit * scale };
    };
    const whole = write(1);
    // Long words are written smaller, rather than cut.
    const { wide, tall } = write(
      Math.min(1, (this.canvas.width * WIDEST) / (whole.wide + whole.tall)),
    );
    const all = wide + tall;
    const left = x * unit - { left: 0, right: all, center: all / 2 }[align];
    pen.lineCap = "round";
    pen.lineWidth = tall;
    pen.strokeStyle = look.getPropertyValue("--color-surface");
    pen.beginPath();
    pen.moveTo(left + tall / 2, y * unit);
    pen.lineTo(left + tall / 2 + wide, y * unit);
    pen.stroke();
    pen.textBaseline = "middle";
    pen.fillStyle = look.getPropertyValue("--color-text");
    pen.fillText(words, left + tall / 2, y * unit);
  }

  finish(): void {
    this.kept = true;
    this.stop();
  }

  /** Gives it up, unless it is finished. */
  stop(): void {
    if (this.recorder.state !== "inactive") this.recorder.stop();
  }
}
