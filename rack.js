// Three.js supplies the geometry, transforms and orthographic cameras. The small
// decorations share a Canvas2D projection pass so they also work without WebGL.
(() => {
  'use strict';
  if (typeof THREE === 'undefined') return;
  const {Scene, Mesh, MeshBasicMaterial, Matrix4, Vector3, MathUtils, BufferGeometry, BufferAttribute, OrthographicCamera} = THREE;
  const {sin,cos,PI} = Math;
  const {clamp,lerp} = MathUtils;
  const $ = sel => document.querySelector(sel);

  const rack = $('#rack');
  let paused = document.documentElement.classList.contains('paused');
  let visible = false, frameId = 0, last = 0, time = 0, yaw = 0, ry = 0, selected = 0;
  function request(){
    if (visible && !document.hidden && !frameId) frameId=requestAnimationFrame(draw);
  }
  function draw(now){
    frameId=0;
    if(!visible || document.hidden)return;
    const dt=Math.min(.06,(now-last)/1000);
    if(!paused && dt<.032){request();return}
    last=now;
    if(!paused) time+=dt;
    ry=lerp(ry,yaw,dt*6);
    machines.draw(time,dt);
    if(!paused)request();
  }
  document.addEventListener('visibilitychange',request);
  window.addEventListener('portfolio:server',e=>{selected=e.detail;request()});
  window.addEventListener('portfolio:change',()=>{
    paused=document.documentElement.classList.contains('paused');
    if(paused)ry=yaw=0;
    request();
  });
  rack.addEventListener('pointermove',e=>{
    if (paused) return;
    const b=rack.getBoundingClientRect();
    yaw=clamp((e.clientX-b.left)/b.width-.5,-.5,.5);
  });
  rack.addEventListener('pointerleave',()=>{yaw=0});

  // Rounded 3D caps and rack units. The original local Three.js build only
  // includes BufferGeometry, so we build the z-sections of each bevel here.
  function solid(w,h,depth,radius,bevel) {
    const sectionCount=Math.ceil(depth*(depth>60 ? .78 : 1.45)), data=[];
    for(let i=0;i<=sectionCount;i++){
      const z=depth*(i/sectionCount-.5);
      const edge=clamp((Math.abs(z)-depth*.5+bevel)/bevel,0,1);
      const inset=bevel*(1-Math.sqrt(1-edge*edge));
      data.push(-w/2+inset,-h/2+inset,z,w/2-inset,h/2-inset,z);
    }
    const geo=new BufferGeometry();
    geo.setAttribute('position',new BufferAttribute(new Float32Array(data),3));
    geo.userData={radius,depth,bevel,sectionCount};
    return geo;
  }
  function gradient(c,x1,y1,x2,y2,colors){
    const g=c.createLinearGradient(x1,y1,x2,y2);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  }
  function outline(c,x,y,w,h,r,fill,stroke,l=1){
    c.beginPath();c.roundRect(x,y,w,h,r);
    if(fill){ c.fillStyle=fill;c.fill() }
    if(stroke){ c.strokeStyle=stroke;c.lineWidth=l;c.stroke() }
  }
  function rackFace(c,i,active,t){
    outline(c,-69,-14,138,28,4,gradient(c,0,-14,0,14,active?['#5583ff','#2647cc']:['#475d9b','#1a2a55']),'#c8deffa6',.95);
    outline(c,-65,-10,130,20,3,gradient(c,-65,0,65,0,['#142853','#0b183b','#121f44']),'#081842');
    for(let k=0;k<12;k++) outline(c,-56+k*4,-5,1.9,10,.95,'#415884');
    outline(c,1,-3.5,26,7,1,'#030a20','#304578',.7);
    outline(c,3,-1.5,22,3,1,active?'#789dff':'#233356');
    for(let k=0;k<3;k++){
      const lit=active||sin(t*2.7+k+i*4)>.62;
      c.fillStyle=lit?['#64c5ff','#83f2ff','#45ebac'][k]:'#344263';
      c.shadowColor=c.fillStyle;c.shadowBlur=lit?8:0;
      c.beginPath();c.arc(38+k*9,0,2.2,0,PI*2);c.fill();
    }
    c.shadowBlur=0;
  }
  function model(canvas){

    const c=canvas.getContext('2d'), scene=new Scene();
    const cam=new OrthographicCamera(-1,1,1,-1,1,1000);
    cam.position.z=400;cam.updateMatrixWorld();
    const geometry=solid(148,38,87,9,5);
    const {sectionCount,radius}=geometry.userData;
    const vertices=geometry.attributes.position;
    const objects=Array.from({length:3},(_,i)=>{
      const obj=new Mesh(geometry,new MeshBasicMaterial());
      obj.position.y=(1-i)*46;scene.add(obj);
      return obj;
    });
    const m=new Matrix4(),vp=new Matrix4();
    let w,h;
    function resize(){
      const scale=Math.min(2.5,Math.max(devicePixelRatio,1.8));
      w=canvas.width=Math.round(canvas.clientWidth*scale);
      h=canvas.height=Math.round(canvas.clientHeight*scale);
      const s=Math.min(w/225,h/218);
      cam.left=-w*.5/s;cam.right=w*.5/s;cam.top=h*.5/s;cam.bottom=-h*.5/s;
      cam.updateProjectionMatrix();vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
    }
    function draw(t,dt){
      c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,h);

        scene.rotation.set(.39+sin(t*.78)*.045,-.51+sin(.65*t)*.14+ry*.8,0,'XYZ');
        scene.position.y=sin(t*1.5)*3;
        objects.forEach((obj,i)=>{
          const offset=i===selected?14:0;
          obj.position.z=lerp(obj.position.z,offset,paused?1:Math.min(1,dt*9));
        });
      scene.updateMatrixWorld(true);
      // Back to front in camera space. All sections share the same normal.
      for (let i=objects.length-1;i>=0;i--){
        m.multiplyMatrices(vp,objects[i].matrixWorld);
        const a=m.elements;
        const active=selected===i;
        const body=active?['#162789','#2c58eb','#739eff','#314de4','#122996']:['#111c3b','#263867','#6178ae','#324675','#14213f'];
        const applyZ=z=>c.setTransform(a[0]*w/2,-a[1]*h/2,-a[4]*w/2,a[5]*h/2,(1+a[12]+a[8]*z)*w/2,(1-a[13]-a[9]*z)*h/2);
        applyZ(0);
        const side=gradient(c,-74,0,74,0,body);
        for(let j=0;j<=sectionCount;j++){
          const z=vertices.getZ(2*j),x=vertices.getX(2*j),y=vertices.getY(2*j);
          const inset=y-vertices.getY(2*Math.floor(sectionCount/2));
          applyZ(z);
          const edge=j===1||j===sectionCount-2;
          outline(c,x,y,-2*x,-2*y,radius-inset,side,edge?'#b8ddffaf':null,.85);
        }
        rackFace(c,i,active,t);
      }
      canvas.classList.add('ready');
    }
    return {resize,draw, dispose(){geometry.dispose(); objects.forEach(obj=>obj.material.dispose());}};
  }

  const machines=model(rack);
  const sizing=new ResizeObserver(()=>{machines.resize();request()});
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;request()});
  sizing.observe(rack);
  observer.observe(rack);
  window.addEventListener('pagehide',e=>{
    if(e.persisted)return;
    visible=false;
    sizing.disconnect();observer.disconnect();
    cancelAnimationFrame(frameId);
    machines.dispose();
  });
})();
