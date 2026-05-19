/**
 * LangGraph In-Process Memory / Checkpointer
 *
 * Since we're in Node.js (not Python), we implement a lightweight
 * in-memory checkpointer that persists state between graph node calls.
 * Each session gets its own state snapshot.
 *
 * For production, swap this with a MongoDB-backed checkpointer.
 */

const store = new Map(); // sessionId → InterviewState

/**
 * Save state for a session.
 * @param {string} sessionId
 * @param {Object} state
 */
export function saveCheckpoint(sessionId, state) {
  store.set(sessionId, {
    state: JSON.parse(JSON.stringify(state)), // deep clone
    updatedAt: new Date(),
  });
}

/**
 * Load state for a session.
 * @param {string} sessionId
 * @returns {Object|null}
 */
export function loadCheckpoint(sessionId) {
  const entry = store.get(sessionId);
  return entry ? JSON.parse(JSON.stringify(entry.state)) : null;
}

/**
 * Delete a session checkpoint.
 * @param {string} sessionId
 */
export function deleteCheckpoint(sessionId) {
  store.delete(sessionId);
}

/**
 * List all active session IDs (useful for monitoring).
 * @returns {string[]}
 */
export function listActiveSessions() {
  return [...store.keys()];
}

/**
 * Auto-expire sessions older than ttlMs (default 4h).
 * Call this on a setInterval in your server.
 * @param {number} ttlMs
 */
export function expireOldSessions(ttlMs = 4 * 60 * 60 * 1000) {
  const cutoff = new Date(Date.now() - ttlMs);
  for (const [id, entry] of store.entries()) {
    if (entry.updatedAt < cutoff) {
      store.delete(id);
    }
  }
}

export default { saveCheckpoint, loadCheckpoint, deleteCheckpoint, listActiveSessions };
