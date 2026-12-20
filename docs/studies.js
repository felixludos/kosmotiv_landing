'use strict';

const $ = selector => document.querySelector(selector);
const canvas = $('canvas');
const ctx = canvas.getContext('2d');
const about = $('dialog');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const studies = [
  ['Causality', 'What changes when we intervene?'],
  ['Representation', 'What can a model afford to forget?'],
  ['Collective intelligence', 'How do many voices shape one decision?']
];
const { sin, cos, PI } = Math;
const tau = PI * 2;
const clamp = x => Math.max(0, Math.min(1, x));
const ease = x => x*x*(3-2*x);
const still = $('#still');
const caption = $('section');
const cue = $('.cue');
let position = 0, study = 0, time = 0;
let yaw = 0, pitch = 0, drag = null;
let width, height, size, scale, frame, last = 0;

// Draw a family of closed curves on a folded surface. Each scattered point
// keeps its own coordinates as the surface turns, like ink on a gauze.
const lines = 184, steps = 200, dots = 30000;
const count = lines * steps + dots;
const points = new Float32Array(count * 3);
const wireCount = lines * steps;
const screen = new Float32Array(wireCount * 2);

function sculpt(index) {
  const target = new Float32Array(points.length);
  let seed = 1349;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < count; i++) {
    const scatter = i >= lines * steps;
    const u = tau * (scatter ? random() : (i % steps) / steps);
    const v = tau * (scatter ? random() : Math.floor(i / steps) / lines);
    const s = sin(u), c = cos(u);
    let x,y,z;
    if (index === 0) {
      // A single continuous band, twisted back through its own orbit.
      const a = v + 3*u + .42*sin(3*u);
      const r = .69 + .12*cos(3*u+.8) + .28*cos(a) + .045*sin(4*v+2*u);
      x = r*c;
      y = r*s;
      z = .35*sin(2*u-.6) + .28*sin(a) + .095*cos(v+u);
    } else if (index === 1) {
      const r = .84 + .09*cos(6*v+3*u);
      x = r*c*cos(v);
      y = r*s*cos(v);
      z = .79*sin(v) + .17*sin(3*u+v)*cos(v);
    } else {
      const a = 2*u + v;
      const r = .55 + .29*cos(3*u) + .17*cos(a);
      x = r*cos(2*u);
      y = r*sin(2*u);
      z = .38*sin(3*u) + .18*sin(a);
    }
    const noise = scatter ? .018 + .26*random()**7 : 0;
    const fuzz = () => noise*(random()+random()+random()-1.5);
    target[3*i] = x + fuzz();
    target[3*i+1] = y + fuzz();
    target[3*i+2] = z + fuzz();
  }
  return target;
}

const shapes = studies.map((_,i) => sculpt(i));

// Each closed contour has the same number of samples in all three shapes.
// A fractional scroll position selects two neighboring surfaces to blend.
function morph(index, fraction) {
  const from = shapes[index], to = shapes[index+1];
  if (!fraction) return points.set(from);
  if (fraction === 1) return points.set(to);
  for (let i=0; i<points.length; i++) points[i] = from[i]+fraction*(to[i]-from[i]);
}

function project(angle, elevation) {
  const ca = cos(angle), sa = sin(angle), cb = cos(elevation), sb = sin(elevation);
  const ct = cos(-.29), st = sin(-.29);
  ctx.strokeStyle = ctx.fillStyle = '#171913';
  ctx.lineWidth = .63 / size;
  const grain = Math.min(1.6,Math.max(.88,size/235))/size;
  for (let i=0; i<count; i++) {
    const x = points[3*i], y = points[3*i+1], z = points[3*i+2];
    const horizontal = ca*x - sa*y;
    const vertical = cb*(sa*x+ca*y) - sb*z;
    const px = horizontal*ct - vertical*st;
    const py = horizontal*st + vertical*ct;
    if (i < wireCount) {
      screen[2*i] = px;
      screen[2*i+1] = py;
      if (i%steps === 0) {
        ctx.beginPath();
        ctx.moveTo(px,py);
      } else ctx.lineTo(px,py);
      if (i%steps === steps-1) {
        ctx.globalAlpha = i%(steps*7) === steps-1 ? .65 : .26;
        ctx.closePath();
        ctx.stroke();
      }
    } else {
      if (i === wireCount) ctx.globalAlpha = .63;
      ctx.fillRect(px,py,grain,grain);
    }
  }
}

// Find points on the actual mesh that read as a K from the resting angle.
// They can be far apart in depth. Turning the sculpture breaks the alignment.
function monogram(shape, index) {
  const [cx,cy] = [[.57,.02],[0,0],[-.5,0]][index];
  const anchors = [];
  const ca = cos(.44), sa = sin(.44), cb = cos(.82), sb = sin(.82);
  function stroke(x1,y1,x2,y2,n) {
    for (let j=0; j<=n; j++) {
      const x = cx + x1 + (x2-x1)*j/n;
      const y = cy + y1 + (y2-y1)*j/n;
      const h = x*cos(.29)-y*sin(.29), v = x*sin(.29)+y*cos(.29);
      let nearest = 0, distance = Infinity;
      for (let i=0; i<wireCount; i++) {
        const a = shape[3*i], b = shape[3*i+1], c = shape[3*i+2];
        const dx = ca*a-sa*b-h, dy = cb*(sa*a+ca*b)-sb*c-v;
        const d = dx*dx+dy*dy;
        if (d < distance) { distance = d; nearest = i; }
      }
      anchors.push(nearest);
    }
  }
  stroke(-.095,-.135,-.095,.135,17);
  stroke(-.095,.035,.086,-.135,15);
  stroke(-.028,-.028,.105,.135,13);
  return anchors;
}
const anchors = shapes.map(monogram);

// Follow the projected polyline, wrapping within its own contour.
function ink(start, offset, radius) {
  const u = ((start+offset)%steps+steps)%steps;
  const row = start - start%steps;
  const i = Math.floor(u), f = u-i;
  const a = 2*(row+i), b = 2*(row+(i+1)%steps);
  const x = screen[a]+f*(screen[b]-screen[a]);
  const y = screen[a+1]+f*(screen[b+1]-screen[a+1]);
  ctx.moveTo(x+radius,y);
  ctx.arc(x,y,radius,0,tau);
}

function traces(phase, travel) {
  const radius = Math.max(1.3, Math.min(2.2, size*.0065))/size;
  // Short, tapering streams travel in opposite directions on adjacent folds.
  for (let band=0; band<9; band++) {
    const start = (band*19+5)*steps;
    const sign = band%2 ? -1 : 1;
    const head = steps*(band*.38197 + sign*(time*.045 + travel*.32));
    ctx.fillStyle = band%3 ? '#fa491b' : '#dc3714';
    for (let j=0; j<38; j++) {
      ctx.globalAlpha = .92-.017*j;
      ctx.beginPath();
      ink(start, head-sign*j*.54, radius*(1-j/51));
      ctx.fill();
    }
  }
  ctx.globalAlpha = .95;
  ctx.fillStyle = '#ff4718';
  ctx.beginPath();
  const drift = (phase-sin(phase))/tau;
  anchors[study].forEach((start,i) => {
    const speed = (i%2 ? -1 : 1)*(i%5 ? 1 : 2);
    ink(start, steps*speed*(drift+travel), radius*1.12);
  });
  ctx.fill();
  ctx.globalAlpha = 1;
}

function describe(next) {
  const direction = Math.sign(next-study);
  study = next;
  $('#number').textContent = '0'+(study+1);
  [$('section h2').textContent,$('#question').textContent] = studies[study];
  if (!still.checked) {
    caption.getAnimations().forEach(animation => animation.cancel());
    caption.animate([{opacity:0,transform:'translateY('+direction*14+'px)'},{opacity:1,transform:'none'}],
                    {duration:420,easing:'cubic-bezier(.2,.7,.25,1)'});
  }
}

function draw() {
  const index = Math.min(1,Math.floor(position));
  const mix = ease(clamp((position-index-.08)/.84));
  const travel = index+mix;
  const next = Math.round(travel);
  // Only fade the outgoing label while crossing to another study. A reader
  // who rests midway always gets a fully legible caption.
  const leaving = !still.checked && Math.round(scrollPosition()) !== study && next === study;
  const fade = leaving ? ease(clamp((Math.abs(travel-study)-.24)/.26)) : 0;
  caption.style.opacity = 1-fade;
  caption.style.transform = 'translateY('+(-10*Math.sign(travel-study)*fade)+'px)';
  if (next !== study) describe(next);
  cue.style.setProperty('--offset', (position*14)+'px');
  cue.querySelector('span').textContent = position > 1.94 ? 'Scroll back' : 'Scroll to explore';
  ctx.setTransform(scale,0,0,scale,0,0);
  ctx.clearRect(0,0,width,height);
  ctx.translate(width/2,height/2);
  ctx.scale(size,size);
  morph(index,mix);
  const phase = (time-7)*tau/22;
  const drift = sin(phase)*(1-cos(phase));
  project(.44 + yaw + .24*drift + travel*tau, .82 + pitch + .15*drift + .22*sin(travel*tau));
  traces(phase,travel);
}

function scrollPosition() {
  const range = document.documentElement.scrollHeight-innerHeight;
  return range > 0 ? 2*clamp(scrollY/range) : 0;
}

function tick(now) {
  frame = null;
  if (document.hidden || about.open) return;
  const dt = last ? Math.min((now-last)/1000,.08) : 0;
  const target = scrollPosition();
  const moving = Math.abs(target-position) > .0005;
  if (!still.checked && !moving && !drag && last && dt < 1/45) return request();
  last = now;
  if (still.checked) position = Math.round(target);
  else {
    // Bound angular speed when a fling or keyboard jump spans a whole study.
    const delta = (target-position)*(1-Math.exp(-dt*10));
    position = moving ? position + Math.max(-1.25*dt, Math.min(1.25*dt,delta)) : target;
    if (!drag) time += dt;
  }
  draw();
  if (!still.checked && (!drag || moving)) request();
}

function request() {
  if (frame == null) frame = requestAnimationFrame(tick);
}
function resize() {
  width = canvas.clientWidth;
  height = canvas.clientHeight;
  scale = Math.min(devicePixelRatio,2);
  canvas.width = width*scale;
  canvas.height = height*scale;
  size = Math.min(width/2.63,height/2.66);
  request();
}

canvas.onpointerdown = e => {
  if(!e.isPrimary || e.button !== 0) return;
  canvas.setPointerCapture(e.pointerId);
  drag = {x:e.clientX,y:e.clientY,yaw,pitch};
};
canvas.onpointermove = e => {
  if(!drag || !e.isPrimary) return;
  yaw = drag.yaw + (e.clientX-drag.x)*2/size;
  if (e.pointerType !== 'touch') pitch = drag.pitch + (e.clientY-drag.y)*2/size;
  request();
};
canvas.onlostpointercapture = () => { drag = null; request(); };
canvas.onkeydown = e => {
  if (!['ArrowLeft','ArrowRight'].includes(e.key)) return;
  e.preventDefault();
  yaw += e.key === 'ArrowLeft' ? -.12 : .12;
  request();
};
document.addEventListener('keydown', e => {
  if (about.open || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
  if (!['ArrowUp','ArrowDown','PageUp','PageDown'].includes(e.key)) return;
  e.preventDefault();
  const direction = e.key.endsWith('Up') ? -1 : 1;
  const step = (document.documentElement.scrollHeight-innerHeight)/2;
  window.scrollTo(0,(Math.round(scrollPosition())+direction)*step);
});
$('#about').onclick = () => about.showModal();
about.onclose = () => { last = 0; request(); };
about.onclick = e => {
  const box = about.getBoundingClientRect();
  if(e.clientX<box.left || e.clientX>box.right || e.clientY<box.top || e.clientY>box.bottom) about.close();
};
document.addEventListener('visibilitychange',() => { last = 0; request(); });
still.onchange = () => {
  caption.getAnimations().forEach(animation => animation.cancel());
  last = 0;
  request();
};
motion.onchange = () => { still.checked = motion.matches; still.onchange(); };
still.checked = motion.matches;
document.body.classList.add('ready');
window.addEventListener('scroll',request,{passive:true});
window.addEventListener('resize',resize);
$('#about').hidden = cue.hidden = false;
position = scrollPosition();
resize();
