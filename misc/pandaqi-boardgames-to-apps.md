It'd be great to also publish the game interfaces (for my Pandaqi boardgames) on the play store, as an app.

## Why?

* Fixed. Will keep working, even if browsers change
* Pads the portfolio and makes my mobile game output seem more proficient
* Might be preferred by some.

## What needs to happen?

### Cordova

Create an empty Cordova project with the right settings; re-use everywhere.

### Settings

I need to write one page + script for _settings_.

* For each game, I simply copy this
* And then change the values for the right checkboxes, dropdown lists, etcetera

Alternatively, I copy the raw HTML from Pandaqi Games. But this feels hacky. If I can create a solid system for this, I might even transfer that to the Hugo website.

* The shortcodes would merely output _Javascript_ data
* As the page loads, it creates the settings on the fly from that JavaScript.

### Fonts

I need to download the Google Fonts locally and include them myself.

### Game

And then I just copy the game + dependencies (JavaScript libraries, mostly) into the Cordova project.