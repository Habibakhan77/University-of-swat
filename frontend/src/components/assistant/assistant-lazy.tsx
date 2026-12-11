"use client";

import dynamic from "next/dynamic";
import { useAfterInteractive } from "@/lib/use-after-interactive";
import type { AssistantLabels } from "./assistant-launcher";

const AssistantLauncher = dynamic(() => import("./assistant-launcher").then((m) => m.AssistantLauncher), { ssr: false });

/** Load the button on the visitor's first interaction, or this long after the page has loaded. */
const LOAD_DELAY = 6000;

/**
 * The "Ask the University" button, loaded only once the visitor interacts with the page (scroll, tap, key) or
 * a few seconds after it has loaded, so on a slow phone its work never lands while the page is still busy. It is
 * a fixed-position button, so appearing late shifts nothing; its panel is a further chunk, fetched on first open.
 */
export function AssistantLazy({ labels, version }: { labels: AssistantLabels; version: string }) {
  const ready = useAfterInteractive({ interactionOrDelay: LOAD_DELAY });
  return ready ? <AssistantLauncher labels={labels} version={version} /> : null;
}
