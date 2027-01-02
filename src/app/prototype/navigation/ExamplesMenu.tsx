import type { ReactNode } from "react";

const EXAMPLES: ReadonlyArray<{ href: string; label: string }> = [
  { href: "/prototype/vintage", label: "Vintage" },
  { href: "/prototype/polaroid", label: "Polaroid" },
  { href: "/prototype/scrapbook", label: "Scrapbook" },
];

export default function ExamplesMenu(): ReactNode {
  return (
    <nav className="prototype-examples" aria-label="Prototype examples">
      <details className="prototype-examples__details">
        <summary className="prototype-examples__summary">Examples</summary>
        <ul className="prototype-examples__list">
          {EXAMPLES.map((item) => (
            <li key={item.href}>
              <a className="prototype-examples__link" href={item.href}>
                {item.label}
              </a>
            </li>
          ))}
          <li className="prototype-examples__demo">
            <a className="prototype-examples__link" href="/prototype">
              Album &amp; Letter demo
            </a>
          </li>
        </ul>
      </details>
    </nav>
  );
}
