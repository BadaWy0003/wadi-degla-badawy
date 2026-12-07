const Joi = require('joi');
const { LANGS, FORMS, USES, TECH, TRAFFIC } = require('../services/product-details.service');

// Stone details (all optional). Texts are plain; the service trims them and keeps only the
// known forms/uses. Technical values are numbers without units.
const textIn = (max) => Joi.string().trim().allow('').max(max);
const langs = (max, keys) => Joi.object(Object.fromEntries(keys.map((l) => [l, textIn(max)])));

const productDetailsReqSchema = {
  body: Joi.object({
    description: langs(4000, LANGS),
    otherNames: Joi.array().items(Joi.string().trim().max(80)).max(10),
    origin: langs(120, ['en', 'ar']),
    colour: langs(160, ['en', 'ar']),
    forms: Joi.array()
      .items(Joi.string().valid(...FORMS))
      .max(FORMS.length),
    thicknesses: textIn(80),
    sizes: textIn(300),
    uses: Joi.array()
      .items(Joi.string().valid(...USES))
      .max(USES.length),
    traffic: Joi.string().valid('', ...TRAFFIC),
    // the products page filter's colours (ids of the Stone colours list, at most 2)
    filterColours: Joi.array().items(Joi.string().pattern(/^[a-z0-9-]{1,60}$/)).max(2),
    // the filter's origin countries (2-letter codes, at most 2)
    filterOrigins: Joi.array().items(Joi.string().pattern(/^[A-Z]{2}$/)).max(2),
    tech: Joi.object(Object.fromEntries(TECH.map((k) => [k, Joi.number().min(0).max(100000).allow(null, '')]))),
  }).required(),
};

module.exports = { productDetailsReqSchema };
