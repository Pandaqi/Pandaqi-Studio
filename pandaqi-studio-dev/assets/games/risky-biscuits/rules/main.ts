import { loadRulebook } from "@pandaqi/pq-rulebook/rules-aid/global";

async function generate()
{

}

loadRulebook({
    examples:
    {
        turn:
        {
            buttonText: "Give me an example turn!",
            callback: generate
        }
    }
});
