import { SITE_URL } from '#/constants.ts';
import { PAGES } from '#/pages.ts';
import type { FileRouteTypes } from '#/routeTree.gen.ts';

/** What a page tells browsers, search engines and link previews. React moves all of it into <head>.
    Every route has to be in PAGES, or this doesn't compile */
const PageHead = ({ path }: { path: FileRouteTypes['to'] }) => {
  const { title, description, card, cardAlt } = PAGES[path];
  const url = `${SITE_URL}${path}`;
  return (
    <>
      <title>{title}</title>
      <link rel="canonical" href={url} />
      <meta name="description" content={description} />
      <meta property="og:type" content="website" />
      <meta property="og:url" content={url} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      {/* Previews need the full address */}
      <meta property="og:image" content={`${SITE_URL}/cards/${card}.png`} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:image:alt" content={cardAlt} />
      <meta name="twitter:card" content="summary_large_image" />
    </>
  );
};

export default PageHead;
