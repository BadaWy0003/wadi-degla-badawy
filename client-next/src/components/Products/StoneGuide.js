import { finishLabel } from '../../util/finishes';
import { smallestStonePhoto, tintProps } from '../../util/responsive-img';
import NearImg from '../NearImg';

// The long guide of a stone that has one (admin panel: Stones → the stone → Stone guide; src/util/stone-content.js):
// an "On this page" row, the written sections ("- " lines become lists), the stone's own
// finishes with a photo and where to use each, and an FAQ (answers always in the HTML).
const paragraphs = (text = '') =>
  String(text)
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

const fill = (text = '', name) => String(text).replace(/\{\{name\}\}/g, name);

export default function StoneGuide({ deep, name, finishes, t }) {
  const sections = deep.sections || [];
  const finishCards = finishes.filter((f) => deep.finishes?.[f.finish]);
  const faq = deep.faq || [];
  const c = deep.common || {};
  const nav = [
    ...sections.map((s) => ({ id: `sg-${s.id}`, label: s.title })),
    ...(finishCards.length ? [{ id: 'sg-finishes', label: fill(c.finishesTitle, name) }] : []),
    ...(faq.length ? [{ id: 'sg-faq', label: fill(c.faqTitle, name) }] : []),
  ];
  return (
    <section className="spd-section spd-deep" id="stone-guide">
      <p className="spd-deep-eyebrow">{c.deepEyebrow}</p>
      <h2>{deep.deepTitle}</h2>
      {deep.lead && <p className="spd-deep-lead">{deep.lead}</p>}

      <div className="spd-deep-grid">
        <aside className="spd-deep-nav" aria-label={c.onThisPage}>
          <p>{c.onThisPage}</p>
          <ol>
            {nav.map((n) => (
              <li key={n.id}>
                <a href={`#${n.id}`}>{n.label}</a>
              </li>
            ))}
          </ol>
        </aside>

        <div className="spd-deep-body">
          {sections.map((s) => (
            <section key={s.id} id={`sg-${s.id}`} className="spd-deep-part">
              <h3>{s.title}</h3>
              {paragraphs(s.text).map((p, j) =>
                p.startsWith('- ') ? (
                  <ul key={j} className="spd-deep-list">
                    {p.split(/\n/).map((li, n) => (
                      <li key={n}>{li.replace(/^-\s*/, '')}</li>
                    ))}
                  </ul>
                ) : (
                  <p key={j}>{p}</p>
                ),
              )}
            </section>
          ))}

          {finishCards.length > 0 && (
            <section id="sg-finishes" className="spd-deep-part">
              <h3>{fill(c.finishesTitle, name)}</h3>
              <p>{fill(deep.finishesIntro || c.finishesIntro, name)}</p>
              <ul className="spd-deep-finishes">
                {finishCards.map((f) => (
                  <li key={f.finish}>
                    <NearImg
                      src={smallestStonePhoto(f)}
                      {...tintProps(f)}
                      alt={`${name} – ${finishLabel(t, f.finish)}`}
                      width="320"
                      height="320"
                    />
                    <div>
                      <strong>{finishLabel(t, f.finish)}</strong>
                      <span>{deep.finishes[f.finish]}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {faq.length > 0 && (
            <section id="sg-faq" className="spd-deep-part">
              <h3>{fill(c.faqTitle, name)}</h3>
              <div className="spd-deep-faq">
                {faq.map((f, i) => (
                  <details key={i}>
                    <summary>{f.q}</summary>
                    <p>{f.a}</p>
                  </details>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </section>
  );
}
