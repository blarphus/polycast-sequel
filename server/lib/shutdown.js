// ---------------------------------------------------------------------------
// shutdown.js — Ordered graceful shutdown of the server process
// ---------------------------------------------------------------------------

/**
 * Stop the server's resources in dependency order. Closing Socket.IO
 * disconnects every socket, and their disconnect handlers still write to Redis
 * (presence) and PostgreSQL (calls), so both stay open until those handlers
 * have finished. Each step's failure is logged and the remaining steps still
 * run.
 *
 * @param {object} deps
 * @param {{ stop: () => Promise<void> } | null} deps.transcriptWorker
 * @param {() => Promise<void>} deps.closeSockets - Closes Socket.IO and the HTTP server, then waits for disconnect cleanup
 * @param {{ quit: () => Promise<unknown> }} deps.redisClient
 * @param {{ end: () => Promise<void> }} deps.pool
 * @param {{ error: Function }} deps.logger
 */
export async function shutdownServer({ transcriptWorker, closeSockets, redisClient, pool, logger }) {
  try { await transcriptWorker?.stop(); } catch (err) { logger.error({ err }, 'Transcript worker stop failed'); }
  try { await closeSockets(); } catch (err) { logger.error({ err }, 'Socket and HTTP server shutdown failed'); }
  try { await redisClient.quit(); } catch (err) { logger.error({ err }, 'Redis quit failed'); }
  try { await pool.end(); } catch (err) { logger.error({ err }, 'PostgreSQL pool shutdown failed'); }
}
