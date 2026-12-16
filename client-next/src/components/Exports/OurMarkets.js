'use client';
import React, { useState } from 'react';
import './Exports.css';
import { useTranslation } from 'react-i18next';

// "Global Markets" (home + Exports pages): a dotted gold world map with shipping routes from
// Egypt to each market (owner, 2026-12-01; replaced the amCharts globe). The dots are one small
// static file, `world-dots.svg`, made by tools/make-world-dots.js with the same MAP numbers.
// ?v=2: the fixed map (2026-12-16, Russia no longer draws a band across the top) reaches
// everyone at once instead of after the 30-day photo cache; raise it when the file changes.
const MAP_SRC = '/Assets/Media/Exports/world-dots.svg?v=2';
const MAP = { w: 1000, h: 470, west: -168, east: 192, north: 80, south: -58 };
const xy = ([lon, lat]) => [
  (((lon < MAP.west ? lon + 360 : lon) - MAP.west) / (MAP.east - MAP.west)) * MAP.w,
  ((MAP.north - lat) / (MAP.north - MAP.south)) * MAP.h,
];

// Egyptian ports: Alexandria for the Mediterranean, Europe, the Americas and West Africa;
// Ain Sokhna (Red Sea) for the Gulf, Asia, East Africa and Australia.
const PORTS = { alex: [29.9, 31.2], sokhna: [32.35, 29.6] };

// [lon, lat] of each market's main city or port, and the Egyptian port its route starts from
const PLACES = {
  US: [[-74, 40.7], 'alex'],
  GB: [[-0.1, 51.5], 'alex'],
  RO: [[28.6, 44.2], 'alex'],
  TR: [[29, 41], 'alex'],
  AL: [[19.45, 41.3], 'alex'],
  MX: [[-96.1, 19.2], 'alex'],
  BR: [[-46.3, -23.95], 'alex'],
  PA: [[-79.5, 8.98], 'alex'],
  VE: [[-66.9, 10.6], 'alex'],
  BS: [[-77.35, 25.05], 'alex'],
  DO: [[-69.9, 18.47], 'alex'],
  BG: [[27.9, 43.2], 'alex'],
  XK: [[21.17, 42.67], 'alex'],
  SK: [[17.1, 48.15], 'alex'],
  SI: [[13.73, 45.55], 'alex'],
  DE: [[10, 53.55], 'alex'],
  MT: [[14.5, 35.9], 'alex'],
  GR: [[23.6, 37.95], 'alex'],
  LB: [[35.5, 33.9], 'alex'],
  LY: [[13.2, 32.9], 'alex'],
  SN: [[-17.45, 14.7], 'alex'],
  GM: [[-16.58, 13.45], 'alex'],
  RU: [[37.6, 55.75], 'alex'],
  CN: [[121.5, 31.2], 'sokhna'],
  KR: [[129, 35.1], 'sokhna'],
  KW: [[47.98, 29.37], 'sokhna'],
  JO: [[35, 29.5], 'sokhna'],
  IQ: [[44.4, 33.3], 'sokhna'],
  SA: [[39.2, 21.5], 'sokhna'],
  AE: [[55.3, 25.27], 'sokhna'],
  KE: [[39.67, -4.05], 'sokhna'],
  AU: [[151.2, -33.87], 'sokhna'],
};

const c = (name, code, key) => ({ name, code, translationKey: `countries.${key}` });
const continentData = {
  // Core markets first (owner, 2026-11-25; 2026-11-27: USA, UK, Romania, Turkey, Albania, Mexico)
  'Core markets': [
    c('USA', 'US', 'usa'),
    c('United Kingdom', 'GB', 'unitedKingdom'),
    c('Romania', 'RO', 'romania'),
    c('Turkey', 'TR', 'turkey'),
    c('Albania', 'AL', 'albania'),
    c('Mexico', 'MX', 'mexico'),
  ],
  'North & South America': [
    c('USA', 'US', 'usa'),
    c('Brazil', 'BR', 'brazil'),
    c('Panama', 'PA', 'panama'),
    c('Venezuela', 'VE', 'venezuela'),
    c('Mexico', 'MX', 'mexico'),
    c('Bahamas', 'BS', 'bahamas'),
    c('Dominican Republic', 'DO', 'dominicanRepublic'),
  ],
  Europe: [
    c('Romania', 'RO', 'romania'),
    c('Albania', 'AL', 'albania'),
    c('Bulgaria', 'BG', 'bulgaria'),
    c('Kosovo', 'XK', 'kosovo'),
    c('Slovakia', 'SK', 'slovakia'),
    c('Slovenia', 'SI', 'slovenia'),
    c('Germany', 'DE', 'germany'),
    c('Malta', 'MT', 'malta'),
    c('Turkey', 'TR', 'turkey'),
    c('Greece', 'GR', 'greece'),
    c('United Kingdom', 'GB', 'unitedKingdom'),
  ],
  Asia: [
    c('China', 'CN', 'china'),
    c('South Korea', 'KR', 'southKorea'),
    c('Russia', 'RU', 'russia'),
    c('Lebanon', 'LB', 'lebanon'),
    c('Kuwait', 'KW', 'kuwait'),
    c('Jordan', 'JO', 'jordan'),
    c('Iraq', 'IQ', 'iraq'),
    c('Saudi Arabia', 'SA', 'saudiArabia'),
    c('UAE', 'AE', 'uae'),
  ],
  Africa: [
    c('Senegal', 'SN', 'senegal'),
    c('Kenya', 'KE', 'kenya'),
    c('Gambia', 'GM', 'gambia'),
    c('Libya', 'LY', 'libya'),
  ],
  Australia: [c('Australia', 'AU', 'australia')],
};

// a curved route from the Egyptian port to the market, bending north like a flight path
function route(code) {
  const [at, port] = PLACES[code];
  const a = xy(PORTS[port]);
  const b = xy(at);
  const dist = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const mx = (a[0] + b[0]) / 2;
  const my = (a[1] + b[1]) / 2 - Math.max(12, dist * 0.32);
  return {
    d: `M${a[0].toFixed(1)} ${a[1].toFixed(1)}Q${mx.toFixed(1)} ${my.toFixed(1)} ${b[0].toFixed(1)} ${b[1].toFixed(1)}`,
    b,
  };
}

const EGYPT = xy(PORTS.sokhna);
const VIEW = 1 / 1.9; // share of the map shown on phones (see .om-map-inner in Exports.css)

export default function OurMarkets() {
  const { t } = useTranslation();
  const [continent, setContinent] = useState('Core markets');
  const [selected, setSelected] = useState('US');
  const countries = continentData[continent];

  const pickContinent = (name) => {
    setContinent(name);
    setSelected(continentData[name][0].code);
  };

  // phones show part of the map: centre it between Egypt and the chosen market
  const target = xy(PLACES[selected][0])[0] / MAP.w;
  const centre = (target + EGYPT[0] / MAP.w) / 2;
  const shift = Math.min(Math.max(centre - VIEW / 2, 0), 1 - VIEW);
  const name = (code) =>
    t(`exports.${continentData[continent].find((x) => x.code === code).translationKey}`);
  const sel = route(selected);

  return (
    <section className="our-markets" aria-label={t('exports.marketsAlt')}>
      <h2>{t('exports.marketsTitle')}</h2>
      <p className="our-markets-sub-1">{t('exports.marketsDescription1')}</p>
      <div className="continent-buttons">
        {Object.keys(continentData).map((name) => (
          <button
            type="button"
            key={name}
            className={continent === name ? 'active' : ''}
            aria-pressed={continent === name}
            onClick={() => pickContinent(name)}
          >
            {t(`exports.continents.${name}`)}
          </button>
        ))}
      </div>
      <div className="country-list">
        {countries.map((country) => (
          <button
            type="button"
            key={country.code}
            onClick={() => setSelected(country.code)}
            className={selected === country.code ? 'active' : ''}
            aria-pressed={selected === country.code}
          >
            <i aria-hidden="true" />
            {t(`exports.${country.translationKey}`)}
          </button>
        ))}
      </div>
      <p className="our-markets-sub-2">{t('exports.marketsDescription2')}</p>

      <div className="om-map" dir="ltr">
        <div className="om-map-inner" style={{ '--om-shift': shift.toFixed(3) }}>
          <img src={MAP_SRC} alt="" width={MAP.w} height={MAP.h} loading="lazy" decoding="async" />
          <svg viewBox={`0 0 ${MAP.w} ${MAP.h}`} aria-hidden="true">
            {countries
              .filter((x) => x.code !== selected)
              .map((x) => {
                const r = route(x.code);
                return (
                  <g key={x.code} className="om-pin" onClick={() => setSelected(x.code)}>
                    <path className="om-route" d={r.d} />
                    <circle className="om-halo" cx={r.b[0]} cy={r.b[1]} r="8" />
                    <circle className="om-dot" cx={r.b[0]} cy={r.b[1]} r="3.4" />
                  </g>
                );
              })}
            <g key={selected} className="om-pin is-on">
              <path id="om-active" className="om-route" d={sel.d} pathLength="1" />
              <circle className="om-ship" r="3">
                <animateMotion dur="3.2s" repeatCount="indefinite">
                  <mpath href="#om-active" />
                </animateMotion>
              </circle>
              <circle className="om-halo" cx={sel.b[0]} cy={sel.b[1]} r="10" />
              <circle className="om-dot" cx={sel.b[0]} cy={sel.b[1]} r="4" />
              <text className="om-label" x={sel.b[0]} y={sel.b[1] - 15}>
                {name(selected)}
              </text>
            </g>
            <circle className="om-home-ring" cx={EGYPT[0]} cy={EGYPT[1]} r="5" />
            <circle className="om-home" cx={EGYPT[0]} cy={EGYPT[1]} r="4.5" />
            <text className="om-label om-home-label" x={EGYPT[0] + 9} y={EGYPT[1] + 20}>
              {t('exports.countries.egypt')}
            </text>
          </svg>
        </div>
      </div>
    </section>
  );
}
