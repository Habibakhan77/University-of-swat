import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useForm } from '@strapi/strapi/admin';

/**
 * Lets a link open "create post" with the category already chosen: the dashboard's "Add event" opens
 * `.../api::post.post/create?uswat-category=event`. Strapi has no way to pre-fill a field from the URL,
 * so this edit-view side panel (rendered inside the entry form, never shown: it returns no panel) sets
 * the field once when a new post's form opens. The editor can still change it. Only the category is
 * set, only on a new post, only to one of its allowed values; nothing is saved until they save.
 */
export const POST_CATEGORY_PARAM = 'uswat-category';

const POST_UID = 'api::post.post';
const CATEGORIES = new Set(['news', 'announcement', 'event']);

interface PanelProps {
  model: string;
  documentId?: string;
}

/** A Strapi "description" component: called as a function during render, so hooks are allowed. */
export function PostCategoryPrefill({ model, documentId }: PanelProps): null {
  const { search } = useLocation();
  const onChange = useForm('PostCategoryPrefill', (state) => state.onChange, false);
  const applied = useRef(false);

  const isNewPost = model === POST_UID && !documentId;
  const wanted = new URLSearchParams(search).get(POST_CATEGORY_PARAM);

  useEffect(() => {
    if (applied.current || !isNewPost || !onChange || !wanted || !CATEGORIES.has(wanted)) return;
    applied.current = true;
    onChange('category', wanted);
  }, [isNewPost, onChange, wanted]);

  return null;
}
