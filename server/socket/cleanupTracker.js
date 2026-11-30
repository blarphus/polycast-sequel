// ---------------------------------------------------------------------------
// cleanupTracker.js — Lets shutdown wait for async socket disconnect cleanup
// ---------------------------------------------------------------------------

/**
 * Track in-flight async cleanup (presence, calls, group calls) started from
 * socket disconnect events, so shutdown can wait for it before closing Redis
 * and PostgreSQL. A failed cleanup is logged with its label and never stops
 * the others from finishing.
 *
 * @param {{ error: Function }} logger
 */
export function createCleanupTracker(logger) {
  const pending = new Set();

  return {
    /**
     * @param {string} label - What the cleanup does, for the error log
     * @param {Promise<unknown>} promise
     */
    track(label, promise) {
      const tracked = Promise.resolve(promise)
        .catch((err) => logger.error({ err, cleanup: label }, 'Socket disconnect cleanup failed'))
        .finally(() => pending.delete(tracked));
      pending.add(tracked);
      return tracked;
    },

    /** Resolve once every cleanup tracked so far has settled. */
    async drain() {
      while (pending.size > 0) await Promise.all([...pending]);
    },

    get size() {
      return pending.size;
    },
  };
}
