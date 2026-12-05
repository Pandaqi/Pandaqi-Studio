// js.Build shim: the real module is loaded once by /lib/vendor/pq-rulebook.js (see head of the footer).
// One line instead of the whole library, which every rulebook bundle would otherwise duplicate.
module.exports = window.PQ_RULEBOOK;
