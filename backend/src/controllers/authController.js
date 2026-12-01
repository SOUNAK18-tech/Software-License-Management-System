import jwt from 'jsonwebtoken';
import User from '../models/User.js';

function signToken(user) {
  const secret = process.env.JWT_SECRET || 'slms_dev_secret_change_in_production';
  const expiresIn = process.env.JWT_EXPIRES_IN || '7d';
  return jwt.sign({ id: user._id, role: user.role }, secret, { expiresIn });
}

/**
 * GET /api/auth/setup-status
 * Tells the frontend whether an initial admin account already exists.
 */
export async function getSetupStatus(_req, res, next) {
  try {
    const adminExists = await User.exists({ role: 'admin' });
    res.json({
      success: true,
      hasAdmin: Boolean(adminExists),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/auth/register
 * Registers a user account. Allows creating the very first 'admin' only
 * when no admin exists yet in the database.
 */
export async function register(req, res, next) {
  try {
    const { fullName, username, email, password, role } = req.body;

    if (!fullName || !username || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Full name, username, email, and password are required.',
      });
    }

    let assignedRole = 'user';
    if (role === 'admin') {
      const adminExists = await User.exists({ role: 'admin' });
      if (adminExists) {
        return res.status(403).json({
          success: false,
          message:
            'An administrator account already exists. Standard registration only creates User accounts.',
        });
      }
      assignedRole = 'admin';
    } else if (role && role !== 'user') {
      return res.status(400).json({
        success: false,
        message: 'Invalid role specified. Role must be admin or user.',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedUsername = username.trim().toLowerCase();

    const existing = await User.findOne({
      $or: [{ email: normalizedEmail }, { username: normalizedUsername }],
    });

    if (existing) {
      const conflictField =
        existing.email === normalizedEmail ? 'email address' : 'username';
      return res.status(409).json({
        success: false,
        message: `An account with this ${conflictField} already exists.`,
      });
    }

    const user = await User.create({
      fullName: fullName.trim(),
      username: normalizedUsername,
      email: normalizedEmail,
      password,
      role: assignedRole,
    });

    const token = signToken(user);

    res.status(201).json({
      success: true,
      message: `${assignedRole === 'admin' ? 'Administrator' : 'User'} account created successfully.`,
      token,
      user: user.toJSON(),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/auth/login
 * Authenticates by email OR username and password.
 */
export async function login(req, res, next) {
  try {
    const rawIdentifier = req.body.identifier ?? req.body.email ?? req.body.username;
    const { password } = req.body;

    if (!rawIdentifier || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both your email/username and password.',
      });
    }

    const identifier = String(rawIdentifier).trim().toLowerCase();

    const user = await User.findOne({
      $or: [{ email: identifier }, { username: identifier }],
    }).select('+password');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email/username or password.',
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email/username or password.',
      });
    }

    const token = signToken(user);

    res.json({
      success: true,
      message: `Welcome back, ${user.fullName}!`,
      token,
      user: user.toJSON(),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/auth/me
 */
export async function getMe(req, res) {
  res.json({
    success: true,
    user: req.user.toJSON(),
  });
}

/**
 * GET /api/auth/users (Admin only)
 */
export async function listUsers(_req, res, next) {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    res.json({
      success: true,
      users,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/auth/users (Admin only)
 * Allows an administrator to provision new user or admin accounts.
 */
export async function createUserByAdmin(req, res, next) {
  try {
    const { fullName, username, email, password, role = 'user' } = req.body;

    if (!fullName || !username || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Full name, username, email, and password are required.',
      });
    }

    if (!['admin', 'user'].includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Role must be either admin or user.',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedUsername = username.trim().toLowerCase();

    const existing = await User.findOne({
      $or: [{ email: normalizedEmail }, { username: normalizedUsername }],
    });

    if (existing) {
      const conflictField =
        existing.email === normalizedEmail ? 'email address' : 'username';
      return res.status(409).json({
        success: false,
        message: `An account with this ${conflictField} already exists.`,
      });
    }

    const user = await User.create({
      fullName: fullName.trim(),
      username: normalizedUsername,
      email: normalizedEmail,
      password,
      role,
    });

    res.status(201).json({
      success: true,
      message: `${role === 'admin' ? 'Administrator' : 'User'} account created.`,
      user: user.toJSON(),
    });
  } catch (error) {
    next(error);
  }
}
