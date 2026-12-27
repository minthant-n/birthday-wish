"use client";

import { useEffect, useRef, useState } from "react";
import StudioTopBar from "../../components/StudioTopBar";
import { useUiLocale } from "../../lib/use-ui-locale";
import { PHOTO_TYPES } from "../../lib/media";
import { captionFont, drawStrip, papers, readPhoto, type Photo } from "../../lib/booth/classic";
import { frames } from "../../lib/booth/layout";
import { copy } from "./copy";
import "./booth.scss";

export default function BoothPage() {
  const { locale } = useUiLocale();
  const t = copy[locale];
  const canvas = useRef<HTMLCanvasElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const [photos, setPhotos] = useState<Photo[]>([]);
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
  const frameRatio = frames[0].width / frames[0].height;

  useEffect(() => {
    if (!photos.length) return;
    let active = true;
    document.fonts.load(captionFont(caption, 48), caption).then(() => {
      if (active && canvas.current) {
        setResult(drawStrip(canvas.current, photos, paper, caption) ? "ready" : "long");
      }
    }).catch(() => {
      if (active) setResult("error");
    });
    return () => { active = false; };
  }, [photos, paper, caption]);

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

  return (
    <>
      <StudioTopBar />
      <main className="booth">
        <figure>
          {selected ? (
            <canvas ref={canvas} width={1080} height={1920} aria-label={t.preview} />
          ) : (
            <div className="booth-example">
              {[1, 2, 3].map(n => <img key={n} alt="" src={`/images/sample/photo-${n}.jpg`} />)}
              <span>{t.placeholder}</span>
            </div>
          )}
          <figcaption>{selected ? "1080 × 1920 · PNG" : t.example}</figcaption>
        </figure>
        <section>
          <h1>{t.title}</h1>
          <fieldset disabled={busy}>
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
              <button className="primary" disabled={!!remaining || result !== "ready"} onClick={save}>{t.save}</button>
            </>}
          </fieldset>
          <div role="status">
            {busy ? t.busy : error ? t[error] : result && result !== "ready" ? t[result] : null}
          </div>
          {url && <a href={url} target="_blank" rel="noreferrer">{t.open}</a>}
          <p className="privacy">{t.privacy}</p>
        </section>
      </main>
    </>
  );
}
