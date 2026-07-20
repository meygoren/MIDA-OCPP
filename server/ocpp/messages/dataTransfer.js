// Vendor-specific messages aren't interpreted in Phase 1 — the handler already logs the
// full payload to ocpp_logs, so we just acknowledge it.
module.exports = async function dataTransfer() {
  return { status: 'Accepted' };
};
