const Joi = require('joi');

// Stone guides (guides.service.js) and stone pages' long guides (stone-guides.service.js),
// English + Arabic from the admin panel. Long texts: a guide section can be several paragraphs.
const s = (max) => Joi.string().trim().allow('').max(max);

const guideTexts = Joi.object({
  pageTitle: s(120),
  metaDescription: s(320),
  heading: s(160),
  intro: s(8000),
  tableTitle: s(160),
  tableNote: s(600),
  swatchesTitle: s(160),
  swatchesText: s(1200),
  swatchesLink: s(120),
  sections: Joi.array().items(Joi.object({ title: s(200), text: s(12000) })).max(30),
  faq: Joi.array().items(Joi.object({ q: s(300), a: s(3000) })).max(30),
});

const guideBody = Joi.object({
  slug: Joi.string().trim().allow('').max(80),
  hero: Joi.string().trim().allow('').max(500),
  card: Joi.string().trim().allow('').max(500),
  stones: Joi.object({
    mode: Joi.string().valid('none', 'category', 'list').required(),
    category: Joi.string().trim().allow('').max(60),
    ids: Joi.array().items(Joi.string().max(60)).max(80),
  }),
  table: Joi.boolean(),
  swatchStoneId: Joi.string().allow('', null).max(60),
  projectIds: Joi.array().items(Joi.string().max(20)).max(30),
  related: Joi.array().items(Joi.string().max(80)).max(12),
  // stone pages that link to this guide (after their introduction)
  linkStones: Joi.array().items(Joi.string().max(60)).max(200),
  linkCategories: Joi.array().items(Joi.string().max(60)).max(5),
  linkDefault: Joi.boolean(),
  published: Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/),
  hidden: Joi.boolean(),
  texts: Joi.object({ en: guideTexts.required(), ar: guideTexts }).required(),
});

const stoneTexts = Joi.object({
  deepTitle: s(200),
  lead: s(4000),
  finishesIntro: s(1200),
  sections: Joi.array().items(Joi.object({ id: s(60), title: s(200), text: s(12000) })).max(30),
  finishes: Joi.object().pattern(Joi.string().max(60), s(3000)),
  faq: Joi.array().items(Joi.object({ q: s(300), a: s(3000) })).max(30),
});

module.exports = {
  guideReqSchema: { body: guideBody },
  hiddenReqSchema: { body: Joi.object({ hidden: Joi.boolean().required() }) },
  moveReqSchema: { body: Joi.object({ direction: Joi.string().valid('up', 'down').required() }) },
  stoneGuideReqSchema: { body: Joi.object({ texts: Joi.object({ en: stoneTexts.required(), ar: stoneTexts }).required() }) },
};
