const buckets = new Map();
module.exports = function rateLimit({ windowMs = 15 * 60 * 1000, max = 10, key = (req) => req.ip } = {}) {
  return (req, res, next) => {
    const id = `${req.baseUrl}${req.path}:${key(req)}`;
    const now = Date.now();
    let bucket = buckets.get(id);
    if (!bucket || bucket.resetAt <= now) bucket = { count: 0, resetAt: now + windowMs };
    bucket.count += 1;
    buckets.set(id, bucket);
    if (buckets.size > 20000) for (const [entry, item] of buckets) if (item.resetAt <= now) buckets.delete(entry);
    res.set('RateLimit-Limit', String(max));
    res.set('RateLimit-Remaining', String(Math.max(0, max - bucket.count)));
    res.set('RateLimit-Reset', String(Math.ceil(bucket.resetAt / 1000)));
    if (bucket.count > max) return res.status(429).json({ message: 'Too many attempts. Please try again later.' });
    next();
  };
};
