// This file draws the neon drips under the welcome screen.

const svg = document.querySelector(".drips");
const path = document.querySelector("#drips-path");

// Does the visitor prefer less movement? (a setting on their device)
const calmMode = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Length of each drip: 1 = the longest. The list repeats on wide screens.
const lengths = [0.5, 0.85, 0.4, 0.65, 1, 0.45, 0.75, 0.55, 0.9];

// Width of each drip: half of it, as a part of its slot. Also repeats.
const widths = [0.26, 0.18, 0.3, 0.22, 0.28, 0.16, 0.24];

const slotWidth = 80;   // about one drip every 80 pixels
const duration = 2800;  // one drip flows for 2.8 seconds
const delayStep = 350;  // some drips start a little later

// The last drip, in the top right corner, is special:
const longLength = 1.25;    // a bit longer than the longest normal drip (1)
const longDuration = 6500;  // flows slowly, for 6.5 seconds
const longDelay = 500;      // starts half a second after the page opens

// Draws all drips. "time" = milliseconds since the start.
function drawDrips(time) {
  const width = svg.clientWidth;
  const height = svg.clientHeight;
  const count = Math.ceil(width / slotWidth); // how many drips fit
  const slot = width / count;                 // space for one drip
  const bend = slot * 0.4;                    // height of the curve at the top

  let d = "M 0 0"; // M = put the pen in the top left corner

  for (let i = 0; i < count; i++) {
    const isLong = i === count - 1; // is this the corner drip?

    // How far this drip has flowed: from 0 (start) to 1 (finished)
    const delay = isLong ? longDelay : ((i * 4) % 5) * delayStep;
    const flowTime = isLong ? longDuration : duration;
    const progress = Math.min(Math.max((time - delay) / flowTime, 0), 1);
    const eased = 1 - (1 - progress) ** 3; // fast at first, then slower

    const radius = slot * widths[i % widths.length]; // half of the drip's width
    const gap = slot / 2 - radius;                   // space beside the drip

    // The straight part of the drip, between the curve and the round tip
    const longest = height - bend - radius;
    const length = isLong ? longLength : lengths[i % lengths.length];
    const straight = longest * length * eased;

    const left = i * slot + gap;
    const right = (i + 1) * slot - gap;
    const tipStart = bend + straight;

    d += ` Q ${left} 0 ${left} ${bend}`;                      // curve in
    d += ` V ${tipStart}`;                                    // line down
    d += ` A ${radius} ${radius} 0 0 0 ${right} ${tipStart}`; // round tip
    d += ` V ${bend}`;                                        // line up
    d += ` Q ${right} 0 ${(i + 1) * slot} 0`;                 // curve out
  }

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


// ---------- The ice cream melts at the very end of the page ----------

const melt = document.querySelector(".melt");

function checkEnd() {
  const screenBottom = window.scrollY + window.innerHeight; // where we are
  const pageEnd = document.documentElement.scrollHeight;    // how long the page is

  // 60 pixels early, because phone browsers move their address bar
  if (screenBottom >= pageEnd - 60) {
    melt.classList.add("is-melted"); // style.css starts the animation
    window.removeEventListener("scroll", checkEnd); // only once
  }
}

window.addEventListener("scroll", checkEnd, { passive: true });
checkEnd(); // in case the page opens already scrolled to the end
