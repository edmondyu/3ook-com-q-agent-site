// Same project as 3ook.com: the cookie sits on .3ook.com,
// so a visitor keeps one identity when following links into the store.
// Loaded as its own chunk so it never delays the first paint.
void import('posthog-js').then(({ default: posthog }) => {
  posthog.init('phc_VOXrU28p44Z0coehNjKThwVPK5dO0A6xwQTQqThWI1c', {
    api_host: 'https://us.i.posthog.com',
    defaults: '2025-05-24',
    person_profiles: 'identified_only',
  });
});
