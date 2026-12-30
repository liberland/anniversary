import { useState } from 'react';
import { event, people, photos, type ParticipationStatus, type Person } from '../data/anniversary';
import { resolve } from '../lib/photo';
import { Figure, Img } from './Photo';
import { Pill } from './Tag';

/** The pill under each name. ok outlines a confirmed person, prov marks something provisional. */
const STATUS: Record<ParticipationStatus, { label: string; ok?: boolean; prov?: boolean }> = {
  speaker: { label: 'Confirmed speaker', ok: true },
  guest: { label: 'Confirmed guest', ok: true },
  featured: { label: 'Featured community figure' },
  pending: { label: 'Participation pending', prov: true },
};
type Filter = 'all' | ParticipationStatus;
/** Shown when a filter leaves nobody. */
const EMPTY: Record<ParticipationStatus, string> = {
  speaker: `No speakers are confirmed for ${event.year} yet.`,
  guest: `No guests are confirmed for ${event.year} yet.`,
  featured: 'No featured figures in this view.',
  pending: 'No invitations are currently marked as pending.',
};
const sorted = [...people].sort((a, b) => a.order - b.order);

// Filter chips only earn their place once more than one participation status is in use.
const STATUS_ORDER = ['speaker', 'guest', 'featured', 'pending'] as const;
const usedStatuses = STATUS_ORDER.filter((status) => people.some((person) => person.status === status));
const chips: Filter[] = usedStatuses.length > 1 ? ['all', ...usedStatuses] : [];

/** One person. Without a cleared portrait it is a typographic profile, never an empty frame. */
function PersonCard({ person }: { person: Person }) {
  const hasPortrait = !!resolve(person.portrait);
  const { label, ok, prov } = STATUS[person.status];
  return (
    <article className={hasPortrait ? 'person rv' : 'person no-ph rv'}>
      {hasPortrait && person.portrait && <div className="person-ph"><Img photo={person.portrait} sizes="176px" /></div>}
      <h3>{person.name}</h3>
      <p>{person.role}</p>
      {person.bio && <p className="bio">{person.bio}</p>}
      <Pill ok={ok} prov={prov}>{label}</Pill>
    </article>
  );
}

/** 6 · The people — community figures and confirmed participants, then faces from last year. */
export function People() {
  const [filter, setFilter] = useState<Filter>('all');
  const shown = sorted.filter((person) => filter === 'all' || person.status === filter);

  return (
    <section id="faces" className="sec" aria-labelledby="faces-title">
      <div className="wrap">
        <div className="sec-head rv">
          <h2 id="faces-title" className="h2">The people</h2>
          <p className="lead">
            Liberland figures and community representatives. Speakers and guests for {event.year} will be added here as their
            participation is confirmed.
          </p>
        </div>
        {chips.length > 0 && (
          <div className="chips" role="group" aria-label="Filter by participation status">
            {chips.map((chip) => (
              <button key={chip} type="button" className={filter === chip ? 'chip on' : 'chip'} aria-pressed={filter === chip} aria-controls="people-list" onClick={() => setFilter(chip)}>
                {chip === 'all' ? 'All' : STATUS[chip].label}
              </button>
            ))}
          </div>
        )}
        <div id="people-list" className="people" aria-live="polite">
          {shown.map((person) => <PersonCard key={person.id} person={person} />)}
          {shown.length === 0 && filter !== 'all' && <p className="empty">{EMPTY[filter]}</p>}
        </div>
        <p className="people-note">
          A listing here does not indicate confirmed participation in {event.year} unless it is marked Confirmed speaker or
          Confirmed guest.
        </p>

        <div className="past">
          <div className="past-txt rv">
            <h3 className="h3">Last year’s anniversary</h3>
            <p className="body">
              Panels, the Order of Merit and many friends from abroad: faces from the 11th anniversary celebration in April 2026.
            </p>
          </div>
          <Figure photo={photos.speaker} className="rv" sizes="(max-width: 640px) 50vw, 400px" />
          <Figure photo={photos.recipient} className="rv" sizes="(max-width: 640px) 50vw, 400px" />
        </div>
      </div>
    </section>
  );
}
