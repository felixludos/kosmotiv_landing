'use strict';

// The DOM supplies the line breaks, type and accessible question. Only the
// grains in transit are drawn on the second, transparent canvas.
function createLettering(text, canvas, accent, strandPoint) {
  const pen = canvas.getContext('2d');
  const smooth = t => t<=0 ? 0 : t>=1 ? 1 : t*t*(3-2*t);
  const gather = 1.95, read = 8, scatter = 1.8;
  let spark, center, origin, particles;
  let phase, held, dismissing;

  function clear() {
    text.replaceChildren();
    canvas.hidden = true;
    particles = spark = origin = null;
  }

  function start(question,selected) {
    spark = selected;
    phase = held = 0;
    dismissing = false;
    text.style.opacity = 0;
    for (const word of question.split(' ')) {
      if (text.childElementCount) text.append(' ');
      const span = document.createElement('span');
      // An empty inline block sits exactly on the word's baseline.
      span.append(word,document.createElement('i'));
      text.append(span);
    }
  }

  // Fix the words at the point of discovery. The strand keeps moving below.
  function layout(stage,size) {
    center = {x:stage.left+stage.width/2,y:stage.top+stage.height/2};
    const edge = Math.min(32,innerWidth*.05);
    const top = document.querySelector('header').getBoundingClientRect().bottom+10;
    // Measure the settled deck, even while the title slides back into place.
    const bottom = document.querySelector('.deck').getBoundingClientRect().top-12;
    const font = Math.max(26,Math.min(54,size*.165+5,(innerWidth-edge*2)/9.6));
    const w = Math.min(innerWidth-edge*2,font*9.6);
    text.style.width = w+'px';
    text.style.fontSize = font+'px';
    origin ??= {x:(spark.x-stage.width/2)/size,y:(spark.y-stage.height/2)/size};
    const x = center.x+origin.x*size, y = center.y+origin.y*size;
    text.style.left = Math.max(edge,Math.min(innerWidth-w-edge,x-w/2))+'px';
    text.style.top = Math.max(top,Math.min(bottom-text.offsetHeight,y-text.offsetHeight/2))+'px';
    const dpr = Math.min(2,devicePixelRatio);
    canvas.width = Math.round(innerWidth*dpr);
    canvas.height = Math.round(innerHeight*dpr);
    canvas.style.width = innerWidth+'px';
    canvas.style.height = innerHeight+'px';
    pen.setTransform(dpr,0,0,dpr,0,0);
    particles = null;
  }

  function sampleLetters() {
    const box = text.getBoundingClientRect();
    const style = getComputedStyle(text);
    const stencil = document.createElement('canvas');
    stencil.width = Math.ceil(box.width*2);
    stencil.height = Math.ceil(box.height*2);
    const brush = stencil.getContext('2d');
    brush.scale(2,2);
    brush.font = style.fontSize+' '+style.fontFamily;
    for (const word of text.children) {
      const left = word.getBoundingClientRect().left-box.left;
      const baseline = word.lastChild.getBoundingClientRect().top-box.top;
      brush.fillText(word.textContent,left,baseline);
    }
    const pixels = brush.getImageData(0,0,stencil.width,stencil.height).data;
    let seed = 41;
    const rand = () => (seed=seed*16807%2147483647)/2147483647;
    particles = [];
    const spacing = Math.max(2,parseFloat(style.fontSize)/17);
    for (let y=0;y<stencil.height;y+=spacing) {
      for (let x=0;x<stencil.width;x+=spacing) {
        const u=Math.floor(x+rand()*spacing), v=Math.floor(y+rand()*spacing);
        if (u>=stencil.width || v>=stencil.height || pixels[4*(v*stencil.width+u)+3]<90) continue;
        const lane = Math.round((rand()-.5)*6);
        const step = (rand()+rand()-1)*(52-4*Math.abs(lane));
        particles.push({lane,step,x:box.left+u/2,y:box.top+v/2,
          delay:.14*rand()+.17*Math.abs(step)/52, bend:rand()-.5, drift:rand()-.5,
          dot:1+rand()*1.05});
      }
    }
  }

  // Follow the same path in reverse even if interrupted during assembly.
  function dismiss() {
    dismissing = true;
  }

  function remaining() {
    return 1-smooth(phase/.62);
  }

  function draw(dt,still,size) {
    if (still) {
      if (dismissing) return true;
      phase = 1;
    } else if (dismissing || held>=read) {
      phase = Math.max(0,phase-dt/(dismissing ? .95 : scatter));
      if (!phase) return true;
    } else if (phase<1) {
      phase = Math.min(1,phase+dt/gather);
    } else {
      held += dt;
    }
    if (phase===1) {
      if (text.style.opacity!=='1') text.style.opacity = 1;
      if (!canvas.hidden) canvas.hidden = true;
      return false;
    }
    if (!particles) sampleLetters();
    canvas.hidden = false;
    pen.fillStyle = accent;
    pen.clearRect(0,0,innerWidth,innerHeight);
    const solid = smooth((phase-.81)/.19);
    text.style.opacity = solid;
    for (const p of particles) {
      const t = smooth((phase-p.delay)/.65);
      if (t===0) continue;
      const [x0,y0] = strandPoint(spark,p.lane,p.step);
      const sx = center.x+x0*size, sy = center.y+y0*size;
      const dx = p.x-sx, dy = p.y-sy;
      const arc = Math.sin(Math.PI*t);
      const bend = arc*(p.bend*.36-.12);
      const cloud = Math.min(110,size*.45)*arc;
      const x = sx+t*dx-dy*bend+cloud*p.drift;
      const y = sy+t*dy+dx*bend+cloud*p.bend;
      pen.globalAlpha = (1-solid)*smooth(t*7)*(.64+.36*t);
      pen.fillRect(x,y,p.dot,p.dot);
    }
    return false;
  }
  return {start,layout,draw,dismiss,clear,remaining};
}
