'use strict';

// The DOM supplies the line breaks, type and accessible question. Only the
// grains in transit are drawn on the second, transparent canvas.
function createLettering(text, canvas, deck, ink, accent) {
  const pen = canvas.getContext('2d');
  const smooth = t => t<=0 ? 0 : t>=1 ? 1 : t*t*(3-2*t);
  const gather = 1.95, read = 8, scatter = 1.8;
  let spark, center, particles, borrowed, right;

  function clear() {
    text.replaceChildren();
    deck.classList.remove('borrowed');
    deck.inert = false;
    canvas.hidden = true;
    particles = spark = null;
  }

  function start(question,selected) {
    spark = selected;
    right = spark.x>=innerWidth/2;
    text.style.opacity = 0;
    for (const word of question.split(' ')) {
      if (text.childElementCount) text.append(' ');
      const span = document.createElement('span');
      // An empty inline block sits exactly on the word's baseline.
      span.append(word,document.createElement('i'));
      text.append(span);
    }
  }

  function layout(stage,size) {
    center = {x:stage.left+stage.width/2,y:stage.top+stage.height/2,localX:stage.width/2,localY:stage.height/2};
    const edge = deck.getBoundingClientRect().left;
    const top = document.querySelector('header').getBoundingClientRect().bottom+12;
    const side = center.x-1.32*size-edge-16;
    const above = center.y-1.2*size-top;
    const caption = deck.querySelector('section').getBoundingClientRect();
    const beside = innerWidth-edge-caption.right-24;
    let w, x, y, font, align='left';
    borrowed = false;
    if (side>=174) {
      w = Math.min(365,side);
      font = Math.min(48,w/6);
      x = right ? innerWidth-edge-w : edge;
      y = center.y + (spark.y-stage.height/2)*.35;
    } else if (above>=58) {
      w = Math.min(510,innerWidth-edge*2);
      font = Math.min(42,w/10,above/2.35);
      x = (innerWidth-w)/2;
      y = top+above/2;
      align = 'center';
    } else {
      // On compact screens the empty margin may only fit below the surface.
      borrowed = beside<220;
      w = borrowed ? Math.min(420,innerWidth-edge*2) : Math.min(350,beside);
      font = Math.min(36,w/9.6,Math.max(23,(innerHeight-caption.top)/3.4));
      x = borrowed ? edge : innerWidth-edge-w;
      y = caption.top+caption.height/2;
    }
    text.style.width = w+'px';
    text.style.fontSize = font+'px';
    text.style.textAlign = align;
    text.style.left = x+'px';
    const bottom = side>=174 && !right ? caption.top-12 : innerHeight-12;
    text.style.top = Math.max(top,Math.min(bottom-text.offsetHeight,y-text.offsetHeight/2))+'px';
    deck.classList.toggle('borrowed',borrowed);
    deck.inert = borrowed;
    const dpr = Math.min(2,devicePixelRatio);
    canvas.width = Math.round(innerWidth*dpr);
    canvas.height = Math.round(innerHeight*dpr);
    canvas.style.width = innerWidth+'px';
    canvas.style.height = innerHeight+'px';
    pen.setTransform(dpr,0,0,dpr,0,0);
    particles = null;
  }

  function sampleLetters(mesh,wireCount,size) {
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
    const sources = [];
    // Keep indices, not snapshots, so every path ends on a moving grain.
    for (let k=wireCount*2;k<mesh.length;k+=2) {
      const dx = mesh[k]*size+center.localX-spark.x;
      const dy = mesh[k+1]*size+center.localY-spark.y;
      if (dx*dx+dy*dy < .14*size*size) sources.push(k);
    }
    let seed = 41;
    const rand = () => (seed=seed*16807%2147483647)/2147483647;
    particles = [];
    const step = Math.max(2,parseFloat(style.fontSize)/15);
    for (let y=0;y<stencil.height;y+=step) {
      for (let x=0;x<stencil.width;x+=step) {
        const u=Math.floor(x+rand()*step), v=Math.floor(y+rand()*step);
        if (u>=stencil.width || v>=stencil.height || pixels[4*(v*stencil.width+u)+3]<90) continue;
        const k = sources[Math.floor(rand()*sources.length)] ?? 2*wireCount;
        const t = u/stencil.width;
        particles.push({k,x:box.left+u/2,y:box.top+v/2,
          delay:.18*rand()+.17*t, bend:rand()-.5, drift:rand()-.5,
          dot:.85+rand()*.95, warm:rand()<.11});
      }
    }
  }

  function glow(age) {
    return 1-smooth((age-gather-read)/scatter);
  }

  function draw(age,still,mesh,wireCount,size) {
    const returning = age>=gather+read;
    const phase = returning ? (age-gather-read)/scatter : age/gather;
    if (!still && returning && phase>=1) return true;

    if (still || (!returning && phase>=1)) {
      if (borrowed) deck.classList.add('borrowed');
      if (text.style.opacity!=='1') text.style.opacity = 1;
      if (!canvas.hidden) canvas.hidden = true;
      return false;
    }
    if (borrowed) deck.classList.toggle('borrowed',!returning || phase<.75);
    if (!particles) sampleLetters(mesh,wireCount,size);
    canvas.hidden = false;
    pen.clearRect(0,0,innerWidth,innerHeight);
    const solid = returning ? 1-smooth(phase/.17) : smooth((phase-.81)/.19);
    text.style.opacity = solid;
    for (const p of particles) {
      const progress = smooth((phase-(returning ? .35-p.delay : p.delay))/.65);
      const t = returning ? 1-progress : progress;
      if (t===0) continue;
      const sx = center.x+mesh[p.k]*size, sy = center.y+mesh[p.k+1]*size;
      const dx = p.x-sx, dy = p.y-sy;
      const arc = Math.sin(Math.PI*t);
      const bend = arc*(p.bend*.36+(returning ? .12 : -.12));
      const cloud = Math.min(110,size*.45)*arc;
      const x = sx+t*dx-dy*bend+cloud*p.drift;
      const y = sy+t*dy+dx*bend+cloud*p.bend;
      pen.globalAlpha = (1-solid)*smooth(t*7)*(.64+.36*t);
      pen.fillStyle = p.warm && t<.96 ? accent : ink;
      pen.fillRect(x,y,p.dot,p.dot);
    }
    return false;
  }
  return {start,layout,draw,clear,glow};
}
