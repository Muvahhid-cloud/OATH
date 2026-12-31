# OATH

A 3D website for a game that does not exist. In its world, your sword remembers every promise you make, and breaks when you break one. You control the whole film by scrolling.

### [Open OATH in your browser](https://muvahhid-cloud.github.io/OATH/)

Scroll slowly and turn on the sound. Made for computers, not for phones.

[![Scenes from the film](designs/ember-final.jpg)](https://muvahhid-cloud.github.io/OATH/)

## Run it

You need [Node.js](https://nodejs.org) 20 or newer.

```
npm install
npm start
```

Then open http://localhost:3400 in a browser on a computer. Turn on the sound at the top right. There is no phone version.

## What happens

1. The sword wakes up in the middle of the name
2. The runes light up one after another
3. The sword comes apart into its pieces
4. You choose if you kept your word, and the blade changes
5. A traveller walks past giant fallen swords and a village to a castle
6. The sword hits the ground, and you hold a button to give your word

## How it is made

There are no downloaded models, pictures or sound files. Everything is made in code.

| File | What it does |
|---|---|
| `make-model.mjs` | Builds the sword and the letters, and saves them as `oath.glb`. Run it with `npm run model` |
| `film.js` | The scroll film: camera, sword, light, sparks and text |
| `metal.js` | Scratches on the metal, and the runes that light up |
| `world.js` | The valley, and the walk through it |
| `places.js`, `build.js` | The village and the castle, joined into a few meshes so they draw fast |
| `traveller.js` | The traveller and the moving cloak |
| `sound.js` | Wind, steel and the impact, made with the Web Audio API |
| `serve.mjs` | A small web server for your own computer |

Two other designs of the opening are still inside: add `#relic` or `#red` to the address and reload the page.

Built with [Three.js](https://threejs.org) and plain JavaScript, with a lot of help from AI tools.
