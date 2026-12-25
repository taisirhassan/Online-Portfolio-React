import { SITE_URL } from '#/constants.ts';
import { PAGES, type PagePath } from '#/pages.ts';

/** A page's title and address. React moves them into <head> */
const PageHead = ({ path }: { path: PagePath }) => (
  <>
    <title>{PAGES[path].title}</title>
    <link rel="canonical" href={`${SITE_URL}${path}`} />
  </>
);

export default PageHead;
