/* Split-screen sign-in page (login.ts). A string, not a .css file: Strapi's production admin page does not link CSS files.
   Strapi's root font size is 62.5%, so 1rem = 10px. */
export const loginCss = `
.uswat-login-photo,
.uswat-login-footer {
  display: none;
}

/* Light: the admin theme's brand greys (app.tsx): page #DFE3E2, cards and fields #EEF0EF, borders #C9CDCC,
   field outlines #727A78; British Racing Green buttons, Antique Ruby links. */
.uswat-login {
  --page: #dfe3e2;
  --card: #eef0ef;
  --edge: #c9cdcc;
  --muted: #4a5450;
  --link: #841b2d;
  --button: #004225;
  --button-hover: #00301b;
  --button-edge: #004225;
  --button-text: #eef0ef;
  --ring: #004225;
  --field: #eef0ef;
  --field-edge: #727a78;
  --icon: #4a5450;
  --badge: #d2e2d8;
  --badge-text: #004225;
  --glow-green: rgb(0 66 37 / 0.11);
  --glow-maroon: rgb(132 27 45 / 0.12);
  --watermark: 0.05;
  --mail: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23000' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='2' y='4' width='20' height='16' rx='2'/%3E%3Cpath d='m22 7-10 6L2 7'/%3E%3C/svg%3E");
  --lock: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23000' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='3' y='11' width='18' height='11' rx='2'/%3E%3Cpath d='M7 11V7a5 5 0 0 1 10 0v4'/%3E%3C/svg%3E");
  --arrow: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23000' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 12h14M12 5l7 7-7 7'/%3E%3C/svg%3E");
  --shield: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23000' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M20 13c0 5-3.5 7.5-8 9-4.500-1.500-8-4-8-9V6c3 0 6-1.500 8-3.500C14 4.500 17 6 20 6z'/%3E%3Cpath d='m9 12 2 2 4-4'/%3E%3C/svg%3E");
}

.uswat-login.uswat-dark {
  --page: #141816;
  --card: #1d2220;
  --edge: #3e4443;
  --muted: #c9cecd;
  --link: #efa3ae;
  --button-hover: #00573a;
  --button-text: #ffffff;
  /* Keeps the dark green button visible on the dark card. */
  --button-edge: #5a9660;
  --ring: #8fc49a;
  --field: #141816;
  --field-edge: #6c7472;
  --icon: #c9cecd;
  --badge: #26382e;
  --badge-text: #c5e0cc;
  --glow-green: rgb(40 120 80 / 0.28);
  --glow-maroon: rgb(132 27 45 / 0.3);
}

.uswat-login body {
  display: grid;
  grid-template-rows: 1fr auto;
  grid-template-columns: minmax(0, 1fr);
  min-height: 100vh;
  min-height: 100dvh;
  margin: 0;
  background:
    radial-gradient(48rem 42rem at 100% 0%, var(--glow-green), transparent 70%),
    radial-gradient(52rem 44rem at 100% 100%, var(--glow-maroon), transparent 70%),
    radial-gradient(40rem 36rem at 55% 100%, var(--glow-green), transparent 70%),
    var(--page);
  background-attachment: fixed;
}

.uswat-login #strapi {
  grid-row: 1;
  grid-column: -2 / -1;
  position: relative;
  min-width: 0;
}

/* Faint crest behind the form. */
.uswat-login body::after {
  content: '';
  position: fixed;
  right: -9rem;
  bottom: -9rem;
  z-index: -1;
  width: 44rem;
  height: 44rem;
  background: var(--uswat-crest) center / contain no-repeat;
  opacity: var(--watermark);
  pointer-events: none;
}

/* Strapi's sign-in layout: language list on top, the form centred below it. */
.uswat-login #strapi div:has(> header + div > main) {
  display: flex;
  flex-direction: column;
  min-height: 100%;
}

.uswat-login #strapi header + div {
  width: auto;
  margin-block: auto;
}

.uswat-login #strapi main {
  max-width: 50rem;
  margin-inline: auto;
}

/* The card. */
.uswat-login #strapi main > div:first-child {
  box-sizing: border-box;
  max-width: none;
  padding: 3.2rem;
  border: 1px solid var(--edge);
  border-radius: 2rem;
  background: var(--card);
  box-shadow:
    0 0.2rem 0.6rem rgb(0 20 11 / 0.06),
    0 2.8rem 6rem -2rem rgb(0 20 11 / 0.35);
}

/* Crest and badge share a line; the heading, the subtitle and any error message go below. */
.uswat-login #strapi main div:has(> .uswat-login-badge) {
  flex-flow: row wrap;
  justify-content: center;
  gap: 0 1.2rem;
}

.uswat-login #strapi main div:has(> .uswat-login-badge) > :not(img, .uswat-login-badge) {
  flex-basis: 100%;
  text-align: center;
}

.uswat-login #strapi main div:has(> .uswat-login-badge) > img {
  height: 4.8rem;
}

.uswat-login #strapi main div:has(> h1) {
  padding-top: 1.6rem;
}

.uswat-login #strapi main div:has(> h1) + div {
  padding-bottom: 2.4rem;
}

.uswat-login #strapi #global-form-error {
  padding-bottom: 1.2rem;
}

.uswat-login .uswat-login-badge {
  padding: 0.5rem 1.2rem;
  border-radius: 99rem;
  background: var(--badge);
  color: var(--badge-text);
  font-size: 1.2rem;
  font-weight: 700;
  line-height: 1.4;
}

.uswat-login #strapi main form > div {
  gap: 1.8rem;
}

/* Fields: 48px, with an icon at the start. */
.uswat-login #strapi main div:has(> input:is([name='email'], [name='password'])) {
  position: relative;
  box-sizing: border-box;
  height: 4.8rem;
  border: 1px solid var(--field-edge);
  border-radius: 1.2rem;
  background: var(--field);
  overflow: hidden;
  transition: border-color 0.15s, box-shadow 0.15s;
}

.uswat-login #strapi main div:has(> input:is([name='email'], [name='password'])[aria-invalid='true']) {
  border-color: #d02b20;
}

.uswat-login #strapi main div:has(> input:is([name='email'], [name='password'])):focus-within {
  border-color: var(--ring);
  outline: none;
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--ring) 28%, transparent), 0 0 0 1px var(--ring);
}

.uswat-login #strapi main div:has(> input:is([name='email'], [name='password']))::before {
  content: '';
  position: absolute;
  inset-inline-start: 1.6rem;
  top: calc(50% - 0.9rem);
  z-index: 1;
  width: 1.8rem;
  height: 1.8rem;
  background: var(--icon);
  mask: var(--mail) center / contain no-repeat;
  pointer-events: none;
}

.uswat-login #strapi main div:has(> input[name='password'])::before {
  mask-image: var(--lock);
}

.uswat-login #strapi main div:has(> input:is([name='email'], [name='password'])):focus-within::before {
  background: var(--ring);
}

.uswat-login #strapi main form input:is([name='email'], [name='password']) {
  height: 100%;
  padding-block: 0;
  padding-inline-start: 4.6rem;
}

.uswat-login #strapi main button[type='submit'] {
  width: 100%;
  height: 4.8rem;
  border-color: var(--button-edge);
  border-radius: 1.2rem;
  background: var(--button);
  box-shadow: 0 1rem 2rem -1rem rgb(0 66 37 / 0.7);
  transition: background-color 0.2s, box-shadow 0.2s, transform 0.2s;
}

.uswat-login #strapi main button[type='submit'] * {
  color: var(--button-text);
  font-size: 1.5rem;
}

.uswat-login #strapi main button[type='submit']::after {
  content: '';
  position: static;
  inset: auto;
  flex: none;
  width: 1.8rem;
  height: 1.8rem;
  border: 0;
  border-radius: 0;
  background: var(--button-text);
  mask: var(--arrow) center / contain no-repeat;
  transition: transform 0.2s;
}

.uswat-login #strapi main button[type='submit']:hover {
  background: var(--button-hover);
  box-shadow: 0 1.4rem 2.4rem -1rem rgb(0 66 37 / 0.85);
}

.uswat-login #strapi main button[type='submit']:focus-visible {
  outline: 2px solid var(--ring);
  outline-offset: 2px;
}

.uswat-login .uswat-login-secure {
  display: flex;
  gap: 0.8rem;
  justify-content: center;
  margin: 1.6rem 0 0;
  color: var(--muted);
  font-size: 1.2rem;
  line-height: 1.5;
}

.uswat-login .uswat-login-secure::before {
  content: '';
  flex: none;
  width: 1.6rem;
  height: 1.8rem;
  background: var(--icon);
  mask: var(--shield) center / contain no-repeat;
}

.uswat-login #strapi main a[href$='/auth/forgot-password'],
.uswat-login #strapi main a[href$='/auth/forgot-password'] * {
  color: var(--link);
}

.uswat-login .uswat-login-footer {
  display: block;
  grid-row: 2;
  grid-column: -2 / -1;
  padding: 1.6rem 2rem 2.4rem;
  color: var(--muted);
  font-size: 1.3rem;
  line-height: 1.5;
  text-align: center;
}

.uswat-login .uswat-login-footer a {
  color: inherit;
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

.uswat-login .uswat-login-footer a:focus-visible {
  border-radius: 0.2rem;
  outline: 2px solid currentcolor;
  outline-offset: 2px;
}

@media (min-width: 900px) {
  .uswat-login body {
    grid-template-columns: minmax(0, 55fr) minmax(0, 45fr);
  }

  /* The card floats 40px over the photo; what is below it lines up with it. */
  .uswat-login #strapi header + div {
    margin-inline: -4rem 3.2rem;
  }

  .uswat-login #strapi main,
  .uswat-login .uswat-login-footer {
    box-sizing: border-box;
    width: 100%;
    max-width: 56rem;
    margin-inline: 0;
  }

  .uswat-login .uswat-login-footer {
    position: relative;
    max-width: calc(min(100% - 3.2rem, 52rem));
    padding-inline: 0 4rem;
  }

  .uswat-login .uswat-login-photo {
    position: sticky;
    top: 0;
    display: flex;
    flex-direction: column;
    grid-row: 1 / 3;
    grid-column: 1;
    justify-content: flex-end;
    box-sizing: border-box;
    height: 100vh;
    height: 100dvh;
    padding: 4.8rem 8.8rem 4.8rem 4.8rem;
    overflow: hidden;
    background: #004225;
    color: #ffffff;
  }

  .uswat-login-photo::before,
  .uswat-login-photo::after {
    content: '';
    position: absolute;
    inset: 0;
    background: var(--uswat-photo) center / cover no-repeat;
  }

  .uswat-login-photo::after {
    background: linear-gradient(to top, rgb(0 66 37 / 0.96) 18%, rgb(0 66 37 / 0.84) 50%, rgb(0 66 37 / 0.3) 78%, rgb(0 66 37 / 0.4));
  }

  .uswat-login-photo > * {
    position: relative;
    z-index: 1;
  }

  .uswat-login-photo img {
    display: block;
    width: 8.8rem;
    height: 8.8rem;
    margin-bottom: 2rem;
  }

  .uswat-login-photo p {
    margin: 0;
  }

  /* Maroon accent; the light edge keeps it visible on the green. */
  .uswat-login-photo .uswat-login-name::before {
    content: '';
    display: block;
    width: 6.4rem;
    height: 0.4rem;
    margin-bottom: 1.6rem;
    border-radius: 99rem;
    background: #841b2d;
    box-shadow: 0 0 0 1px rgb(255 255 255 / 0.35);
  }

  .uswat-login-photo .uswat-login-name {
    font-family: Merriweather, Georgia, 'Times New Roman', serif;
    font-size: clamp(3.4rem, 3.6vw, 5.2rem);
    font-weight: 700;
    line-height: 1.15;
  }

  /* Thin logo-gold accent line under the name (brand/logo-gold.ts; gone when that token is removed). */
  .uswat-login-photo .uswat-login-name::after {
    content: '';
    display: block;
    width: 6.4rem;
    margin-top: 1.6rem;
    border-top: var(--uswat-logo-gold-rule, none);
    border-radius: 1px;
  }

  .uswat-login-photo .uswat-login-line {
    max-width: 44rem;
    margin-top: 1.2rem;
    font-size: 1.8rem;
    line-height: 1.5;
  }

  .uswat-login-photo .uswat-login-credit {
    margin-top: 4rem;
    font-size: 1.2rem;
    opacity: 0.9;
  }

  .uswat-login-stats {
    display: flex;
    flex-wrap: wrap;
    gap: 0.8rem;
    margin: 2.8rem 0 0;
  }

  .uswat-login-stat {
    display: flex;
    flex-direction: column-reverse;
    justify-content: flex-end;
    padding: 1rem clamp(1.1rem, 1.3vw, 1.8rem);
    border: 1px solid rgb(255 255 255 / 0.28);
    border-radius: 1.4rem;
    background: rgb(255 255 255 / 0.12);
    backdrop-filter: blur(10px);
  }

  .uswat-login-stat dt {
    font-size: 1.2rem;
    line-height: 1.4;
  }

  .uswat-login-stat dd {
    margin: 0;
    font-size: 2.4rem;
    font-weight: 700;
    line-height: 1.2;
  }
}

@media (prefers-reduced-motion: no-preference) {
  .uswat-login #strapi main,
  .uswat-login-text,
  .uswat-login-stats {
    animation: uswat-fade-up 0.6s cubic-bezier(0.2, 0.7, 0.2, 1) backwards;
  }

  .uswat-login-text {
    animation-delay: 0.1s;
  }

  /* One slow zoom that then rests. */
  .uswat-login-photo::before {
    animation: uswat-zoom 30s ease-out forwards;
  }

  .uswat-login #strapi main button[type='submit']:hover {
    transform: translateY(-2px);
  }

  .uswat-login #strapi main button[type='submit']:hover::after {
    transform: translateX(4px);
  }
}

@keyframes uswat-fade-up {
  from {
    opacity: 0;
    transform: translateY(1.6rem);
  }
}

@keyframes uswat-zoom {
  to {
    transform: scale(1.1);
  }
}
`;
