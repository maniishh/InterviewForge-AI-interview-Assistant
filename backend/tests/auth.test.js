'use strict';

const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

const { invokeController } = require('./testHelper');
const env = require('../config/env');
const User = require('../models/User');
const authController = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { DEMO_EMAIL } = require('../services/demoUserService');
const {
  registerSchema,
  loginSchema,
  updatePasswordSchema,
} = require('../validators/authValidator');

describe('Auth Validators, Controllers & Middleware', () => {
  const origFindOne = User.findOne;
  const origCreate = User.create;
  const origFindByEmail = User.findByEmail;
  const origFindById = User.findById;

  afterEach(() => {
    User.findOne = origFindOne;
    User.create = origCreate;
    User.findByEmail = origFindByEmail;
    User.findById = origFindById;
  });

  it('validates registration, login, and updatePassword schemas', () => {
    const regOk = registerSchema.validate({
      name: 'Alice Dev',
      email: 'Alice@Example.com',
      password: 'Password1',
      confirmPassword: 'Password1',
    });
    assert.equal(regOk.error, undefined);
    assert.equal(regOk.value.email, 'alice@example.com');

    const regWeak = registerSchema.validate({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'weak',
      confirmPassword: 'weak',
    });
    assert.ok(regWeak.error);

    const loginOk = loginSchema.validate({
      email: 'alice@example.com',
      password: 'Password1',
    });
    assert.equal(loginOk.error, undefined);

    const pwMissingCurrent = updatePasswordSchema.validate({
      newPassword: 'NewPassword1',
    });
    assert.ok(pwMissingCurrent.error);

    const pwValid = updatePasswordSchema.validate({
      currentPassword: 'Password1',
      newPassword: 'NewPassword1',
    });
    assert.equal(pwValid.error, undefined);
  });

  it('registers a new user, sets HttpOnly access_token cookie, and rejects duplicate emails', async () => {
    User.findOne = async () => null;
    User.create = async ({ name, email }) => ({
      _id: '507f1f77bcf86cd799439011',
      name,
      email,
      toJSON: () => ({ id: '507f1f77bcf86cd799439011', name, email }),
    });

    const out = await invokeController(authController.register, {
      body: { name: 'Alice', email: 'alice@example.com', password: 'Password1' },
    });

    assert.equal(out.statusCode, 201);
    assert.equal(out.body.success, true);
    assert.equal(out.body.data.user.email, 'alice@example.com');
    assert.ok(out.cookies.access_token.val);
    assert.equal(out.cookies.access_token.opts.httpOnly, true);

    User.findOne = async () => ({ _id: 'existing' });
    await assert.rejects(
      () =>
        invokeController(authController.register, {
          body: { name: 'Alice', email: 'alice@example.com', password: 'Password1' },
        }),
      (err) => err.statusCode === 409
    );
  });

  it('logs in valid active users and rejects wrong passwords or inactive accounts', async () => {
    User.findByEmail = async () => ({
      _id: '507f1f77bcf86cd799439011',
      email: 'alice@example.com',
      isActive: true,
      comparePassword: async (pw) => pw === 'Password1',
      toJSON: () => ({ id: '507f1f77bcf86cd799439011', email: 'alice@example.com' }),
    });

    const ok = await invokeController(authController.login, {
      body: { email: 'alice@example.com', password: 'Password1' },
    });
    assert.equal(ok.statusCode, 200);
    assert.ok(ok.cookies.access_token.val);

    await assert.rejects(
      () =>
        invokeController(authController.login, {
          body: { email: 'alice@example.com', password: 'WrongPassword1' },
        }),
      (err) => err.statusCode === 401
    );

    User.findByEmail = async () => ({
      isActive: false,
      comparePassword: async () => true,
    });
    await assert.rejects(
      () =>
        invokeController(authController.login, {
          body: { email: 'alice@example.com', password: 'Password1' },
        }),
      (err) => err.statusCode === 401
    );
  });

  it('updates password cleanly for regular users and blocks demo user password changes', async () => {
    await assert.rejects(
      () =>
        invokeController(authController.updatePassword, {
          user: { _id: 'demo-id', email: DEMO_EMAIL },
          body: { currentPassword: 'DemoPassword1', newPassword: 'NewPassword1' },
        }),
      (err) => err.statusCode === 403
    );

    let savedCalled = false;
    User.findById = () => ({
      select: async () => ({
        _id: 'u1',
        email: 'alice@example.com',
        passwordHash: 'hashed-old',
        comparePassword: async (pw) => pw === 'OldPass1',
        save: async () => {
          savedCalled = true;
        },
        toJSON: () => ({ id: 'u1', email: 'alice@example.com' }),
      }),
    });

    await assert.rejects(
      () =>
        invokeController(authController.updatePassword, {
          user: { _id: 'u1', email: 'alice@example.com' },
          body: { currentPassword: 'Wrong', newPassword: 'NewPassword1' },
        }),
      (err) => err.statusCode === 401
    );

    const out = await invokeController(authController.updatePassword, {
      user: { _id: 'u1', email: 'alice@example.com' },
      body: { currentPassword: 'OldPass1', newPassword: 'NewPassword1' },
    });
    assert.equal(out.statusCode, 200);
    assert.equal(savedCalled, true);
  });

  it('protect middleware verifies access_token cookie and attaches req.user', async () => {
    const token = jwt.sign({ id: '507f1f77bcf86cd799439011' }, env.JWT_SECRET, {
      expiresIn: '1h',
    });

    User.findById = () => ({
      select: async () => ({
        _id: '507f1f77bcf86cd799439011',
        email: 'alice@example.com',
        isActive: true,
      }),
    });

    const req = { headers: { cookie: `access_token=${encodeURIComponent(token)}` } };
    let nextErr;
    await protect(req, {}, (e) => {
      nextErr = e;
    });
    assert.equal(nextErr, undefined);
    assert.equal(req.user.email, 'alice@example.com');

    // Missing cookie -> 401
    const noCookieReq = { headers: {} };
    await protect(noCookieReq, {}, (e) => {
      nextErr = e;
    });
    assert.equal(nextErr.statusCode, 401);
  });
});
