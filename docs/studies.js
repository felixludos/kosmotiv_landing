'use strict';

const $ = selector => document.querySelector(selector);
const canvas = $('canvas');
const ctx = canvas.getContext('2d');
const about = $('dialog');
const card = $('#card');
const still = $('#still');
const caption = $('section');
const cue = $('.cue');
const group = $('#sparks');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const { sin, cos, PI } = Math;
const tau = PI * 2;
const clamp = x => Math.max(0, Math.min(1, x));
const ease = x => x*x*(3-2*x);
let study = 0, turn = null, time = 0;
let sparks = [], reveal = false;
let yaw = 0, pitch = 0, drag = null, pointer = null, selected = null;
let width, height, size, scale, frame, last = 0;

// Corresponding samples on three surfaces become a continuous family of
// curves during a turn. Only the endpoints are resting states.
const lines = 196, steps = 256;
function sculpt(index) {
  const shape = new Float32Array(lines*steps*3);
  for (let i=0; i<lines*steps; i++) {
    const u = tau*(i%steps)/steps;
    const v = tau*Math.floor(i/steps)/lines;
    let x,y,z;
    if (index === 0) {
      const a = v + 2*u + .48*sin(3*u);
      const r = .69 + .12*cos(3*u+.8) + .29*cos(a) + .035*sin(4*v+2*u);
      x = r*cos(u);
      y = r*sin(u);
      z = .35*sin(2*u-.6) + .28*sin(a) + .095*cos(v+u);
    } else if (index === 1) {
      const latitude = (v-PI)*.5;
      const r = .86 + .085*cos(6*v+3*u);
      x = r*cos(u)*cos(latitude);
      y = r*sin(u)*cos(latitude);
      z = .8*sin(latitude) + .19*sin(3*u+v)*cos(latitude);
    } else {
      const a = 2*u+v;
      const r = .55 + .29*cos(3*u) + .17*cos(a);
      x = r*cos(2*u);
      y = r*sin(2*u);
      z = .38*sin(3*u) + .18*sin(a);
    }
    shape[3*i] = x;
    shape[3*i+1] = y;
    shape[3*i+2] = z;
  }
  return shape;
}

const shapes = studies.map((_,i) => sculpt(i));
const mesh = new Float32Array(lines*steps*2);
const waves = new Float32Array(mesh.length);
for (let i=0; i<lines*steps; i++) {
  const phase = tau*(3*(i%steps)/steps + 2*Math.floor(i/steps)/lines);
  waves[2*i] = .045*cos(phase);
  waves[2*i+1] = .045*sin(phase);
}

function project(from, to, mix, angle, elevation) {
  const ca = cos(angle), sa = sin(angle), cb = cos(elevation), sb = sin(elevation);
  const ct = cos(-.29), st = sin(-.29);
  // A traveling wave opens and closes the folds without scattering the strands.
  const wave = cos(.69*time), cross = sin(.69*time);
  for (let i=0; i<lines*steps; i++) {
    const k = 3*i;
    const x = from[k]+mix*(to[k]-from[k]);
    const y = from[k+1]+mix*(to[k+1]-from[k+1]);
    const z = from[k+2]+mix*(to[k+2]-from[k+2]);
    const ripple = wave*waves[2*i]+cross*waves[2*i+1];
    const horizontal = (ca*x - sa*y)*(1+ripple);
    const vertical = cb*(sa*x+ca*y) - sb*(z+ripple*1.6);
    mesh[2*i] = horizontal*ct - vertical*st;
    mesh[2*i+1] = horizontal*st + vertical*ct;
  }
}

function weave() {
  ctx.strokeStyle = '#171913';
  for (let row=0; row<lines; row++) {
    const v = tau*row/lines;
    const sheen = (.5+.5*cos(5*v-.28*time))**3;
    ctx.globalAlpha = .21 + .43*sheen + .09*cos(2*v);
    ctx.lineWidth = (.64 + .32*sheen)/size;
    const start = 2*row*steps;
    ctx.beginPath();
    ctx.moveTo(mesh[start],mesh[start+1]);
    for (let k=start+2; k<start+steps*2; k+=2) ctx.lineTo(mesh[k],mesh[k+1]);
    ctx.closePath();
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

// Select actual surface samples near three distinct areas of each silhouette.
const sites = [
  [[-.54,-.48],[.64,-.1],[-.26,.62]],
  [[-.46,-.36],[.48,-.22],[.06,.53]],
  [[-.60,.12],[.15,-.58],[.45,.31]]
];
function nearest(x,y) {
  let best = Infinity, index = 0;
  for (let k=0; k<mesh.length; k+=2) {
    const d = (mesh[k]-x)**2+(mesh[k+1]-y)**2;
    if (d<best) { best=d; index=k/2; }
  }
  return index;
}

function makeSpark(item,i) {
  const button = document.createElement('button');
  button.className = 'spark';
  const ring = document.createElement('span');
  const label = document.createElement('em');
  label.textContent = item.name;
  button.append(ring,label);
  button.setAttribute('aria-label',item.name+' — '+item.question);
  button.style.setProperty('--delay',(-i*2-.45)+'s');
  button.setAttribute('aria-controls','card');
  button.setAttribute('aria-expanded','false');
  button.onclick = () => openCard(i);
  button.onfocus = button.onblur = () => request();
  group.append(button);
  const angle = tau*i/studies[study].questions.length;
  const site = sites[study][i] || [.65*cos(angle),.65*sin(angle)];
  return {button, anchor:nearest(...site), x:0, y:0};
}

function showNames(on) {
  reveal = on;
  group.classList.toggle('reveal',on);
  request();
}

// Interpolate along a single closed strand. The glint and the vermilion
// filament underneath it share the same coordinates, even during rotation.
function along(anchor, offset) {
  const row = anchor-anchor%steps;
  const u = (anchor%steps+steps+offset)%steps;
  const i = Math.floor(u), f = u-i;
  const a = 2*(row+i), b = 2*(row+(i+1)%steps);
  return [mesh[a]+f*(mesh[b]-mesh[a]),mesh[a+1]+f*(mesh[b+1]-mesh[a+1])];
}

function accents(fade) {
  for (const [i,spark] of sparks.entries()) {
    const offset = 4*sin(time*.27+2*i);
    let [x,y] = along(spark.anchor,offset);
    // Edge-on views can put two distinct folds under the same fingertip.
    const clear = (x,y) => sparks.slice(0,i).every(other =>
      Math.hypot(x*size+width/2-other.x,y*size+height/2-other.y)>52);
    if (!turn && !clear(x,y)) {
      for (const [sx,sy] of sites.flat()) {
        const candidate = nearest(sx,sy);
        const point = along(candidate,offset);
        if (!clear(...point)) continue;
        spark.anchor = candidate;
        [x,y] = point;
        break;
      }
    }
    spark.x = x*size+width/2;
    spark.y = y*size+height/2;
    spark.button.style.transform = 'translate3d('+spark.x+'px,'+spark.y+'px,0)';
    spark.button.classList.toggle('lower',y>0);
    spark.button.style.setProperty('--shift', Math.max(100-spark.x,Math.min(0,width-100-spark.x))+'px');
    ctx.strokeStyle = '#f4481b';
    ctx.lineCap = 'round';
    for (let j=-4; j<=4; j++) {
      const anchor = (spark.anchor+j*steps+lines*steps)%(lines*steps);
      const extent = 40 - 4*Math.abs(j);
      const pulse = .5+.5*cos(time*1.1 - i*PI);
      ctx.lineWidth = (j===0 ? 1.55 : .86)/size;
      // Taper both ends of each small ribbon back into the black linework.
      for (let t=-extent; t<extent; t+=4) {
        ctx.globalAlpha = fade*(.62+.38*pulse)*(1-Math.abs(j)*.19)*cos((t+2)/extent*PI/2)**2;
        ctx.beginPath();
        for (let k=t; k<=t+4; k++) {
          const p = along(anchor,offset+k+1.6*j);
          if (k===t) ctx.moveTo(...p);
          else ctx.lineTo(...p);
        }
        ctx.stroke();
      }
    }
  }
  ctx.globalAlpha = 1;
}

function describe(index) {
  study = index;
  const {title, subtitle, questions} = studies[study];
  $('#number').textContent = '0'+(study+1);
  $('section h2').textContent = title;
  $('#question').textContent = subtitle;
  cue.textContent = study===studies.length-1 ? 'Scroll back' : 'Scroll to explore';
  cue.setAttribute('aria-label', study===studies.length-1 ? 'Previous study' : 'Next study');
  group.replaceChildren();
  // Choose anchors on the settled sculpture, never on a half-turned frame.
  project(shapes[index],shapes[index],0,.44,.82);
  sparks = questions.map(makeSpark);
}

function placeCard() {
  const box = selected.button.getBoundingClientRect();
  const cx=box.left+box.width/2, cy=box.top+box.height/2;
  const w=card.offsetWidth, h=card.offsetHeight;
  const roomRight = cx+34+w <= innerWidth-16;
  const roomLeft = cx-34-w >= 16;
  const alignRight = roomRight && (!roomLeft || cx>=innerWidth/2);
  let left = alignRight ? cx+34 : cx-34-w;
  let top = cy-h/2;
  if (!roomRight && !roomLeft) {
    left = (innerWidth-w)/2;
    top = cy<innerHeight/2 ? cy+32 : cy-32-h;
  }
  card.style.left = Math.max(16, left)+'px';
  const headerBottom = $('header').getBoundingClientRect().bottom+10;
  const minTop = Math.max(16,Math.min(headerBottom,innerHeight-h-16));
  card.style.top = Math.max(minTop,Math.min(top,innerHeight-16-h))+'px';
}

function closeCard(restore=false) {
  if (!selected) return;
  selected.button.setAttribute('aria-expanded','false');
  if (restore) selected.button.focus({preventScroll:true});
  selected = null;
  card.hidden = true;
  request();
}

function openCard(i) {
  if (turn) return;
  if (selected===sparks[i]) return closeCard(true);
  closeCard();
  selected = sparks[i];
  selected.button.setAttribute('aria-expanded','true');
  showNames(false);
  const {name,question,example} = studies[study].questions[i];
  $('#topic').textContent = name;
  $('#detail').textContent = question;
  $('#example').textContent = example;
  card.hidden = false;
  placeCard();
  card.querySelector('button').focus({preventScroll:true});
  if (!still.checked) card.animate([{opacity:0,transform:'translateY(7px)'},{opacity:1,transform:'none'}],
    {duration:260,easing:'ease-out'});
}

function change(next) {
  if (turn || about.open || next===study || !studies[next]) return;
  closeCard();
  if (document.activeElement.matches('.spark')) cue.focus({preventScroll:true});
  showNames(false);
  turn = {from:study, to:next, elapsed:0};
  group.inert = true;
  request();
}

function draw(progress) {
  const mix = ease(progress);
  const direction = turn ? Math.sign(turn.to-turn.from) : 0;
  if (turn && mix>=.5 && study!==turn.to) describe(turn.to);
  const fade = ease(clamp((Math.abs(progress-.5)-.02)*3));
  caption.style.opacity = fade;
  caption.style.transform = 'translateY('+(direction*Math.sign(progress-.5)*(1-fade)*16)+'px)';
  group.style.opacity = fade;
  ctx.setTransform(scale,0,0,scale,0,0);
  ctx.clearRect(0,0,width,height);
  ctx.translate(width/2,height/2);
  ctx.scale(size,size);
  const spin = direction*tau*mix;
  project(shapes[turn?.from ?? study],shapes[turn?.to ?? study],mix,
    .44+yaw+.22*sin(.23*time)+spin, .82+pitch+.14*sin(.31*time)+.22*sin(spin));
  weave();
  if (fade>0) accents(fade);
}

function tick(now) {
  frame = null;
  if (document.hidden || about.open) return;
  const dt = last ? Math.min((now-last)/1000,.08) : 0;
  if (!turn && !still.checked && !drag && !selected && last && dt<1/45) return request();
  last = now;
  const near = pointer ? Math.min(...sparks.map(s=>Math.hypot(s.x-pointer.x,s.y-pointer.y))) : Infinity;
  const speed = ease(clamp((near-28)/88));
  const idle = !still.checked && !selected && !drag && !reveal && !document.activeElement.matches('.spark:focus-visible');
  if (idle) time += dt*speed;
  if (turn) {
    turn.elapsed += dt;
    if (still.checked || turn.elapsed>=1.32) {
      if (study!==turn.to) describe(turn.to);
      turn = null;
      group.inert = false;
    }
  }
  draw(turn ? turn.elapsed/1.32 : 0);
  if (selected) placeCard();
  if (turn || (idle && speed>0)) request();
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

// A wheel burst, including its inertial tail, advances at most one study.
let wheelDistance = 0, wheelUsed = false, wheelAt = -Infinity;
window.addEventListener('wheel', e => {
  if (about.open || e.ctrlKey || e.target.closest('#card') || Math.abs(e.deltaX)>Math.abs(e.deltaY)) return;
  e.preventDefault();
  if (e.timeStamp-wheelAt>180) { wheelUsed=false; wheelDistance=0; }
  wheelAt=e.timeStamp;
  if (turn || drag) wheelUsed=true;
  if (wheelUsed) return;
  wheelDistance += e.deltaY*(e.deltaMode===1 ? 16 : e.deltaMode===2 ? innerHeight : 1);
  if (Math.abs(wheelDistance)<5) return;
  wheelUsed=true;
  change(study+Math.sign(wheelDistance));
},{passive:false});

const main = $('main');
main.onpointerdown = e => {
  if (!e.isPrimary || e.button!==0 || turn || e.target.closest('#card,.cue')) return;
  const dismiss = !!selected;
  if (!e.target.closest('.spark')) closeCard();
  if (e.target===canvas) canvas.setPointerCapture(e.pointerId);
  drag = {id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch,axis:null,dismiss,background:e.target===canvas};
};
window.addEventListener('pointermove', e => {
  if (!e.isPrimary || about.open) return;
  if (e.pointerType==='mouse') {
    const rect = canvas.getBoundingClientRect();
    pointer = {x:e.clientX-rect.left,y:e.clientY-rect.top};
    request();
  }
  if (!drag || drag.id!==e.pointerId || turn) return;
  const dx=e.clientX-drag.x, dy=e.clientY-drag.y;
  if (!drag.axis && Math.hypot(dx,dy)>8) {
    drag.axis = e.pointerType!=='mouse' && Math.abs(dy)>Math.abs(dx) ? 'swipe' : 'turn';
    closeCard();
    showNames(false);
    canvas.setPointerCapture(e.pointerId);
  }
  if (drag.axis==='turn') {
    yaw = drag.yaw+dx*2/size;
    if (e.pointerType==='mouse') pitch=drag.pitch+dy*2/size;
    request();
  }
});
function release(e) {
  if (drag?.id!==e.pointerId) return;
  const dy=drag.y-e.clientY;
  if (e.type==='pointerup' && !drag.axis && drag.background && !drag.dismiss) showNames(!reveal);
  if (e.type==='pointerup' && drag.axis==='swipe' && Math.abs(dy)>36) change(study+Math.sign(dy));
  drag=null;
  request();
}
window.addEventListener('pointerup',release);
window.addEventListener('pointercancel',release);
document.documentElement.onpointerleave = () => { pointer=null; request(); };
window.addEventListener('blur',()=>{ pointer=null; drag=null; request(); });

document.addEventListener('keydown', e => {
  if (about.open || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
  if (e.key==='Escape') { showNames(false); return closeCard(true); }
  if (e.key==='Home' || e.key==='End') {
    e.preventDefault();
    change(e.key==='Home' ? 0 : studies.length-1);
    return;
  }
  if (e.key==='ArrowLeft' || e.key==='ArrowRight') {
    if (e.target!==canvas || turn) return;
    yaw += e.key==='ArrowLeft' ? -.12 : .12;
    request();
    return;
  }
  if (e.target.closest('#card') && card.scrollHeight>card.clientHeight) return;
  const directions = {ArrowUp:-1,PageUp:-1,ArrowDown:1,PageDown:1};
  if (e.key===' ' && !e.target.closest('button')) directions[' ']=1;
  if (!Object.hasOwn(directions,e.key)) return;
  e.preventDefault();
  if (!e.repeat) change(study+directions[e.key]);
});
cue.onclick = () => change(study===studies.length-1 ? study-1 : study+1);
card.querySelector('button').onclick = () => closeCard(true);
document.addEventListener('focusin',e=>{
  if (selected && !e.target.closest('#card,.spark')) closeCard();
});
$('#about').onclick = () => { showNames(false); closeCard(); about.showModal(); };
about.onclose = () => { last=0; request(); };
about.onclick = e => {
  const box = about.getBoundingClientRect();
  if (e.clientX<box.left || e.clientX>box.right || e.clientY<box.top || e.clientY>box.bottom) about.close();
};
document.addEventListener('visibilitychange',() => { last=0; request(); });
still.onchange = () => {
  document.body.classList.toggle('still', still.checked);
  last=0;
  request();
};
motion.onchange = () => { still.checked=motion.matches; still.onchange(); };
motion.onchange();
window.addEventListener('resize',resize);
$('#about').hidden = cue.hidden = false;
describe(0);
resize();
