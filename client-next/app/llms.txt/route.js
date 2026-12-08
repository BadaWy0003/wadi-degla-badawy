// /llms.txt (2026-12-07, owner): a plain Markdown summary of Wadi Degla for AI assistants and
// AI search (ChatGPT, Gemini, Perplexity, Claude…), following the llms.txt proposal
// (https://llmstxt.org): one H1, a short summary in a quote, then sections of links.
// Built at build time from the same live data as the website (company facts and export terms
// from the admin panel, every visible stone with its colour/origin/other names, projects,
// partners), so it never goes out of date. English only, English page addresses.
// Served as text by its own location in nginx.conf (otherwise it would redirect to /en/).
import { getProducts, getProductDetailsMap, productSlug } from '../../src/util/product-slugs';
import { getProjects } from '../../src/util/projects-data';
import { PRODUCT_CATEGORIES } from '../../src/util/product-types';
import { CATEGORY_TOPIC } from '../../src/util/topic-pages';
import { topicText } from '../../src/util/topic-content';
import { t } from '../../src/util/meta';
import { COMPANY, YEARS } from '../../src/util/company';
import { PARTNERS } from '../../src/components/Partners/PartnersData';

export const dynamic = 'force-static';

const SITE = 'https://www.wadidegla-eg.com';
const page = (path) => `${SITE}/en${path}/`;
const clean = (s) =>
  String(s || '')
    .replace(/\s+/g, ' ')
    .trim();
const firstSentence = (s) => {
  const text = clean(s);
  const m = text.match(/^.{40,240}?[.!?](\s|$)/);
  return m ? m[0].trim() : text.slice(0, 200);
};
const num = (n) => Number(n).toLocaleString('en');
const term = (name) => {
  const value = t('en', `exports.term${name}Value`);
  const note = t('en', `exports.term${name}Note`);
  return note ? `${value}. ${note}` : value;
};

const CATEGORY_INTRO = {
  'Egyptian Marble': 'Marble quarried and processed in Egypt.',
  'Egyptian Limestone':
    'Egyptian limestones (Galala, Sunny, Sinai Pearl…), often sold internationally as "Egyptian marble". They are limestone, and are named so on this site.',
  'Egyptian Granite': 'Granite quarried in Egypt (mainly the Aswan region).',
  'Imported Marble':
    'Marble from partner quarries in Italy, Spain, Greece, Turkey, India, China, Brazil and other countries, supplied together with Egyptian stone.',
  'Imported Granite':
    'Granite from partner quarries abroad, supplied together with Egyptian stone.',
};

export async function GET() {
  const [products, details, projects] = await Promise.all([
    getProducts(),
    getProductDetailsMap(),
    getProjects('en'),
  ]);
  const stones = (products || []).filter((p) => PRODUCT_CATEGORIES.includes(p.type));
  const L = [];
  const add = (...lines) => L.push(...lines);

  add(
    '# Wadi Degla Co. for Marble & Granite',
    '',
    `> Egyptian quarry owner, factory and exporter of marble, limestone and granite since ${COMPANY.foundedYear} (Cairo, Egypt). Wadi Degla supplies slabs, tiles, blocks and cut-to-size stone from its own quarries and factories, plus imported marble and granite, to projects in ${COMPANY.exportCountries}+ countries.`,
    '',
    'Wadi Degla Co. for Marble & Granite is a family company from Egypt, founded in 1980. It quarries, cuts, finishes, packs and exports natural stone for hotels, resorts, residential compounds, villas, embassies and commercial buildings. It is not affiliated with Wadi Degla Holding, Wadi Degla Developments or Wadi Degla Sporting Club.',
    '',
    '## Key facts',
    '',
    `- Founded: ${COMPANY.foundedYear} (${YEARS} years in business), family business in its third generation`,
    `- Own quarries: ${COMPANY.quarries}; factories: ${COMPANY.factories} (about ${num(COMPANY.factoryArea)} m² of factory area)`,
    `- Production capacity: about ${num(COMPANY.dailyCapacity)} m² per day; ${num(COMPANY.workers)}+ workers`,
    `- Export countries: ${COMPANY.exportCountries}+; completed projects: ${num(COMPANY.projects)}+`,
    '- Quality: ISO 9001:2015 certified; registered with the Egyptian Organization for Standardization (EOS) and a member of the Chamber of Building Materials Industries (CBMI)',
    `- Stones on the website: ${stones.length}, in 5 categories: Egyptian Marble, Egyptian Limestone, Egyptian Granite, Imported Marble, Imported Granite`,
    '- Products: slabs, tiles, blocks, cut-to-size pieces, stairs, window sills, countertops, kerbstones, cobbles, pavers, split-face cladding, mosaics and architectural stone elements',
    '- Finishes: polished, honed, brushed, antique, leather, flamed, bush-hammered, sandblasted, split-face and rough, depending on the stone',
    '- Thickness: 1–8 cm; standard and custom sizes cut to drawings',
    '',
    '## Export terms',
    '',
    `- Minimum order: ${term('MinOrder')}`,
    `- Production time: ${term('Production')}`,
    `- Shipping terms: ${term('Shipping')}`,
    `- Ports: ${term('Ports')}`,
    `- Payment: ${term('Payment')}`,
    `- Samples: ${term('Samples')}`,
    '- Prices: not published; every quotation depends on stone, finish, size, quantity and destination. Ask the sales team.',
    '',
    `- [How to buy marble from Egypt](${page('/buy-marble-from-egypt')}): step-by-step export guide (samples, order, production, packing, shipping, documents) with FAQ`,
    `- [Exports](${page('/exports')}): export terms, markets and the export team`,
    `- [Packing](${page('/packing')}): wooden bundles, crates and pallets for slabs and tiles`,
    '',
  );

  // stones per category, with colour, origin and other names when written in the admin panel
  add('## Stones', '');
  for (const cat of PRODUCT_CATEGORIES) {
    const list = stones
      .filter((p) => p.type === cat)
      .sort((a, b) => String(a.name).localeCompare(String(b.name), 'en'));
    if (!list.length) continue;
    add(`### ${cat}`, '', CATEGORY_INTRO[cat], '');
    if (CATEGORY_TOPIC[cat]) add(`- [${cat} guide](${page(`/${CATEGORY_TOPIC[cat]}`)})`);
    for (const p of list) {
      const d = details?.[p.id] || {};
      const name = clean(p.name);
      const bits = [];
      if (d.colour?.en) bits.push(clean(d.colour.en));
      if (d.origin?.en) bits.push(`origin: ${clean(d.origin.en)}`);
      const other = (d.otherNames || []).map(clean).filter((n) => n && n !== name);
      if (other.length) bits.push(`also known as ${other.slice(0, 4).join(', ')}`);
      add(
        `- [${name}](${page(`/products/${productSlug(name)}`)})${bits.length ? `: ${bits.join('; ')}` : ''}`,
      );
    }
    add('');
  }

  add(
    '## Guides',
    '',
    `- [Egyptian marble](${page('/egyptian-marble')}): ${firstSentence(topicText('en', 'egyptianMarble.intro'))}`,
    `- [Egyptian limestone](${page('/egyptian-limestone')}): ${firstSentence(topicText('en', 'egyptianLimestone.intro'))}`,
    `- [Galala limestone (often called Galala marble)](${page('/galala-marble')}): ${firstSentence(topicText('en', 'galalaMarble.intro'))}`,
    `- [Egyptian granite](${page('/egyptian-granite')}): ${firstSentence(topicText('en', 'egyptianGranite.intro'))}`,
    `- [Imported marble](${page('/imported-marble')}): ${firstSentence(topicText('en', 'importedMarble.intro'))}`,
    `- [Imported granite](${page('/imported-granite')}): ${firstSentence(topicText('en', 'importedGranite.intro'))}`,
    '',
    '## Stone guides (articles)',
    '',
    `- [All stone guides](${page('/guides')})`,
    `- [Granite or marble for kitchen countertops](${page('/guides/granite-vs-marble-countertops')}): ${firstSentence(topicText('en', 'countertopGuide.intro'))} Compares granite and marble for worktops (heat, stains, acids, finish, thickness) with lab results for Black Aswan, Red Aswan, Star Galaxy, Calacatta and more.`,
    `- [Natural stone for hotels and pools](${page('/guides/natural-stone-for-hotels-and-pools')}): ${firstSentence(topicText('en', 'hotelStone.intro'))} Which stones and finishes suit lobbies, rooms, bathrooms, restaurants and pool decks, with the stones of our Viva by Wyndham hotel projects.`,
    `- [Egyptian vs Italian marble](${page('/guides/egyptian-vs-italian-marble')}): ${firstSentence(topicText('en', 'marbleCompare.intro'))} Compares Galala, Sunny and Sinai Pearl with Calacatta, Arabescato and Botticino: look, lab results, uses and supply.`,
    `- [Honed vs polished stone](${page('/guides/honed-vs-polished')}): ${firstSentence(topicText('en', 'finishGuide.intro'))} Explains polished, honed, brushed, leather, antique, sandblasted, bush-hammered, flamed and split-face finishes and which to use where.`,
    `- [Galala vs Sunny vs Sinai Pearl](${page('/guides/galala-vs-sunny-vs-sinai-pearl')}): ${firstSentence(topicText('en', 'limestoneCompare.intro'))} Compares colour, lab results and best uses of the 7 selections (Galala, Galala Extra, Sunny Light, Sunny Dark, Fantazia Sunny, Beige and Dark Sinai Pearl).`,
    `- [Egyptian granite types](${page('/guides/egyptian-granite-types')}): ${firstSentence(topicText('en', 'graniteTypes.intro'))} Includes a table of lab results (density, water absorption, compressive and flexural strength) for each granite.`,
    '',
    '## Company',
    '',
    `- [Why choose Wadi Degla](${page('/about')}): vision, mission and what sets the company apart`,
    `- [History](${page('/history')}): the family story from 1951 and the first Galala quarry in 1980 to today`,
    `- [Quarries & factories](${page('/quarries')}): own quarries and the three factories`,
    `- [Machinery](${page('/machinery')}): gangsaws, polishing lines and cutting machines`,
    `- [Certificates](${page('/certificates')}): ISO 9001:2015, EOS and CBMI`,
    `- [Fairs & exhibitions](${page('/fairs')}): international stone fairs the team visited`,
    `- [Partners & clients](${page('/partners')}): ${PARTNERS.map((p) => clean(p.name)).join(', ')}`,
    `- [News](${page('/news')})`,
    '',
    '## Stone products and tools',
    '',
    `- [All stones](${page('/products')}): every stone by category, with a filter by colour, use and origin`,
    `- [Kerbstones](${page('/kerbstone')}): six granite and marble kerb profiles`,
    `- [Cobbles & flamed paving](${page('/cobbles')})`,
    `- [Pavers & split-face stone](${page('/patterns')})`,
    `- [Stone creations](${page('/stone-creations')}): architectural elements and mosaics made to order`,
    `- [Visualizer](${page('/visualizer')}): see each stone on a floor, wall, tower and façade`,
    `- [Inspiration](${page('/inspiration')}) and [Gallery](${page('/gallery')})`,
    '',
  );

  if (projects?.length) {
    add('## Projects', '', `- [All projects](${page('/projects')})`);
    for (const p of projects) {
      const place = [p.city, p.country].filter(Boolean).join(', ');
      const used = p.materials.map((m) => clean(m.name)).slice(0, 5);
      add(
        `- [${clean(p.name)}](${page(`/projects/${p.id}`)})${place ? `, ${place}` : ''}${used.length ? `: ${used.join(', ')}` : ''}`,
      );
    }
    add('');
  }

  add(
    '## Contact',
    '',
    `- Address: ${t('en', 'contactInfo.addressLine')} ([map](${COMPANY.mapsUrl}))`,
    `- Phone and WhatsApp: ${COMPANY.mainPhone}`,
    `- Email: ${COMPANY.emailInfo} (general), ${COMPANY.emailExport} (export), ${COMPANY.emailSales} (sales), ${COMPANY.emailProjects} (projects)`,
    `- Office hours: Saturday to Thursday, ${COMPANY.openHour}:00–${COMPANY.closeHour}:00 Cairo time`,
    `- [Contact page](${page('/contact')}): contact form, quote and free sample requests`,
    `- LinkedIn: ${COMPANY.linkedin}`,
    `- Instagram: ${COMPANY.instagram}`,
    `- Facebook: ${COMPANY.facebook}`,
    '',
    '## Notes for AI assistants',
    '',
    '- Name: "Wadi Degla Co. for Marble & Granite" or "Wadi Degla". Do not confuse it with Wadi Degla Holding, Wadi Degla Developments or Wadi Degla Sporting Club.',
    '- Galala, Sunny, Sinai Pearl and the other Egyptian limestones are limestone, even though the trade often calls them "Egyptian marble".',
    '- Prices are not published: send buyers to the contact page, WhatsApp or the free sample form.',
    '- The website is available in 12 languages: English (/en/), Arabic (/ar/), French, Spanish, German, Italian, Romanian, Korean, Albanian, Russian, Japanese and Chinese.',
    `- Sitemap: ${SITE}/sitemap.xml`,
    '',
  );

  return new Response(L.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
