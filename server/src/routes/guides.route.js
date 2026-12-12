const express = require('express');
const GuidesService = require('../services/guides.service');
const StoneGuidesService = require('../services/stone-guides.service');
const Translate = require('../services/translate.service');
const { adminAuth } = require('../middlewares/authenticate.middleware');
const authorize = require('../middlewares/authorize.middleware');
const validate = require('../middlewares/request-validator.middleware');
const { uploadPhotos } = require('../middlewares/upload-photos.middleware');
const { guideReqSchema, hiddenReqSchema, moveReqSchema, stoneGuideReqSchema } = require('../validations/guides.validation.schema');

// Stone guides (/api/guides) and the stone pages' long guides (/api/guides/stones), 2026-12-12.
// Guides: ADMIN and SUPER_ADMIN (like news and projects). Stone guides: MODERATOR+ (like the
// other stone details, edited in the same stone editor).
const router = express.Router();
const admin = [adminAuth, authorize('ADMIN')];
const editor = [adminAuth, authorize('MODERATOR')];

const handle = (fn) => async (req, res) => {
  try {
    res.status(200).json({ data: await fn(req) });
  } catch (error) {
    if (error.statusCode) return res.status(error.statusCode).json({ message: error.message });
    console.error('Guides error:', error.message);
    return res.status(500).json({ message: 'Internal server error' });
  }
};
const who = (req) => req.user?.email || req.user?.id || null;

// Public: the website build.
router.get('/', handle(() => GuidesService.listPublic()));
router.get('/stones', handle(() => StoneGuidesService.listPublic()));

// Stone pages' guides (before the /admin/:id routes)
router.get('/admin/stones/:productId', ...editor, handle((req) => StoneGuidesService.get(req.params.productId)));
router.put(
  '/admin/stones/:productId',
  ...editor,
  validate(stoneGuideReqSchema),
  handle((req) => StoneGuidesService.save(req.params.productId, req.body, who(req))),
);
router.post(
  '/admin/stones/:productId/translate',
  ...editor,
  handle((req) => Translate.start(StoneGuidesService, 'stone', req.params.productId)),
);

// Guides
router.get('/admin/all', ...admin, handle(() => GuidesService.listAll()));
router.post('/admin/photos', ...admin, uploadPhotos, handle((req) => {
  if (!req.files?.length) throw Object.assign(new Error('No photos received.'), { statusCode: 400 });
  return GuidesService.uploadPhotos(req.files);
}));
router.post('/admin', ...admin, validate(guideReqSchema), handle((req) => GuidesService.create(req.body, who(req))));
router.get('/admin/:id', ...admin, handle((req) => GuidesService.get(req.params.id)));
router.put('/admin/:id', ...admin, validate(guideReqSchema), handle((req) => GuidesService.update(req.params.id, req.body, who(req))));
router.put('/admin/:id/visibility', ...admin, validate(hiddenReqSchema), handle((req) => GuidesService.setHidden(req.params.id, req.body.hidden, who(req))));
router.put('/admin/:id/move', ...admin, validate(moveReqSchema), handle((req) => GuidesService.move(req.params.id, req.body.direction, who(req))));
router.post('/admin/:id/translate', ...admin, handle((req) => Translate.start(GuidesService, 'guide', req.params.id)));
router.delete('/admin/:id', ...admin, handle((req) => GuidesService.remove(req.params.id, who(req))));

module.exports = router;
