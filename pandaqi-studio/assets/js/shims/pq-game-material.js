// js.Build shim: the real module is loaded once by /lib/vendor/pq-game-material.js (see head of the footer).
// One line instead of the ~800 KB library, which every page bundle would otherwise duplicate.
module.exports = window.PQ_GAME_MATERIAL;
