import{Bt as e,C as t,Dt as n,G as r,Ht as i,It as a,K as o,N as s,Q as c,Rt as l,S as u,Y as d,b as f,mt as p,p as m,vt as h,zt as g}from"./three.module-DFPonjz_.js";import{a as _,n as v,o as y,r as b,t as x}from"./UnrealBloomPass-BviU_0PR.js";var S=32,C=.1,w=1,T=Math.cos(.35),E=64,D=(e,t)=>{let n=1,r=0;for(let i=e;i;i=Math.floor(i/t))n/=t,r+=i%t*n;return r-.5},O=`
vec3 dim(vec3 c) { c = clamp(c, 0., 1e4); return sqrt(c / (1. + c)); }
vec3 undim(vec3 c) { c = min(c * c, .9995); return c / (1. - c); }`,k=`${O}
varying vec2 vUv;
uniform sampler2D now, past, depth;
uniform mat4 here, before;
uniform vec2 texel;
uniform float share;
uniform bool still;

// A sharp enlargement of the frame before: plain filtering would blur it a little more every frame.
vec3 sharp(vec2 uv) {
  vec2 p = uv / texel, c = floor(p - .5) + .5, f = p - c;
  vec2 a = f * (-.5 + f * (1. - .5 * f)), b = 1. + f * f * (-2.5 + 1.5 * f);
  vec2 d = f * (.5 + f * (2. - 1.5 * f)), e = f * f * (-.5 + .5 * f), m = b + d;
  vec2 u0 = (c - 1.) * texel, u1 = (c + d / m) * texel, u2 = (c + 2.) * texel;
  vec4 s = vec4(texture2D(past, u1).rgb, 1.) * m.x * m.y;
  s += vec4(texture2D(past, vec2(u1.x, u0.y)).rgb, 1.) * m.x * a.y;
  s += vec4(texture2D(past, vec2(u0.x, u1.y)).rgb, 1.) * a.x * m.y;
  s += vec4(texture2D(past, vec2(u2.x, u1.y)).rgb, 1.) * e.x * m.y;
  s += vec4(texture2D(past, vec2(u1.x, u2.y)).rgb, 1.) * m.x * e.y;
  return max(s.rgb / s.a, 0.);
}

void main() {
  vec3 fresh = dim(texture2D(now, vUv).rgb);
  if (share >= 1.) { gl_FragColor = vec4(fresh, 1.); return; }
  if (still) {
    gl_FragColor = vec4(mix(texture2D(past, vUv).rgb, fresh, share), 1.);
    return;
  }
  // The nearest surface around the pixel, so that edges move with what is in front.
  vec3 at = vec3(vUv, 1.);
  vec3 sum = vec3(0.), squares = vec3(0.);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 uv = vUv + vec2(x, y) * texel;
    float d = texture2D(depth, uv).r;
    if (d < at.z) at = vec3(uv, d);
    vec3 c = dim(texture2D(now, uv).rgb);
    sum += c; squares += c * c;
  }
  vec4 p = vec4(at * 2. - 1., 1.);
  vec4 a = here * p, b = before * p;
  vec2 uv = vUv - (a.xy / a.w - b.xy / b.w) * .5;
  if (b.w <= 0. || any(lessThan(uv, vec2(0.))) || any(greaterThan(uv, vec2(1.)))) {
    gl_FragColor = vec4(fresh, 1.);
    return;
  }
  // Keep the older color only within what is around the pixel now. That drops anything
  // that has since come out from behind a pier, and old reflections.
  vec3 mean = sum / 9., spread = sqrt(max(squares / 9. - mean * mean, 0.)) * 1.25 + 1e-4;
  vec3 old = sharp(uv) - mean;
  vec3 over = abs(old) / spread;
  old = mean + old / max(1., max(over.r, max(over.g, over.b)));
  gl_FragColor = vec4(mix(old, fresh, share), 1.);
}`,A=`${O}
varying vec2 vUv;
uniform sampler2D map;
void main() { gl_FragColor = vec4(undim(texture2D(map, vUv).rgb), 1.); }`,j={vertexShader:`
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 1., 1.); }`,depthTest:!1,depthWrite:!1,blending:0},M=(t,n,a,o)=>{let c=new i(a,o,{type:s,depthBuffer:!1}),l=c.clone(),u=0,d=0,p=new r,m=new r,v=new e,b=new e,x=new f,O={now:{value:x},past:{value:x},depth:{value:n},here:{value:new r},before:{value:new r},texel:{value:new g(1/a,1/o)},share:{value:1},still:{value:!1}},M={map:{value:x}},N=new h({...j,uniforms:O,fragmentShader:k}),P=new h({...j,uniforms:M,fragmentShader:A}),F=new _(N),I=new _(P),L=()=>{u=d=0},R=e=>u?e?1/(Math.min(u-d+1,2)+d):Math.max(C,1/(u+1)):1,z=n=>{t.updateMatrixWorld();let r=new e().setFromMatrixPosition(t.matrixWorld),i=t.getWorldDirection(new e);(r.distanceTo(v)>w||i.dot(b)<T)&&L();let a=u>0&&p.equals(t.matrixWorldInverse)&&m.equals(t.projectionMatrix);d=a?d+1:0,O.share.value=R(a),O.still.value=a;let o=t.projectionMatrix.clone(),{x:s,y:c}=O.texel.value,l=u%E;l&&(t.projectionMatrix.elements[8]+=2*s*D(l,2),t.projectionMatrix.elements[9]+=2*c*D(l,3)),t.projectionMatrixInverse.copy(t.projectionMatrix).invert();let f=t.projectionMatrixInverse;O.here.value.multiplyMatrices(o,f),O.before.value.multiplyMatrices(m,p).multiply(t.matrixWorld).multiply(f);try{n()}finally{t.projectionMatrix.copy(o),t.projectionMatrixInverse.copy(o).invert()}p.copy(t.matrixWorldInverse),m.copy(o),v.copy(r),b.copy(i),u++},B=new y;return B.render=(e,t,n)=>{O.now.value=n.texture,O.past.value=c.texture,e.setRenderTarget(l),F.render(e),[c,l]=[l,c],M.map.value=c.texture,e.setRenderTarget(B.renderToScreen?null:t),I.render(e)},B.setSize=(e,t)=>{c.setSize(e,t),l.setSize(e,t),O.texel.value.set(1/e,1/t),L()},B.dispose=()=>{for(let e of[c,l,N,P,F,I])e.dispose()},Object.assign(B,{isSettled:()=>d>=S,forget:L,frame:z})},N=class{constructor(e=Math){this.grad3=[[1,1,0],[-1,1,0],[1,-1,0],[-1,-1,0],[1,0,1],[-1,0,1],[1,0,-1],[-1,0,-1],[0,1,1],[0,-1,1],[0,1,-1],[0,-1,-1]],this.grad4=[[0,1,1,1],[0,1,1,-1],[0,1,-1,1],[0,1,-1,-1],[0,-1,1,1],[0,-1,1,-1],[0,-1,-1,1],[0,-1,-1,-1],[1,0,1,1],[1,0,1,-1],[1,0,-1,1],[1,0,-1,-1],[-1,0,1,1],[-1,0,1,-1],[-1,0,-1,1],[-1,0,-1,-1],[1,1,0,1],[1,1,0,-1],[1,-1,0,1],[1,-1,0,-1],[-1,1,0,1],[-1,1,0,-1],[-1,-1,0,1],[-1,-1,0,-1],[1,1,1,0],[1,1,-1,0],[1,-1,1,0],[1,-1,-1,0],[-1,1,1,0],[-1,1,-1,0],[-1,-1,1,0],[-1,-1,-1,0]],this.p=[];for(let t=0;t<256;t++)this.p[t]=Math.floor(e.random()*256);this.perm=[];for(let e=0;e<512;e++)this.perm[e]=this.p[e&255];this.simplex=[[0,1,2,3],[0,1,3,2],[0,0,0,0],[0,2,3,1],[0,0,0,0],[0,0,0,0],[0,0,0,0],[1,2,3,0],[0,2,1,3],[0,0,0,0],[0,3,1,2],[0,3,2,1],[0,0,0,0],[0,0,0,0],[0,0,0,0],[1,3,2,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[1,2,0,3],[0,0,0,0],[1,3,0,2],[0,0,0,0],[0,0,0,0],[0,0,0,0],[2,3,0,1],[2,3,1,0],[1,0,2,3],[1,0,3,2],[0,0,0,0],[0,0,0,0],[0,0,0,0],[2,0,3,1],[0,0,0,0],[2,1,3,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[2,0,1,3],[0,0,0,0],[0,0,0,0],[0,0,0,0],[3,0,1,2],[3,0,2,1],[0,0,0,0],[3,1,2,0],[2,1,0,3],[0,0,0,0],[0,0,0,0],[0,0,0,0],[3,1,0,2],[0,0,0,0],[3,2,0,1],[3,2,1,0]]}noise(e,t){let n,r,i,a=.5*(Math.sqrt(3)-1),o=(e+t)*a,s=Math.floor(e+o),c=Math.floor(t+o),l=(3-Math.sqrt(3))/6,u=(s+c)*l,d=s-u,f=c-u,p=e-d,m=t-f,h,g;p>m?(h=1,g=0):(h=0,g=1);let _=p-h+l,v=m-g+l,y=p-1+2*l,b=m-1+2*l,x=s&255,S=c&255,C=this.perm[x+this.perm[S]]%12,w=this.perm[x+h+this.perm[S+g]]%12,T=this.perm[x+1+this.perm[S+1]]%12,E=.5-p*p-m*m;E<0?n=0:(E*=E,n=E*E*this._dot(this.grad3[C],p,m));let D=.5-_*_-v*v;D<0?r=0:(D*=D,r=D*D*this._dot(this.grad3[w],_,v));let O=.5-y*y-b*b;return O<0?i=0:(O*=O,i=O*O*this._dot(this.grad3[T],y,b)),70*(n+r+i)}noise3d(e,t,n){let r,i,a,o,s=(e+t+n)*(1/3),c=Math.floor(e+s),l=Math.floor(t+s),u=Math.floor(n+s),d=1/6,f=(c+l+u)*d,p=c-f,m=l-f,h=u-f,g=e-p,_=t-m,v=n-h,y,b,x,S,C,w;g>=_?_>=v?(y=1,x=b=0,C=S=1,w=0):g>=v?(y=1,x=b=0,S=1,C=0,w=1):(b=y=0,S=x=1,C=0,w=1):_<v?(b=y=0,x=1,S=0,w=C=1):g<v?(y=0,b=1,S=x=0,w=C=1):(y=0,b=1,x=0,C=S=1,w=0);let T=g-y+d,E=_-b+d,D=v-x+d,O=g-S+2*d,k=_-C+2*d,A=v-w+2*d,j=g-1+3*d,M=_-1+3*d,N=v-1+3*d,P=c&255,F=l&255,I=u&255,L=this.perm[P+this.perm[F+this.perm[I]]]%12,R=this.perm[P+y+this.perm[F+b+this.perm[I+x]]]%12,z=this.perm[P+S+this.perm[F+C+this.perm[I+w]]]%12,B=this.perm[P+1+this.perm[F+1+this.perm[I+1]]]%12,V=.6-g*g-_*_-v*v;V<0?r=0:(V*=V,r=V*V*this._dot3(this.grad3[L],g,_,v));let H=.6-T*T-E*E-D*D;H<0?i=0:(H*=H,i=H*H*this._dot3(this.grad3[R],T,E,D));let U=.6-O*O-k*k-A*A;U<0?a=0:(U*=U,a=U*U*this._dot3(this.grad3[z],O,k,A));let W=.6-j*j-M*M-N*N;return W<0?o=0:(W*=W,o=W*W*this._dot3(this.grad3[B],j,M,N)),32*(r+i+a+o)}noise4d(e,t,n,r){let i=this.grad4,a=this.simplex,o=this.perm,s=(Math.sqrt(5)-1)/4,c=(5-Math.sqrt(5))/20,l,u,d,f,p,m=(e+t+n+r)*s,h=Math.floor(e+m),g=Math.floor(t+m),_=Math.floor(n+m),v=Math.floor(r+m),y=(h+g+_+v)*c,b=h-y,x=g-y,S=_-y,C=v-y,w=e-b,T=t-x,E=n-S,D=r-C,O=w>T?32:0,k=w>E?16:0,A=T>E?8:0,j=w>D?4:0,M=T>D?2:0,N=+(E>D),P=O+k+A+j+M+N,F=+(a[P][0]>=3),I=+(a[P][1]>=3),L=+(a[P][2]>=3),R=+(a[P][3]>=3),z=+(a[P][0]>=2),B=+(a[P][1]>=2),V=+(a[P][2]>=2),H=+(a[P][3]>=2),U=+(a[P][0]>=1),W=+(a[P][1]>=1),G=+(a[P][2]>=1),ee=+(a[P][3]>=1),te=w-F+c,ne=T-I+c,K=E-L+c,q=D-R+c,J=w-z+2*c,Y=T-B+2*c,X=E-V+2*c,Z=D-H+2*c,re=w-U+3*c,ie=T-W+3*c,ae=E-G+3*c,oe=D-ee+3*c,se=w-1+4*c,ce=T-1+4*c,le=E-1+4*c,ue=D-1+4*c,Q=h&255,$=g&255,de=_&255,et=v&255,tt=o[Q+o[$+o[de+o[et]]]]%32,nt=o[Q+F+o[$+I+o[de+L+o[et+R]]]]%32,rt=o[Q+z+o[$+B+o[de+V+o[et+H]]]]%32,it=o[Q+U+o[$+W+o[de+G+o[et+ee]]]]%32,at=o[Q+1+o[$+1+o[de+1+o[et+1]]]]%32,ot=.6-w*w-T*T-E*E-D*D;ot<0?l=0:(ot*=ot,l=ot*ot*this._dot4(i[tt],w,T,E,D));let st=.6-te*te-ne*ne-K*K-q*q;st<0?u=0:(st*=st,u=st*st*this._dot4(i[nt],te,ne,K,q));let ct=.6-J*J-Y*Y-X*X-Z*Z;ct<0?d=0:(ct*=ct,d=ct*ct*this._dot4(i[rt],J,Y,X,Z));let lt=.6-re*re-ie*ie-ae*ae-oe*oe;lt<0?f=0:(lt*=lt,f=lt*lt*this._dot4(i[it],re,ie,ae,oe));let ut=.6-se*se-ce*ce-le*le-ue*ue;return ut<0?p=0:(ut*=ut,p=ut*ut*this._dot4(i[at],se,ce,le,ue)),27*(l+u+d+f+p)}_dot(e,t,n){return e[0]*t+e[1]*n}_dot3(e,t,n,r){return e[0]*t+e[1]*n+e[2]*r}_dot4(e,t,n,r,i){return e[0]*t+e[1]*n+e[2]*r+e[3]*i}},P={radius:.54,distanceExponent:1.6,distanceFallOff:.85,scale:1.25,samples:16},F=.48,I=.87,L={radius:5,samples:12,rings:3,radiusExponent:2,lumaPhi:10,depthPhi:2,normalPhi:3},R=`
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
}`,z=`
uniform highp sampler2D tNormal;
uniform highp sampler2D tDepth;
uniform mat4 cameraProjectionMatrixInverse;

vec3 getViewPosition(const in vec2 screenPosition, const in float depth) {
  vec4 clipSpacePosition = vec4(vec3(screenPosition, depth) * 2. - 1., 1.);
  vec4 viewSpacePosition = cameraProjectionMatrixInverse * clipSpacePosition;
  return viewSpacePosition.xyz / viewSpacePosition.w;
}
float getDepth(const vec2 uv) {
  return textureLod(tDepth, uv, 0.).x;
}
vec3 getViewNormal(const vec2 uv) {
  return unpackRGBToNormal(textureLod(tNormal, uv, 0.).rgb);
}`,B=`
varying vec2 vUv;
uniform sampler2D tNoise;
uniform vec2 resolution;
uniform mat4 cameraProjectionMatrix;
uniform float radius;
uniform float distanceExponent;
uniform float thickness;
uniform float distanceFallOff;
uniform float scale;

#include <common>
#include <packing>
${z}

vec3 getSceneUvAndDepth(vec3 sampleViewPos) {
  vec4 sampleClipPos = cameraProjectionMatrix * vec4(sampleViewPos, 1.);
  vec2 sampleUv = sampleClipPos.xy / sampleClipPos.w * .5 + .5;
  return vec3(sampleUv, getDepth(sampleUv));
}

void main() {
  float depth = getDepth(vUv);
  if (depth >= 1.) {
    discard;
    return;
  }
  vec3 viewPos = getViewPosition(vUv, depth);
  vec3 viewNormal = getViewNormal(vUv);

  vec2 noiseUv = vUv * resolution / vec2(textureSize(tNoise, 0));
  vec4 noiseTexel = textureLod(tNoise, noiseUv, 0.);
  vec3 randomVec = noiseTexel.xyz * 2. - 1.;
  vec3 tangent = normalize(vec3(randomVec.xy, 0.));
  vec3 bitangent = vec3(-tangent.y, tangent.x, 0.);
  mat3 kernelMatrix = mat3(tangent, bitangent, vec3(0., 0., 1.));

  const int DIRECTIONS = 3;
  const int STEPS = (SAMPLES + DIRECTIONS - 1) / DIRECTIONS;
  float ao = 0.;
  for (int i = 0; i < DIRECTIONS; ++i) {
    float angle = float(i) / float(DIRECTIONS) * PI;
    vec4 sampleDir = vec4(cos(angle), sin(angle), 0., .5 + .5 * noiseTexel.w);
    sampleDir.xyz = normalize(kernelMatrix * sampleDir.xyz);

    vec3 viewDir = normalize(-viewPos.xyz);
    vec3 sliceBitangent = normalize(cross(sampleDir.xyz, viewDir));
    vec3 sliceTangent = cross(sliceBitangent, viewDir);
    vec3 normalInSlice = normalize(viewNormal - sliceBitangent * dot(viewNormal, sliceBitangent));

    vec3 tangentToNormalInSlice = cross(normalInSlice, sliceBitangent);
    vec2 cosHorizons = vec2(dot(viewDir, tangentToNormalInSlice), dot(viewDir, -tangentToNormalInSlice));

    for (int j = 0; j < STEPS; ++j) {
      vec3 sampleViewOffset = sampleDir.xyz * radius * sampleDir.w * pow(float(j + 1) / float(STEPS), distanceExponent);

      vec3 sampleSceneUvDepth = getSceneUvAndDepth(viewPos + sampleViewOffset);
      vec3 viewDelta = getViewPosition(sampleSceneUvDepth.xy, sampleSceneUvDepth.z) - viewPos;
      if (abs(viewDelta.z) < thickness) {
        float sampleCosHorizon = dot(viewDir, normalize(viewDelta));
        cosHorizons.x += max(0., (sampleCosHorizon - cosHorizons.x) * mix(1., 2. / float(j + 2), distanceFallOff));
      }

      sampleSceneUvDepth = getSceneUvAndDepth(viewPos - sampleViewOffset);
      viewDelta = getViewPosition(sampleSceneUvDepth.xy, sampleSceneUvDepth.z) - viewPos;
      if (abs(viewDelta.z) < thickness) {
        float sampleCosHorizon = dot(viewDir, normalize(viewDelta));
        cosHorizons.y += max(0., (sampleCosHorizon - cosHorizons.y) * mix(1., 2. / float(j + 2), distanceFallOff));
      }
    }

    vec2 sinHorizons = sqrt(1. - cosHorizons * cosHorizons);
    float nx = dot(normalInSlice, sliceTangent);
    float ny = dot(normalInSlice, viewDir);
    float nxb = 1. / 2. * (acos(cosHorizons.y) - acos(cosHorizons.x) + sinHorizons.x * cosHorizons.x - sinHorizons.y * cosHorizons.y);
    float nyb = 1. / 2. * (2. - cosHorizons.x * cosHorizons.x - cosHorizons.y * cosHorizons.y);
    ao += nx * nxb + ny * nyb;
  }

  ao = pow(clamp(ao / float(DIRECTIONS), 0., 1.), scale);
  gl_FragColor = vec4(vec3(ao), 1.);
}`,V=`
varying vec2 vUv;
uniform sampler2D tDiffuse;
uniform sampler2D tNoise;
uniform vec2 resolution;
uniform float lumaPhi;
uniform float depthPhi;
uniform float normalPhi;
uniform float radius;

#include <common>
#include <packing>
${z}

float getLuminance(const in vec3 a) {
  return dot(vec3(.2125, .7154, .0721), a);
}

const vec3 poissonDisk[SAMPLES] = SAMPLE_VECTORS;

void denoiseSample(in vec3 center, in vec3 viewNormal, in vec3 viewPos, in vec2 sampleUv, inout vec3 denoised, inout float totalWeight) {
  vec3 neighborColor = textureLod(tDiffuse, sampleUv, 0.).rgb;
  float sampleDepth = getDepth(sampleUv);
  vec3 sampleNormal = getViewNormal(sampleUv);
  vec3 viewPosSample = getViewPosition(sampleUv, sampleDepth);

  float normalSimilarity = pow(max(dot(viewNormal, sampleNormal), 0.), normalPhi);
  float lumaDiff = abs(getLuminance(neighborColor) - getLuminance(center));
  float lumaSimilarity = max(1. - lumaDiff / lumaPhi, 0.);
  float depthDiff = abs(dot(viewPos - viewPosSample, viewNormal));
  float depthSimilarity = max(1. - depthDiff / depthPhi, 0.);
  float w = lumaSimilarity * depthSimilarity * normalSimilarity;

  denoised += w * neighborColor;
  totalWeight += w;
}

void main() {
  float depth = getDepth(vUv);
  vec3 viewNormal = getViewNormal(vUv);
  if (depth == 1. || dot(viewNormal, viewNormal) == 0.) {
    discard;
    return;
  }
  vec3 center = textureLod(tDiffuse, vUv, 0.).rgb;
  vec3 viewPos = getViewPosition(vUv, depth);

  vec2 noiseUv = vUv * resolution / vec2(textureSize(tNoise, 0));
  float turn = textureLod(tNoise, noiseUv, 0.).x * 2. * PI;
  vec2 noiseVec = vec2(sin(turn), cos(turn));
  mat2 rotationMatrix = mat2(noiseVec.x, -noiseVec.y, noiseVec.x, noiseVec.y);

  float totalWeight = 1.;
  vec3 denoised = center;
  for (int i = 0; i < SAMPLES; i++) {
    vec3 sampleDir = poissonDisk[i];
    vec2 offset = rotationMatrix * (sampleDir.xy * (1. + sampleDir.z * (radius - 1.)) / resolution);
    denoiseSample(center, viewNormal, viewPos, vUv + offset, denoised, totalWeight);
  }
  gl_FragColor = vec4(denoised / totalWeight, 1.);
}`,H=`
varying vec2 vUv;
uniform sampler2D tDiffuse;
void main() { gl_FragColor = texture2D(tDiffuse, vUv); }`,U=`
varying vec2 vUv;
uniform sampler2D tDiffuse;
uniform float intensity;
void main() {
  vec4 texel = texture2D(tDiffuse, vUv);
  gl_FragColor = vec4(mix(vec3(1.), texel.rgb, intensity), texel.a);
}`,W=e=>{let t=e*e,n=Array(t).fill(0),r=Math.floor(e/2),i=e-1;for(let a=1;a<=t;)r===-1&&i===e?(i=e-2,r=0):(i===e&&(i=0),r<0&&(r=e-1)),n[r*e+i]===0?(n[r*e+i]=a++,i++,r--):(i-=2,r++);return n},G=e=>(e.wrapS=e.wrapT=p,e.needsUpdate=!0,e),ee=(e=5)=>{let t=W(e),n=new Uint8Array(t.length*4);return t.forEach((e,r)=>{let i=2*Math.PI*e/t.length;n.set([(Math.cos(i)*.5+.5)*255,(Math.sin(i)*.5+.5)*255,127,255],r*4)}),G(new f(n,e,e))},te=(e=64)=>{let t=new N,n=new Uint8Array(e*e*4),r=(e,n)=>(t.noise(e,n)*.5+.5)*255;for(let t=0;t<e;t++)for(let i=0;i<e;i++)n.set([r(t,i),r(t+e,i),r(t,i+e),r(t+e,i+e)],(t*e+i)*4);return G(new f(n,e,e))},ne=(e,t,n)=>`vec3[SAMPLES](${Array.from({length:e},(r,i)=>{let a=2*Math.PI*t*i/e,o=(i/(e-1))**n;return`vec3(${Math.cos(a)}, ${Math.sin(a)}, ${o})`}).join(`,`)})`,K=(e,l,f)=>{let p=e=>Math.ceil(e/2),v=p(e.width),b=p(e.height),x=new t(v,b,a);x.format=u;let S=new i(v,b,{minFilter:c,magFilter:c,type:s,depthTexture:x}),C=new i(v,b,{type:s,depthBuffer:!1}),w=C.clone(),T=ee(),E=te(),D=new g(v,b),O=new r,k=new r,A={tNormal:{value:S.texture},tDepth:{value:x},resolution:{value:D},cameraProjectionMatrixInverse:{value:k}},j=new d({blending:0}),M=new h({defines:{SAMPLES:P.samples},uniforms:{...A,tNoise:{value:T},cameraProjectionMatrix:{value:O},radius:{value:P.radius},distanceExponent:{value:P.distanceExponent},distanceFallOff:{value:P.distanceFallOff},scale:{value:P.scale},thickness:{value:F}},vertexShader:R,fragmentShader:B,blending:0,depthTest:!1,depthWrite:!1}),N=new h({defines:{SAMPLES:L.samples,SAMPLE_VECTORS:ne(L.samples,L.rings,L.radiusExponent)},uniforms:{...A,tDiffuse:{value:C.texture},tNoise:{value:E},radius:{value:L.radius},lumaPhi:{value:L.lumaPhi},depthPhi:{value:L.depthPhi},normalPhi:{value:L.normalPhi}},vertexShader:R,fragmentShader:V,depthTest:!1,depthWrite:!1}),z=new h({uniforms:{tDiffuse:{value:e.texture}},vertexShader:R,fragmentShader:H,blending:0,depthTest:!1,depthWrite:!1}),W=new h({uniforms:{tDiffuse:{value:w.texture},intensity:{value:I}},vertexShader:R,fragmentShader:U,transparent:!0,depthTest:!1,depthWrite:!1,blending:5,blendSrc:208,blendDst:200,blendEquation:100,blendSrcAlpha:206,blendDstAlpha:200,blendEquationAlpha:100}),G=new _(z),K=new m,q=(e,t,n,r)=>{e.getClearColor(K);let i=e.getClearAlpha(),{autoClear:a}=e;e.setRenderTarget(t),e.autoClear=!1,r!==void 0&&(e.setClearColor(r,1),e.clear()),n(),e.autoClear=a,e.setClearColor(K,i)},J=(e,t,n,r)=>{G.material=t,q(e,n,()=>G.render(e),r)},Y=e=>{let t=[];l.traverseVisible(e=>{if(e instanceof n){t.push(e);return}if(!(e instanceof o))return;let{material:r}=e;!Array.isArray(r)&&(r.transparent||r.alphaTest>0)&&t.push(e)});for(let e of t)e.visible=!1;try{e()}finally{for(let e of t)e.visible=!0}},X=e=>{Y(()=>{l.overrideMaterial=j,q(e,S,()=>e.render(l,f),7829503),l.overrideMaterial=null})},Z=new y;return Z.setSize=(e,t)=>{D.set(p(e),p(t));for(let e of[S,C,w])e.setSize(D.x,D.y)},Z.render=(e,t)=>{let n=Z.renderToScreen?null:t;X(e),O.copy(f.projectionMatrix),k.copy(f.projectionMatrixInverse),J(e,M,C,0xffffff),J(e,N,w,0xffffff),J(e,z,n),J(e,W,n)},Z.dispose=()=>{let e=[j,M,N,z,W];for(let t of[T,E,S,C,w,...e,G])t.dispose()},Z},q={strength:.155,radius:.41,threshold:1.04},J=(e,t,n)=>{let r=new y;return r.needsSwap=!1,r.setSize=(t,n)=>e.setSize(t,n),r.render=r=>{let{autoClear:i}=r;r.autoClear=!1,r.setRenderTarget(e),r.clear(r.autoClearColor,r.autoClearDepth,r.autoClearStencil),r.render(t,n),r.autoClear=i},r.dispose=()=>e.dispose(),r},Y=()=>{let e=new v;return e.material.fragmentShader=e.material.fragmentShader.replace(`// tone mapping`,`
      vec2 lens = vUv-0.5;
      gl_FragColor.rgb *= 1.02-0.51*dot(lens,lens);
      `).replace(`// color space`,`
      float y=dot(gl_FragColor.rgb,vec3(.2126,.7152,.0722));
      gl_FragColor.rgb = mix(vec3(y), gl_FragColor.rgb,.923) + .0022;
      float noise = fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
      gl_FragColor.rgb += noise*min(.019,.005+y*.041);
      `),e},X=(e,n,r)=>{if(!e.extensions.has(`EXT_color_buffer_float`))throw Error(`This device does not support high-detail lighting.`);let a=e.getDrawingBufferSize(new g),o=new t(a.x,a.y,l),c=new i(a.x,a.y,{type:s,samples:Math.min(4,e.capabilities.maxSamples),depthTexture:o}),u=new b(e,new i(a.x,a.y,{type:s,depthBuffer:!1}));u.setPixelRatio(1);let d=M(r,o,a.x,a.y),f=new x(a,q.strength**2,q.radius,q.threshold),p=[J(c,n,r),K(c,n,r),d,f,Y()];for(let e of p)u.addPass(e);return{isSettled:d.isSettled,forget:d.forget,render:()=>d.frame(()=>u.render(0)),resize:()=>{e.getDrawingBufferSize(a),u.setSize(a.x,a.y)},dispose:()=>{for(let e of p)e.dispose();u.dispose()}}};export{X as createQuality};