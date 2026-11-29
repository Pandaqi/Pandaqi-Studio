---
type: "game"
customWidget: true
---

<main>
    <h1 id="title">Title</h1>
    <div id="ruleReminder"></div>
    <p id="metadata">
        Category: <span id="category">??</span> | Starting bet: <span id="money">??</span>
        <span id="addertjeContainer">
            Twist: <span id="addertje">??</span>
        </span>
        <span id="rolvoordeelContainer">
            Role advantage: <span id="rolvoordeel">??</span>
        </span>
    </p>
    <div id="timer">
        <div>
            <button id="timerStartButton">Start</button> 
            <span id="timerValue">00:00</span> 
            <button id="timerStopButton">Stop</button>
        </div>
    </div>
    <p id="story">Story</p>
    <div id="desc">Description</div>
    <button id="continueButton">Continue!</button>
    <div id="options"></div>
    <div id="input">
        <input type="text" id="inputText" placeholder="... type a player name ..." />
        <div id="inputSettings">
            <div>
                <label for="setting-jokerCount">Jokers? </label>
                <input type="number" id="setting-jokerCount" name="setting-jokerCount" class="input-number" min="0" max="10" value="0" />
                <label for="setting-redCards">Red cards? </label>
                <input type="number" id="setting-redCards" name="setting-redCards" class="input-number" min="0" max="10" value="0" />
                <label for="setting-freePass">Exemption? </label>
                <input type="checkbox" name="setting-freePass" class="input-checkbox" id="setting-freePass">
                <label for="setting-destroyFreePass">Black Exemption? </label>
                <input type="checkbox" name="setting-destroyFreePass" class="input-checkbox" id="setting-destroyFreePass">
                <label for="setting-specialeKracht" id="setting-specialeKracht-label">Special Power? </label>
                <select name="setting-specialeKracht" id="setting-specialeKracht">
                    <option value="" selected>-- none --</option>
                    <option value="Helderziende">Clairvoyant</option>
                    <option value="Afluisteraar">Eavesdropper</option>
                    <option value="Fotofinish">Photo Finish</option>
                    <option value="Gokker">Gambler</option>
                    <option value="Handelaar">Trader</option>
                </select>
            </div>
        </div>
        <p id="inputResult"></p>
        <button id="inputButton">Register player</button>
    </div>
</main>
