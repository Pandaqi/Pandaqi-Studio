// Built once per site into /lib/vendor/pq-rules-aid.js and loaded before every rulebook bundle that
// uses a decision tree (see themes/pandaqi-woodland/layouts/_partials/func/vendor-bundles.html).
// Page bundles import `@pandaqi/pq-rules-aid/rulebook`, which is aliased (see js/shims) to read this
// global instead. Only the adapter is exposed: the tree engine is self-contained inside the bundle, and
// the site loads the tree stylesheet itself, so pq-rules-aid's auto-mounting entry is not used.
// The site serves English and Dutch only, so it uses the two-language entry: the other 12 interface
// tables are never built into this bundle. The reference trees live in assets/trees/.
import { mountRulebookTrees } from "@pandaqi/pq-rules-aid/rulebook-en-nl";

(globalThis as any).PQ_RULES_AID_RULEBOOK = { mountRulebookTrees };
