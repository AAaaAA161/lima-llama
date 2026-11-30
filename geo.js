// Geometrie und Routen-Logik ohne Karte und DOM, damit test.html sie
// allein laden kann. Erwartet eine globale Liste `locations`.

const D2R = Math.PI / 180, R2D = 180 / Math.PI;

function lerp(a, b, t) { return a + (b - a) * t; }

function toVec(lng, lat) {
  const a = lng * D2R, b = lat * D2R;
  return [Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), Math.sin(b)];
}

// Wiederholte Strecken: Orte unter ROUTE_GROUP_KM Abstand zählen als ein
// Ort (Salzburg, Braunau, Ried). Jede weitere Strecke zwischen denselben
// Orten – egal in welcher Richtung – wird um BULGE_STEP flacher, damit die
// Bögen ineinander liegen statt sich zu überdecken.
const BULGE          = 0.15;
const BULGE_STEP     = 0.08;
const ROUTE_GROUP_KM = 100;

let routeGroup = [];   // Station → Gruppen-Nr. (nahe Orte teilen eine)
let routeCount = {};   // "g1-g2" → wie oft in dieser Runde schon geflogen

function distKm(a, b) {
  const v1 = toVec(a.lng, a.lat), v2 = toVec(b.lng, b.lat);
  const dot = Math.max(-1, Math.min(1, v1[0]*v2[0] + v1[1]*v2[1] + v1[2]*v2[2]));
  return Math.acos(dot) * 6371;
}

function buildRouteGroups() {
  routeGroup = [];
  locations.forEach((loc, i) => {
    let g = i;
    for (let j = 0; j < i; j++) {
      if (distKm(loc, locations[j]) < ROUTE_GROUP_KM) { g = routeGroup[j]; break; }
    }
    routeGroup.push(g);
  });
}

// Wölbung für den Sprung von Station i nach Station j. Liefert Stärke und
// ob die Richtung umgekehrt zur festen Reihenfolge der Gruppen ist.
function nextRouteBulge(i, j) {
  if (distKm(locations[i], locations[j]) < 1) return { amount: BULGE, reversed: false };  // auf der Stelle: zählt nicht
  const gi = routeGroup[i], gj = routeGroup[j];
  const key = Math.min(gi, gj) + '-' + Math.max(gi, gj);
  const n = routeCount[key] || 0;
  routeCount[key] = n + 1;
  return { amount: BULGE - BULGE_STEP * n, reversed: gi > gj };
}
