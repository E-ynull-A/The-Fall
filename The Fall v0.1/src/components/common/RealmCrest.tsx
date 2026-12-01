import { tr } from '../../i18n/i18n';
import type { Kingdom } from '../../types/kingdom';
import { kingdomBanner, kingdomCrest } from '../../data/kingdoms/heraldry';

interface Props {
  kingdom: Kingdom;
  /** 'crest' = shield (default), 'banner' = hanging banner. */
  kind?: 'crest' | 'banner';
  className?: string;
  /** Decorative next to the realm's written name: hide from screen readers. */
  decorative?: boolean;
}

/**
 * A realm's arms from the heraldry sheet. Realms without assigned arms fall back to
 * a plain shield in the realm colour, so nothing breaks for new kingdoms.
 */
export function RealmCrest({ kingdom, kind = 'crest', className = '', decorative = false }: Props) {
  const src = kind === 'banner' ? kingdomBanner(kingdom.id) : kingdomCrest(kingdom.id);
  const cls = `realm-crest realm-crest--${kind} ${className}`.trim();
  if (!src) {
    return (
      <span
        className={`${cls} realm-crest--plain`}
        style={{ ['--realm' as string]: kingdom.color }}
        aria-hidden={decorative || undefined}
        title={decorative ? undefined : tr(kingdom.name)}
      />
    );
  }
  return (
    <img
      className={cls}
      src={src}
      alt={decorative ? '' : tr(kingdom.name)}
      title={decorative ? undefined : tr(kingdom.name)}
      draggable={false}
    />
  );
}
