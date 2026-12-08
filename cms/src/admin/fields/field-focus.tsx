import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Lets a link open an entry scrolled to one field: "Add my research interests" on the faculty portal opens
 * `.../faculty-member/<id>?uswat-field=researchInterests`. An edit-view side panel that shows nothing (like
 * post-category-prefill.tsx): once the form has rendered it scrolls the field's label into view, puts it
 * in the middle of the screen and moves keyboard focus to the field's first control. Changes nothing.
 */
export const FIELD_PARAM = 'uswat-field';

/** Fields a link may point at, with the label Strapi shows for them. */
const FIELDS: Record<string, string> = {
  researchInterests: 'researchInterests',
};

interface PanelProps {
  model: string;
  documentId?: string;
}

function findField(name: string): HTMLElement | null {
  const byName = document.querySelector<HTMLElement>(`[name="${name}"], [name^="${name}."]`);
  if (byName) return byName;
  // An empty repeatable component has no input yet: find its label instead.
  const labels = [...document.querySelectorAll<HTMLElement>('main label, main [id$="-label"], main p, main span')];
  const wanted = FIELDS[name].toLowerCase().replace(/[^a-z]/g, '');
  return labels.find((el) => el.childElementCount === 0 && el.textContent?.toLowerCase().replace(/[^a-z]/g, '') === wanted) ?? null;
}

export function FieldFocus({ documentId }: PanelProps): null {
  const { search } = useLocation();
  const wanted = new URLSearchParams(search).get(FIELD_PARAM);
  const done = useRef(false);

  useEffect(() => {
    if (done.current || !documentId || !wanted || !(wanted in FIELDS)) return undefined;
    let tries = 0;
    const timer = window.setInterval(() => {
      const el = findField(wanted);
      if (!el && ++tries < 30) return;
      window.clearInterval(timer);
      done.current = true;
      if (!el) return;
      el.scrollIntoView({ block: 'center', behavior: 'smooth' });
      // The field's own control, or the "add an entry" button of an empty list just below the label.
      const control = el.matches('input, textarea, button')
        ? el
        : [...document.querySelectorAll<HTMLElement>('main input, main textarea, main button')].find(
            (c) => el.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING,
          );
      control?.focus({ preventScroll: true });
    }, 200);
    return () => window.clearInterval(timer);
  }, [documentId, wanted]);

  return null;
}
