// ---------------------------------------------------------------------------
// routes/health.js -- Readiness probe for Render's health check
// ---------------------------------------------------------------------------
// Render sends traffic to a new instance during a deploy only after this
// returns 200, and keeps the previous instance serving until then. The probe
// checks the database because no API request can succeed without it.

import { Router } from 'express';
import logger from '../logger.js';

export const HEALTH_PATH = '/api/health';

export function createHealthRoutes({ ping }) {
  if (typeof ping !== 'function') throw new TypeError('createHealthRoutes requires a ping function');
  const router = Router();

  router.get(HEALTH_PATH, async (req, res) => {
    try {
      await ping();
      return res.json({ status: 'ok' });
    } catch (err) {
      logger.error({ err, correlationId: req.id }, 'Health check failed: database unreachable');
      return res.status(503).json({ status: 'unavailable', error: err.message || 'Database unreachable' });
    }
  });

  return router;
}
