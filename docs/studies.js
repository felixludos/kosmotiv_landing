'use strict';

const $ = selector => document.querySelector(selector);
const canvas = $('.stage canvas');
const ctx = canvas.getContext('2d');
const about = $('dialog');
const brand = $('h1 .themes');
const questions = $('#questions');
const questionToggles = document.querySelectorAll('[aria-controls="questions"]');
const stage = $('.stage');
const still = $('#still');
const caption = $('.theme-copy');
const cycle = $('#cycle');
const marker = $('#marker');
const palette = getComputedStyle(document.documentElement);
const ink = palette.getPropertyValue('--ink').trim();
const accent = palette.getPropertyValue('--red').trim();
const group = $('#sparks');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const { sin, cos, PI } = Math;
const tau = PI * 2;
const clamp = x => Math.max(0, Math.min(1, x));
const ease = x => x*x*(3-2*x);
let study = 0, turn = null, time = 0;
let sparks = [], reveal = false, pulseStart = 0;
let yaw = 0, pitch = 0, drag = null, pointer = null, selected = null;
let width, height, size, scale, frame, last = 0;

// Corresponding samples on three surfaces become a continuous family of
// curves during a turn. Only the endpoints are resting states.
const lines = 168, steps = 224;
const wireCount = lines*steps, grainCount = 42000;
const count = wireCount+grainCount;
// The same sample coordinates and offsets are used on all three surfaces.
// Anchoring noise in 3D prevents the grain from flickering during a turn.
const waves = new Float32Array(count*2);
function sculpt(index) {
  const shape = new Float32Array(count*3);
  let seed = 1349;
  const random = () => (seed = seed*16807%2147483647)/2147483647;
  const noise = () => random()+random()+random()-1.5;
  for (let i=0; i<count; i++) {
    const grain = i>=wireCount;
    const u = tau*(grain ? random() : (i%steps)/steps);
    const v = tau*(grain ? random() : Math.floor(i/steps)/lines);
    if (index===0) {
      waves[2*i] = .045*cos(3*u+2*v);
      waves[2*i+1] = .045*sin(3*u+2*v);
    }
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
    if (grain) {
      const spread = .017 + .27*random()**6;
      x += spread*noise();
      y += spread*noise();
      z += spread*noise();
    }
    shape[3*i] = x;
    shape[3*i+1] = y;
    shape[3*i+2] = z;
  }
  return shape;
}

const shapes = studies.map((_,i) => sculpt(i));
const mesh = new Float32Array(count*2);

function project(from, to, mix, angle, elevation) {
  const ca = cos(angle), sa = sin(angle), cb = cos(elevation), sb = sin(elevation);
  const ct = cos(-.29), st = sin(-.29);
  // A traveling wave opens and closes the folds without scattering the strands.
  const wave = cos(.69*time), cross = sin(.69*time);
  for (let i=0; i<count; i++) {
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
  ctx.strokeStyle = ctx.fillStyle = ink;
  const grain = Math.max(.74,Math.min(1.65,size/245))/size;
  ctx.globalAlpha = .68;
  for (let i=2*wireCount; i<mesh.length; i+=2) {
    ctx.fillRect(mesh[i],mesh[i+1],grain,grain);
  }
  for (let row=0; row<lines; row++) {
    const v = tau*row/lines;
    const sheen = (.5+.5*cos(5*v-.28*time))**3;
    ctx.globalAlpha = .14 + .26*sheen + .045*cos(2*v);
    ctx.lineWidth = (.6 + .22*sheen)/size;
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
  for (let k=0; k<2*wireCount; k+=2) {
    const d = (mesh[k]-x)**2+(mesh[k+1]-y)**2;
    if (d<best) { best=d; index=k/2; }
  }
  return index;
}

function makeSpark(item,i) {
  const button = document.createElement('button');
  button.className = 'spark';
  button.setAttribute('aria-label',item.name+' — '+item.question);
  button.style.setProperty('--delay',(-i*2-.45)+'s');
  button.setAttribute('aria-controls','detail');
  button.setAttribute('aria-expanded','false');
  button.onclick = () => openQuestion(i);
  button.onfocus = button.onblur = () => request();
  group.append(button);
  const angle = tau*i/studies[study].questions.length;
  const site = sites[study][i] || [.65*cos(angle),.65*sin(angle)];
  return {button, anchor:nearest(...site), x:0, y:0};
}

function showStars(on) {
  reveal = on;
  brand.setAttribute('aria-pressed',String(on));
  request();
}

// Reflow the actual canvas and hit targets first, then ease the sculpture
// from its former centre and scale without resizing the canvas every frame.
function showQuestions(on) {
  if (main.classList.contains('reading')===on) return;
  if (!on && questions.contains(document.activeElement)) {
    $('h2 button').focus({preventScroll:true});
  }
  const section = $('section');
  const oldCaption = section.getBoundingClientRect();
  const before = stage.getBoundingClientRect();
  const oldSize = size*before.width/stage.offsetWidth;
  stage.getAnimations().forEach(a=>a.cancel());
  section.getAnimations().forEach(a=>a.cancel());
  questions.hidden = !on;
  main.classList.toggle('reading',on);
  questionToggles.forEach(t=>t.setAttribute('aria-expanded',String(on)));
  showStars(false);
  resize();
  if (still.checked || !size || !oldSize) return;
  const after = stage.getBoundingClientRect();
  const dx = before.x-after.x+(before.width-after.width)/2;
  const dy = before.y-after.y+(before.height-after.height)/2;
  const timing = {duration:420,easing:'cubic-bezier(.22,.75,.22,1)'};
  stage.animate([{transform:'translate('+dx+'px,'+dy+'px) scale('+oldSize/size+')'},{transform:'none'}],timing);
  const newCaption = section.getBoundingClientRect();
  section.animate([{transform:'translate('+(oldCaption.x-newCaption.x)+'px,'+(oldCaption.y-newCaption.y)+'px)'},{transform:'none'}],timing);
  if (on) Array.from(questions.children).forEach((row,i)=>{
    row.animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],
      {...timing,delay:125+55*i,fill:'backwards'});
  });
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

// A press just outside the visible button still selects the closest strand.
function sparkAt(point, radius) {
  let index = -1;
  for (const [i,s] of sparks.entries()) {
    const distance = Math.hypot(s.x-point.x,s.y-point.y);
    if (distance<radius) { index=i; radius=distance; }
  }
  return index;
}

function highlight() {
  const match = pointer && !turn && !drag ? sparkAt(pointer,40) : -1;
  canvas.classList.toggle('near',match!==-1);
}

// Send a pair of glints out along the selected strand.
function pulse(anchor,offset,age) {
  if (age<0 || age>=1) return;
  ctx.lineWidth = 2.4/size;
  for (const sign of [-1,1]) {
    for (let k=0; k<12; k++) {
      const head = Math.max(0,age*(2-age)*46-k);
      if (!head) break;
      ctx.globalAlpha = (1-age)*(1-k/12);
      ctx.beginPath();
      ctx.moveTo(...along(anchor,offset+sign*head));
      ctx.lineTo(...along(anchor,offset+sign*(head+1)));
      ctx.stroke();
    }
  }
}

// Use screen distance so even a folded strand can be followed across the surface.
function heatAt(x,y) {
  if (!pointer) return 0;
  const radius = Math.max(105,Math.min(230,size*.72));
  return ease(clamp(1-(Math.hypot(pointer.x-x,pointer.y-y)-26)/radius));
}

// Both the lit ribbon and the question use these same moving points.
function strandPoint(spark,lane,step) {
  const anchor = (spark.anchor+lane*steps+wireCount)%wireCount;
  return along(anchor,spark.offset+step+1.6*lane);
}

// Each glint follows its moving point for just a fraction of a second.
// Keep the next slot across theme changes so short visits reach every star.
const glintDelay = 1.25;
let glintAt = glintDelay, glintIndex = 0;
function resetGlints() {
  glintAt = time+glintDelay;
  for (const spark of sparks) spark.glint = null;
}

function glimmer() {
  if (reveal || turn || drag || selected || still.checked || about.open || !sparks.length) {
    return resetGlints();
  }
  if (time>=glintAt) {
    sparks[glintIndex%sparks.length].glint = {
      start:time, duration:.42+Math.random()*.14, tilt:Math.random()*.5-.25
    };
    glintIndex = (glintIndex+1)%sparks.length;
    glintAt = time+1.6+Math.random()*.9;
  }
  for (const spark of sparks) {
    if (!spark.glint) continue;
    const {start,duration,tilt} = spark.glint;
    const phase = (time-start)/duration;
    if (phase>=1) spark.glint = null;
    else if (spark.visibility<1) drawGlint(spark,phase,tilt);
  }
}

function drawGlint(spark,phase,tilt) {
  const light = ease(clamp(phase/.18))*ease(clamp((1-phase)/.76));
  const opacity = light*(1-spark.visibility);
  const radius = 3.5+light*13;
  ctx.save();
  ctx.scale(1/size,1/size);
  ctx.translate(spark.x-width/2,spark.y-height/2);
  ctx.rotate(tilt+.28*(phase-.2));
  ctx.globalAlpha = opacity;
  // Lift just the grain around the core so the ink reads on dark folds.
  const halo = ctx.createRadialGradient(0,0,0,0,0,radius);
  halo.addColorStop(0,'#f8f7f2');
  halo.addColorStop(.35,'#f8f7f2d9');
  halo.addColorStop(1,'#f8f7f200');
  ctx.fillStyle = halo;
  ctx.fillRect(-radius,-radius,2*radius,2*radius);
  const ray = 6.5+light*21.5;
  ctx.scale(ray*.8,ray);
  ctx.fillStyle = ink;
  ctx.beginPath();
  ctx.moveTo(0,-1);
  for (let i=0;i<4;i++) {
    ctx.lineTo(.035,-.29);
    ctx.quadraticCurveTo(.049,-.049,.29,-.035);
    ctx.lineTo(1,0);
    ctx.rotate(PI/2);
  }
  ctx.fill();
  // The shorter diagonal facets catch the light a beat later.
  const facet = sin(PI*clamp((phase-.04)/.4));
  ctx.rotate(PI/4);
  ctx.globalAlpha = .85*opacity*facet;
  ctx.lineWidth = .032;
  ctx.beginPath();
  ctx.moveTo(-.42*facet,0);
  ctx.lineTo(.42*facet,0);
  ctx.moveTo(0,-.42*facet);
  ctx.lineTo(0,.42*facet);
  ctx.strokeStyle = ctx.fillStyle;
  ctx.stroke();
  ctx.restore();
}

function accents(fade) {
  for (const [i,spark] of sparks.entries()) {
    const offset = 4*sin(time*.27+2*i);
    spark.offset = offset;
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
    const focused = spark.button.matches(':focus-visible') ||
      (!questions.hidden && questions.children[i].firstChild.matches(':hover,:focus-visible'));
    const heat = reveal || focused ? 1 : heatAt(spark.x,spark.y);
    // Reveal the star only on the last stretch of the much wider color field.
    const distance = pointer ? Math.hypot(pointer.x-spark.x,pointer.y-spark.y) : Infinity;
    const visibility = reveal || focused ? 1 : ease(clamp((92-distance)/52));
    spark.visibility = visibility;
    const remaining = selected===spark ? lettering.remaining() : 1;
    spark.button.style.opacity = visibility*remaining;
    if (!remaining || (!pointer && !heat && selected!==spark)) continue;
    const pulseHeat = selected===spark ? 1-ease(clamp((time-pulseStart)/1.2)) : 0;
    ctx.strokeStyle = accent;
    ctx.lineCap = 'round';
    for (let j=-4; j<=4; j++) {
      const extent = 56 - 4*Math.abs(j);
      const shimmer = .5+.5*cos(time*1.1 - i*PI);
      ctx.lineWidth = (j===0 ? 1.55 : .86)/size;
      // Taper both ends of each small ribbon back into the black linework.
      for (let t=-extent; t<extent; t+=4) {
        const [mx,my] = strandPoint(spark,j,t+2);
        const local = heatAt(mx*size+width/2,my*size+height/2);
        // Light up the whole ribbon only on the last approach to its dot.
        const strength = remaining*Math.max(local,heat**4,pulseHeat);
        if (strength<.01) continue;
        ctx.globalAlpha = fade*strength*(.76+.24*shimmer)*(1-Math.abs(j)*.19)*cos((t+2)/extent*PI/2)**2;
        ctx.beginPath();
        for (let k=t; k<=t+4; k++) {
          const p = strandPoint(spark,j,k);
          if (k===t) ctx.moveTo(...p);
          else ctx.lineTo(...p);
        }
        ctx.stroke();
      }
    }
    if (spark===selected && !still.checked) pulse(spark.anchor,offset,(time-pulseStart)/.85);
  }
  ctx.globalAlpha = 1;
  glimmer();
  highlight();
}

function positionMarker(index) {
  marker.setAttribute('transform','rotate('+(index*360/studies.length)+')');
}

function describe(index) {
  study = index;
  const {title, subtitle, questions:items} = studies[study];
  $('section .themes').textContent = title;
  $('#question').textContent = subtitle;
  questions.setAttribute('aria-label',title+' questions');
  questions.replaceChildren(...items.map((item,i)=>{
    const row = document.createElement('li');
    const button = document.createElement('button');
    button.textContent = item.question;
    button.onclick = () => openQuestion(i);
    button.onfocus = button.onblur = () => request();
    row.append(button);
    return row;
  }));
  group.replaceChildren();
  // Choose anchors on the settled sculpture, never on a half-turned frame.
  project(shapes[index],shapes[index],0,.44,.82);
  sparks = items.map(makeSpark);
  resetGlints();
}

const lettering = createLettering($('#detail'),$('#flight'),accent,strandPoint);

// Wait for the outgoing grains before starting another question. Clicking
// away or navigating cancels any queued selection.
let afterQuestion = null;
function finishQuestion() {
  selected.button.setAttribute('aria-expanded','false');
  selected = null;
  lettering.clear();
  const next = afterQuestion;
  afterQuestion = null;
  next?.();
}

function closeQuestion(next=null) {
  if (!selected) return;
  afterQuestion = next;
  if (still.checked) finishQuestion();
  else lettering.dismiss();
  request();
}

function openQuestion(i) {
  if (turn || about.open) return;
  if (selected) return closeQuestion(selected===sparks[i] ? null : ()=>openQuestion(i));
  if (!questions.hidden) {
    showQuestions(false);
    // Refresh the strand position in the expanded stage before sampling it.
    draw(0);
  }
  selected = sparks[i];
  pulseStart = time;
  selected.button.setAttribute('aria-expanded','true');
  showStars(false);
  lettering.start(studies[study].questions[i].question,selected);
  layoutQuestion();
  request();
}

function layoutQuestion() {
  if (selected && size) lettering.layout({left:stage.offsetLeft,top:stage.offsetTop,width,height},size);
}

function change(next) {
  const to = (next+studies.length)%studies.length;
  if (turn || about.open || to===study) return;
  closeQuestion();
  if (document.activeElement.matches('.spark')) canvas.focus({preventScroll:true});
  if (questions.contains(document.activeElement)) cycle.focus({preventScroll:true});
  showStars(false);
  // Keep the requested step so crossing the seam never reverses the spin.
  turn = {from:study, to, step:next-study, elapsed:0};
  group.inert = questions.inert = true;
  request();
}

function draw(progress,dt=0) {
  const mix = ease(progress);
  const direction = turn ? Math.sign(turn.step) : 0;
  if (turn && mix>=.5 && study!==turn.to) describe(turn.to);
  if (turn) positionMarker(turn.from+turn.step*mix);
  const fade = ease(clamp((Math.abs(progress-.5)-.02)*3));
  caption.style.opacity = fade;
  if (!questions.hidden) questions.style.opacity = fade;
  caption.style.transform = 'translateY('+(direction*Math.sign(progress-.5)*(1-fade)*16)+'px)';
  group.style.opacity = fade;
  ctx.resetTransform();
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.scale(canvas.width/width,canvas.height/height);
  ctx.translate(width/2,height/2);
  ctx.scale(size,size);
  const spin = direction*tau*mix;
  project(shapes[turn?.from ?? study],shapes[turn?.to ?? study],mix,
    .44+yaw+.22*sin(.23*time)+spin, .82+pitch+.14*sin(.31*time)+.22*sin(spin));
  weave();
  if (selected && lettering.draw(dt,still.checked,size)) finishQuestion();
  if (fade>0) accents(fade);
}

function tick(now) {
  frame = null;
  if (document.hidden || (about.open && !selected && !turn) || !size) return;
  const dt = last ? Math.min((now-last)/1000,.08) : 0;
  if (!turn && !still.checked && !drag && last && dt<1/45) return request();
  last = now;
  const idle = !still.checked && !drag?.axis;
  if (idle) time += dt;
  if (turn) {
    turn.elapsed += dt;
    if (still.checked || turn.elapsed>=1.32) {
      if (study!==turn.to) describe(turn.to);
      positionMarker(study);
      turn = null;
      group.inert = questions.inert = false;
    }
  }
  draw(turn ? turn.elapsed/1.32 : 0,dt);
  if (turn || idle || (selected && !still.checked)) request();
}

function request() {
  if (frame == null) frame = requestAnimationFrame(tick);
}
function resize() {
  const rect = {width:canvas.clientWidth,height:canvas.clientHeight};
  const ratio = Math.min(devicePixelRatio,2);
  if (width===rect.width && height===rect.height && scale===ratio) return;
  width = rect.width;
  height = rect.height;
  scale = ratio;
  canvas.width = Math.round(width*scale);
  canvas.height = Math.round(height*scale);
  size = Math.min(width/2.68,height/2.7);
  layoutQuestion();
  request();
}

// A wheel burst, including its inertial tail, advances at most one study.
let wheelDistance = 0, wheelUsed = false, wheelAt = -Infinity;
window.addEventListener('wheel', e => {
  if (about.open || e.ctrlKey || Math.abs(e.deltaX)>Math.abs(e.deltaY)) return;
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

function localPoint(e) {
  const rect = canvas.getBoundingClientRect();
  return {x:(e.clientX-rect.left)*width/rect.width,y:(e.clientY-rect.top)*height/rect.height};
}
const main = $('main');
main.onpointerdown = e => {
  if (!e.isPrimary || e.button!==0 || turn) return;
  const control = e.target.closest('.deck button');
  if (control && e.pointerType!=='touch') return;
  if (e.pointerType==='touch') {
    pointer = localPoint(e);
    request();
  }
  const dismiss = !!selected;
  const background = e.target===canvas;
  const hit = background ? sparkAt(localPoint(e),e.pointerType==='touch' ? 44 : 40) : -1;
  if (hit!==-1) e.preventDefault();
  const button = e.target.closest('.spark');
  if (hit===-1 && !button && !control) closeQuestion();
  // Keep the intended target even if it drifts away before release.
  if (background || button) (button || canvas).setPointerCapture(e.pointerId);
  drag = {id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch,axis:null,dismiss,background,hit,control};
};
window.addEventListener('pointermove', e => {
  if (!e.isPrimary || about.open) return;
  if (e.pointerType!=='touch') {
    pointer = localPoint(e);
    highlight();
    if (still.checked) request();
  }
  if (!drag || drag.id!==e.pointerId || turn) return;
  const dx=e.clientX-drag.x, dy=e.clientY-drag.y;
  if (!drag.axis && Math.hypot(dx,dy)>8) {
    drag.axis = e.pointerType!=='mouse' && Math.abs(dy)>Math.abs(dx) ? 'swipe' : 'turn';
    closeQuestion();
    showStars(false);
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
  if (e.type==='pointerup' && !drag.axis) {
    if (drag.control) drag.control.click();
    else if (drag.hit!==-1) openQuestion(drag.hit);
    else if (!e.target.closest?.('.spark')) {
      showQuestions(false);
      if (drag.background && !drag.dismiss) showStars(false);
    }
  }
  if (e.type==='pointerup' && drag.axis==='swipe' && Math.abs(dy)>36) change(study+Math.sign(dy));
  if (e.pointerType==='touch') pointer=null;
  drag=null;
  request();
}
window.addEventListener('pointerup',release);
window.addEventListener('pointercancel',release);
document.documentElement.onpointerleave = () => { pointer=null; request(); };
window.addEventListener('blur',()=>{ pointer=null; drag=null; request(); });

document.addEventListener('keydown', e => {
  if (about.open || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
  if (e.key==='Escape') { showQuestions(false); showStars(false); return closeQuestion(); }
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
  const directions = {ArrowUp:-1,PageUp:-1,ArrowDown:1,PageDown:1};
  if (e.key===' ' && !e.target.closest('button')) directions[' ']=1;
  if (!Object.hasOwn(directions,e.key)) return;
  e.preventDefault();
  if (!e.repeat) change(study+directions[e.key]);
});
// A browser may suppress the first click after a swipe. Handle touch on
// pointer release and skip its synthetic click, leaving mouse and keys native.
$('.deck').addEventListener('touchend',e=>e.preventDefault(),{passive:false});
cycle.onclick = () => change(study+1);
brand.onclick = () => {
  if (turn) return;
  showQuestions(false);
  closeQuestion();
  showStars(!reveal);
};
questionToggles.forEach(toggle => {
  toggle.onclick = () => {
    if (turn) return;
    if (selected) return closeQuestion(()=>showQuestions(true));
    showQuestions(questions.hidden);
  };
});
document.fonts.ready.then(() => { layoutQuestion(); request(); });
$('#about').onclick = () => { showQuestions(false); showStars(false); closeQuestion(); about.showModal(); };
about.onclose = () => { last=0; resetGlints(); request(); };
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
// The stage may change size without a window resize, including on tab restore.
new ResizeObserver(resize).observe(canvas);
window.addEventListener('resize',resize);
$('#about').hidden = false;
describe(0);
resize();
