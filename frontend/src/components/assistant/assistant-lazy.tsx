"use client";

import dynamic from "next/dynamic";
import { useAfterInteractive } from "@/lib/use-after-interactive";
import type { AssistantLabels } from "./assistant-launcher";

const AssistantLauncher = dynamic(() => import("./assistant-launcher").then((m) => m.AssistantLauncher), { ssr: false });

/**
 * The "Ask the University" button, loaded after the page is interactive. It is a fixed-position button, so
 * appearing late shifts nothing; its panel is a further chunk, fetched on first open.
 */
export function AssistantLazy({ labels, version }: { labels: AssistantLabels; version: string }) {
  const ready = useAfterInteractive();
  return ready ? <AssistantLauncher labels={labels} version={version} /> : null;
}
