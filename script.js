// This file draws the neon drips under the welcome screen.

const svg = document.querySelector(".drips");
const path = document.querySelector("#drips-path");

// Does the visitor prefer less movement? (a setting on their device)
const calmMode = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Lengths of the drips, counted from the right corner (1 = the normal longest).
// Every second drip is long, the ones in between are medium.
// The lists repeat on wide screens.
const longLengths = [0.9, 1, 0.8, 0.95];
const mediumLengths = [0.5, 0.4, 0.6, 0.45, 0.55];
const shortSpots = [3, 11];  // these two in-between drips are extra short
const shortLength = 0.18;

// Width of each drip: half of it, as a part of its slot. Also repeats.
const widths = [0.26, 0.18, 0.3, 0.22, 0.28, 0.16, 0.24];

const slotWidth = 80;   // about one drip every 80 pixels
const duration = 2800;  // one drip flows for 2.8 seconds
const delayStep = 350;  // some drips start a little later

// The drip in the top right corner is special:
const cornerLength = 1.25;  // the longest of all
const longDuration = 6500;  // flows slowly, for 6.5 seconds
const longDelay = 500;      // starts half a second after the page opens

// How long a drip is. "k" = its place counted from the right corner (0 = the corner).
function dripLength(k) {
  if (k === 0) return cornerLength;                           // the corner drip
  if (k % 2 === 0) return longLengths[(k / 2) % longLengths.length]; // every second
  if (shortSpots.includes(k)) return shortLength;             // the two short ones
  return mediumLengths[((k - 1) / 2) % mediumLengths.length]; // all others
}

// Where the round tip of each drip is. drawDrips fills this in,
// the falling drops (further down) start from here.
const tips = [];

// Draws all drips. "time" = milliseconds since the start.
function drawDrips(time) {
  const width = svg.clientWidth;
  const height = svg.clientHeight;
  const count = Math.ceil(width / slotWidth); // how many drips fit
  const slot = width / count;                 // space for one drip
  const bend = slot * 0.4;                    // height of the curve at the top

  let d = "M 0 0"; // M = put the pen in the top left corner

  for (let i = 0; i < count; i++) {
    const k = count - 1 - i;  // place counted from the right corner
    const isLong = k === 0;   // is this the corner drip?

    // How far this drip has flowed: from 0 (start) to 1 (finished)
    const delay = isLong ? longDelay : ((i * 4) % 5) * delayStep;
    const flowTime = isLong ? longDuration : duration;
    const progress = Math.min(Math.max((time - delay) / flowTime, 0), 1);
    const eased = 1 - (1 - progress) ** 3; // fast at first, then slower

    const radius = slot * widths[i % widths.length]; // half of the drip's width
    const gap = slot / 2 - radius;                   // space beside the drip

    // The straight part of the drip, between the curve and the round tip
    const longest = height - bend - radius;
    const straight = longest * dripLength(k) * eased;

    const left = i * slot + gap;
    const right = (i + 1) * slot - gap;
    const tipStart = bend + straight;

    d += ` Q ${left} 0 ${left} ${bend}`;                      // curve in
    d += ` V ${tipStart}`;                                    // line down
    tips[i] = { x: (left + right) / 2, y: tipStart, r: radius }; // remember the tip

    d += ` A ${radius} ${radius} 0 0 0 ${right} ${tipStart}`; // round tip
    d += ` V ${bend}`;                                        // line up
    d += ` Q ${right} 0 ${(i + 1) * slot} 0`;                 // curve out
  }

  tips.length = count;              // forget tips that no longer exist
  path.setAttribute("d", d + " Z"); // Z = close the shape
}

// When the whole animation is over: when the slow corner drip has finished
// (or the normal drips, if they ever take longer)
const endTime = Math.max(duration + delayStep * 4, longDelay + longDuration);
let currentTime = calmMode ? endTime : 0; // calm mode: finished drips at once
let startTime = null;

// Runs again and again, once per screen frame, until the drips are done
function animate(now) {
  if (startTime === null) startTime = now;
  currentTime = Math.min(now - startTime, endTime);
  drawDrips(currentTime);
  if (currentTime < endTime) requestAnimationFrame(animate);
}

drawDrips(currentTime);
if (!calmMode) requestAnimationFrame(animate);

// Draw again when the window size changes or the phone is turned,
// and when everything (like the font) has loaded
window.addEventListener("resize", () => drawDrips(currentTime));
window.addEventListener("load", () => drawDrips(currentTime));


// ---------- Falling drops (a hint: "there is more below") ----------

// Every few seconds one drop breaks off a random drip
// and falls down past the bottom edge of the screen.
function dropOne() {
  const tip = tips[Math.floor(Math.random() * tips.length)];
  const top = svg.getBoundingClientRect().top + tip.y; // the tip on the screen
  if (top < 0 || top > window.innerHeight) return;     // tip not visible: skip

  // The drop falls to below the screen
  const fall = window.innerHeight - top + tip.r * 4;

  // A new pink circle, sitting inside the round tip of the drip
  const drop = document.createElementNS("http://www.w3.org/2000/svg", "circle");
  drop.setAttribute("cx", tip.x);
  drop.setAttribute("cy", tip.y + tip.r * 0.3);
  drop.setAttribute("r", tip.r * 0.7);
  drop.classList.add("drop");
  svg.appendChild(drop);

  // The movement: hangs and stretches a little, then falls faster and faster
  const movement = drop.animate([
    { transform: "translateY(0) scale(1, 1)" },
    { transform: "translateY(6px) scale(0.9, 1.25)", offset: 0.25 },
    { transform: `translateY(${fall}px) scale(0.85, 1.35)` }
  ], { duration: 700 + fall * 1.2, easing: "ease-in" });

  movement.onfinish = () => drop.remove(); // gone when it is below the screen
}

// Calm mode: no falling drops. Otherwise start when the drips have finished.
if (!calmMode) {
  setTimeout(() => setInterval(dropOne, 3000), endTime);
}


// ---------- The ice cream ----------

// Only on the main page (the projects page has no ice cream)
const melt = document.querySelector(".melt");
if (melt) {
  const scene = document.querySelector(".melt-scene");
  const cone = document.querySelector(".cone");

  // Makes the cone wiggle once (style.css has the movement)
  function wiggle() {
    if (calmMode) return; // calm mode: no wiggle
    cone.classList.add("is-wiggling");
  }

  // When the wiggle is over, remove the class, so it can wiggle again next time
  cone.addEventListener("animationend", () => cone.classList.remove("is-wiggling"));

  // The browser tells us when at least half of the ice cream comes into view
  const watcher = new IntersectionObserver((entries) => {
    const visible = entries[0].intersectionRatio >= 0.5;
    if (!visible) return; // it just left the screen: do nothing

    if (!melt.classList.contains("is-melted")) {
      // The first time: the puddle spreads and the bubble pops up (and stays)
      melt.classList.add("is-melted");
      setTimeout(wiggle, 1600); // wiggle after the puddle has spread
    } else {
      // Every next time: only the wiggle
      wiggle();
    }
  }, { threshold: 0.5 });

  watcher.observe(scene);
}


// ---------- The "back to top" button (on both pages) ----------

const toTop = document.querySelector(".to-top");

// Things the button must never cover
const keepFree = document.querySelectorAll(".melt-scene, .contact-links a, .pill-link");

// Do two boxes on the screen overlap?
function overlap(a, b) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

function updateToTop() {
  const scrolledDown = window.scrollY > 400; // shown only after scrolling a bit
  const box = toTop.getBoundingClientRect();
  let covers = false;
  for (const el of keepFree) {
    if (overlap(box, el.getBoundingClientRect())) covers = true;
  }
  // "is-visible" shows the button (see style.css)
  toTop.classList.toggle("is-visible", scrolledDown && !covers);
}

if (toTop) {
  window.addEventListener("scroll", updateToTop);
  window.addEventListener("resize", updateToTop);
  updateToTop();

  // Click: back to the top. Smooth, or a jump in calm mode
  toTop.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: calmMode ? "auto" : "smooth" });
  });
}
