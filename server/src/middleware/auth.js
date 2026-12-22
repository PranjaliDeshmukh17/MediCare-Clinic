const jwt = require('jsonwebtoken');
const { User } = require('../models');
const { fail } = require('../utils/helpers');

// Checks the token, then loads the user so a deactivated account is blocked at once.
async function protect(req, res, next) {
  const [type, token] = (req.headers.authorization || '').split(' ');
  if (type !== 'Bearer' || !token) fail(401, 'Please log in');
  let payload;
  try { payload = jwt.verify(token, process.env.JWT_SECRET); }
  catch { fail(401, 'Session expired, please log in again'); }
  const user = await User.findById(payload.id);
  if (!user || !user.active) fail(401, 'Account not available');
  req.user = user;
  next();
}

const allow = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) fail(403, 'You are not allowed to do this');
  next();
};

module.exports = { protect, allow };
