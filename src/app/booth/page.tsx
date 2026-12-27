"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import StudioTopBar from "../../components/StudioTopBar";
import { useUiLocale } from "../../lib/use-ui-locale";
import { PHOTO_TYPES } from "../../lib/media";
import { captionFont, drawStrip, papers, readPhoto, type Photo } from "../../lib/booth/classic";
import { setBoothHandoff } from "../../lib/booth/handoff";
import { frames, layouts, styles, type StripStyle } from "../../lib/booth/layout";
import type { BoothFocus } from "../../lib/types";
import { copy } from "./copy";
import "./booth.scss";

export default function BoothPage() {
  const router = useRouter();
  const { locale } = useUiLocale();
  const t = copy[locale];
  const canvas = useRef<HTMLCanvasElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [style, setStyle] = useState<StripStyle>("classic");
  const [samples, setSamples] = useState<HTMLImageElement[]>([]);
  const choices = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [paper, setPaper] = useState<keyof typeof papers>("cream");
  const [caption, setCaption] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<"invalid" | "tooMany" | "error" | null>(null);
  const [result, setResult] = useState<"ready" | "long" | "error" | null>(null);
  const [url, setUrl] = useState("");
  const remaining = frames.length - photos.length;
  const selected = photos[index];
  const ratio = selected && selected.image.width / selected.image.height;
  const frame = layouts[style][index];
  const frameRatio = frame.width / frame.height;

  useEffect(() => {
    let active = true;
    const images = frames.map((_, i) => {
      const image = new Image();
      image.src = `/images/sample/photo-${i + 1}.jpg`;
      return image;
    });
    Promise.all(images.map(image => image.decode())).then(() => {
      if (active) setSamples(images);
    }).catch(() => {
      if (active) setSamples([]);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const pictures = photos.length ? photos : samples.map(image => ({ image, focus: 0.5 }));
    choices.current?.querySelectorAll("canvas").forEach((thumb, i) => {
      drawStrip(thumb, pictures, paper, "", styles[i]);
    });
  }, [photos, samples, paper]);

  useEffect(() => {
    const pictures = photos.length ? photos : samples.map(image => ({ image, focus: 0.5 }));
    const text = photos.length ? caption : t.placeholder;
    let active = true;
    document.fonts.load(captionFont(text, 48), text).then(() => {
      if (active && canvas.current) {
        setResult(drawStrip(canvas.current, pictures, paper, text, style) ? "ready" : "long");
      }
    }).catch(() => {
      if (active) setResult("error");
    });
    return () => { active = false; };
  }, [photos, samples, paper, caption, style, t.placeholder]);

  useEffect(() => () => {
    if (url) URL.revokeObjectURL(url);
  }, [url]);

  function edit() {
    setUrl("");
    setResult(null);
    setError(null);
  }

  async function choose(files: File[], replace: boolean) {
    if (!files.length) return;
    if (files.length > (replace ? 1 : remaining)) {
      setError("tooMany");
      return;
    }
    setBusy(true);
    const next = photos.slice();
    let failed = false;
    for (const file of files) {
      try {
        const photo = await readPhoto(file);
        if (replace) next[index] = photo;
        else next.push(photo);
      } catch {
        failed = true;
      }
    }
    edit();
    setPhotos(next);
    if (failed) setError("invalid");
    setBusy(false);
  }

  function move(to: number) {
    const next = photos.slice();
    [next[index], next[to]] = [next[to], next[index]];
    edit();
    setPhotos(next);
    setIndex(to);
  }

  function save() {
    if (!canvas.current || remaining || result !== "ready") return;
    setBusy(true);
    setError(null);
    try {
      canvas.current.toBlob(blob => {
        if (!canvas.current) return;
        setBusy(false);
        if (!blob) return setError("error");
        const href = URL.createObjectURL(blob);
        setUrl(href);
        const link = document.createElement("a");
        link.href = href;
        link.download = "wishbooth.png";
        link.click();
      }, "image/png");
    } catch {
      setError("error");
      setBusy(false);
    }
  }

  async function makeWish() {
    if (photos.length !== 3 || result !== "ready") return;
    setBusy(true);
    setError(null);
    try {
      const blobs = await Promise.all(
        photos.map(
          (photo) =>
            new Promise<Blob>((resolve, reject) => {
              photo.image.toBlob(
                (blob) => (blob ? resolve(blob) : reject(new Error("error"))),
                "image/jpeg",
                0.92,
              );
            }),
        ),
      );
      setBoothHandoff({
        photos: blobs,
        booth: {
          style,
          paper,
          caption: caption.trim(),
          focus: [photos[0].focus, photos[1].focus, photos[2].focus] as BoothFocus,
        },
      });
      router.push("/create");
    } catch {
      setError("error");
      setBusy(false);
    }
  }

  return (
    <>
      <StudioTopBar />
      <main className="booth">
        <figure>
          <canvas ref={canvas} width={1080} height={1920} aria-label={t.preview} />
          <figcaption>{selected ? "1080 × 1920 · PNG" : t.example}</figcaption>
        </figure>
        <section>
          <h1>{t.title}</h1>
          <fieldset disabled={busy}>
            <div ref={choices} className="styles" role="group" aria-label={t.style}>
              {styles.map(key => (
                <button key={key} aria-pressed={key === style} onClick={() => {
                  if (key !== style) { edit(); setStyle(key); }
                }}>
                  <canvas width={90} height={160} aria-hidden="true" />
                  {t[key]}
                </button>
              ))}
            </div>
            <input hidden ref={picker} type="file" accept={PHOTO_TYPES.join(",")}
              onChange={e => {
                const input = e.currentTarget;
                void choose(Array.from(input.files ?? []), !input.multiple);
                input.value = "";
              }} />
            {remaining > 0 && <>
              <p>{selected ? `${t.remaining} · ${remaining}` : t.hint}</p>
              <button className="primary" onClick={() => {
                picker.current!.multiple = true;
                picker.current!.click();
              }}>{selected ? t.add : t.choose}</button>
            </>}
            {selected && <>
              <div className="row photos">
                {photos.map((photo, i) => (
                  <button key={i} aria-pressed={i === index} onClick={() => setIndex(i)}>
                    <img alt={`${t.photo} ${i + 1}`} src={photo.thumb} />
                  </button>
                ))}
              </div>
              <div className="row">
                <button disabled={!index} onClick={() => move(index - 1)}>↑ {t.up}</button>
                <button disabled={index === photos.length - 1} onClick={() => move(index + 1)}>↓ {t.down}</button>
                <button onClick={() => {
                  picker.current!.multiple = false;
                  picker.current!.click();
                }}>{t.replace}</button>
              </div>
              {ratio !== frameRatio && <label>
                {ratio > frameRatio ? t.horizontal : t.vertical}
                <input type="range" value={Math.round(selected.focus * 100)}
                  onChange={e => {
                    edit();
                    const next = photos.slice();
                    next[index] = { ...selected, focus: e.target.valueAsNumber / 100 };
                    setPhotos(next);
                  }} />
              </label>}
              <label>{t.caption}
                <input type="text" value={caption} placeholder={t.placeholder}
                  onChange={e => { edit(); setCaption(e.target.value); }} />
              </label>
              <div className="row" role="group" aria-label={t.paper}>
                {(Object.keys(papers) as (keyof typeof papers)[]).map(key => (
                  <button key={key} style={{ background: papers[key] }} aria-pressed={paper === key}
                    onClick={() => { if (key !== paper) { edit(); setPaper(key); } }}>
                    {t[key]}
                  </button>
                ))}
              </div>
              <div className="row">
                <button className="primary" disabled={!!remaining || result !== "ready" || busy} onClick={save}>{t.save}</button>
                <button className="primary" disabled={!!remaining || result !== "ready" || busy} onClick={() => void makeWish()}>{t.makeWish}</button>
              </div>
            </>}
          </fieldset>
          <div role="status">
            {busy ? t.busy : error ? t[error] : result && result !== "ready" ? t[result] : null}
          </div>
          {url && <a href={url} target="_blank" rel="noreferrer">{t.open}</a>}
          <p className="privacy">{t.privacy}</p>
          <p className="privacy">{t.handoffNote}</p>
        </section>
      </main>
    </>
  );
}
