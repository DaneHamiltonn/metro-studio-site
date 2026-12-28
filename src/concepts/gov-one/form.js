// One piece of porcelain that becomes whatever you need.
// Eighteen forms, modelled as distance fields and rendered in one fragment
// shader. Moving between any two passes through the first: a plain dot.

// Each form's best side: turn, tilt.
const POSE = { teacup: [0.45, 0], plane: [-0.95, 0.42], equals: [-0.55, 0.04], badge: [-0.4, 0], coin: [-0.38, 0], passport: [-0.42, 0], scales: [-0.35, 0], umbrella: [-0.3, -0.08], mortarboard: [-0.35, 0.05], duck: [-0.5, 0], car: [0.62, 0.02], rings: [-0.25, 0] };

export const FORMS = ['dot', 'umbrella', 'rings', 'briefcase', 'duck', 'teacup', 'scales', 'equals', 'car', 'mortarboard', 'people', 'tree', 'house', 'coin', 'plane', 'passport', 'hardhat', 'badge'];

const FRAG = `
precision highp float;
uniform vec2 R, POS, TURN;
uniform float T, SC, M, NIGHT, FLAT;
uniform int A, B;
uniform vec3 BG, OB;

mat2 rot(float a){ float c=cos(a), s=sin(a); return mat2(c,-s,s,c); }
float smin(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
float smax(float a,float b,float k){ return -smin(-a,-b,k); }
float box(vec3 p,vec3 b,float r){ vec3 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
float cyl(vec3 p,float h,float r,float e){ vec2 d=vec2(length(p.xz)-r+e,abs(p.y)-h+e); return min(max(d.x,d.y),0.)+length(max(d,0.))-e; }
float cap(vec3 p,vec3 a,vec3 b,float r){ vec3 pa=p-a, ba=b-a; float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); return length(pa-ba*h)-r; }
float torus(vec3 p,float r,float t){ return length(vec2(length(p.xy)-r,p.z))-t; }
float ell(vec3 p,vec3 r){ float k0=length(p/r), k1=length(p/(r*r)); return k0*(k0-1.)/k1; }
float cone(vec3 p,float r1,float r2,float h){ // round cone, standing on y
  vec2 q=vec2(length(p.xz),p.y); float b=(r1-r2)/h, a=sqrt(1.-b*b), k=dot(q,vec2(-b,a));
  if(k<0.) return length(q)-r1; if(k>a*h) return length(q-vec2(0.,h))-r2; return dot(q,vec2(a,b))-r1; }
float seg(vec2 p,vec2 a,vec2 b){ vec2 pa=p-a, ba=b-a; return length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.)); }

float umbrella(vec3 p){
  p.xy=rot(.38)*p.xy; p.y-=.05;
  float a=atan(p.z,p.x), l=length(p.xz);
  float rib=cos(a*8.);
  vec3 q=p-vec3(0.,-.22,0.); q.y*=1.12;
  float c=abs(length(q)-1.02-.022*rib*smoothstep(0.,.8,l))-.018;
  c=smax(c,-(p.y-.10+.075*rib*smoothstep(.5,1.,l)),.03);
  float h=cap(p,vec3(0,.78,0),vec3(0,-.78,0),.032);
  h=min(h,cap(p,vec3(0,.74,0),vec3(0,.86,0),.045));
  vec3 k=p-vec3(.15,-.78,0.); float hook=max(torus(k,.15,.045),k.y);
  hook=min(hook,length(k-vec3(.15,0.,0.))-.045);
  return min(c,min(h,hook))*.8;
}
float rings(vec3 p){
  vec3 a=p+vec3(.36,-.04,0.); a.xz=rot(.5)*a.xz;
  vec3 b=p-vec3(.36,-.04,0.); b.yz=rot(.62)*b.yz; b.xz=rot(-.75)*b.xz;
  vec2 u=vec2(length(a.xy)-.58,a.z), v=vec2(length(b.xy)-.58,b.z);
  vec2 s=vec2(.045,.105);
  float da=length(max(abs(u)-s+.04,0.))-.04, db=length(max(abs(v)-s+.04,0.))-.04;
  return min(da,db);
}
float briefcase(vec3 p){
  p.y+=.14;
  float d=box(p,vec3(.98,.64,.25),.12);
  d=smax(d,-box(p-vec3(0.,.16,0.),vec3(2.,.012,2.),.004),.02);
  vec3 h=p-vec3(0.,.70,0.); vec2 q=abs(h.xy)-vec2(.27,.17)+.09;
  float f=abs(length(max(q,0.))+min(max(q.x,q.y),0.)-.09);
  d=smin(d,length(vec2(f,h.z))-.05,.03);
  vec3 c=p; c.x=abs(c.x)-.55; d=min(d,box(c-vec3(0.,.15,.25),vec3(.075,.10,.03),.02));
  return d;
}
float duck(vec3 p){
  p.y+=.10;
  float d=ell(p-vec3(-.08,-.30,0.),vec3(.80,.50,.58));
  d=smin(d,cap(p,vec3(-.62,-.22,0.),vec3(-.94,.12,0.),.085),.42);
  d=smin(d,length(p-vec3(.38,.42,0.))-.43,.20);
  vec3 w=vec3(p.x,p.y,abs(p.z)); w-=vec3(-.16,-.22,.52); w.xy=rot(-.28)*w.xy;
  d=smin(d,ell(w,vec3(.44,.26,.10)),.05);
  vec3 b=p-vec3(.80,.36,0.);
  float bk=min(ell(b-vec3(0.,.035,0.),vec3(.24,.058,.20)),ell(b+vec3(.02,.045,0.),vec3(.19,.046,.16)));
  d=smin(d,bk,.045);
  d=min(d,length(vec3(p.x,p.y,abs(p.z))-vec3(.63,.56,.29))-.052);
  return d*.9;
}
float teacup(vec3 p){
  p.y+=.02; float l=length(p.xz);
  vec2 q=vec2(l,p.y);
  float o=smax(length(vec2(l,(p.y-.42)*.86))-.74,p.y-.44,.03);
  o=smax(o,-(p.y+.40),.06);
  float i=length(vec2(l,(p.y-.46)*.90))-.67;
  float d=smax(o,-i,.03);
  d=min(d,max(i,p.y-.22));
  d=smin(d,cyl(p+vec3(0.,.42,0.),.06,.30,.03),.06);
  vec3 h=p-vec3(.80,.10,0.); h.xy=rot(.35)*h.xy; h.y*=.82;
  d=smin(d,torus(h,.21,.05),.06);
  float s=abs(p.y+.60-.16*smoothstep(.38,1.12,l))-.026;
  s=smax(s,l-1.10,.04); 
  return min(d,s)*.8;
}
float scales(vec3 p){
  p.y+=.02;
  float d=cone(p-vec3(0.,-.86,0.),.055,.035,1.6);
  d=smin(d,cyl(p+vec3(0.,.94,0.),.05,.44,.04),.16);
  d=min(d,length(p-vec3(0.,.84,0.))-.10);
  p.xy=rot(.10*step(0.,0.))*p.xy;
  vec3 q=vec3(abs(p.x),p.y,p.z);
  d=smin(d,cap(q,vec3(0.,.66,0.),vec3(.86,.60,0.),.034),.05);
  q-=vec3(.86,-.10,0.);
  float r=length(q);
  float pan=smax(abs(length(q*vec3(1.,1.35,1.)-vec3(0.,.16,0.))-.42)-.016,q.y+.02,.02);
  d=min(d,pan*.75);
  vec3 e=vec3(abs(q.x),q.y,q.z);
  d=min(d,cap(e,vec3(0.,.70,0.),vec3(.37,-.02,0.),.012));
  d=min(d,cap(vec3(q.x,q.y,abs(q.z)),vec3(0.,.70,0.),vec3(0.,-.02,.37),.012));
  return d*.9;
}
float equals(vec3 p){
  p.y=abs(p.y)-.36; // crisp slabs: rounded bars look like tablets
  return box(p,vec3(.84,.21,.27),.035);
}
float badge(vec3 p){ // the International Symbol of Access
  p.xy=rot(.07)*p.xy;
  float d=box(p,vec3(.86,.86,.085),.07);
  vec2 q=(p.xy-vec2(-.05,-.02))/.98;
  float g=length(q-vec2(-.09,.55))-.115;
  g=min(g,seg(q,vec2(-.08,.33),vec2(-.03,-.05))-.062);
  g=min(g,seg(q,vec2(-.06,.17),vec2(.20,.17))-.045);
  g=min(g,seg(q,vec2(-.03,-.05),vec2(.26,-.05))-.055);
  g=min(g,seg(q,vec2(.26,-.05),vec2(.40,-.42))-.055);
  g=min(g,seg(q,vec2(.40,-.42),vec2(.53,-.37))-.050);
  vec2 c=q-vec2(-.03,-.23); float w=abs(length(c)-.34)-.045;
  w=smax(w,dot(c,normalize(vec2(.75,1.)))-.17,.02);
  g=min(g,w);
  vec2 u=vec2(g,abs(p.z-.085)-.030); d=smin(d,length(max(u,0.))+min(max(u.x,u.y),0.)-.008,.012);
  return d*.95;
}
float car(vec3 p){
  p.y+=.12;
  float d=box(p-vec3(0.,-.18,0.),vec3(1.03,.27,.50),.18);
  vec3 c=p-vec3(-.10,.22,0.); float k=1.-.20*clamp(c.y+.2,0.,.6); 
  float cab=box(vec3(c.x/k,c.y,c.z/k),vec3(.66,.33,.455),.15)*.85;
  vec3 sw=vec3(abs(c.x-.0)-.30,c.y-.045,abs(c.z)-.44);
  cab=smax(cab,-box(sw,vec3(.225,.135,.045),.05),.02);
  vec3 fw=vec3(abs(c.x)-.655,c.y-.045,c.z);
  cab=smax(cab,-box(fw,vec3(.06,.135,.31),.05),.02);
  d=smin(d,cab,.07);
  vec3 w=vec3(abs(p.x)-.60,p.y+.42,abs(p.z)-.42);
  d=smax(d,-(max(length(w.xy)-.275,abs(w.z)-.20)),.03);
  float wh=max(length(w.xy)-.225,abs(w.z)-.085)-.02; wh=smax(wh,-(max(length(w.xy)-.12,.055-w.z)),.02);
  d=min(d,wh);
  vec3 l=vec3(p.x-.985,p.y+.10,abs(p.z)-.33); d=smin(d,ell(l,vec3(.06,.10,.10)),.02);
  d=min(d,box(vec3(abs(p.x)-1.02,p.y+.36,p.z),vec3(.045,.035,.44),.03));
  return d*.88;
}
float mortarboard(vec3 p){
  p.xz=rot(.785)*p.xz; p.y+=.05;
  float d=box(p-vec3(0.,.30,0.),vec3(.88,.035,.88),.025);
  float c=smax(cyl(p-vec3(0.,-.04,0.),.32,.56,.05),-cyl(p-vec3(0.,-.22,0.),.30,.50,.03),.02);
  d=smin(d,c,.05);
  d=min(d,cyl(p-vec3(0.,.35,0.),.03,.07,.02));
  vec3 a=vec3(.0,.36,.0), b=vec3(.80,.352,.80);
  d=min(d,cap(p,a,b,.017)); d=min(d,cap(p,b,vec3(.90,.0,.90),.017));
  d=min(d,cone(p-vec3(.90,-.36,.90),.075,.03,.34));
  return d*.95;
}
float pawn(vec3 p){
  float d=cone(p-vec3(0.,-.62,0.),.33,.13,.82);
  d=smax(d,-p.y-.80,.05);
  return min(d,length(p-vec3(0.,.54,0.))-.27);
}
float people(vec3 p){
  float d=pawn(p-vec3(.42,.02,-.10));
  vec3 q=(p-vec3(-.44,-.16,.20))/.80;
  d=min(d,pawn(q)*.80);
  return d;
}
float tree(vec3 p){
  float d=cone(p-vec3(0.,-.95,0.),.12,.07,.9);
  d=smin(d,cap(p,vec3(0.,-.32,0.),vec3(.26,.10,.06),.05),.08);
  float c=length(p-vec3(-.02,.52,0.))-.46;
  c=smin(c,length(p-vec3(-.42,.20,.12))-.36,.14);
  c=smin(c,length(p-vec3(.42,.24,.04))-.38,.14);
  c=smin(c,length(p-vec3(.05,.16,.34))-.34,.14);
  c=smin(c,length(p-vec3(.0,.18,-.32))-.34,.14);
  return smin(d,c,.05);
}
float house(vec3 p){
  p.y+=.08;
  float d=box(p-vec3(0.,-.36,0.),vec3(.70,.46,.52),.03);
  vec2 q=vec2(abs(p.z),p.y-.80); vec2 n=normalize(vec2(.80,.66));
  float slab=abs(dot(q,n)+.0)-.045; 
  float roof=smax(smax(slab,abs(p.x)-.80,.02),-(p.y+.02),.02);
  float gable=smax(dot(q,n),abs(p.x)-.69,.01); gable=max(gable,-(p.y-.05));
  d=min(d,min(roof,gable));
  d=min(d,box(p-vec3(-.42,.72,-.18),vec3(.10,.30,.10),.02));
  d=min(d,cyl(p-vec3(-.42,1.05,-.18),.06,.055,.015));
  vec3 f=p-vec3(.0,0.,.52);
  d=smax(d,-box(f-vec3(.0,-.54,0.),vec3(.125,.27,.05),.02),.015);
  vec3 w=vec3(abs(f.x)-.42,f.y+.34,f.z); d=smax(d,-box(w,vec3(.13,.15,.04),.02),.015);
  d=min(d,min(box(w,vec3(.13,.010,.012),.004),box(w,vec3(.010,.15,.012),.004)));
  return d*.95;
}
float coin(vec3 p){
  float a=atan(p.y,p.x), s=3.14159265/6.; float l=length(p.xy);
  float m=mod(a+s*.5,s)-s*.5; float g=cos(m)*l-.96;
  vec2 e=vec2(g+.03,abs(p.z)-.105+.03); float d=length(max(e,0.))+min(max(e.x,e.y),0.)-.03;
  float z=abs(p.z)-.105;
  d=smax(d,-max(abs(l-.80)-.055,-z-.028),.015);
  vec2 q=vec2(p.x*sign(p.z+.0001),p.y)*.92; 
  vec2 c=q-vec2(.055,.20); float arc=abs(length(c)-.20);
  arc=max(arc,-(c.y+.02+max(-c.x,0.)*2.)); arc=min(arc,length(c-vec2(.196,-.02))); 
  float g2=min(arc,seg(q,vec2(-.145,.19),vec2(-.145,-.10)));
  g2=min(g2,seg(q,vec2(-.145,-.10),vec2(-.24,-.36)));
  g2=min(g2,seg(q,vec2(-.24,-.36),vec2(.27,-.36)));
  g2=min(g2,seg(q,vec2(-.27,-.03),vec2(.12,-.03)))-.050;
  vec2 u=vec2(g2,abs(p.z)-.135); d=smin(d,length(max(u,0.))+min(max(u.x,u.y),0.)-.004,.012);
  return d;
}
float plane(vec3 p){
  p.xy=rot(-.20)*p.xy; float az=abs(p.z);
  vec3 f=p; f.yz*=1.+.55*smoothstep(-.25,-1.05,p.x);
  float d=cap(f,vec3(-.92,0.,0.),vec3(.78,0.,0.),.185)*.75;
  vec3 w=p-vec3(.10-az*.52,-.07+az*.09,0.); float ch=mix(.27,.095,clamp(az/1.08,0.,1.));
  float wing=length(max(vec3(abs(w.x)-ch+.03,abs(w.y)-.024+.01,az-1.05),0.))-.03;
  d=smin(d,wing*.8,.06);
  vec3 t=p-vec3(-.86-az*.5,.04,0.); float tc=mix(.15,.07,clamp(az/.42,0.,1.));
  d=smin(d,(length(max(vec3(abs(t.x)-tc,abs(t.y)-.010,az-.40),0.))-.02)*.8,.04);
  float fy=p.y-.10; vec3 v=vec3(p.x+.82+fy*.55,p.y-.28,p.z); float vc=mix(.19,.09,clamp(fy/.42,0.,1.));
  d=smin(d,(length(max(vec3(abs(v.x)-vc,abs(v.y)-.20,abs(v.z)-.010),0.))-.02)*.8,.05);
  vec3 e=vec3(p.x+.02,p.y+.19,az-.44); float en=cap(e,vec3(-.13,0.,0.),vec3(.13,0.,0.),.085);
  en=smax(en,-cap(e,vec3(.16,0.,0.),vec3(.30,0.,0.),.062),.01);
  return min(d,en)*.9;
}
float passport(vec3 p){
  p.xy=rot(.10)*p.xy;
  float d=box(p,vec3(.68,.94,.095),.045);
  d=smax(d,-(length(max(abs(vec2(p.x-.09,p.z))-vec2(.62,.052),0.))-.004),.012)+0.;
  d=min(d,box(p-vec3(-.03,0.,0.),vec3(.655,.90,.058),.01));
  d=min(d,box(p+vec3(.62,0.,0.),vec3(.06,.94,.095),.04));
  vec2 q=p.xy-vec2(.03,0.); float z=p.z-.095;
  float l=length(q-vec2(0.,.06));
  float g=abs(l-.27)-.018;
  vec2 k=q-vec2(0.,.06);                                  // a plain globe, not a national emblem
  float in_=length(k)-.27;
  g=min(g,max(abs(length(k*vec2(2.1,1.))-.27)*.6-.010,in_));
  g=min(g,max(min(abs(k.x),min(abs(k.y),abs(abs(k.y)-.135)))-.011,in_));
  g=min(g,seg(q,vec2(-.30,.60),vec2(.30,.60))-.030);
  g=min(g,seg(q,vec2(-.20,.49),vec2(.20,.49))-.018);
  g=min(g,seg(q,vec2(-.24,-.56),vec2(.24,-.56))-.030);
  vec2 u=vec2(g,abs(z)-.016); d=min(d,length(max(u,0.))+min(max(u.x,u.y),0.)-.004);
  return d;
}
float hardhat(vec3 p){
  p.xy=rot(.10)*p.xy; p.y+=.28;
  float rd=.05*smoothstep(.115,.085,abs(p.z))+.028*smoothstep(.055,.03,abs(abs(p.z)-.26));
  rd*=smoothstep(.02,.25,p.y);
  float o=ell(p,vec3(.86,.80,.72)+rd);
  float d=smax(o,-(p.y+.02),.03); d=smax(d,-ell(p,vec3(.80,.74,.66)),.02);
  float br=ell(vec3(p.x-.16*smoothstep(0.,.8,p.x),p.y+.03,p.z),vec3(1.06,.30,.86));
  br=smax(br,abs(p.y+.02+.05*smoothstep(.7,1.1,length(p.xz)))-.024,.02); br=smax(br,-ell(p,vec3(.80,.74,.66)),.02);
  return smin(d,br,.05)*.82;
}
float form(int i,vec3 p){
  if(i==0) return length(p)-.84;
  if(i<5){ if(i==1) return umbrella(p); if(i==2) return rings(p); if(i==3) return briefcase(p); return duck(p); }
  if(i<9){ if(i==5) return teacup(p); if(i==6) return scales(p); if(i==7) return equals(p); return car(p); }
  if(i<13){ if(i==9) return mortarboard(p); if(i==10) return people(p); if(i==11) return tree(p); return house(p); }
  if(i==17) return badge(p);
  if(i==13) return coin(p); if(i==14) return plane(p); if(i==15) return passport(p); return hardhat(p);
}
float OUT=0.;
float map(vec3 p){
  OUT=0.;
  p.y-=.045*sin(T*.9);
  p.yz=rot(TURN.y)*p.yz; p.xz=rot(TURN.x)*p.xz;
  float b=length(p)-1.45; if(b>.35){ OUT=1.; return b; } // nothing out here
  if(M<=0.) return form(A,p); if(M>=1.) return form(B,p);
  float d=mix(form(A,p),form(B,p),M);
  float s=sin(M*3.14159265);                             // everything passes through the dot
  return mix(d,length(p)-.80,s*s*.86)*.9;
}
vec3 normal(vec3 p){
  vec3 n=vec3(0.); for(int i=0;i<4;i++){ vec3 e=.5773*(2.*vec3(mod(float((i+3)/2),2.),mod(float(i/2),2.),mod(float(i),2.))-1.); n+=e*map(p+e*.0022); }
  return normalize(n);
}
float shadow(vec3 p,vec3 l){
  float r=1., t=.05;
  for(int i=0;i<22;i++){ float h=map(p+l*t); if(OUT<.5) r=min(r,5.5*h/t+.02); t+=clamp(h,.05,.28); if(r<.01||t>4.2) break; }
  r=clamp(r,0.,1.); return r*r*(3.-2.*r);
}
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }

void main(){
  vec2 uv=(gl_FragCoord.xy-POS*R)/(min(R.x*1.25,R.y)*SC);
  float far=length((gl_FragCoord.xy/R-vec2(.5,.62))*vec2(R.x/R.y,1.)*.8);
  vec3 bg=BG*mix(mix(1.045,.93,smoothstep(0.,1.1,far)),1.,FLAT);
  vec3 col=bg;
  if(abs(uv.x)<3.4&&uv.y<1.6&&uv.y>-2.9){
    float e=.30; vec3 ro=vec3(0.,sin(e),cos(e))*7.5;
    vec3 f=normalize(-ro), rt=vec3(1.,0.,0.), up=cross(rt,f);
    vec3 rd=normalize(uv.x*rt+uv.y*up+7.5*f);
    vec3 L=normalize(vec3(-.55,.95,.50));
    float t=5.6; float hit=0.;
    if(length(uv)<1.62){ for(int i=0;i<84;i++){ float d=map(ro+rd*t); if(d<.0012*1.){ hit=1.; break; } t+=d; if(t>9.6) break; } }
    if(hit>.5){
      vec3 p=ro+rd*t, n=normal(p), v=-rd, r=reflect(rd,n);
      float ao=0., k=1.; for(int i=1;i<=4;i++){ float h=.075*float(i); ao+=(h-map(p+n*h))*k; k*=.62; } ao=clamp(1.-2.1*ao,0.,1.);
      float sh=mix(.30,1.,shadow(p+n*.012,L));
      float dl=dot(n,L), wrap=clamp(dl*.72+.28,0.,1.);
      vec3 key=vec3(1.,.985,.96)*wrap*mix(sh,1.,smoothstep(.0,-.25,dl));
      float sky=.5+.5*n.y; vec3 fill=mix(BG*1.05,vec3(1.),.45)*mix(.30,.56,sky);
      vec3 bounce=BG*OB*.34*clamp(-n.y*.8+.2,0.,1.);
      col=OB*(key*.80+fill*ao*.72)+bounce*ao;
      col+=OB*OB*.10*pow(1.-max(dot(n,v),0.),2.)*ao;       // light carried through the glaze
      float fr=.035+.55*pow(1.-max(dot(n,v),0.),5.);
      vec2 w=r.xy/max(r.z+1.15,.05)-vec2(-.42,.62);          // a tall softbox, top left
      float soft=smoothstep(.34,.25,abs(w.x))*smoothstep(.46,.36,abs(w.y))*smoothstep(-.55,-.2,r.z);
      float strip=smoothstep(.80,.97,r.x)*smoothstep(-.5,.1,r.y)*smoothstep(-.6,.1,r.z);
      col+=vec3(1.)*(soft*(.13+fr*1.1)+strip*(.07+fr*.4))*mix(.5,1.,ao)*mix(1.,.8,NIGHT);
      col+=mix(BG,vec3(1.),.6)*fr*smoothstep(-.2,.9,r.y)*.34*ao;
    } else if(rd.y<0.){
      float tf=(-1.22-ro.y)/rd.y; vec3 p=ro+rd*tf; float l=length(p.xz);
      if(l<3.6){
        float sh=1.-shadow(p,normalize(vec3(-.42,1.05,.30)));
        float near=smoothstep(1.55,.0,l); near*=near*clamp(1.35-map(vec3(p.x,-.95,p.z))*.8,0.,1.);
        float fade=smoothstep(3.6,1.2,l);
        vec3 tint=mix(BG*BG*.9,OB*BG,.45);
        col=mix(col,tint,(sh*.34+near*.42)*fade);
        col+=OB*BG*.05*near*fade;
      }
    }
  }
  vec2 q=gl_FragCoord.xy; float edge=min(min(q.x,R.x-q.x),min(q.y,R.y-q.y))/R.y;
  col=mix(bg,col,mix(1.,smoothstep(0.,.13,edge),FLAT)); // on a phone it melts into the page
  col=col/(1.+.10*col); col*=1.10;
  col=pow(clamp(col,0.,1.),vec3(1./2.2));
  col+=(hash(gl_FragCoord.xy)-.5)/170.;
  float al=mix(1.,smoothstep(0.,.13,q.y/R.y),FLAT);
  gl_FragColor=vec4(clamp(col,0.,1.)*al,al);
}`;

// OKLCH to linear sRGB, so every room has the same lightness whatever its hue.
export function oklch(L, C, h) {
  const a = C * Math.cos((h * Math.PI) / 180), b = C * Math.sin((h * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((v) => Math.max(0, Math.min(1, v)));
}

export function createForm(canvas, { calm = false, onColour = () => {} } = {}) {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
  if (!gl) return null;
  const compile = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const prog = gl.createProgram();
  try {
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  } catch (err) { console.error('The form could not be drawn', err); return null; }
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(prog, 'a');
  gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const u = Object.fromEntries(['R', 'POS', 'TURN', 'T', 'SC', 'M', 'NIGHT', 'FLAT', 'A', 'B', 'BG', 'OB'].map((n) => [n, gl.getUniformLocation(prog, n)]));

  const now = { x: 0.5, y: 0.6, size: 0.2, bg: [0.8, 0.8, 0.8], ob: [0.8, 0.8, 0.8], night: 0 };
  const goal = structuredClone(now);
  let hush = false, a = 0, b = 0, m = 1, want = 0, clock = 0, last = 0, lift = 0, first = true;
  let faceYaw = -0.5, facePitch = 0, yaw = -0.5, pitch = 0, spin = 0, spinY = 0, leanX = 0, leanY = 0;
  let quality = 1, slow = 0, fast = 0;
  let flat = false, seen = true, scrolled = -1e4, odd = false, colour = '';

  function resize() {
    const scale = Math.min(Math.max(devicePixelRatio || 1, 1.6), 2) * quality;
    const w = Math.max(1, Math.round(canvas.clientWidth * scale)), h = Math.max(1, Math.round(canvas.clientHeight * scale));
    if (w === canvas.width && h === canvas.height) return false;
    canvas.width = w; canvas.height = h;
    return true;
  }
  // Changing the size wipes the picture, so always redraw before it is shown.
  const refit = () => { if (resize()) draw(); };
  // The page behind takes exactly the colour the shader gives an empty room.
  function tellColour() {
    const css = `rgb(${now.bg.map((v) => Math.round(255 * Math.min(1, (v / (1 + 0.1 * v)) * 1.1) ** (1 / 2.2))).join(' ')})`;
    if (css !== colour) { colour = css; onColour(css); }
  }
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
  function frame(t) {
    requestAnimationFrame(frame);
    const raw = (t - last) / 1000; last = t;
    const dt = Math.min(0.05, raw);
    // Give up a little sharpness before giving up smoothness.
    if (raw > 0.024) slow++; else if (raw < 0.0185) fast++;
    if (slow + fast > 50) {
      if (slow > 28 && quality > (flat ? 0.75 : 0.45)) { quality *= 0.82; resize(); }
      slow = fast = 0;
    }
    step(dt);
    tellColour();
    if (!seen) return;
    // While a finger is scrolling, leave the phone time to scroll.
    odd = !odd;
    if (flat && odd && t - scrolled < 150) return;
    draw();
  }
  function step(dt) {
    clock += calm || hush ? 0 : dt;
    const k = first || calm ? 1 : 1 - Math.exp(-dt * 5.2);
    for (const key of ['x', 'y', 'size', 'night']) now[key] += (goal[key] - now[key]) * k;
    for (const key of ['bg', 'ob']) now[key] = now[key].map((v, i) => v + (goal[key][i] - v) * k);
    first = false;
    if (m < 1) m = Math.min(1, m + dt / (want !== b ? 0.5 : 0.95));
    if (calm) m = 1;
    if (m >= 1 && want !== b) { a = b; b = want; m = calm ? 1 : 0; if (!hush) spin += 1.1; }
    if (m >= 1) a = b;
    spin *= Math.exp(-dt * 2.2); spinY *= Math.exp(-dt * 3.5);
    yaw += spin * dt;
    pitch += spinY * dt; pitch *= Math.exp(-dt * 1.4);
    const [toYaw, toPitch] = POSE[FORMS[want]] || [-0.5, 0];
    faceYaw += (toYaw - faceYaw) * k; facePitch += (toPitch - facePitch) * k;
    const home = faceYaw + (calm ? 0 : 0.24 * Math.sin(clock * 0.45)); // turns to show itself, always comes back to its best side
    let off = (yaw - home) % (Math.PI * 2); if (off > Math.PI) off -= Math.PI * 2; if (off < -Math.PI) off += Math.PI * 2;
    if (Math.abs(spin) < 0.9) yaw -= off * (1 - Math.exp(-dt * 2.4));
  }
  function draw() {
    const y = now.y + lift;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(u.R, canvas.width, canvas.height);
    gl.uniform2f(u.POS, now.x, y);
    gl.uniform2f(u.TURN, yaw + leanX, pitch + facePitch + leanY);
    gl.uniform1f(u.T, clock); gl.uniform1f(u.SC, now.size); gl.uniform1f(u.M, m >= 1 ? 1 : ease(m)); gl.uniform1f(u.NIGHT, now.night); gl.uniform1f(u.FLAT, flat ? 1 : 0);
    gl.uniform1i(u.A, a); gl.uniform1i(u.B, b);
    gl.uniform3fv(u.BG, now.bg); gl.uniform3fv(u.OB, now.ob);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  new ResizeObserver(refit).observe(canvas);
  new IntersectionObserver((all) => { seen = all.at(-1).isIntersecting; }).observe(canvas);
  resize();
  requestAnimationFrame(frame);

  return {
    become(name) { const i = FORMS.indexOf(name); if (i >= 0) want = i; },
    place(x, y, size) { goal.x = x; goal.y = y; goal.size = size; },
    room(bg, ob, night) { goal.bg = bg; goal.ob = ob; goal.night = night ? 1 : 0; },
    still(on) { hush = on; },
    lift(v) { lift = v; },
    flat(on) { flat = on; },
    moved() { seen = true; resize(); draw(); },
    scrolling() { scrolled = performance.now(); },
    lean(x, y) { leanX += (x * 0.28 - leanX) * 0.2; leanY += (y * 0.12 - leanY) * 0.2; },
    push(dx, dy) { yaw += dx; spin = dx * 24; pitch += dy; spinY = dy * 12; },
    advance(seconds) { for (let i = 0; i < seconds * 30; i++) step(1 / 30); draw(); },
    get state() { return { a, b, m, quality, yaw }; },
  };
}
