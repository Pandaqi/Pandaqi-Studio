// Built once per site into /lib/vendor/pq-game-material.js and loaded before every page bundle.
// Page bundles import `@pandaqi/pq-game-material`, which is aliased (see js/shims) to read this global
// instead, so the framework is no longer copied into all 84 generator bundles.
import * as pqGameMaterial from "@pandaqi/pq-game-material";

(globalThis as any).PQ_GAME_MATERIAL = pqGameMaterial;
