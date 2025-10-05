function validateBody(requiredFields) {
  return (req, res, next) => {
    const missing = requiredFields.filter(f => !(f in req.body));
    if (missing.length > 0) {
      return res.status(400).json({ error: `Missing fields: ${missing.join(', ')}` });
    }
    next();
  };
}

module.exports = validateBody;
