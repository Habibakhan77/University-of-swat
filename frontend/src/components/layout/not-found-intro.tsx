"use client";

import { useEffect, useState } from "react";

interface IntroText {
  eyebrow: string;
  title: string;
  text: string;
}

function NotFoundIntroView({ eyebrow, title, text }: IntroText) {
  return (
    <>
      <p className="text-overline text-accent-text uppercase">{eyebrow}</p>
      <h1 className="text-display-lg text-balance">{title}</h1>
      <p className="max-w-xl text-body-lg text-fg-muted">{text}</p>
    </>
  );
}

/**
 * The 404 heading. While Strapi is down, pages whose content can't be loaded land here too, so the
 * heading then says the page couldn't be loaded instead of claiming it doesn't exist.
 *
 * Strapi is asked from the browser, once this is on screen. Next renders every not-found page on the
 * server along with each normal page (ready in case it is needed), so a check on the server ran on
 * every page and logged an error whenever Strapi was slow.
 */
export function NotFoundIntro({ missing, outage }: { missing: IntroText; outage: IntroText }) {
  const [down, setDown] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/strapi-status", { cache: "no-store", signal: controller.signal })
      .then((response) => (response.ok ? (response.json() as Promise<{ available?: unknown }>) : { available: false }))
      .then((status) => setDown(status.available === false))
      .catch(() => {
        // Aborted (page left) or the site itself is unreachable: keep the normal 404 text.
      });
    return () => controller.abort();
  }, []);
  return <NotFoundIntroView {...(down ? outage : missing)} />;
}
