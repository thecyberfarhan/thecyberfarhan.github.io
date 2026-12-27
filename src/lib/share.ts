import { SITE } from '../data/site';

// Facebook and WhatsApp ask for a preview title without the site's name; the name has a tag of its own (og:site_name)
export const shareTitle = (title: string) => (title.endsWith(` | ${SITE.name}`) ? title.slice(0, -SITE.name.length - 3) : title);
