const express = require('express');
const Joi = require('joi');
const AuthController = require('../controllers/auth.controller');
const validate = require('../middlewares/request-validator.middleware');
const { registerCustomerReqSchema, loginCustomerReqSchema } = require('../validations/customer.validation.schema');
const { customerAuth, adminAuth } = require('../middlewares/authenticate.middleware');
const authorize = require('../middlewares/authorize.middleware');
const { rateLimit } = require('../middlewares/rate-limit.middleware');

const router = express.Router();

// Password guessing: at most 10 login attempts per 15 minutes per IP (per server machine).
const customerLoginLimit = rateLimit({ windowMs: 15 * 60 * 1000, max: 10 });
const adminLoginLimit = rateLimit({ windowMs: 15 * 60 * 1000, max: 10 });

router.post('/customer/register', validate(registerCustomerReqSchema), AuthController.customerRegister);
router.post('/customer/login', customerLoginLimit, validate(loginCustomerReqSchema), AuthController.customerLogin);
router.get('/customer/check-auth', customerAuth, AuthController.customerCheckAuth);
router.get('/admin/check-auth', adminAuth, authorize('MODERATOR'), AuthController.adminCheckAuth);
router.post('/admin/login', adminLoginLimit, validate(loginCustomerReqSchema), AuthController.adminLogin);
// Step 2 (6-digit code, or setting it up): its own limit, so codes can't be guessed either
const adminCodeLimit = rateLimit({ windowMs: 15 * 60 * 1000, max: 10 });
const codeBody = {
  body: Joi.object({ ticket: Joi.string().max(1000).required(), code: Joi.string().trim().max(20).required() }),
};
router.post('/admin/login/code', adminCodeLimit, validate(codeBody), AuthController.adminLoginCode);
router.post('/admin/login/setup', adminCodeLimit, validate(codeBody), AuthController.adminLoginSetup);
router.post('/admin/logout', adminAuth, AuthController.adminLogout);
router.post('/logout', AuthController.deleteCookie);

module.exports = router;
