import { useRef, useState, type KeyboardEvent } from 'react';
import { event, people, programme, type Session } from '../data/anniversary';
import { parts, short } from '../lib/dates';
import { anniversaryDay, anniversaryDayLong, dateRange, datesConfirmed, foundingLong, visibleDays } from '../lib/event';
import { Pill } from './Tag';

/** "14:00–15:30", "14:00", or "Time TBC" while no time is set. */
function sessionTime({ start, end }: Session) {
  if (!start) return 'Time TBC';
  return end ? `${start}–${end}` : start;
}

/** "Main hall · Name, Name", whatever of it is known. Only confirmed speakers are named. */
function sessionDetails({ location, speakerIds }: Session) {
  const names = speakerIds
    .map((id) => people.find((person) => person.id === id))
    .filter((person) => person?.status === 'speaker')
    .map((person) => person!.name);
  return [location, names.join(', ')].filter(Boolean).join(' · ');
}

/** Where the event lies relative to the founding anniversary, for the note under the programme. */
function relationToAnniversary() {
  if (anniversaryDay > event.dates.end) return 'in the days before it';
  if (anniversaryDay < event.dates.start) return 'in the days after it';
  return 'around it';
}

function SessionRow({ session }: { session: Session }) {
  const details = sessionDetails(session);
  return (
    <li>
      <span className="s-time">{sessionTime(session)}</span>
      <span className="s-title">
        {session.title}
        {session.description && <span className="s-desc">{session.description}</span>}
        {details && <span className="s-meta">{details}</span>}
      </span>
      {session.status === 'confirmed' ? <Pill ok>Confirmed</Pill> : <Pill prov>Provisional</Pill>}
    </li>
  );
}

/**
 * 5 · The programme — a tab for each day and one panel with the schedule.
 *
 * Works from the keyboard as screen readers expect of tabs: only the open tab can be reached with Tab ("roving
 * tabindex"), and the arrows, Home and End move between the tabs.
 */
export function Programme() {
  const [current, setCurrent] = useState(programme.initialDay);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const day = visibleDays[current];
  const count = visibleDays.length;

  const goTo = (index: number) => {
    const next = (index + count) % count; // past the last tab comes the first one, and the other way round
    setCurrent(next);
    tabs.current[next]?.focus();
  };
  const onKey = (keyEvent: KeyboardEvent) => {
    const { key } = keyEvent;
    if (key === 'ArrowRight' || key === 'ArrowDown') goTo(current + 1);
    else if (key === 'ArrowLeft' || key === 'ArrowUp') goTo(current - 1);
    else if (key === 'Home') goTo(0);
    else if (key === 'End') goTo(count - 1);
    else return;
    keyEvent.preventDefault(); // the page must not scroll as well
  };

  return (
    <section id="programme" className="sec" aria-labelledby="prog-title">
      <div className="wrap">
        <div className="sec-head rv">
          <div>
            <p className="eyebrow">{dateRange}</p>
            <h2 id="prog-title" className="h2" style={{ marginTop: 10 }}>The programme</h2>
          </div>
          <div className="prog-meta">
            {programme.status === 'provisional' && <Pill prov>Provisional programme</Pill>}
            <p className="body">{programme.note}</p>
          </div>
        </div>
        <div className="days" role="tablist" aria-label="Programme days" onKeyDown={onKey}>
          {visibleDays.map(({ date, title }, i) => {
            const { weekday, day: dayNumber, month } = parts(date);
            return (
              <button
                key={date}
                ref={(button) => { tabs.current[i] = button; }}
                type="button"
                role="tab"
                id={`day-tab-${i}`}
                aria-controls="day-panel"
                aria-selected={i === current}
                tabIndex={i === current ? 0 : -1}
                className={i === current ? 'day on' : 'day'}
                onClick={() => setCurrent(i)}
              >
                <span className="day-d">{weekday.slice(0, 3)} {dayNumber} {month.slice(0, 3)}</span>
                <span className="day-t">{title}</span>
              </button>
            );
          })}
        </div>
        {/* The key makes React build a new panel for each day, which starts the fade-in again. */}
        <div key={current} id="day-panel" className="day-panel fade-in" role="tabpanel" aria-labelledby={`day-tab-${current}`} tabIndex={0}>
          <div className="panel-head">
            <h3 className="h3">{day.title}</h3>
            <span className="eyebrow">{short(day.date)}{datesConfirmed ? '' : ' · Provisional'}</span>
          </div>
          <p className="body">{day.lead}</p>
          <ul className="sessions">
            {day.sessions.map((session) => <SessionRow key={session.title} session={session} />)}
          </ul>
        </div>
        <p className="prog-foot rv">
          <strong>{short(anniversaryDay)}</strong>
          <span>
            The founding anniversary itself falls on {anniversaryDayLong}, twelve years after the proclamation of {foundingLong}.
            The anniversary gathering takes place {relationToAnniversary()}.
          </span>
        </p>
      </div>
    </section>
  );
}
