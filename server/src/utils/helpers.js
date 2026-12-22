function fail(status, message) {
  const error = new Error(message);
  error.status = status;
  throw error;
}

// Only copy the listed fields, so users cannot set things like "role".
const pick = (source = {}, keys) =>
  Object.fromEntries(keys.filter((k) => source[k] !== undefined).map((k) => [k, source[k]]));

function checkPassword(password) {
  if (typeof password !== 'string' || password.length < 8 || password.length > 72)
    fail(400, 'Password must be 8 to 72 characters');
}

module.exports = { fail, pick, checkPassword };
