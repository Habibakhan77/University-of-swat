/* Split-screen sign-in page (login.ts). A string, not a .css file: Strapi's production admin page does not link CSS files.
   Strapi's root font size is 62.5%, so 1rem = 10px. */
export const loginCss = `
.uswat-login-photo,
.uswat-login-footer {
  display: none;
}

.uswat-login {
  --page: #f4f5f4;
  --card: #ffffff;
  --edge: #e6e8e6;
  --muted: #525958;
  --link: #841b2d;
  --button: #004225;
  --button-hover: #00311c;
  --button-edge: #004225;
}

.uswat-login.uswat-dark {
  --page: #141816;
  --card: #1d2220;
  --edge: #3e4443;
  --muted: #c9cecd;
  --link: #efa3ae;
  --button-hover: #00573a;
  /* Keeps the dark green button visible on the dark card. */
  --button-edge: #5a9660;
}

.uswat-login body {
  display: grid;
  grid-template-rows: 1fr auto;
  grid-template-columns: minmax(0, 1fr);
  min-height: 100vh;
  min-height: 100dvh;
  margin: 0;
  background: var(--page);
}

.uswat-login #strapi {
  grid-row: 1;
  grid-column: -2 / -1;
  min-width: 0;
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

/* The card. */
.uswat-login #strapi main > div:first-child {
  max-width: 46rem;
  border: 1px solid var(--edge);
  border-radius: 1.6rem;
  background: var(--card);
  box-shadow: 0 1.6rem 4rem -2rem rgb(0 0 0 / 0.25);
}

.uswat-login #strapi main button[type='submit'] {
  border-color: var(--button-edge);
  background: var(--button);
}

.uswat-login #strapi main button[type='submit']:hover {
  background: var(--button-hover);
}

.uswat-login #strapi main button[type='submit'] * {
  color: #ffffff;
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

  /* The photo panel already shows the crest. */
  .uswat-login #strapi main img {
    display: none;
  }

  .uswat-login #strapi main div:has(> h1) {
    padding-top: 0;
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
    padding: 4.8rem;
    background:
      linear-gradient(to top, rgb(0 66 37 / 0.96) 12%, rgb(0 66 37 / 0.82) 42%, rgb(0 66 37 / 0.3) 72%, rgb(0 66 37 / 0.4)),
      var(--uswat-photo) center / cover no-repeat #004225;
    color: #ffffff;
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
}
`;
