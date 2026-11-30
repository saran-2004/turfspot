# Experimental: 3D stadium hero (not loaded by the app)

The four 3D arenas with procedurally animated "mannequin" athletes that used
to be the home-page hero. Removed from the live site (2026-11-30) because
believable sports movement needs real motion-captured assets; the hero now
uses sports photography with subtle motion instead.

To bring it back, add rigged GLB athletes + animation clips (see
three/athlete/models.config.js) and render `three/HeroScene.jsx` again.
Nothing in src/ imports this folder, so it isn't bundled.
