// One demand-driven render loop for the alloy sculpture and its particle field.
(() => {
  'use strict';
  const $ = selector=>document.querySelector(selector);
  const page=document.documentElement, hero=$('#home'), chrome=$('#chrome');
  const still=$('#still'), handle=$('.spin'), space=$('.space');
  const dust=$('#dust'), ctx=dust.getContext('2d');
  const compact=matchMedia('(max-width:760px), (pointer:coarse)');
  const names=['Liquid Knot','Infinity','Flux Ring'];
  const state={phase:0,shape:0,scroll:0,x:0,y:0,rx:0,ry:0};
  const goal={shape:0,x:0,y:0,rx:0,ry:0};
  const uniforms={phase:{value:0},shape:{value:0},lift:{value:0},lightMode:{value:0}};
  let renderer,scene,camera,geometry,material,lost=false,visible=false,disposed=false;
  let moving=null,dragged=false,paused=page.classList.contains('paused');
  let last=0,raf=0,dirty=true,w=0,h=0,frameRate=compact.matches?30:50,poorFrames=0;
  let scrollTarget=0;

  function invalidate(){
    if(!disposed && visible && !document.hidden && !raf)raf=requestAnimationFrame(render);
  }
  function setForm(index){
    goal.shape=(index+names.length)%names.length;
    $('#form-current').textContent=String(goal.shape+1).padStart(2,'0');
    $('#form-name').textContent=names[goal.shape];
    if(!renderer||lost)still.src='ui/form-'+goal.shape+'.webp';
    goal.rx=goal.ry=0;
    dirty=true;
    invalidate();
  }
  document.querySelectorAll('.form-step').forEach(b=>b.addEventListener('click',()=>setForm(goal.shape+Number(b.dataset.step))));
  hero.addEventListener('pointermove',e=>{
    if(paused||e.pointerType==='touch')return;
    goal.x=(e.clientX/innerWidth-.5)*2;
    goal.y=((e.clientY-hero.getBoundingClientRect().top)/h-.5)*2;
    invalidate();
  });
  hero.addEventListener('pointerleave',()=>{goal.x=goal.y=0;invalidate()});
  handle.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    dragged=false;
    moving={x:e.clientX,y:e.clientY,rx:goal.rx,ry:goal.ry};
    handle.setPointerCapture(e.pointerId);
  });
  handle.addEventListener('pointermove',e=>{
    if(!moving)return;
    const dx=e.clientX-moving.x,dy=e.clientY-moving.y;
    if(Math.hypot(dx,dy)<5&&!dragged)return;
    dragged=true;
    goal.rx=moving.rx-dx*.009;goal.ry=moving.ry-dy*.009;
    dirty=true;invalidate();
  });
  handle.addEventListener('lostpointercapture',()=>{moving=null});
  handle.addEventListener('click',e=>{if(!dragged||!e.detail)setForm(goal.shape+1)});
  handle.addEventListener('keydown',e=>{
    switch(e.key){
      case 'ArrowRight':goal.rx-=.32;break;
      case 'ArrowLeft':goal.rx+=.32;break;
      case 'ArrowUp':goal.ry+=.32;break;
      case 'ArrowDown':goal.ry-=.32;break;
      case 'Home':case 'Escape':goal.rx=goal.ry=0;break;
      default:return;
    }
    e.preventDefault(); dirty=true; invalidate();
  });
  function setup(){
    if(typeof THREE==='undefined'||typeof Alloy==='undefined')return;
    const settings={alpha:true,antialias:true,powerPreference:'low-power'};
    const gl=chrome.getContext('webgl2',settings);
    if(!gl){space.dataset.graphics='no-webgl2';return;}
    renderer=new THREE.WebGLRenderer({canvas:chrome,context:gl,...settings});
    renderer.debug.onShaderError=fallback;
    scene=new THREE.Scene();
    camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,30);
    camera.position.z=10;
    geometry=new THREE.BufferGeometry();
    // Parameter coordinates, evaluated on the GPU. The index shares vertices
    // across adjacent patches, with a smaller grid on narrow or touch devices.
    const rows=compact.matches?192:352,cols=compact.matches?64:96;
    const params=new Float32Array((rows+1)*(cols+1)*3);
    const indices=new Uint16Array(rows*cols*6);
    let k=0;
    for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
      const id=i*(cols+1)+j;
      params[3*id]=i/rows*Math.PI*2;
      params[3*id+1]=j/cols*Math.PI*2;
      if(i===rows||j===cols)continue;
      const next=id+cols+1;
      indices[k++]=id;indices[k++]=next;indices[k++]=id+1;
      indices[k++]=id+1;indices[k++]=next;indices[k++]=next+1;
    }
    geometry.setAttribute('position',new THREE.BufferAttribute(params,3));
    geometry.setIndex(new THREE.BufferAttribute(indices,1));
    uniforms.spin={value:new THREE.Vector3()};
    // The supplied subset of Three.js exposes the material compile hook.
    material=new THREE.MeshBasicMaterial({side:2});
    material.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,uniforms);
      shader.vertexShader=Alloy.vertex;
      shader.fragmentShader=Alloy.fragment;
    };
    const mesh=new THREE.Mesh(geometry,material);
    mesh.frustumCulled=false;
    scene.add(mesh);
  }
  function fallback(){
    space.dataset.graphics='render-fallback';
    lost=true;
    space.classList.remove('webgl');
    still.src='ui/form-'+goal.shape+'.webp';
  }
  chrome.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()});
  chrome.addEventListener('webglcontextrestored',()=>{lost=false;dirty=true;invalidate()});
  try{setup()}catch{fallback()}

  // A sparse dust field. Perspective changes with depth and pointer position.
  let seed=431;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const dots=Array.from({length:compact.matches?124:336},()=>[random(),random(),.3+random()*.7,random()*6.28]);
  function particles(){
    ctx.clearRect(0,0,w,h);
    const px=(state.x+1)*w/2,py=(state.y+1)*h/2;
    const light=page.dataset.theme==='light';
    ctx.fillStyle=light?'#5f3897':'#d6c6ff';
    const t=state.phase;
    for(const [u,v,z,seed] of dots){
      let x=u*w+Math.sin(t*.18+seed)*z*10-state.x*z*16;
      let y=v*h+Math.cos(t*.21+seed)*10*z-state.y*z*14+state.scroll*z*80;
      const dx=x-px,dy=y-py, pull=paused?0:Math.max(0,1-(dx*dx+dy*dy)/16500);
      x+=dx*pull*.34;y+=dy*pull*.34;
      const strength=(compact.matches?Math.max(.15,v):Math.max(.14,u))*(.55+.25*Math.sin(t*.7+seed));
      ctx.globalAlpha=strength*z*(light ? .56 : 1);
      const radius=(.28+Math.pow(z,5)*1.07+pull)*1.12;
      ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.fill();
    }
  }
  function size(){
    w=hero.clientWidth;h=hero.clientHeight;
    const dpr=Math.min(devicePixelRatio,compact.matches?1.25:1.4);
    dust.width=Math.round(w*dpr);dust.height=Math.round(h*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    if(renderer&&!lost){
      const pixels=Math.min(Math.round(space.clientWidth*Math.min(devicePixelRatio,1.65)),compact.matches?680:1190);
      renderer.setSize(pixels,pixels,false);
    }
    dirty=true;onScroll();invalidate();
  }
  function onScroll(){
    if(!visible||paused)return;
    scrollTarget=Math.min(1,Math.max(0,-hero.getBoundingClientRect().top/h));
    invalidate();
  }
  function render(now){
    raf=0;
    if(!visible||disposed||document.hidden)return;
    const elapsed=now-last;
    if(!dirty&&elapsed<1000/frameRate-1){invalidate();return}
    if(!paused&&last&&elapsed>58&&elapsed<250&&++poorFrames===14){
      frameRate=24;
      if(renderer&&!lost)renderer.setSize(512,512,false);
    }
    last=now;
    const dt=Math.min(.055,elapsed/1000);
    if(!paused)state.phase+=dt*.85;
    for(const key in goal){
      const gap=goal[key]-state[key];
      state[key]+=gap*(paused||Math.abs(gap)<.0005?1:1-Math.exp(-dt*(key==='shape'?6:moving?17:5.4)));
    }
    state.scroll+=(scrollTarget-state.scroll)*(paused?1:1-Math.exp(-dt*6));
    const {phase:t,x,y,rx,ry,scroll}=state;
    const swivel=Math.sin(t*.37)*.15;
    const tilt=Math.sin(t*.43)*.11;
    space.style.setProperty('--travel',(Math.sin(t*.81)*1.25+scroll*16)+'%');
    particles();
    if(renderer&&!lost){
      uniforms.phase.value=t;
      uniforms.lightMode.value=page.dataset.theme==='light'?1:0;
      uniforms.lift.value=scroll;
      // Shift toward the next silhouette as the hero leaves the viewport.
      const exit=Math.min(1, Math.max(0,(scroll-.18)*1.6));
      const bend=exit*exit*(3-2*exit);
      uniforms.shape.value=state.shape+(goal.shape===2?-1:1)*bend*.68;
      uniforms.shape.value=Math.max(0,Math.min(2,uniforms.shape.value));
      uniforms.spin.value.set(rx+swivel-x*.26+scroll*.68,ry+tilt+y*.22,Math.sin(.24*t)*.20-scroll*.88);
      try{
        renderer.render(scene,camera);
        if(!lost){space.dataset.graphics='webgl2';space.classList.add('webgl');}
      }catch{fallback()}
    }else{
      still.style.transform='perspective(950px) rotateY('+(Math.sin(rx+swivel-x*.2)*23)+'deg) rotateX('+(Math.sin(ry+tilt+y*.2)*23)+'deg) rotate('+(swivel*30-scroll*48-rx*34)+'deg)';
    }
    dirty=false;
    if(!paused)invalidate();
  }
  const sizing=new ResizeObserver(size);
  sizing.observe(hero);sizing.observe(space);
  const observer=new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    if(visible){last=0;dirty=true;onScroll();invalidate()}
  });
  observer.observe(hero);
  document.addEventListener('visibilitychange',invalidate);
  window.addEventListener('scroll',onScroll,{passive:true});
  window.addEventListener('portfolio:change',()=>{
    paused=page.classList.contains('paused');
    if(!paused)onScroll();
    dirty=true;invalidate();
  });
  window.addEventListener('pagehide',e=>{
    if(e.persisted)return;
    disposed=true;
    cancelAnimationFrame(raf);
    observer.disconnect();sizing.disconnect();
    scene?.clear();geometry?.dispose();material?.dispose();renderer?.dispose();
  });
  size();
})();
