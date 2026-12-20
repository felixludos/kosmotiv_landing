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
let study = 0, time = 0, playing = !motion.matches;
let yaw = 0, pitch = 0, drag = null;
let width, height, size, scale, frame, last = 0;

// Draw a family of closed curves on a folded surface. Each scattered point
// keeps its own coordinates as the surface turns, like ink on a gauze.
const lines = 184, steps = 200, dots = 30000;
const count = lines * steps + dots;
const points = new Float32Array(count * 3);
const source = new Float32Array(points.length);
const target = new Float32Array(points.length);
let mix = 1;
function sculpt(index) {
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
}

function draw() {
  ctx.setTransform(scale,0,0,scale,0,0);
  ctx.clearRect(0,0,width,height);
  ctx.translate(width/2,height/2);
  const tilt = -.29;
  const ct = cos(tilt), st = sin(tilt);
  ctx.scale(size,size);
  const a = .44 + yaw + .32*sin(.22*time);
  const b = .82 + pitch + .15*sin(.29*time);
  const ca = cos(a), sa = sin(a), cb = cos(b), sb = sin(b);
  if (mix < 1) {
    const t = mix*mix*(3-2*mix);
    for(let i=0;i<points.length;i++) points[i] = source[i]+t*(target[i]-source[i]);
  } else points.set(target);
  ctx.strokeStyle = '#171913';
  ctx.fillStyle = '#171913';
  ctx.lineWidth = .63 / size;
  const grain = Math.min(1.6,Math.max(.88,size/235))/size;
  for(let i=0;i<count;i++) {
    const x = points[3*i], y = points[3*i+1], z = points[3*i+2];
    const horizontal = ca*x - sa*y;
    const vertical = cb*(sa*x+ca*y) - sb*z;
    const px = horizontal*ct - vertical*st;
    const py = horizontal*st + vertical*ct;
    if(i < lines*steps) {
      if(i%steps === 0) {
        ctx.beginPath();
        ctx.moveTo(px,py);
      } else ctx.lineTo(px,py);
      if(i%steps === steps-1) {
        ctx.globalAlpha = i%(steps*7) === steps-1 ? .65 : .26;
        ctx.closePath();
        ctx.stroke();
      }
    } else {
      if(i === lines*steps) ctx.globalAlpha = .63;
      ctx.fillRect(px,py,grain,grain);
    }
  }
  ctx.globalAlpha = 1;
  ctx.rotate(tilt-.16);
  ctx.beginPath();
  ctx.ellipse(0,0,1.31,.45,0,0,tau);
  ctx.lineWidth = .85/size;
  ctx.stroke();
  const t = -.29 + time*.145;
  function bead(angle,r,color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(1.31*cos(angle),.45*sin(angle),r,0,tau);
    ctx.fill();
  }
  bead(t,.072,'#f4481b');
  bead(t+PI,.014,'#181915');
}

function tick(now) {
  frame = null;
  if (document.hidden || about.open) return;
  const dt = last ? Math.min((now-last)/1000,.065) : 0;
  if (playing && !drag && mix === 1 && dt < 1/45 && last) return request();
  last = now;
  if(playing && !drag) time += dt;
  mix = Math.min(1,mix+dt/1.35);
  draw();
  if((playing && !drag) || mix < 1) request();
}
function request() {
  if(frame == null) frame = requestAnimationFrame(tick);
}
function resize() {
  width = canvas.clientWidth;
  height = canvas.clientHeight;
  scale = Math.min(devicePixelRatio,2);
  canvas.width = width*scale;
  canvas.height = height*scale;
  size = Math.min(width/2.87,height/2.66);
  request();
}
function change(direction) {
  study = (study + direction + studies.length) % studies.length;
  source.set(points);
  sculpt(study);
  mix = playing && !motion.matches ? 0 : 1;
  $('#number').textContent = '0'+(study+1);
  [$('section h2').textContent,$('#question').textContent] = studies[study];
  if (!motion.matches) $('section').animate([{opacity:0,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:480,easing:'ease-out'});
  request();
}
function playback(on) {
  playing = on;
  if(!playing) mix = 1;
  const button = $('#play');
  button.title = playing ? 'Pause animation' : 'Play animation';
  button.setAttribute('aria-label',button.title);
  button.classList.toggle('paused',!playing);
  last = 0;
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
  pitch = drag.pitch + (e.clientY-drag.y)*2/size;
  request();
};
canvas.onlostpointercapture = () => { drag = null; request(); };
canvas.onkeydown = e => {
  if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)) return;
  e.preventDefault();
  if(e.key==='ArrowLeft') yaw -= .12;
  if(e.key==='ArrowRight') yaw += .12;
  if(e.key==='ArrowUp') pitch -= .12;
  if(e.key==='ArrowDown') pitch += .12;
  request();
};
$('#prev').onclick = () => change(-1);
$('#next').onclick = () => change(1);
$('#play').onclick = () => playback(!playing);
$('#about').onclick = () => about.showModal();
about.onclose = () => { last = 0; request(); };
about.onclick = e => {
  const box = about.getBoundingClientRect();
  if(e.clientX<box.left || e.clientX>box.right || e.clientY<box.top || e.clientY>box.bottom) about.close();
};
document.addEventListener('visibilitychange',() => { last = 0; request(); });
motion.onchange = () => playback(!motion.matches);
window.onresize = resize;
sculpt(0);
resize();
playback(playing);
$('#about').hidden = $('nav').hidden = false;
