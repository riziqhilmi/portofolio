// Gunakan bersama ui/three.min.js dan ui/model.js. Tidak memerlukan server.
(() => {
'use strict';
const { OrthographicCamera, BufferGeometry, BufferAttribute, Vector3, Matrix4 } = THREE;

const home = {azimuth: .515, elevation: .366};
const aspect = 1.1;
const width = 7.04, height = width/aspect;
function camera(){
    return new OrthographicCamera(-width/2, width/2, height/2, -height/2, 1, 35);
}
function pose(cam, {azimuth: a, elevation: e}){
    const center = new Vector3(.08, 1.78, .59);
    cam.position.set(Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e)).multiplyScalar(15).add(center);
    cam.lookAt(center);
    cam.updateMatrixWorld();
    return new Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
}
function unpack(buffer) {
    const counts = new Uint32Array(buffer,0,4);
    let start=16;
    return [0,2].map(id=>{
        const n = counts[id], count = counts[id+1];
        const p = new Float32Array(n*3), uv = new Float32Array(n*2);
        const verts = new Int16Array(buffer,start,n*5);
        for(let i=0;i<n;i++){
            p[3*i]=verts[i*5]/8000;
            p[3*i+1]=verts[i*5+1]/8000;
            p[3*i+2]=verts[i*5+2]/8000;
            uv[2*i]=(verts[i*5+3]&65535)/65535;
            uv[2*i+1]=(verts[i*5+4]&65535)/65535;
        }
        start+=10*n;
        const mesh=new BufferGeometry();
        mesh.setAttribute('position',new BufferAttribute(p,3));
        mesh.setAttribute('uv',new BufferAttribute(uv,2));
        mesh.setIndex(new BufferAttribute(new Uint16Array(buffer,start,count),1));
        start+=count*2;
        return mesh;
    });
}

// Pixel graphics drawn directly onto the rounded CRT in the scene.
function face(canvas, expression=0, blink=false, dx=0, dy=0) {
    const ctx=canvas.getContext('2d');
    const w=canvas.width,h=canvas.height;
    ctx.save();
    ctx.scale(w/600,h/480);
    const gradient=ctx.createRadialGradient(310,220,5,310,220,385);
    gradient.addColorStop(0,'#232d4c');
    gradient.addColorStop(.75,'#141827');
    gradient.addColorStop(1,'#080c16');
    ctx.fillStyle=gradient;
    ctx.fillRect(0,0,600,480);
    const reflection=ctx.createLinearGradient(150,15,252,270);
    reflection.addColorStop(0,'#cbdbff25');
    reflection.addColorStop(.4,'#c9dcff08');
    reflection.addColorStop(.41,'#c9dcff00');
    ctx.fillStyle=reflection;
    ctx.fillRect(0,0,600,480);
    ctx.save();
    ctx.translate(300+dx*22,229+dy*18);
    ctx.shadowBlur=22;
    ctx.shadowColor='#5284ff';
    ctx.fillStyle='#85b3ff';
    const pixel=(x,y,w=1,h=1)=>ctx.fillRect(x*16,y*16,w*16,h*16);
    const glyph=(s,x,y)=>s.forEach((row,iy)=>[...row].forEach((v,ix)=>{if(v==='1')pixel(x+ix,y+iy)}));
    const love=['0110110','1111111','1111111','0111110','0011100','0001000'];
    for (let sign of [-1,1]) {
        const x=sign*6;
        if (blink || (expression===1 && sign===1)) pixel(x-1.5,-2,3,1.25);
        else if(expression===2) {
            ctx.fillStyle='#ff86b0';ctx.shadowColor='#fa427e';glyph(love,x-3.5,-6);
        } else if(expression===3) glyph(['00100','01110','11011','10001'],x-2.5,-5);
        else pixel(x-1,-5,2,4.25);
    }
    ctx.fillStyle='#85b3ff';ctx.shadowColor='#5284ff';
    pixel(-5,2,1.5,1.65);pixel(3.5,2,1.5,1.65);
    pixel(-3.5,3.65,1.5,1.35);pixel(2,3.65,1.5,1.35);
    pixel(-2,5,4,1.4);
    ctx.restore();
    ctx.fillStyle='rgba(10,18,36,.175)';
    for(let y=0;y<480;y+=5)ctx.fillRect(0,y,600,1.3);
    ctx.restore();
}

// Draw only the contact shadows on the ground, using the camera's actual projection.
function ground(canvas, matrix) {
    const c=canvas.getContext('2d'),size=canvas.width;
    c.clearRect(0,0,size,canvas.height);
    c.save();
    const m=matrix.elements;
    const scale=size/2;
    c.setTransform(m[0]*scale,-m[1]*canvas.height/2,m[8]*scale,-m[9]*canvas.height/2,(1+m[12])*scale,(1-m[13])*canvas.height/2);
    function shadow(x,z,w,d,angle,blur,alpha){
        c.save();
        c.filter='blur('+Math.round(blur*size)+'px)';
        c.fillStyle='rgba(26,31,55,'+alpha+')';
        c.translate(x,z);c.rotate(angle);
        c.beginPath();c.roundRect(-w/2,-d/2,w,d,Math.min(.25,w/2,d/2));c.fill();
        c.restore();
    }
    shadow(.19,.49,4.75,3.65,0,.055,.18);
    shadow(.11,-.34,3.45,2.6,0,.025,.24);
    shadow(0,-.35,2.97,2.32,0,.009,.43);
    shadow(-.06,2.22,3.8,1.43,.045,.023,.3);
    shadow(-.16,2.25,3.54,1.3,.045,.007,.36);
    shadow(2.33,1.75,.83,1.12,-.21,.016,.36);
    shadow(2.27,1.75,.65,.93,-.21,.006,.37);
    c.lineWidth=.067;
    c.strokeStyle='rgba(44,45,60,.35)';
    c.filter='blur('+Math.round(.005*size)+'px)';
    c.beginPath();c.moveTo(1.36,-1.27);
    c.bezierCurveTo(2.42,-2.17,3.34,-.55,2.58,.18);
    c.bezierCurveTo(2.27,.5,2.13,.5,2.18,1.26);c.stroke();
    c.restore();
}

// Orthographic texture rasterizer for devices without WebGL2 and the initial poster.
// Projects the same Three.js geometry, including its live screen and depth.
function software(target, meshes, images) {
    const ctx=target.getContext('2d');
    const textures=images.map(image=>{
        let c;
        if(image.getContext)c=image;
        else{
            c=document.createElement('canvas');c.width=image.width;c.height=image.height;
            c.getContext('2d').drawImage(image,0,0);
        }
        return c;
    });
    const pixels=c=>new Uint32Array(c.getContext('2d').getImageData(0,0,c.width,c.height).data.buffer);
    const body=pixels(textures[0]);
    const projected=meshes.map(m=>new Float32Array(m.attributes.position.array.length));
    let output,depth,data;
    return (matrix)=>{
        const w=target.width,h=target.height;
        if(!output || output.width!==w || output.height!==h){
            output=ctx.createImageData(w,h);
            data=new Uint32Array(output.data.buffer);
            depth=new Float32Array(w*h);
        }
        data.fill(0);depth.fill(Infinity);
        const m=matrix.elements;
        for(let i=0;i<meshes.length;i++){
            const geo=meshes[i],xyz=geo.attributes.position.array,uv=geo.attributes.uv.array,ids=geo.index.array;
            const img=textures[i],map=i?pixels(img):body,tw=img.width-1,th=img.height-1;
            const v=projected[i];
            for(let j=0;j<xyz.length;j+=3){
                const x=xyz[j],y=xyz[j+1],z=xyz[j+2];
                v[j]=(1+x*m[0]+y*m[4]+z*m[8]+m[12])*w/2;
                v[j+1]=(1-x*m[1]-y*m[5]-z*m[9]-m[13])*h/2;
                v[j+2]=x*m[2]+y*m[6]+z*m[10]+m[14];
            }
            for(let j=0;j<ids.length;j+=3){
                const a=ids[j]*3,b=ids[j+1]*3,c=ids[j+2]*3;
                const ax=v[a],ay=v[a+1],bx=v[b],by=v[b+1],cx=v[c],cy=v[c+1];
                const det=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);
                if(det>=-.000001)continue;
                let x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx))), x1=Math.min(w-1,Math.max(ax,bx,cx));
                let y0=Math.max(0,Math.ceil(Math.min(ay,by,cy))), y1=Math.min(h-1,Math.max(ay,by,cy));
                const A=ids[j]*2,B=ids[j+1]*2,C=ids[j+2]*2;
                for(let y=y0;y<=y1;y++){
                    for(let x=x0;x<=x1;x++){
                        const p=((by-cy)*(x-cx)+(cx-bx)*(y-cy))/det;
                        if(p<-.00001)continue;
                        const q=((cy-ay)*(x-cx)+(ax-cx)*(y-cy))/det;
                        const r=1-p-q;
                        if(q<-.00001||r<-.00001)continue;
                        const id=y*w+x,z=p*v[a+2]+q*v[b+2]+r*v[c+2];
                        if(z>=depth[id])continue;
                        depth[id]=z;
                        const u=p*uv[A]+q*uv[B]+r*uv[C],t=p*uv[A+1]+q*uv[B+1]+r*uv[C+1];
                        data[id]=map[Math.round(tw*u)+Math.round(th*(1-t))*(tw+1)];
                    }
                }
            }
        }
        ctx.putImageData(output,0,0);
    };
}


const stage=document.querySelector('.stage');
const surface=stage.querySelector('.object');
const shade=stage.querySelector('.shade');
const reset=document.querySelector('.reset');
const canvas=document.createElement('canvas');
const motion=matchMedia('(prefers-reduced-motion: reduce)');

async function init(){
    const image=new Image();
    image.src=workstation.surface;
    const buffer=Uint8Array.from(atob(workstation.geometry),ch=>ch.charCodeAt(0)).buffer;
    await image.decode();
    const geo=unpack(buffer);
    const screen=document.createElement('canvas');screen.width=600;screen.height=480;
    const cam=camera(),scene=new THREE.Scene();
    const textures=[new THREE.Texture(image), new THREE.CanvasTexture(screen)];
    for (const [i,map] of textures.entries()){
        map.colorSpace=THREE.SRGBColorSpace;
        map.needsUpdate=true;
        map.minFilter=THREE.LinearFilter;
        map.generateMipmaps=false;
        scene.add(new THREE.Mesh(geo[i],new THREE.MeshBasicMaterial({map})));
    }
    const attributes={alpha:true,antialias:true,powerPreference:'low-power'};
    const context=canvas.getContext('webgl2',attributes);
    const renderer=context?new THREE.WebGLRenderer({canvas,context,...attributes}):null;
    const draw2D=renderer?null:software(canvas,geo,[image,screen]);
    surface.appendChild(canvas);
    canvas.setAttribute('aria-hidden','true');
    let visible=false,request=0,blink=false,expression=0,drag=null,dragged=false;
    let dirty=true,redrawFloor=true;
    const current={...home,x:0,y:0},target={...current};
    function invalidate(){
        if(!request && visible && !document.hidden) request=requestAnimationFrame(paint);
    }
    function paint(){
        request=0;
        let moving=false;
        for(const key in current){
            const gap=target[key]-current[key];
            if(gap===0)continue;
            if(Math.abs(gap)<.002 || (motion.matches || document.documentElement.classList.contains("paused")))current[key]=target[key];
            else{current[key]+=gap*(drag ? .45 : .25);moving=true}
            if(key==='x'||key==='y')dirty=true;
            else redrawFloor=true;
        }
        if(dirty){
            face(screen,expression,blink,current.x,current.y);
            textures[1].needsUpdate=true;
            dirty=false;
        }
        const matrix=pose(cam,current);
        if(redrawFloor){
            ground(shade,matrix);
            redrawFloor=false;
        }
        if(renderer)renderer.render(scene,cam);
        else draw2D(matrix);
        stage.classList.add('ready');
        if(moving)invalidate();
    }
    const resize=()=>{
        const width=Math.round(Math.min(surface.clientWidth*Math.max(1.75,Math.min(devicePixelRatio,2)),renderer?1550:1160));
        if(!width)return;
        const height=Math.round(width/aspect);
        if(renderer)renderer.setSize(width,height,false);
        else {canvas.width=width;canvas.height=height}
        shade.width=Math.min(680,width); shade.height=Math.round(shade.width/aspect);
        redrawFloor=true;invalidate();
    }
    const rotate=(a,e)=>{
        target.azimuth=a;
        target.elevation=THREE.MathUtils.clamp(e,.15,.585);
        stage.classList.add('rotated');
        invalidate();
    }
    function restore(){
        current.azimuth-=Math.round((current.azimuth-home.azimuth)/(2*Math.PI))*2*Math.PI;
        Object.assign(target,home,{x:0,y:0});
        expression=0;dirty=true;
        stage.classList.remove('rotated');
        invalidate();
    }
    function react(){expression=(expression+1)%4;dirty=true;invalidate()}
    surface.addEventListener('pointerdown',e=>{
        if(!e.isPrimary||e.button!==0)return;
        dragged=false;
        drag={id:e.pointerId,x:e.clientX,y:e.clientY,...home,azimuth:target.azimuth,elevation:target.elevation};
        surface.setPointerCapture(e.pointerId);
    });
    surface.addEventListener('pointermove',e=>{
        if(!e.isPrimary)return;
        const rect=surface.getBoundingClientRect();
        if(drag&&e.pointerId===drag.id){
            const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
            if(!dragged&&Math.hypot(dx,dy)<5)return;
            dragged=true;
            rotate(drag.azimuth-dx/rect.width*5.25,drag.elevation+dy/rect.height*1.1);
        }else if(!(motion.matches || document.documentElement.classList.contains("paused")) && e.pointerType==='mouse'){
            target.x=(e.clientX-rect.left)/rect.width*2-1;
            target.y=(e.clientY-rect.top)/rect.height*2-1;
            invalidate();
        }
    });
    surface.addEventListener('pointerleave',()=>{
        target.x=0;target.y=0;
        invalidate();
    });
    surface.addEventListener('lostpointercapture',()=>{drag=null});
    surface.addEventListener('click',event=>{if(!dragged || event.detail===0)react()});
    surface.addEventListener('keydown',event=>{
        switch(event.key){
          case 'ArrowLeft': rotate(target.azimuth+.26,target.elevation); break;
          case 'ArrowRight': rotate(target.azimuth-.26,target.elevation); break;
          case 'ArrowUp': rotate(target.azimuth,target.elevation+.08); break;
          case 'ArrowDown': rotate(target.azimuth,target.elevation-.08); break;
          case 'Home':case 'Escape':restore();break;
          default:return;
        }
        event.preventDefault();
    });
    reset.addEventListener('click',()=>{restore();surface.focus({preventScroll:true})});
    const observerSize=new ResizeObserver(resize); observerSize.observe(surface);
    const observerStage=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)invalidate()}); observerStage.observe(stage);
    document.addEventListener('visibilitychange',invalidate);
    canvas.addEventListener('webglcontextlost',()=>stage.classList.remove('ready'));
    canvas.addEventListener('webglcontextrestored',()=>{dirty=true;invalidate()});
    let blinkTimer;
    const interval=setInterval(()=>{
        if(!visible||document.hidden||(motion.matches || document.documentElement.classList.contains("paused"))||drag||expression>0)return;
        blink=true;dirty=true;invalidate();
        blinkTimer=setTimeout(()=>{blink=false;dirty=true;invalidate()},155);
    },5360);
    resize();
    surface.disabled=false;
    window.addEventListener("pagehide",event=>{
        if(event.persisted)return;
        visible=false;cancelAnimationFrame(request);clearInterval(interval); clearTimeout(blinkTimer);
        observerSize.disconnect(); observerStage.disconnect();
        scene.children.forEach(child=>child.material.dispose());
        textures.forEach(tex=>tex.dispose());geo.forEach(g=>g.dispose());
        renderer?.dispose();
    });
}
init().catch(()=>{
    stage.classList.add('static');
    surface.disabled=true;
});

})();
