// The surface is parameterized in two angles. All three states share one
// topology, so it can deform without reallocating buffers or fetching models.
const Alloy = (() => {
  const vertex = `
    uniform float phase, shape, lift;
    uniform vec3 spin;
    varying vec3 vN, vP;
    varying vec2 st;
    varying float shadow;
    mat2 turn(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
    vec3 path(float t) {
      float f=sin(3.*t);
      vec3 a=vec3(sin(t)+2.*sin(2.*t),cos(t)-2.*cos(2.*t),1.07*f);
      vec3 b=vec3(2.76*cos(t),1.65*sin(2.*t),1.25*sin(t));
      float r=2.18+.21*cos(3.*t);
      vec3 c=vec3(r*cos(t),r*sin(t),.86*sin(3.*t));
      return mix(mix(a,b,min(shape,1.)),c,max(shape-1.,0.));
    }
    vec3 sweep(float t, float v) {
      vec3 p=path(t);
      vec3 T=normalize(path(t+.002)-path(t-.002));
      vec3 B=normalize(cross(T,vec3(0.,0.,1.)));
      vec3 N=cross(B,T);
      float twist=2.*t+.56*sin(t*3.+.3)+.18*sin(.51*phase);
      vec2 q=vec2(.94*cos(v),.475*sin(v));
      q*=1.+.085*sin(3.*v+2.*t+phase*.25)+.065*sin(t*5.+phase*.6)+.018*cos(v*6.+t*3.);
      q=turn(twist)*q;
      return p+(q.x*B+q.y*N)*(1.-.14*lift);
    }
    vec3 pose(vec3 p){
      p.xz=turn(-.10+spin.x)*p.xz;
      p.yz=turn(.12+spin.y)*p.yz;
      p.xy=turn(.4+spin.z-.18*shape)*p.xy;
      return p;
    }
    void main() {
      st=position.xy;
      float t=st.x,v=st.y;
      vec3 p=sweep(t,v);
      vec3 tangent=sweep(t+.003,v)-sweep(t-.003,v);
      vec3 side=sweep(t,v+.004)-sweep(t,v-.004);
      vec3 n=normalize(cross(tangent,side));
      vN=pose(n);
      vP=pose(p);
      shadow=1.;
      for(int i=0;i<18;i++){
        vec3 d=path(float(i)*.34906585)-p;
        float dist=max(.01,length(d));
        shadow-=1.0*max(0.,dot(d,n)/dist)/(.5+dist*dist*dist);
      }
      gl_Position=vec4((vP.xy+vec2(.12,.08))/4.23,-vP.z/6.,1.);
    }
  `;
  const fragment = `
    varying vec3 vN, vP;
    varying vec2 st;
    varying float shadow;
    uniform float phase, shape, lightMode;
    float band(float y,float c,float w) {
      float d=abs(y-c)/w;
      return 1./(1.+d*d*d*d);
    }
    void main(){
      vec3 n=normalize(vN);
      if(n.z<0.) n=-n;
      vec3 eye=normalize(vec3(-.045*vP.xy,1.));
      float fres=pow(1.-abs(dot(n,eye)),3.);
      vec3 r=reflect(-eye,n);
      float x=r.x,y=r.y,z=r.z;
      float u=st.x,v=st.y;
      float h=y+.24*sin(x*3.3+z*2.+.24*sin(phase*.29))+.07*vP.x;
      float soft=.22+.31*smoothstep(-.55,.72,y);
      float steel=soft*band(h,.57,.265)+.5*band(h,-.38,.093)+.62*band(h,.21,.035);
      steel+=.76*band(h,.78,.049)+.25*band(h,-.49,.014);
      steel+=.75*band(x+.3*z-.24*y,.73,.12)*smoothstep(-.1,.8,y);
      steel+=.52*band(x-.3*y,-.65,.045)*smoothstep(-.9,.1,z);
      vec3 col=vec3(.025,.024,.048)+steel*vec3(.95,.97,1.);
      float a=y-.28*x+.15*sin(z*5.+x*2.)+.14*vP.y;
      vec3 iris=vec3(.43,.23,.95);
      col+=iris*(.49*band(a,-.64,.17)+.72*band(a,.05,.065)*smoothstep(-.2,.8,x));
      col+=vec3(.42,.33,.9)*band(a,-.76,.06);
      col+=vec3(.62,.48,.84)*band(a,-.52,.016);
      col+=vec3(.12,.13,.45)*band(h,-.15,.09);
      col+=vec3(.33,.50,.65)*band(a,.92,.025);
      col+=.105*lightMode;
      float valley=0.87+0.13*sin(u*3.+.33);
      col*=clamp(shadow*valley,.095,1.);
      float slits=band(h,.272,.006)+band(a,-.29,.012)+band(h,.689,.011);
      col+=.19*band(h,.68,.18)*vec3(.90,.94,1.);
      col+=slits*(.75+.25*z)*vec3(.54,.55,.70)*shadow;
      float groove=cos(4.*v+.34*sin(3.*u)+.76);
      float pin=sin(117.*v+4.*sin(3.*u));
      float cut=smoothstep(.61,.96,groove);
      col=mix(col,.73*col+vec3(.08,.07,.17)+.16*pin,cut*.47);
      col+=band(groove,.74,.04)*vec3(.24,.24,.39);
      col+=band(groove,.64,.021)*vec3(.29,.29,.34);
      col*=1.-.085*pow(abs(sin(171.*v+3.*sin(3.*u))),3.);
      col+=fres*vec3(.34,.34,.46);
      gl_FragColor=vec4(col,1.);
    }
  `;
  return {vertex, fragment};
})();
