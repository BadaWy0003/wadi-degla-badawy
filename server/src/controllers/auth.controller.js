const AuthController = {};
const MfaService = require('../services/mfa.service');
const { db } = require('../start/firebase');
const { col } = require('../start/data-area');
const AuthService = require('../services/auth.service');

AuthController.customerRegister = async (req, res) => {
  const { fullName, companyName, rnc, email, phone, whatsapp, country, countryCode, address, port, savedStones, password } =
    req.body;

  try {
    const data = await AuthService.createCustomerAndGenerateToken({
      fullName,
      companyName,
      rnc,
      email,
      phone,
      whatsapp,
      country,
      countryCode,
      address,
      port,
      savedStones,
      password,
    });
    res.status(201).cookie('auth', data.token, { httpOnly: true }).json({
      id: data.newCustomer.id,
      fullName: data.newCustomer.fullName,
      companyName: data.newCustomer.companyName,
      rnc: data.newCustomer.rnc,
      email: data.newCustomer.email,
      phone: data.newCustomer.phone,
      whatsapp: data.newCustomer.whatsapp,
      country: data.newCustomer.country,
      countryCode: data.newCustomer.countryCode,
      address: data.newCustomer.address,
      port: data.newCustomer.port,
      savedStones: data.newCustomer.savedStones || [],
      token: data.token,
    });
  } catch (err) {
    const statusCode = err.statusCode || 400; // Default to 400 if no statusCode is set
    res.status(statusCode).send({ message: err.message });
  }
};

AuthController.customerLogin = async (req, res) => {
  const { email, password } = req.body;

  try {
    const data = await AuthService.loginCustomerAndSignToken({
      email,
      password,
    });

    res
      .status(200)
      .cookie('auth', data.token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'Strict',
        maxAge: 7 * 24 * 60 * 60 * 1000,
      })
      .json({
        id: data.customer.id,
        fullName: data.customer.fullName,
        companyName: data.customer.companyName,
        rnc: data.customer.rnc,
        email: data.customer.email,
        phone: data.customer.phone,
        whatsapp: data.customer.whatsapp,
        country: data.customer.country,
        countryCode: data.customer.countryCode,
        address: data.customer.address,
        port: data.customer.port,
      savedStones: data.customer.savedStones || [],
        token: data.token,
      });
  } catch (err) {
    console.log(err.message);

    res.status(401).send({ message: err.message });
  }
};

AuthController.customerCheckAuth = async (req, res) => {
  try {
    const data = await AuthService.customerCheckAuth(req.user);

    res.status(200).json({
      id: data._id,
      fullName: data.fullName,
      companyName: data.companyName,
      rnc: data.rnc,
      email: data.email,
      phone: data.phone,
      whatsapp: data.whatsapp,
      country: data.country,
      countryCode: data.countryCode,
      address: data.address,
      port: data.port,
      savedStones: data.savedStones || [],
    });
  } catch (err) {
    console.log(err.message);

    res.status(401).send({ message: err.message });
  }
};

AuthController.adminCheckAuth = async (req, res) => {
  try {
    const data = await AuthService.adminCheckAuth(req.user);

    res.status(200).json({
      id: data.id,
      username: data.username,
      email: data.email,
      role: data.role,
    });
  } catch (err) {
    console.log(err.message);

    res.status(401).send({ message: err.message });
  }
};

// Admin login, step 1: email + password. The answer is not a login yet but a short ticket for
// step 2 (mfa.service.js): `mfa: 'code'` (type the app's code) or `mfa: 'setup'` (scan this
// QR code first: every admin must have the second step).
AuthController.adminLogin = async (req, res) => {
  const { email, password } = req.body;
  try {
    const { admin } = await AuthService.loginAdminAndSignToken({ email, password });
    const ticket = MfaService.ticketFor(admin.id);
    if (await MfaService.isEnabled(admin.id)) return res.status(200).json({ mfa: 'code', ticket });
    const setup = await MfaService.startSetup(admin);
    return res.status(200).json({ mfa: 'setup', ticket, qr: setup.qr, key: setup.key });
  } catch (err) {
    return res.status(401).send({ message: err.message });
  }
};

const loggedIn = async (res, adminId, extra = {}) => {
  const doc = await db.collection(col('admins')).doc(String(adminId)).get();
  if (!doc.exists) throw Object.assign(new Error('User not found'), { statusCode: 401 });
  const admin = { id: doc.id, ...doc.data() };
  const token = await AuthService.signAdminToken(admin);
  return res
    .status(200)
    .cookie('auth', token, { httpOnly: true })
    .json({ id: admin.id, username: admin.username, email: admin.email, token, ...extra });
};

const mfaError = (res, err) => {
  if (err.statusCode) return res.status(err.statusCode).json({ message: err.message });
  console.error('Admin 2FA error:', err.message);
  return res.status(500).json({ message: 'Something went wrong. Please try again.' });
};

// Step 2: the 6-digit code from the app (or a backup code).
AuthController.adminLoginCode = async (req, res) => {
  try {
    const adminId = MfaService.adminIdOf(req.body.ticket);
    const r = await MfaService.check(adminId, req.body.code);
    return await loggedIn(res, adminId, r.usedBackup ? { backupLeft: r.backupLeft } : {});
  } catch (err) {
    return mfaError(res, err);
  }
};

// Step 2 the first time: the code from the app just set up; answers with the backup codes.
AuthController.adminLoginSetup = async (req, res) => {
  try {
    const adminId = MfaService.adminIdOf(req.body.ticket);
    const backupCodes = await MfaService.finishSetup(adminId, req.body.code);
    return await loggedIn(res, adminId, { backupCodes });
  } catch (err) {
    return mfaError(res, err);
  }
};

// Ends this admin's sessions on every device: tokens issued before now stop working
// (see adminAuth), then clears the cookie.
AuthController.adminLogout = async (req, res) => {
  try {
    await AuthService.endAdminSessions(req.user.id);
    res.clearCookie('auth', { httpOnly: true, secure: true, sameSite: 'Strict' });
    res.status(200).json({ message: 'Logged out' });
  } catch (err) {
    console.error('Admin logout error:', err.message);
    res.status(500).json({ message: 'Logout failed' });
  }
};

AuthController.deleteCookie = async (req, res) => {
  res.status(200).clearCookie('auth', {
    httpOnly: true,
    secure: true,
    sameSite: 'Strict',
  });
  res.status(200).send('Logged out');
};

module.exports = AuthController;
