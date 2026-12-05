import type { Language } from '../data/content';
import { venues, type VenueKey } from '../data/venues';
import { KddPopover } from './KddPopover';

export function VenueMark({ language, venue }: { language: Language; venue: VenueKey }) {
  const mark = venues[venue];
  const logo = <img className={`venue-mark venue-mark-${mark.kind}`} src={mark.image} alt={`${mark.name} logo`} width={mark.kind === 'icon' ? 22 : mark.kind === 'identity' ? 60 : 72} height={mark.kind === 'identity' ? 36 : 22} loading="lazy" />;

  return venue === 'kdd'
    ? <KddPopover className="venue-mark-button" language={language}>{logo}</KddPopover>
    : logo;
}
