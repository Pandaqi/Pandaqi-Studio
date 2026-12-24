// js.Build shim for "@pandaqi/pq-rulebook/rules-aid/global": the shared rulebook bundle
// (/lib/vendor/pq-rulebook.js) and the rules-aid adapter bundle (/lib/vendor/pq-rules-aid.js) are
// emitted once per page. This wires the adapter into the library's built-in rules-aid UI and passes
// the translated labels that rules/list.html puts on the page as data-aid-* attributes.
const Rulebook = window.PQ_RULEBOOK;
const Adapter = window.PQ_RULES_AID_RULEBOOK || {};

if(Rulebook && typeof Rulebook.registerRulesAidMounter === "function" && typeof Adapter.mountRulebookTrees === "function")
{
    Rulebook.registerRulesAidMounter((options) => Adapter.mountRulebookTrees({
        api: options.api,
        root: options.root,
        autoBind: options.autoBind,
        follow: options.follow,
        onError: options.onError,
    }));
}

const loadRulebook = (params = {}) =>
{
    const data = document.getElementById("rulebook-content")?.dataset ?? {};
    const labels = {
        label: data.aidLabel,
        hint: data.aidHint,
        panelTitle: data.aidTitle,
        closeLabel: data.aidClose,
    };
    const rulesAid = params.rulesAid === false
        ? false
        : (params.rulesAid && typeof params.rulesAid === "object" ? { ...labels, ...params.rulesAid } : labels);
    Rulebook.loadRulebook({ ...params, rulesAid });
};

module.exports = { ...Rulebook, loadRulebook };
