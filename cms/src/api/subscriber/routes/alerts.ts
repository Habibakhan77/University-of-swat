/*
 * Called by the website's server only: every handler checks the shared secret (like the contact form).
 * There is no find or findOne route, so subscribers can't be listed or read through the public API.
 */
const route = (path: string, handler: string) => ({
  method: 'POST',
  path: `/alerts/${path}`,
  handler: `subscriber.${handler}`,
  config: { auth: false },
});

export default {
  routes: [
    route('subscribe', 'subscribe'),
    route('confirm', 'confirm'),
    route('view', 'view'),
    route('update', 'updatePreferences'),
    route('unsubscribe', 'unsubscribe'),
  ],
};
