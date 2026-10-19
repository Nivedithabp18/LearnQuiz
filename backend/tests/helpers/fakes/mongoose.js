// Minimal stand-in: the tests replace the models with in-memory fakes, so no database is used.
// Minimal stand-in used only by the sandbox tests
let disconnects = 0;
module.exports = { disconnect: async () => { disconnects++; }, Schema: function () {}, model: () => ({}) };
