"use client";

import dynamic from "next/dynamic";
import { useEffect, useState, type ComponentProps } from "react";
import { useAfterInteractive } from "@/lib/use-after-interactive";
import { WELCOME_STORAGE_KEY, welcomeDue } from "./welcome-popup-state";

const WelcomePopup = dynamic(() => import("./welcome-popup").then((m) => m.WelcomePopup), { ssr: false });

/**
 * Loads the welcome popup's code only after the page is interactive, and only for a visitor who has not
 * seen this version yet, inside its date window. Everyone else never downloads it.
 */
export function WelcomePopupLazy(props: ComponentProps<typeof WelcomePopup>) {
  const ready = useAfterInteractive();
  const [due, setDue] = useState(false);
  const { version, startDate, endDate } = props.popup;

  useEffect(() => {
    if (!ready) return;
    let seen = false;
    try {
      seen = window.localStorage.getItem(WELCOME_STORAGE_KEY) === version;
    } catch {
      // Storage blocked: show it, it just won't be remembered.
    }
    // Decided after an idle callback (a browser-only check), so this state change is not a cascading render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDue(!seen && welcomeDue(startDate, endDate));
  }, [ready, version, startDate, endDate]);

  return due ? <WelcomePopup {...props} /> : null;
}
