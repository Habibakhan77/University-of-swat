/**
 * Phones only (below 640px): turns a grid or list into a horizontal swipe row. Cards take about 80% of the
 * width so the next one peeks in, snap into place, and the row runs to the screen edges while the first card
 * lines up with the page's 16px padding. From 640px the element's own grid classes apply unchanged.
 * The scroll is inside the row, so the page itself never scrolls sideways; links in the cards stay reachable
 * with Tab (the browser scrolls a focused card into view).
 */
export const swipeRow =
  "max-sm:-mx-gutter max-sm:flex max-sm:snap-x max-sm:snap-mandatory max-sm:overflow-x-auto max-sm:overscroll-x-contain max-sm:px-gutter max-sm:py-1 max-sm:scroll-px-gutter max-sm:[scrollbar-width:none] max-sm:[&::-webkit-scrollbar]:hidden";

/** Each card of a swipe row. */
export const swipeItem = "max-sm:w-[80%] max-sm:shrink-0 max-sm:snap-start";
