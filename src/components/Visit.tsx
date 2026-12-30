import { useState } from 'react';
import { event, faq, visit } from '../data/anniversary';
import { mailto, venueHost } from '../lib/event';
import { Arrow, Linkify, NewTab } from './Tag';


/** 10 · Practical information — address, accommodation, travel and the questions. */
export function Visit() {
  // Which question is open; the first one to begin with, -1 for none. Opening one closes the others.
  const [open, setOpen] = useState(0);
  const v = event.venue;
  return (
    <section id="visit" className="sec sec-spring" aria-labelledby="visit-title">
      <div className="wrap visit-grid">
        <div className="rv">
          <h2 id="visit-title" className="h2">Practical information</h2>
          <dl className="addr">
            <div><dt>Venue</dt><dd>{v.name}</dd></div>
            <div><dt>Address</dt><dd><address>{v.street}<br />{v.postcode} {v.city}<br />{v.country}</address></dd></div>
            <div><dt>Contact</dt><dd><a href={mailto()}>{event.contact.email}</a></dd></div>
            <div><dt>Venue site</dt><dd><a href={v.url} target="_blank" rel="noopener">{venueHost}<NewTab /></a></dd></div>
          </dl>
          <div className="visit-btns">
            <a className="btn btn-primary" href={v.mapsUrl} target="_blank" rel="noopener">Get directions <Arrow c="↗" /><NewTab /></a>
            <a className="btn btn-line" href={v.url} target="_blank" rel="noopener">{v.name} website<NewTab /></a>
          </div>
          <p className="notice"><strong>The venue is in {v.country}</strong>{visit.notice}</p>
        </div>
        <div className="rv">
          <div className="info">
            <div>
              <h3>Accommodation</h3>
              <p className="body">{visit.accommodation} <a href={mailto()}>{event.contact.email}</a>.</p>
            </div>
            <div>
              <h3>Travel</h3>
              <p className="body">{visit.travel}</p>
            </div>
          </div>
          <h3 className="faq-h">Questions</h3>
          <div className="faq">
            {faq.map((item, i) => (
              <div key={item.q}>
                <h4 style={{ margin: 0, font: 'inherit' }}>
                  <button
                    type="button"
                    className="faq-q"
                    id={`faq-q-${i}`}
                    aria-expanded={open === i}
                    aria-controls={`faq-a-${i}`}
                    onClick={() => setOpen(open === i ? -1 : i)}
                  >
                    <span>{item.q}</span>
                    <span className="faq-ic" aria-hidden="true">{open === i ? '−' : '+'}</span>
                  </button>
                </h4>
                <p className="faq-a fade-in" id={`faq-a-${i}`} role="region" aria-labelledby={`faq-q-${i}`} hidden={open !== i}>
                  <Linkify text={item.a} />
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
