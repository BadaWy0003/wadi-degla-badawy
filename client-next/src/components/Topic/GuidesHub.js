// The Stone Guides page (/guides/, 2026-12-08, owner chose the name "Stone Guides"): every
// stone guide as a photo card, newest articles first. Server component, same look as the
// guides themselves (TopicPage.css, scoped .tp). Only the guides written in the page's language.
import LangLink from '../LangLink';
import { topicText } from '../../util/topic-content';
import { TOPIC_PAGES, GUIDE_ORDER, guideInLang } from '../../util/topic-pages';
import HeroPreload from '../HeroPreload';
import { heroPhoneSrc } from '../../util/hero-images';
import './TopicPage.css';

export const GUIDES_HERO = '/Assets/Media/Hero/guides-hero.webp';

export default function GuidesHub({ lang }) {
  const c = (path) => topicText(lang, `common.${path}`);
  const guides = GUIDE_ORDER.filter((key) => guideInLang(key, lang)).map((key) => ({
    key,
    href: `/${TOPIC_PAGES[key].slug}/`,
    card: TOPIC_PAGES[key].card || TOPIC_PAGES[key].hero,
    title: topicText(lang, `${key}.heading`),
    text: topicText(lang, `${key}.metaDescription`),
  }));
  return (
    <div className="tp">
      <HeroPreload src={GUIDES_HERO} />
      <div
        className="tp-hero"
        style={{
          '--tp-hero': `url("${GUIDES_HERO}")`,
          '--tp-hero-phone': `url("${heroPhoneSrc(GUIDES_HERO)}")`,
        }}
      >
        <div className="tp-wrap">
          <div className="tp-crumb">
            <LangLink href="/">{c('breadcrumbHome')}</LangLink>
            <span aria-hidden="true">›</span>
            <span className="tp-crumb-here">{c('guidesTitle')}</span>
          </div>
          <p className="tp-eyebrow">{c('eyebrowGuide')}</p>
          <h1>{c('guidesTitle')}</h1>
          <p className="tp-lead">{c('guidesIntro')}</p>
        </div>
      </div>
      <div className="tp-wrap">
        <ul className="tp-guides">
          {guides.map((g) => (
            <li key={g.key}>
              <LangLink href={g.href}>
                <span className="tp-guide-img">
                  <img loading="lazy" src={g.card} alt="" width="640" height="360" />
                </span>
                <strong>{g.title}</strong>
                <span className="tp-guide-text">{g.text}</span>
                <span className="tp-guide-more">
                  {c('guidesRead')} <span aria-hidden="true">→</span>
                </span>
              </LangLink>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
