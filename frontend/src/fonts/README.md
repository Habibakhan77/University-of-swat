# Self-hosted fonts

Loaded with `next/font/local` (`src/lib/fonts.ts`, `src/lib/hero-font.ts`), so neither the build nor the
visitor's browser contacts Google Fonts. All are under the SIL Open Font License 1.1 and were downloaded once
(December 2026) from the files Google Fonts serves for its CSS2 API (`display=swap`):

| File | Family | Axes / weight | Subset |
| --- | --- | --- | --- |
| `inter-latin-opsz-wght.woff2` | Inter v21 | opsz 14–32, wght 100–900 | latin |
| `noto-nastaliq-urdu-arabic-wght.woff2` | Noto Nastaliq Urdu v23 | wght 400–700 | arabic |
| `noto-nastaliq-urdu-label-urdu.woff2` | Noto Nastaliq Urdu v23 | wght 400–700 | only the letters of "اردو" (`text=` subset, 2 KB) for the language switcher on English pages |
| `merriweather-latin-700-italic.woff2` | Merriweather v33 | 700 italic | latin |
| `merriweather-latin-700.woff2` | Merriweather v33 | 700 | latin |

To update one, request `https://fonts.googleapis.com/css2?family=<family>:<axes>&display=swap` with a
current browser's User-Agent and download the `latin` (or `arabic`) `src` URL. The label subset comes from the
same request with `&text=%D8%A7%D8%B1%D8%AF%D9%88` added.
