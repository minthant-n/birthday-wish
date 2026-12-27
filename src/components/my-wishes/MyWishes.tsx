"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import StudioTopBar from "../StudioTopBar";
import { formatUiCopy } from "../../lib/i18n";
import {
  browserStorage,
  publicWishPath,
  publicWishUrl,
  readManagedWishes,
  removeManagedWish,
  type ManagedWishEntry,
  type ManagedWishesRead,
} from "../../lib/managed-wishes";
import { MY_WISHES_COPY } from "../../lib/my-wishes-copy";
import type { Locale, Wish } from "../../lib/types";
import { useUiLocale } from "../../lib/use-ui-locale";
import "./MyWishes.scss";

type DetailState =
  | { status: "loading" }
  | { status: "ready"; wish: Wish }
  | { status: "gone" }
  | { status: "error" };

const noopSubscribe = () => () => {};
const getNativeShareSnapshot = () => typeof navigator.share === "function";
const getNativeShareServerSnapshot = () => false;

function isWish(value: unknown): value is Wish {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<Wish>;
  return (
    typeof candidate.slug === "string" &&
    typeof candidate.recipientName === "string" &&
    typeof candidate.senderName === "string" &&
    (candidate.vibe === "romantic" || candidate.vibe === "bestie") &&
    (candidate.language === "en" || candidate.language === "my") &&
    Array.isArray(candidate.messageParagraphs) &&
    Array.isArray(candidate.photos) &&
    (candidate.coverUrl === null ||
      candidate.coverUrl === undefined ||
      typeof candidate.coverUrl === "string") &&
    typeof candidate.createdAt === "string"
  );
}

function formatWishDate(value: string, locale: Locale): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  try {
    return new Intl.DateTimeFormat(locale === "my" ? "my-MM" : "en", {
      dateStyle: "medium",
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to the textarea fallback.
  }
  try {
    const field = document.createElement("textarea");
    field.value = text;
    field.setAttribute("readonly", "");
    field.style.position = "fixed";
    field.style.opacity = "0";
    document.body.appendChild(field);
    field.select();
    const copied = document.execCommand("copy");
    document.body.removeChild(field);
    return copied;
  } catch {
    return false;
  }
}

function openDialog(dialog: HTMLDialogElement | null) {
  dialog?.showModal();
}

export default function MyWishes() {
  const { locale, t } = useUiLocale();
  const copy = MY_WISHES_COPY[locale];
  const [read, setRead] = useState<ManagedWishesRead | { status: "loading" }>({
    status: "loading",
  });
  const [entries, setEntries] = useState<ManagedWishEntry[]>([]);
  const [details, setDetails] = useState<Record<string, DetailState>>({});
  const [origin, setOrigin] = useState("");
  const [pendingDelete, setPendingDelete] = useState<{
    entry: ManagedWishEntry;
    name: string;
  } | null>(null);
  const [deletingKey, setDeletingKey] = useState<string | null>(null);
  const [actionErrors, setActionErrors] = useState<Record<string, string>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const mountedRef = useRef(true);
  const copyTimerRef = useRef<number | null>(null);
  const nativeShareSupported = useSyncExternalStore(
    noopSubscribe,
    getNativeShareSnapshot,
    getNativeShareServerSnapshot,
  );

  const loadDetails = useCallback(async (entry: ManagedWishEntry) => {
    const key = entry.manageToken;
    setDetails((previous) => ({
      ...previous,
      [key]: { status: "loading" },
    }));
    let next: DetailState;
    try {
      const response = await fetch(`/api/manage/${encodeURIComponent(key)}`, {
        cache: "no-store",
      });
      if (response.status === 404) {
        next = { status: "gone" };
      } else if (!response.ok) {
        next = { status: "error" };
      } else {
        const body: unknown = await response.json().catch(() => null);
        const wish =
          body && typeof body === "object" && "wish" in body
            ? (body as { wish?: unknown }).wish
            : null;
        next = isWish(wish) ? { status: "ready", wish } : { status: "error" };
      }
    } catch {
      next = { status: "error" };
    }
    if (mountedRef.current) {
      setDetails((previous) => ({ ...previous, [key]: next }));
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    let cancelled = false;
    void (async () => {
      await Promise.resolve();
      if (cancelled) return;
      setOrigin(window.location.origin);
      const result = readManagedWishes(browserStorage);
      setRead(result);
      if (result.status === "ok") {
        setEntries(result.entries);
        for (const entry of result.entries) void loadDetails(entry);
      }
    })();
    return () => {
      cancelled = true;
      mountedRef.current = false;
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, [loadDetails]);

  const clearActionError = (key: string) => {
    setActionErrors((previous) => {
      if (!(key in previous)) return previous;
      const next = { ...previous };
      delete next[key];
      return next;
    });
  };

  const handleCopy = async (entry: ManagedWishEntry, wish: Wish) => {
    const key = entry.manageToken;
    const copiedOk = await copyToClipboard(
      publicWishUrl(wish.slug, window.location.origin),
    );
    if (!mountedRef.current) return;
    if (!copiedOk) {
      setActionErrors((previous) => ({
        ...previous,
        [key]: copy.copyError,
      }));
      return;
    }
    clearActionError(key);
    const message = formatUiCopy(copy.copiedNotice, {
      name: wish.recipientName,
    });
    setCopiedKey(key);
    setNotice(message);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => {
      if (!mountedRef.current) return;
      setCopiedKey((current) => (current === key ? null : current));
      setNotice((current) => (current === message ? "" : current));
    }, 2500);
  };

  const handleShare = async (wish: Wish) => {
    if (!nativeShareSupported) return;
    try {
      await navigator.share({
        title: formatUiCopy(copy.shareTitle, { name: wish.recipientName }),
        url: publicWishUrl(wish.slug, window.location.origin),
      });
    } catch {
      // Share sheet dismissed or unsupported target; the link stays on the card.
    }
  };

  const handleDelete = async (entry: ManagedWishEntry, name: string) => {
    const key = entry.manageToken;
    setDeletingKey(key);
    clearActionError(key);
    let removed = false;
    try {
      const response = await fetch(`/api/manage/${encodeURIComponent(key)}`, {
        method: "DELETE",
      });
      if (!response.ok && response.status !== 404) {
        throw new Error("delete_failed");
      }
      const saved = removeManagedWish(browserStorage, key);
      if (!saved && mountedRef.current) {
        setDetails((previous) => ({ ...previous, [key]: { status: "gone" } }));
        setNotice(copy.storageUnavailableTitle);
        return;
      }
      removed = true;
    } catch {
      if (mountedRef.current) {
        setActionErrors((previous) => ({
          ...previous,
          [key]: copy.deleteError,
        }));
      }
    } finally {
      if (mountedRef.current) setDeletingKey(null);
    }
    if (!removed || !mountedRef.current) return;
    setEntries((previous) =>
      previous.filter((item) => item.manageToken !== key),
    );
    setDetails((previous) => {
      const next = { ...previous };
      delete next[key];
      return next;
    });
    setCopiedKey((current) => (current === key ? null : current));
    setNotice(formatUiCopy(copy.deletedNotice, { name }));
  };

  const handleRemoveEntry = (entry: ManagedWishEntry) => {
    if (!removeManagedWish(browserStorage, entry.manageToken)) {
      setNotice(copy.storageUnavailableTitle);
      return;
    }
    setEntries((previous) =>
      previous.filter((item) => item.manageToken !== entry.manageToken),
    );
    setDetails((previous) => {
      const next = { ...previous };
      delete next[entry.manageToken];
      return next;
    });
    setNotice(copy.removedNotice);
  };

  const renderCard = (entry: ManagedWishEntry) => {
    const key = entry.manageToken;
    const detail = details[key] ?? { status: "loading" };
    const error = actionErrors[key];
    const deleting = deletingKey === key;

    if (detail.status === "loading") {
      return (
        <li
          key={key}
          className="my-wishes__card my-wishes__card--loading"
          aria-busy="true"
        >
          <div className="my-wishes__card-main">
            <div
              className="my-wishes__cover my-wishes__cover--placeholder"
              aria-hidden="true"
            />
            <div className="my-wishes__info">
              <p className="my-wishes__meta">{copy.loading}</p>
            </div>
          </div>
        </li>
      );
    }

    if (detail.status === "gone") {
      return (
        <li key={key} className="my-wishes__card">
          <div className="my-wishes__card-main">
            <div
              className="my-wishes__cover my-wishes__cover--placeholder"
              aria-hidden="true"
            >
              ♥
            </div>
            <div className="my-wishes__info">
              <h2 className="my-wishes__name">{copy.goneTitle}</h2>
              <p className="my-wishes__meta">{copy.goneBody}</p>
            </div>
          </div>
          <div className="my-wishes__actions">
            <button
              type="button"
              className="my-wishes__button"
              onClick={() => handleRemoveEntry(entry)}
            >
              {copy.removeFromList}
            </button>
          </div>
        </li>
      );
    }

    if (detail.status === "error") {
      return (
        <li key={key} className="my-wishes__card">
          <div className="my-wishes__card-main">
            <div
              className="my-wishes__cover my-wishes__cover--placeholder"
              aria-hidden="true"
            >
              ♥
            </div>
            <div className="my-wishes__info">
              <h2 className="my-wishes__name">{copy.loadErrorTitle}</h2>
              <p className="my-wishes__meta">{copy.loadErrorBody}</p>
            </div>
          </div>
          <div className="my-wishes__actions">
            <button
              type="button"
              className="my-wishes__button my-wishes__button--primary"
              onClick={() => {
                clearActionError(key);
                void loadDetails(entry);
              }}
            >
              {copy.retry}
            </button>
            <Link
              className="my-wishes__button"
              href={`/manage/${encodeURIComponent(key)}`}
            >
              {copy.edit}
            </Link>
          </div>
        </li>
      );
    }

    const { wish } = detail;
    const coverUrl = wish.coverUrl || wish.photos[0]?.url || null;
    const dateLabel = formatWishDate(entry.createdAt || wish.createdAt, locale);
    const path = publicWishPath(wish.slug);
    const url = origin ? publicWishUrl(wish.slug, origin) : path;
    const copied = copiedKey === key;

    return (
      <li key={key} className="my-wishes__card">
        <div className="my-wishes__card-main">
          <div className="my-wishes__cover">
            {coverUrl ? (
              <img
                src={coverUrl}
                alt=""
                onError={(event) => {
                  event.currentTarget.hidden = true;
                }}
              />
            ) : (
              <span aria-hidden="true">♥</span>
            )}
          </div>
          <div className="my-wishes__info">
            <h2 className="my-wishes__name">{wish.recipientName}</h2>
            {wish.senderName.trim() ? (
              <p className="my-wishes__from">
                {formatUiCopy(copy.from, { name: wish.senderName })}
              </p>
            ) : null}
            {dateLabel ? (
              <p className="my-wishes__meta">
                {formatUiCopy(copy.createdOn, { date: dateLabel })}
              </p>
            ) : null}
            <p className="my-wishes__link">
              <span className="my-wishes__link-label">
                {copy.publicLinkLabel}
              </span>
              <span className="my-wishes__link-url">{url}</span>
            </p>
          </div>
        </div>
        <div className="my-wishes__actions">
          <a
            className="my-wishes__button my-wishes__button--primary"
            href={path}
            target="_blank"
            rel="noreferrer"
            aria-label={formatUiCopy(copy.openWishAria, {
              name: wish.recipientName,
            })}
          >
            {copy.openWish}
          </a>
          <button
            type="button"
            className="my-wishes__button"
            onClick={() => void handleCopy(entry, wish)}
            aria-label={formatUiCopy(copy.copyLinkAria, {
              name: wish.recipientName,
            })}
          >
            {copied ? copy.copied : copy.copyLink}
          </button>
          {nativeShareSupported && (
            <button
              type="button"
              className="my-wishes__button"
              onClick={() => void handleShare(wish)}
              aria-label={formatUiCopy(copy.shareAria, {
                name: wish.recipientName,
              })}
            >
              {copy.share}
            </button>
          )}
          <Link
            className="my-wishes__button"
            href={`/manage/${encodeURIComponent(key)}`}
            aria-label={formatUiCopy(copy.editAria, {
              name: wish.recipientName,
            })}
          >
            {copy.edit}
          </Link>
          <button
            type="button"
            className="my-wishes__button my-wishes__button--danger"
            disabled={deletingKey !== null}
            aria-haspopup="dialog"
            onClick={() => setPendingDelete({ entry, name: wish.recipientName })}
            aria-label={formatUiCopy(copy.deleteAria, {
              name: wish.recipientName,
            })}
          >
            {deleting ? copy.deleting : copy.delete}
          </button>
        </div>
        {error ? (
          <p className="my-wishes__error" role="alert">
            {error}
          </p>
        ) : null}
      </li>
    );
  };

  return (
    <>
      <StudioTopBar showCreateCta />
      <main className={`my-wishes my-wishes--${locale}`} lang={locale}>
        <div className="my-wishes__inner">
          <header className="my-wishes__header">
            <h1 className="my-wishes__title">{copy.title}</h1>
            <p className="my-wishes__subtitle">{copy.subtitle}</p>
            <p className="my-wishes__privacy">{copy.privacyNote}</p>
          </header>

          <p className="my-wishes__notice" role="status" aria-live="polite">
            {notice}
          </p>

          {read.status === "loading" && (
            <section
              className="my-wishes__state"
              role="status"
              aria-live="polite"
            >
              <p>{copy.loading}</p>
            </section>
          )}

          {(read.status === "unavailable" || read.status === "invalid") && (
            <section className="my-wishes__state" role="alert">
              <h2>
                {read.status === "unavailable"
                  ? copy.storageUnavailableTitle
                  : copy.storageInvalidTitle}
              </h2>
              <p>
                {read.status === "unavailable"
                  ? copy.storageUnavailableBody
                  : copy.storageInvalidBody}
              </p>
              <div className="my-wishes__state-actions">
                <Link
                  className="my-wishes__button my-wishes__button--primary"
                  href="/create"
                >
                  {copy.createCta}
                </Link>
              </div>
            </section>
          )}

          {read.status === "ok" && entries.length === 0 && (
            <section className="my-wishes__state">
              <h2>{copy.emptyTitle}</h2>
              <p>{copy.emptyBody}</p>
              <div className="my-wishes__state-actions">
                <Link
                  className="my-wishes__button my-wishes__button--primary"
                  href="/create"
                >
                  {copy.createCta}
                </Link>
              </div>
            </section>
          )}

          {read.status === "ok" && entries.length > 0 && (
            <ul className="my-wishes__list">{entries.map(renderCard)}</ul>
          )}
        </div>
        {pendingDelete && (
          <dialog
            ref={openDialog}
            className="my-wishes__dialog"
            aria-labelledby="delete-wish-title"
            aria-describedby="delete-wish-warning"
            onClose={() => setPendingDelete(null)}
          >
            <h2 id="delete-wish-title">
              {formatUiCopy(copy.confirmDelete, { name: pendingDelete.name })}
            </h2>
            <p id="delete-wish-warning">{copy.deleteWarning}</p>
            <form method="dialog" className="my-wishes__actions">
              <button className="my-wishes__button" type="submit">
                {t.cancel}
              </button>
              <button
                className="my-wishes__button my-wishes__button--confirm"
                type="submit"
                onClick={() => void handleDelete(pendingDelete.entry, pendingDelete.name)}
              >
                {copy.delete}
              </button>
            </form>
          </dialog>
        )}
      </main>
    </>
  );
}
