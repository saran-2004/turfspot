// ─────────────────────────────────────────────────────────────────────────────
// Swap the stylised athletes for real rigged 3D models here.
//
// By default (ATHLETE_MODEL = null) every athlete is the built-in Mannequin
// (capsules + procedural animation from poses.js). To use a real character:
//
//  1. Get a rigged humanoid + animations, e.g. from https://www.mixamo.com
//     (free with an Adobe account): pick a character, then download these
//     animations "In Place", FBX, 30 fps, "With Skin" for the first one:
//       Running · Soccer Pass · Goalkeeper Idle · Cricket Bowling ·
//       Cricket Batting (or "Baseball Hit") · Tennis Forehand · Idle (ready)
//  2. Combine them into ONE .glb (e.g. drag the FBX files into Blender, put each
//     animation in its own Action, File > Export > glTF Binary), and compress it:
//       npx gltf-transform optimize athlete.glb athlete.glb --texture-compress webp
//  3. Put it at client/public/models/athlete.glb
//  4. Fill in the object below: the animation names exactly as they appear in
//     the file, and the name of the right-hand bone (Mixamo: "mixamorigRightHand").
//
// The scene keeps controlling WHERE each athlete is and WHEN each move happens
// (so the ball stays in sync); the model's animations are "scrubbed" to the
// same progress value the Mannequin uses.
// ─────────────────────────────────────────────────────────────────────────────

export const ATHLETE_MODEL = null;

// Example once you have the file:
// export const ATHLETE_MODEL = {
//   url: '/models/athlete.glb',
//   scale: 1,               // Mixamo exports in cm: often 0.01
//   rightHandBone: 'mixamorigRightHand',
//   clips: {
//     run: 'Running',
//     kick: 'Soccer Pass',
//     trap: 'Soccer Pass',
//     keeper: 'Goalkeeper Idle',
//     ready: 'Idle',
//     bowl: 'Cricket Bowling',
//     bat: 'Cricket Batting',
//     wicketkeeper: 'Goalkeeper Idle',
//     forehand: 'Tennis Forehand',
//     dink: 'Tennis Forehand',
//   },
// };
