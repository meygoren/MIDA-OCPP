// Phase 1: no RFID restriction — every tag is accepted.
module.exports = async function authorize() {
  return { idTagInfo: { status: 'Accepted' } };
};
