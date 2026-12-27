"use client";

import { useEffect, useState } from "react";
import StudioTopBar from "../StudioTopBar";
import WishForm from "../create/WishForm";
import { formatUiCopy } from "../../lib/i18n";
import { isOccasion } from "../../lib/occasions";
import type { Wish } from "../../lib/types";
import { useUiLocale } from "../../lib/use-ui-locale";
import "./ManageWish.scss";

interface ManageWishProps {
  manageToken: string;
}

type LoadState =
  | { status: "loading" }
  | { status: "invalid" }
  | { status: "error" }
  | { status: "ready"; wish: Wish };

function isWish(value: unknown): value is Wish {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<Wish>;
  return (
    typeof candidate.slug === "string" &&
    typeof candidate.recipientName === "string" &&
    Array.isArray(candidate.messageParagraphs) &&
    Array.isArray(candidate.photos) &&
    (candidate.vibe === "romantic" || candidate.vibe === "bestie") &&
    (candidate.language === "en" || candidate.language === "my") &&
    (candidate.occasion === undefined || isOccasion(candidate.occasion))
  );
}

export default function ManageWish({ manageToken }: ManageWishProps) {
  const { locale, t } = useUiLocale();
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    fetch(`/api/manage/${encodeURIComponent(manageToken)}`, {
      cache: "no-store",
    })
      .then(async (response) => {
        if (!active) return;
        if (response.status === 404) {
          setState({ status: "invalid" });
          return;
        }
        if (!response.ok) {
          setState({ status: "error" });
          return;
        }
        const body: unknown = await response.json().catch(() => null);
        const wish =
          body && typeof body === "object" && "wish" in body
            ? (body as { wish?: unknown }).wish
            : null;
        if (!active) return;
        setState(isWish(wish) ? { status: "ready", wish } : { status: "error" });
      })
      .catch(() => {
        if (active) setState({ status: "error" });
      });
    return () => {
      active = false;
    };
  }, [manageToken, attempt]);

  const retry = () => {
    setState({ status: "loading" });
    setAttempt((previous) => previous + 1);
  };

  return (
    <main className="manage-page" lang={locale}>
      <StudioTopBar />
      <div className="manage-page__inner">
        <header className="manage-page__header">
          <h1 className="manage-page__title">{t.manageTitle}</h1>
        </header>

        {state.status === "loading" && (
          <section className="manage-page__card" role="status" aria-live="polite">
            <p>{t.manageLoading}</p>
          </section>
        )}

        {(state.status === "invalid" || state.status === "error") && (
          <section className="manage-page__card" role="alert">
            <h2>
              {state.status === "invalid"
                ? t.manageInvalidTitle
                : t.manageErrorTitle}
            </h2>
            <p>
              {state.status === "invalid"
                ? t.manageInvalidBody
                : t.manageErrorBody}
            </p>
            <div className="manage-page__actions">
              {state.status === "invalid" ? (
                <a
                  className="manage-page__button manage-page__button--primary"
                  href="/create"
                >
                  {t.deletedCreateLink}
                </a>
              ) : (
                <button
                  type="button"
                  className="manage-page__button manage-page__button--primary"
                  onClick={retry}
                >
                  {t.retry}
                </button>
              )}
            </div>
          </section>
        )}

        {state.status === "ready" && (
          <>
            <div className="manage-page__subheader">
              <h2>
                {formatUiCopy(t.manageEditing, {
                  name: state.wish.recipientName,
                })}
              </h2>
              <a
                className="manage-page__view-link"
                href={`/w/${encodeURIComponent(state.wish.slug)}`}
              >
                {t.manageViewLink}
              </a>
            </div>
            <WishForm
              mode="edit"
              initialWish={state.wish}
              manageToken={manageToken}
            />
          </>
        )}
      </div>
    </main>
  );
}
