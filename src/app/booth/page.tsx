"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import StudioTopBar from "../../components/StudioTopBar";
import { useUiLocale } from "../../lib/use-ui-locale";
import { PHOTO_TYPES } from "../../lib/media";
import { captionFont, drawStrip, papers, readPhoto, type Photo } from "../../lib/booth/classic";
import { frames } from "../../lib/booth/layout";
import {
  VIDEO_DURATION, VIDEO_HEIGHT, VIDEO_WIDTH, VideoError,
  detectVideoSupport, recordStripVideo, runVideoTimeline,
  snapshotStrip, validateVideoBlob,
  type VideoErrorCode, type VideoSupport,
} from "../../lib/booth/video";
import { copy } from "./copy";
import "./booth.scss";

type VideoPhase = "idle" | "preview" | "recording" | "done" | "error";
type VideoNotice = VideoErrorCode | "interrupted" | "error" | null;

const noopSubscribe = () => () => {};

export default function BoothPage() {
  const { locale } = useUiLocale();
  const t = copy[locale];
  const mimeType = useSyncExternalStore(
    noopSubscribe,
    () => detectVideoSupport().mimeType,
    () => null,
  );
  const support: VideoSupport = { supported: mimeType !== null, mimeType };
  const canvas = useRef<HTMLCanvasElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const videoCanvas = useRef<HTMLCanvasElement>(null);
  const videoAbort = useRef<AbortController | null>(null);
  const videoRun = useRef(0);
  const videoProgressStep = useRef(-1);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [index, setIndex] = useState(0);
  const [paper, setPaper] = useState<keyof typeof papers>("cream");
  const [caption, setCaption] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<"invalid" | "tooMany" | "error" | null>(null);
  const [result, setResult] = useState<"ready" | "long" | "error" | null>(null);
  const [url, setUrl] = useState("");
  const [videoPhase, setVideoPhase] = useState<VideoPhase>("idle");
  const [videoProgress, setVideoProgress] = useState(0);
  const [videoError, setVideoError] = useState<VideoNotice>(null);
  const [videoUrl, setVideoUrl] = useState("");
  const [videoRequest, setVideoRequest] = useState<{ kind: "preview" | "export"; id: number } | null>(null);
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

  useEffect(() => () => {
    if (videoUrl) URL.revokeObjectURL(videoUrl);
  }, [videoUrl]);

  useEffect(() => {
    const interrupt = () => {
      if (!videoAbort.current) return;
      videoAbort.current.abort();
      videoAbort.current = null;
      videoRun.current += 1;
      videoProgressStep.current = -1;
      setVideoRequest(null);
      setVideoUrl("");
      setVideoProgress(0);
      setVideoPhase("error");
      setVideoError("interrupted");
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") interrupt();
    };
    window.addEventListener("pagehide", interrupt);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("pagehide", interrupt);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  useEffect(() => {
    if (!videoRequest) return;
    dialog.current?.showModal();
    const { kind, id } = videoRequest;
    const target = videoCanvas.current;
    const snapshot = canvas.current ? snapshotStrip(canvas.current) : null;
    if (!target || !snapshot) {
      setVideoPhase("error");
      setVideoError("error");
      return;
    }
    const controller = new AbortController();
    videoAbort.current = controller;
    const reducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const input = {
      canvas: target,
      snapshot,
      paper,
      hasCaption: !!caption.trim(),
      reducedMotion,
      signal: controller.signal,
      onProgress: (elapsed: number) => {
        if (videoRun.current !== id) return;
        const step = Math.round(elapsed * 4) / 4;
        if (step !== videoProgressStep.current) {
          videoProgressStep.current = step;
          setVideoProgress(step / VIDEO_DURATION);
        }
      },
    };
    const task = Promise.resolve().then(() =>
      kind === "preview"
        ? runVideoTimeline(input).then(() => {
            if (videoRun.current === id && !controller.signal.aborted) setVideoProgress(1);
          })
        : recordStripVideo(input)
            .then(blob => validateVideoBlob(blob, controller.signal))
            .then(({ url: encoded }) => {
              if (videoRun.current !== id || controller.signal.aborted) {
                URL.revokeObjectURL(encoded);
                return;
              }
              setVideoUrl(encoded);
              setVideoProgress(1);
              setVideoPhase("done");
            }),
    );
    void task.finally(() => {
      if (videoAbort.current === controller) videoAbort.current = null;
    }).catch(err => {
      if (videoRun.current !== id || controller.signal.aborted) return;
      setVideoPhase("error");
      setVideoError(err instanceof VideoError ? err.code : "error");
    });
    return () => {
      controller.abort();
      if (videoAbort.current === controller) videoAbort.current = null;
    };
  }, [videoRequest, paper, caption]);

  function invalidateVideo() {
    videoRun.current += 1;
    videoProgressStep.current = -1;
    videoAbort.current?.abort();
    videoAbort.current = null;
    setVideoRequest(null);
    setVideoUrl("");
    setVideoProgress(0);
    setVideoError(null);
    setVideoPhase("idle");
  }

  function edit() {
    invalidateVideo();
    setUrl("");
    setResult(null);
    setError(null);
  }

  function startVideo(kind: "preview" | "export") {
    if (!canvas.current || remaining || result !== "ready" || !support.supported) return;
    videoRun.current += 1;
    videoProgressStep.current = -1;
    videoAbort.current?.abort();
    videoAbort.current = null;
    setVideoUrl("");
    setVideoProgress(0);
    setVideoError(null);
    setVideoPhase(kind === "export" ? "recording" : "preview");
    setVideoRequest({ kind, id: videoRun.current });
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

  const videoStatus =
    videoPhase === "preview" ? (videoProgress === 1 ? t.previewDone : t.videoPlaying)
      : videoPhase === "recording" ? t.videoExporting
      : videoPhase === "done" ? t.videoDone
      : videoError === "interrupted" ? t.videoInterrupted
      : videoError === "unsupported" ? t.videoUnsupported
      : t.videoFailed;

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
          <fieldset disabled={busy || videoPhase !== "idle"}>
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
              {support.supported && !remaining && result === "ready" && (
                <button disabled={videoPhase !== "idle"} onClick={() => startVideo("preview")}>{t.previewVideo}</button>
              )}
            </>}
          </fieldset>
          <div role="status">
            {busy ? t.busy : error ? t[error] : result && result !== "ready" ? t[result]
              : !support.supported && !remaining && result === "ready" ? t.videoUnsupported : null}
          </div>
          {url && <a href={url} target="_blank" rel="noreferrer">{t.open}</a>}
          <p className="privacy">{t.privacy}</p>
        </section>
      </main>
      {videoPhase !== "idle" && (
        <dialog ref={dialog} className="booth-video" onCancel={invalidateVideo} aria-label={t.previewVideo}>
          <div className="booth-video__panel">
            <canvas ref={videoCanvas} width={VIDEO_WIDTH} height={VIDEO_HEIGHT} aria-label={t.previewVideo} />
            <div className="booth-video__details">
              <p className="booth-video__meta">{t.videoMeta}</p>
              <progress max={VIDEO_DURATION} value={Math.min(VIDEO_DURATION, videoProgress * VIDEO_DURATION)} />
              <div role="status">
                {videoPhase === "recording"
                  ? `${t.videoExporting} ${Math.round(videoProgress * VIDEO_DURATION)} / ${VIDEO_DURATION}s`
                  : videoStatus}
              </div>
              {videoPhase === "recording" && <p>{t.videoKeepOpen}</p>}
              {videoPhase === "done" && videoUrl && <>
                <a className="booth-video__download" href={videoUrl} download="wishbooth.mp4">{t.downloadVideo}</a>
                <a href={videoUrl} target="_blank" rel="noreferrer">{t.openVideo}</a>
              </>}
              <div className="row">
                <button disabled={videoPhase === "recording"} onClick={() => startVideo("preview")}>{t.replay}</button>
                <button disabled={videoPhase === "recording"} onClick={() => startVideo("export")}>{t.saveVideo}</button>
              </div>
              <div className="row">
                <button onClick={invalidateVideo}>{videoPhase === "recording" ? t.cancel : t.edit}</button>
              </div>
            </div>
          </div>
        </dialog>
      )}
    </>
  );
}
