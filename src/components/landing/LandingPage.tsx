"use client";

import type { CSSProperties } from "react";
import Link from "next/link";
import { LIVE_EXAMPLE_PATH } from "../../lib/examples";
import { LANDING_COPY } from "../../lib/landing-copy";
import { useUiLocale } from "../../lib/use-ui-locale";
import { VIBE_IDS, VIBES } from "../../lib/vibes";
import StudioTopBar from "../StudioTopBar";
import "./LandingPage.scss";

const SWATCH_KEYS = ["cream", "blush", "mutedRose", "gold", "rose"] as const;

function vibeStyle(vibeId: (typeof VIBE_IDS)[number]): CSSProperties {
  const colors = VIBES[vibeId].colors;
  return {
    "--vibe-cream": colors.cream,
    "--vibe-blush": colors.blush,
    "--vibe-rose": colors.rose,
    "--vibe-gold": colors.gold,
    "--vibe-muted": colors.mutedRose,
    "--vibe-gradient-end": colors.pageGradientEnd,
  } as CSSProperties;
}

export default function LandingPage() {
  const { locale } = useUiLocale();
  const copy = LANDING_COPY[locale];

  return (
    <div className={`landing landing--${locale}`} lang={locale}>
      <StudioTopBar showCreateCta />

      <main>
        <section className="landing__hero">
          <div className="landing__container landing__hero-grid">
            <div className="landing__hero-copy">
              <p className="landing__eyebrow">{copy.hero.eyebrow}</p>
              <h1 className="landing__headline">
                <span className="landing__headline-lead">
                  {copy.hero.headlineLead}
                </span>
                <span className="landing__headline-accent">
                  {copy.hero.headlineAccent}
                </span>
              </h1>
              <p className="landing__hero-subcopy">{copy.hero.subcopy}</p>
              <div className="landing__hero-actions">
                <Link className="landing__btn" href="/create">
                  {copy.hero.primaryCta}
                </Link>
                <Link
                  className="landing__btn landing__btn--secondary"
                  href={LIVE_EXAMPLE_PATH}
                >
                  {copy.hero.liveExampleCta}
                </Link>
                <Link className="landing__btn landing__btn--secondary" href="/booth">
                  {copy.hero.boothCta}
                </Link>
              </div>
              <p className="landing__hero-footnote">{copy.hero.footnote}</p>
            </div>

            <div
              className="landing__hero-art"
              role="img"
              aria-label={copy.hero.visualAlt}
            >
              <span className="landing__art-halo" aria-hidden="true" />
              <img
                className="landing__art-lily"
                src="/images/lily-bg.jpg"
                alt=""
              />
              <div className="landing__art-photo" aria-hidden="true">
                <img src="/images/cd-cover.jpg" alt="" />
              </div>
              <div className="landing__art-envelope" aria-hidden="true">
                <span className="landing__art-tag">{copy.hero.visualTag}</span>
                <span className="landing__art-flap" />
                <span className="landing__art-seal" />
              </div>
              <img
                className="landing__art-lettering"
                src="/images/hero.png"
                alt=""
              />
            </div>
          </div>
        </section>

        <section className="landing__section landing__how" id="how-it-works">
          <div className="landing__container">
            <div className="landing__section-head">
              <p className="landing__eyebrow">{copy.how.eyebrow}</p>
              <h2>{copy.how.heading}</h2>
              <p className="landing__section-subcopy">{copy.how.subcopy}</p>
            </div>
            <ol className="landing__steps">
              {copy.how.steps.map((step, index) => (
                <li className="landing__step" key={step.title}>
                  <span className="landing__step-number" aria-hidden="true">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <h3>{step.title}</h3>
                  <p>{step.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="landing__section landing__vibes" id="vibes">
          <div className="landing__container">
            <div className="landing__section-head">
              <p className="landing__eyebrow">{copy.vibes.eyebrow}</p>
              <h2>{copy.vibes.heading}</h2>
              <p className="landing__section-subcopy">{copy.vibes.subcopy}</p>
            </div>

            <div className="landing__vibe-grid">
              {VIBE_IDS.map((vibeId) => {
                const vibe = VIBES[vibeId];
                const starter =
                  vibe.defaultMessages[locale][0].split(/\n\s*\n/)[0] ?? "";
                const vibeName = vibe.name[locale];
                return (
                  <Link
                    className="landing__vibe-card"
                    key={vibeId}
                    href={`/create?vibe=${vibeId}`}
                    style={vibeStyle(vibeId)}
                    aria-label={copy.vibes.cardLinkLabel.replace(
                      "{vibe}",
                      vibeName,
                    )}
                  >
                    <div className="landing__vibe-top">
                      <span className="landing__vibe-bloom" aria-hidden="true" />
                      <div
                        className="landing__swatches"
                        aria-label={copy.vibes.swatchesLabel}
                      >
                        {SWATCH_KEYS.map((key) => (
                          <span
                            key={key}
                            className="landing__swatch"
                            style={{
                              backgroundColor: vibe.colors[key],
                            }}
                          />
                        ))}
                      </div>
                    </div>
                    <h3>{vibeName}</h3>
                    <p className="landing__vibe-tagline">{vibe.tagline[locale]}</p>
                    <div className="landing__vibe-note">
                      <span className="landing__vibe-note-label">
                        {copy.vibes.starterLabel}
                      </span>
                      <p>{starter}</p>
                    </div>
                    <span className="landing__vibe-action">
                      {copy.vibes.cardAffordance.replace("{vibe}", vibeName)}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        <section className="landing__section landing__trust">
          <div className="landing__container">
            <h2 className="landing__trust-heading">{copy.trust.heading}</h2>
            <div className="landing__trust-grid">
              {copy.trust.notes.map((note) => (
                <div className="landing__note" key={note.title}>
                  <span className="landing__note-icon" aria-hidden="true" />
                  <h3>{note.title}</h3>
                  <p>{note.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="landing__section landing__faq" id="faq">
          <div className="landing__container landing__faq-layout">
            <div className="landing__section-head">
              <p className="landing__eyebrow">{copy.faq.eyebrow}</p>
              <h2>{copy.faq.heading}</h2>
            </div>
            <div className="landing__faq-list">
              {copy.faq.items.map((item) => (
                <details className="landing__faq-item" key={item.question}>
                  <summary>{item.question}</summary>
                  <p>{item.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="landing__final">
          <div className="landing__container">
            <div className="landing__final-card">
              <h2>{copy.finalCta.heading}</h2>
              <p>{copy.finalCta.body}</p>
              <Link className="landing__btn" href="/create">
                {copy.finalCta.button}
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="landing__footer">
        <div className="landing__container landing__footer-inner">
          <p>{copy.footer.madeWith}</p>
          <p>{copy.footer.tagline}</p>
        </div>
      </footer>
    </div>
  );
}
