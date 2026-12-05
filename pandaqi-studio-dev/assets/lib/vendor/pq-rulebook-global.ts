// Built once per site into /lib/vendor/pq-rulebook.js and loaded before every rulebook bundle.
// Page bundles import `@pandaqi/pq-rulebook`, which is aliased (see js/shims) to read this global instead.
// Built from the package's `global` entry, not its `index`: every rulebook page links the stylesheet in
// <head>, so the bundle must not carry a second copy of it.
import * as pqRulebook from "@pandaqi/pq-rulebook/global";

(globalThis as any).PQ_RULEBOOK = pqRulebook;
