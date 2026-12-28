// The way back to the site that hosts the game.
export const SITE = 'https://beratworld.com.tr/';
/** Address of the page that lists all games: the folder above the game, or the site itself when the game runs on its own. */
export const siteHome = (href) => { const here = new URL('.', href); return here.pathname === '/' ? SITE : new URL('..', here).href; };
