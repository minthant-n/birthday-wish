"use client";

import type { ComponentType } from "react";
import Link from "next/link";
import { LIVE_EXAMPLE_PATH } from "../../lib/examples";
import type { LandingCopy } from "../../lib/landing-copy";
import { LANDING_COPY } from "../../lib/landing-copy";
import type { Occasion, VibeId } from "../../lib/types";
import { useUiLocale } from "../../lib/use-ui-locale";
import { VIBE_IDS, VIBES } from "../../lib/vibes";
import StudioTopBar from "../StudioTopBar";
import {
  ArrowRightIcon,
  Bloom,
  CakeIcon,
  CameraIcon,
  CapIcon,
  EnvelopeIcon,
  FinaleArt,
  FriendsIcon,
  GiftIcon,
  HeartIcon,
  HeroArt,
  ImageIcon,
  LockIcon,
  MusicIcon,
  PhotoExperienceArt,
  QuoteIcon,
  RingsIcon,
  SparkleIcon,
  UserIcon,
} from "./LandingArt";
import "./LandingPage.scss";

const SWATCH_KEYS = ["cream", "blush", "rose", "gold", "mutedRose"] as const;

const OCCASION_ART: Record<
  Occasion,
  { tint: string; ink: string; Icon: ComponentType<{ className?: string }> }
> = {
  birthday: { tint: "#F6DCE2", ink: "#A25469", Icon: CakeIcon },
  anniversary: { tint: "#F6EAD3", ink: "#9E7838", Icon: RingsIcon },
  valentine: { tint: "#F8E3E7", ink: "#A34862", Icon: HeartIcon },
  graduation: { tint: "#EDF0E3", ink: "#6C7D52", Icon: CapIcon },
  friendship: { tint: "#F5E5DF", ink: "#A66074", Icon: FriendsIcon },
  "just-because": { tint: "#F7EDD9", ink: "#A37B41", Icon: SparkleIcon },
};

const STEP_ICONS = [ImageIcon, MusicIcon, EnvelopeIcon];

const VIBE_BLOSSOM: Record<VibeId, { petals?: readonly string[]; center?: string }> = {
  romantic: {},
  bestie: {
    petals: ["#FFD9A0", "#FFC98A", "#FFE7BE", "#FFC98A", "#FFD9A0"],
    center: "#F2B84B",
  },
};

const TRUST_ICONS = [
  { className: "landing__trust-icon--user", Icon: UserIcon },
  { className: "landing__trust-icon--lock", Icon: LockIcon },
  { className: "landing__trust-icon--gift", Icon: GiftIcon },
];

export default function LandingPage() {
  const { locale } = useUiLocale();
  const copy: LandingCopy = LANDING_COPY[locale];

  return (
    <div className={`landing landing--${locale}`} lang={locale}>
      <StudioTopBar showCreateCta />

      <main>
        <section className="landing__hero" aria-labelledby="hero-heading">
          <div className="landing__container landing__hero-grid">
            <div className="landing__hero-copy">
              <p className="landing__eyebrow landing__hero-eyebrow">
                {copy.hero.eyebrow}
              </p>
              <h1 className="landing__headline" id="hero-heading">
                <span className="landing__headline-lead">
                  {copy.hero.headlineLead}
                </span>
                <span className="landing__headline-accent">
                  {copy.hero.headlineAccent}
                </span>
              </h1>
              <p className="landing__hero-subcopy">{copy.hero.subcopy}</p>
              <div className="landing__hero-actions">
                <Link
                  className="landing__btn landing__btn--primary landing__hero-primary"
                  href="/create"
                >
                  <span>{copy.hero.primaryCta}</span>
                  <ArrowRightIcon />
                </Link>
                <div className="landing__hero-secondary-row">
                  <Link
                    className="landing__btn landing__btn--secondary landing__hero-secondary"
                    href={LIVE_EXAMPLE_PATH}
                  >
                    {copy.hero.liveExampleCta}
                  </Link>
                  <Link
                    className="landing__btn landing__btn--booth landing__hero-booth"
                    href="/booth"
                  >
                    <CameraIcon />
                    <span>{copy.hero.boothCta}</span>
                  </Link>
                </div>
              </div>
              <p className="landing__hero-footnote">
                <LockIcon />
                <span>{copy.hero.footnote}</span>
              </p>
            </div>

            <HeroArt decor={copy.decor} alt={copy.hero.visualAlt} />
          </div>
        </section>

        <section
          className="landing__occasions"
          id="occasions"
          aria-labelledby="occasions-heading"
        >
          <div className="landing__container">
            <header className="landing__section-head landing__section-head--center">
              <p className="landing__eyebrow landing__eyebrow--center">
                {copy.occasions.eyebrow}
              </p>
              <h2 id="occasions-heading">{copy.occasions.heading}</h2>
              <p className="landing__section-subcopy">
                {copy.occasions.subcopy}
              </p>
            </header>

            <ul className="landing__occasions-grid">
              {copy.occasions.items.map((item) => {
                const art = OCCASION_ART[item.id];
                const BadgeIcon = art.Icon;
                return (
                  <li key={item.id}>
                    <Link
                      className={`landing__occasion-card${
                        item.featured ? " is-featured" : ""
                      }`}
                      href={`/create?occasion=${item.id}`}
                      aria-label={`${item.action} — ${item.title}`}
                    >
                      <span
                        className="landing__occasion-badge"
                        style={{ background: art.tint, color: art.ink }}
                        aria-hidden="true"
                      >
                        <BadgeIcon />
                      </span>
                      <span className="landing__occasion-copy">
                        <span className="landing__occasion-title">
                          {item.title}
                        </span>
                        <span className="landing__occasion-subrow">
                          <span className="landing__occasion-sub">
                            {item.subtitle}
                          </span>
                          <ArrowRightIcon className="landing__occasion-sub-arrow" />
                        </span>
                      </span>
                      <span className="landing__occasion-action">
                        <span>{item.action}</span>
                        <ArrowRightIcon />
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        <section
          className="landing__how"
          id="how-it-works"
          aria-labelledby="how-heading"
        >
          <div className="landing__container">
            <header className="landing__section-head landing__section-head--center">
              <p className="landing__eyebrow landing__eyebrow--center">
                {copy.how.eyebrow}
              </p>
              <h2 id="how-heading">{copy.how.heading}</h2>
              <p className="landing__section-subcopy">{copy.how.subcopy}</p>
            </header>

            <ol className="landing__steps">
              {copy.how.steps.map((step, index) => {
                const StepIcon = STEP_ICONS[index] ?? ImageIcon;
                return (
                  <li className="landing__step" key={step.title}>
                    <div className="landing__step-top">
                      <span className="landing__step-number" aria-hidden="true">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className="landing__step-icon" aria-hidden="true">
                        <StepIcon />
                      </span>
                    </div>
                    <div className="landing__step-copy">
                      <h3>{step.title}</h3>
                      <p>{step.body}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        <section
          className="landing__experiences"
          id="experiences"
          aria-labelledby="experiences-heading"
        >
          <div className="landing__container">
            <div className="landing__xp-header">
              <header className="landing__section-head">
                <p className="landing__eyebrow">{copy.experiences.eyebrow}</p>
                <h2 id="experiences-heading">{copy.experiences.heading}</h2>
                <p className="landing__section-subcopy">
                  {copy.experiences.subcopy}
                </p>
              </header>
              <p className="landing__xp-pill">
                <ImageIcon />
                <span className="landing__xp-pill-full">
                  {copy.experiences.pill}
                </span>
                <span className="landing__xp-pill-compact">
                  {copy.experiences.pillCompact}
                </span>
              </p>
            </div>

            <ul className="landing__xp-grid">
              {copy.experiences.items.map((item) => (
                <li key={item.id}>
                  <Link
                    className="landing__xp-card"
                    href={`/create?experience=${item.id}`}
                    aria-label={`${item.cta} — ${item.title.replace(/\n/g, " ")}`}
                  >
                    <PhotoExperienceArt id={item.id} decor={copy.decor} />
                    <span className="landing__xp-title">{item.title}</span>
                    <span className="landing__xp-desc">
                      <span className="landing__xp-desc-full">
                        {item.description}
                      </span>
                      <span className="landing__xp-desc-compact">
                        {item.descriptionCompact}
                      </span>
                    </span>
                    <span className="landing__xp-action">
                      <span className="landing__xp-cta-full">{item.cta}</span>
                      <span className="landing__xp-cta-compact">
                        {item.ctaCompact}
                      </span>
                      <ArrowRightIcon />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>

            <div className="landing__xp-footer">
              <p className="landing__xp-note">
                <SparkleIcon />
                <span>{copy.experiences.note}</span>
              </p>
              <Link
                className="landing__btn landing__btn--booth landing__xp-booth"
                href="/booth"
              >
                <CameraIcon />
                <span>{copy.experiences.boothCta}</span>
              </Link>
            </div>
          </div>
        </section>

        <section
          className="landing__vibes"
          id="vibes"
          aria-labelledby="vibes-heading"
        >
          <div className="landing__container">
            <header className="landing__section-head landing__section-head--center">
              <p className="landing__eyebrow landing__eyebrow--center">
                {copy.vibes.eyebrow}
              </p>
              <h2 id="vibes-heading">{copy.vibes.heading}</h2>
              <p className="landing__section-subcopy">{copy.vibes.subcopy}</p>
            </header>

            <div className="landing__vibe-grid">
              {VIBE_IDS.map((vibeId) => {
                const vibe = VIBES[vibeId];
                const vibeName = vibe.name[locale];
                const blossom = VIBE_BLOSSOM[vibeId];
                return (
                  <article
                    className={`landing__vibe-card landing__vibe-card--${vibeId}`}
                    key={vibeId}
                  >
                    <div className="landing__vibe-top">
                      <Bloom
                        petals={blossom.petals}
                        center={blossom.center}
                      />
                      <div
                        className="landing__swatches"
                        role="img"
                        aria-label={copy.vibes.swatchesLabel}
                      >
                        {SWATCH_KEYS.map((key) => (
                          <span
                            key={key}
                            className="landing__swatch"
                            style={{ backgroundColor: vibe.colors[key] }}
                          />
                        ))}
                      </div>
                    </div>
                    <div className="landing__vibe-title-row">
                      <h3>{vibeName}</h3>
                      <p className="landing__vibe-tagline">
                        {vibe.tagline[locale]}
                      </p>
                    </div>
                    <div className="landing__vibe-note">
                      <p className="landing__vibe-note-label">
                        <QuoteIcon />
                        <span>{copy.vibes.starterLabel}</span>
                      </p>
                      <p className="landing__vibe-quote">
                        {copy.vibes.starterNotes[vibeId]}
                      </p>
                    </div>
                    <div className="landing__vibe-action">
                      <Link
                        className="landing__vibe-link"
                        href={`/create?vibe=${vibeId}`}
                        aria-label={copy.vibes.cardLinkLabel.replace(
                          "{vibe}",
                          vibeName,
                        )}
                      >
                        <span>
                          {copy.vibes.cardAffordance.replace(
                            "{vibe}",
                            vibeName,
                          )}
                        </span>
                        <ArrowRightIcon />
                      </Link>
                      <span className="landing__vibe-footnote">
                        <span className="landing__vibe-footnote-full">
                          {copy.vibes.notes[vibeId].full}
                        </span>
                        <span className="landing__vibe-footnote-compact">
                          {copy.vibes.notes[vibeId].compact}
                        </span>
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section className="landing__trust" aria-labelledby="trust-heading">
          <div className="landing__container landing__trust-inner">
            <h2 className="landing__trust-heading" id="trust-heading">
              {copy.trust.heading}
            </h2>
            <ul className="landing__trust-grid">
              {copy.trust.notes.map((note, index) => {
                const trustIcon = TRUST_ICONS[index] ?? TRUST_ICONS[0];
                const TrustIcon = trustIcon.Icon;
                return (
                  <li className="landing__trust-item" key={note.title}>
                    <span
                      className={`landing__trust-icon ${trustIcon.className}`}
                      aria-hidden="true"
                    >
                      <TrustIcon />
                    </span>
                    <div className="landing__trust-copy">
                      <h3 className="landing__trust-title">{note.title}</h3>
                      <p className="landing__trust-body">{note.body}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        <section
          className="landing__faq"
          id="faq"
          aria-labelledby="faq-heading"
        >
          <div className="landing__container landing__faq-inner">
            <header className="landing__faq-head">
              <p className="landing__eyebrow">{copy.faq.eyebrow}</p>
              <h2 id="faq-heading">{copy.faq.heading}</h2>
              <p className="landing__faq-subcopy">{copy.faq.subcopy}</p>
            </header>

            <div className="landing__faq-list">
              {copy.faq.items.map((item, index) => (
                <details
                  className="landing__faq-item"
                  key={item.question}
                  open={index === 0 ? true : undefined}
                >
                  <summary className="landing__faq-question">
                    <span>{item.question}</span>
                    <span className="landing__faq-toggle" aria-hidden="true" />
                  </summary>
                  <p className="landing__faq-answer">{item.answer}</p>
                </details>
              ))}
            </div>

            <div className="landing__faq-helper">
              <span className="landing__faq-helper-icon" aria-hidden="true">
                <HeartIcon />
              </span>
              <p>{copy.faq.helperNote}</p>
            </div>
          </div>
        </section>

        <section className="landing__final" aria-labelledby="final-heading">
          <div className="landing__container">
            <div className="landing__final-card">
              <span
                className="landing__final-halo"
                aria-hidden="true"
              />
              <span className="landing__final-gold" aria-hidden="true" />
              <SparkleIcon className="landing__final-sparkle" />
              <div className="landing__final-copy">
                <p className="landing__final-nudge">{copy.finalCta.nudge}</p>
                <h2 className="landing__final-heading" id="final-heading">
                  {copy.finalCta.heading}
                </h2>
                <p className="landing__final-body">{copy.finalCta.body}</p>
                <div className="landing__final-actions">
                  <Link
                    className="landing__btn landing__btn--primary landing__final-btn"
                    href="/create"
                  >
                    <span>{copy.finalCta.button}</span>
                    <ArrowRightIcon />
                  </Link>
                  <span className="landing__final-micro">
                    {copy.finalCta.microcopy}
                  </span>
                </div>
              </div>
              <FinaleArt decor={copy.decor} />
            </div>
          </div>
        </section>
      </main>

      <footer className="landing__footer">
        <div className="landing__container landing__footer-inner">
          <div className="landing__footer-brand-row">
            <Link className="landing__footer-brand" href="/">
              <span className="landing__footer-mark" aria-hidden="true">
                <svg viewBox="0 0 24 28" fill="#A65A6E" focusable="false">
                  <path d="M12 27C12 27 2.6 19 2.6 11.2a9.4 9.4 0 0 1 18.8 0C21.4 19 12 27 12 27Z" />
                </svg>
              </span>
              <span className="landing__footer-wordmark">{copy.appName}</span>
            </Link>
            <span className="landing__footer-made">
              <span className="landing__footer-made-full">
                {copy.footer.madeWith}
              </span>
              <span className="landing__footer-made-short">
                {copy.footer.madeWithShort}
              </span>
            </span>
          </div>

          <ul className="landing__footer-links">
            {[
              { href: "/create", label: copy.footer.links.createWish },
              { href: "/booth", label: copy.footer.links.photoBooth },
              { href: "/my-wishes", label: copy.footer.links.myWishes },
              {
                href: LIVE_EXAMPLE_PATH,
                label: copy.footer.links.liveExample,
              },
            ].map((link, index) => (
              <li className="landing__footer-item" key={link.href}>
                {index > 0 && (
                  <span className="landing__footer-dot" aria-hidden="true" />
                )}
                <Link className="landing__footer-link" href={link.href}>
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>

          <p className="landing__footer-tagline">{copy.footer.tagline}</p>
        </div>
      </footer>
    </div>
  );
}
