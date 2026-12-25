# Diapason

*You got the job. Nobody said what the station does.*

A first-person game about working on the machine that ends worlds. Part shooter, part job. You tune the strings, hold the
hangar, man a gun, walk the hull, run the bridge, find out who is in the cells, fly between the tines, and then you are
standing in front of the desk with the lever on it.

It runs in a web browser. There is nothing to install and nothing to build. Every room, face, gun, sound and piece of music is
made by the code in this folder when the page loads. There are no models or recordings, and only two kinds of picture file, both
made by the game itself: the portraits of the cast in `src/ui/faces.jpg`, which are photographs it took of its own people, and the
files in `light/`, which look like pictures but are numbers: how much light falls on every corner of every room, worked out in
advance so that nobody has to wait for it. Without them the game does the sums itself.

## Play it

```
node tools/serve.mjs
```

then open the address it prints. Any other static web server will do just as well. The page has to be served; opening
`index.html` straight from the disk will not work, because browsers do not load modules that way.

It wants a computer or phone from the last few years with WebGL 2. Headphones are a good idea. If it runs slowly, pause and choose a lower
picture quality; it also turns itself down when it has to.

| | Mouse and keyboard | Gamepad |
|---|---|---|
| Walk, look | W A S D, mouse | Sticks |
| Run, jump, crouch | Shift, Space, C | Left stick click, A, B |
| Fire, aim | Left button, right button | Right trigger, left trigger |
| Reload | R | X |
| Use | E | X, when something is in reach |
| Ring the key | F | Left shoulder |
| Throw a clapper | G | Right shoulder |
| Strike with the key | V | Right stick click |
| Change gun | 1 to 5, Q, wheel | Y |
| Pause | Esc or P | Start |

On a touch screen the controls are drawn on the glass. All keys can be changed in Settings, and so can whether you hold the button
to aim or to crouch, or press it once (once is easier on a trackpad).

Progress is kept in the browser. **Visitor's pass**, on the title screen, opens every deck for a walk round without any fighting.

## What is in here

```
index.html, style.css     the page
src/                      the game (see docs/ARCHITECTURE.md)
docs/WORLD.md             the story, the people, the tone, and what to keep out
docs/WATCHES.md           the eight Watches, beat by beat
docs/SCRIPT.md            every word anybody says
docs/ARCHITECTURE.md      how it is put together and how to test it
docs/STATE.md             where it stands: what has been tested, what never has, and the known weak points
docs/SYSTEMS.md           what each finished system offers to a level: enemies, crew, guns, sound, music, the hands-on jobs
docs/KIT-FRONT.md         the parts the public decks are made of: concourse, bridge, crew rooms
docs/KIT-WORKS.md         the parts the working decks are made of: tram, String Hall, hangar, pipes, cells, hull, battery, choir
light/                    the light of the finished decks, worked out in advance by tools/light.mjs
tools/                    a small server, a camera for levels, and a robot that plays the whole game
vendor/, fonts/           three.js and two typefaces
```

## Testing

The tools need Node and Playwright with Chromium.

```
node tools/play.mjs --level w1            a robot plays Watch 1 through the same controls a person uses
node tools/play.mjs --level w1 --die 3    ... and is knocked out in every beat, to prove each one restarts
node tools/campaign.mjs                   the whole story in one sitting, from the first shift to an ending
node tools/dry.mjs --level w1 --mortal    the same robot without a browser: a whole Watch in seconds, wounds and all
node tools/dry.mjs --campaign --mortal    ... and the whole story in a minute or two
node tools/firstminute.mjs mouse phone    the first minute through the browser's own events, as a stranger has it
node tools/soak.mjs w1 hub w2             goes round and round, to see whether anything piles up
node tools/ui.mjs --check                 does anything on the screen cover anything else, at thirteen window sizes
node tools/fingers.mjs                    does everything that can be pressed answer to a finger
node tools/shot.mjs --mod ../src/levels/w1.js --out pictures --cam hall:0,1.7,4,0,0
```

## Publishing a copy

The game needs no build step: put this folder on any web server and it runs. Some hosts only take a few hundred files, and the
game has more. For those, join its modules into a few dozen readable files:

```
npm install --no-save rollup
node tools/light.mjs                      works out the light of every deck whose lamps or walls have changed
node tools/pack.mjs                       writes the whole site to dist/
SITE=dist node tools/play.mjs --level w1  the robot plays the packed copy
```

`tools/release.sh` does all of this on a frozen copy, and plays it from end to end before anybody else has to.

## Credits and licences

- The setting, characters, story, designs, code, sound and music are original to this project.
- [three.js](https://threejs.org) r170, MIT licence: `vendor/THREE-LICENSE.txt`.
- **Federo** by Cyreal and **Sofia Sans Semi Condensed** by the Sofia Sans project authors, both under the SIL Open Font License 1.1:
  `fonts/Federo-OFL.txt`, `fonts/SofiaSansSemiCondensed-OFL.txt`.
