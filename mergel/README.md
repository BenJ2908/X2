# Mergel

An open-world game in the browser, set in Maastricht. You are Lou, back in town for the family bakery: walk, drive, cycle, swim and sail through the city, play twelve story chapters and a handful of side jobs, keep away from the police, and look for blocks of marl with a bit of town history on them.

The city is built from open map, height and building data. The story, people, shops, brands, vehicles, radio stations and music are made up for this game. *Mergel* is the Dutch word for marl, the soft yellow stone under the Sint-Pietersberg.

## Run it

It is a set of plain files without a build step. Any web server will do:

```
cd mergel
python3 -m http.server 8000
```

Then open <http://localhost:8000>. It needs a browser with WebGL 2. Opening `index.html` directly from disk does not work, because browsers do not load modules and data that way.

`?season=winter` or `?season=autumn` picks a season (by date it is winter in December and January, autumn otherwise), `?q=low`, `?q=mid` or `?q=high` the picture quality.

## Controls

| | Touch | Keyboard and mouse | Gamepad |
|---|---|---|---|
| Walk, steer | left thumb | W A S D | left stick |
| Look around | drag on the right | mouse | right stick |
| Run | push the stick to its rim | Shift | A, held |
| Jump, handbrake | arrow, (P) | Space | A |
| Get in or out | white button | F | B |
| Talk, use, enter a shop | white button | E | Y |
| Punch | fist | click | X |
| Throw a vlaai | pie | Q or right click | LB |
| Map, jobs, settings | round map, menu button | M, T, Esc | |

In a scene, a tap (or Enter) goes on to the next line. A chapter that goes wrong gets a little easier on every new try.

The game saves by itself, in the browser you play in.

## How accurate is it?

The playing area is 3.7 by 5.4 km: the inner city, Wyck, Céramique, Randwyck, Belvédère, the Bassin, and south to the Sint-Pietersberg and the ENCI quarry.

**From data:** the outline and height of every building, whether its roof is flat or pitched, year of construction, 680 km of streets, paths and stairs with their names, the terrain, rivers and canals, bridges and tunnels, railways, squares, parks, city walls, and which kind of shop is where.

**Modelled by hand** on the measured outlines: the basilicas of Sint Servaas and Onze-Lieve-Vrouw, the Sint-Jan, the town hall, the Helpoort, Fort Sint Pieter, the Bonnefanten, the station, the Sint Servaasbrug and the Hoge Brug.

**Made up or simplified:** the façades (windows, doors and colours follow the age and use of a house, not photographs), street lamps, parked cars and many of the trees (the map only knows some of them), shop names, interiors (there are none), the caves under the mountain, bus and train times. Cars are allowed on more streets than in real life. The fun fair on the Vrijthof and the market stay all year.

## Files

| | |
|---|---|
| `index.html`, `style.css` | page, HUD and menus |
| `js/` | the game, as ES modules. `main.js` starts it |
| `js/city.js`, `ground.js`, `flora.js`, `props.js`, `landmarks.js`, `detail.js` | turn the data into geometry |
| `js/gfx.js`, `tex.js`, `weather.js`, `fx.js` | light, shadows, sky, materials (all drawn by code), rain and snow |
| `js/phys.js`, `veh.js`, `player.js`, `traffic.js`, `people.js`, `foes.js`, `police.js` | movement and behaviour |
| `js/story.js`, `acts.js`, `acts2.js`, `jobs.js`, `finds.js`, `lines.js` | chapters, side jobs, things to find, what people say |
| `js/audio.js`, `radio.js` | every sound and song is synthesised while you play; there are no sound files |
| `data/city.json` | the city, see below |
| `data/sky.webp` | how much sky each spot of the ground can see, for the light in narrow streets |
| `vendor/` | three.js and the fonts |
| `tools/` | makes the files in `data/` |

### `data/city.json`

One JSON object. The first fields describe the area; `sec` holds the lists. A list is `[type, count, delta, data]`: `data` is base64 of deflated little-endian numbers, 16 and 32 bit ones split into byte planes; with `delta` *n* every number is stored as the difference to the one *n* places back. `js/data.js` reads it, `tools/step_pack.py` writes it.

### Making the map again

```
pip install -r tools/requirements.txt
tools/build.sh
```

The first run downloads the data into `tools/raw/`; building takes about two minutes. Overture Maps only keeps its latest releases online, so change `REL` in `tools/ov.py` when the download fails. The last step (`tools/check_shut.js`) needs node with playwright; it looks for streets that the map leads through a wall, so that traffic stays out of them.

## Data and licences

| Source | Used for | Licence |
|---|---|---|
| [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, through [Overture Maps](https://overturemaps.org/) (release 2026-12-16.0) | streets, water, land use, buildings, shops, street furniture | ODbL 1.0; some Overture layers have [other open licences](https://docs.overturemaps.org/attribution/) |
| [3DBAG](https://3dbag.nl/) by the TU Delft 3D Geoinformation group and 3DGI, [mirror on Source Cooperative](https://source.coop/cholmes/portolan-nl/tudelft/3dbag) | building outlines, heights, roofs, years | CC BY 4.0 |
| [Mapterhorn](https://mapterhorn.com/), for the Netherlands based on AHN | terrain | see [attribution](https://mapterhorn.com/attribution/) |
| CBS and Kadaster, neighbourhoods | names of the neighbourhoods | CC BY 4.0 |
| [three.js](https://threejs.org/) 0.180 | WebGL library | MIT, `vendor/three-LICENSE.txt` |
| [Barlow](https://github.com/jpt/barlow) by Jeremy Tribby | typeface | SIL OFL 1.1, `vendor/fonts/OFL.txt` |

`data/city.json` is a database derived from OpenStreetMap and is available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
