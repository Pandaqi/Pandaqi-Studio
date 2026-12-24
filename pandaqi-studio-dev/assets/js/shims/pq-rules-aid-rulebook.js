// js.Build shim: the real adapter is loaded once by /lib/vendor/pq-rules-aid.js (see vendor-bundles.html).
// The `|| {}` keeps a page that forgot that bundle from crashing at module load: the rules-aid panel
// checks for the function and simply leaves the tree in the article.
module.exports = window.PQ_RULES_AID_RULEBOOK || {};
