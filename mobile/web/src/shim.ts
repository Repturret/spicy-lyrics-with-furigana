/**
 * The translation code is shared with the desktop add-on, which keeps its settings and cache through
 * the player's storage object. Here that is the page's own storage.
 */
(globalThis as any).Spicetify = {
  LocalStorage: {
    get: (key: string) => localStorage.getItem(key),
    set: (key: string, value: string) => localStorage.setItem(key, value),
  },
};
