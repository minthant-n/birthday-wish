import type { Metadata } from "next";
import type { ReactNode } from "react";
import ExamplesMenu from "./navigation/ExamplesMenu";
import "./navigation/navigation.scss";

export const metadata: Metadata = {
  title: "WishBooth — Animation previews",
  robots: { index: false, follow: false },
};

export default function PrototypeLayout({ children }: { children: ReactNode }) {
  return (
    <div className="prototype-shell">
      {children}
      <ExamplesMenu />
    </div>
  );
}
