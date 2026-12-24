import { loadRulebook } from "@pandaqi/pq-rulebook/rules-aid/global";
import { ACTIONS } from "../shared/dict";

const CONFIG_RULEBOOK = 
{
    tables:
    {
        "glidy-gifts":
        {
            icons:
            {
                config:
                {
                    sheetURL: "actions.webp",
                    sheetWidth: 8,
                    base: "/slippery-slopes/assets/"
                }
            },
            
            data: ACTIONS
        },
    }
}

loadRulebook(CONFIG_RULEBOOK);