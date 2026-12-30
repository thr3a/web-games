import{A as e,B as t,Bt as n,F as r,G as i,I as a,K as o,L as s,Lt as c,M as l,O as u,Rt as d,St as f,T as p,W as m,_ as h,a as g,at as _,b as v,c as y,f as b,gt as x,ht as ee,i as te,it as ne,j as S,l as re,o as ie,ot as ae,p as oe,pt as se,r as ce,rt as le,st as ue,tt as de,u as fe,x as pe,xt as me,z as he,zt as ge}from"./three.module-EH1jwUqG.js";import{a as _e,n as et,r as tt,t as nt}from"./UnrealBloomPass-vYJvq1mr.js";import{t as C}from"./plan-Dxp7X5RU.js";import{t as rt}from"./RenderPass-CFf-y7Gj.js";var it=new d(0,0,1),at=40,ot=(e,t)=>`${Math.floor(e/at)},${Math.floor(t/at)}`,w=(e,t=1)=>{let n=new oe(e);return[n.r*t,n.g*t,n.b*t]},st=()=>{let e=new Map,t=new ae,n=(t,n,r)=>{let i=ot(t,n),a=e.get(i);a?a.push(r):e.set(i,[r])};return{add:(e,r,i,a,o,s,c)=>{let l=new m().compose(new d(e,r,i),t,new d(a,o,s));n(e,i,{matrix:l,color:c})},stick:(e,t,r,i)=>{let a=t.clone().sub(e),o=a.length(),s=new ae().setFromUnitVectors(it,a.normalize()),c=e.clone().add(t).multiplyScalar(.5),l=new m().compose(c,s,new d(r,r,o));n(c.x,c.z,{matrix:l,color:i})},build:t=>{let n=new S,r=new oe;for(let i of e.values()){let e=new s(new ie(1,1,1),t,i.length);i.forEach((t,n)=>{e.setMatrixAt(n,t.matrix),e.setColorAt(n,r.setRGB(t.color[0],t.color[1],t.color[2]))}),n.add(e)}return n}}},ct=.6,lt=.5,ut=(e=380,t=310)=>{let n=e*t;return{width:e,depth:t,minX:-e/2,minZ:-t/2,kind:Array(n).fill(null),height:new Float32Array(n),deck:new Float32Array(n).fill(NaN),roof:new Float32Array(n).fill(-1/0),blocked:new Uint8Array(n)}},T=(e,t,n)=>{let r=Math.floor(t-e.minX),i=Math.floor(n-e.minZ);return r<0||i<0||r>=e.width||i>=e.depth?-1:i*e.width+r},dt=(e,t,n,r,i,a)=>{for(let o=Math.floor(n);o<i;o++)for(let n=Math.floor(t);n<r;n++){let t=T(e,n+.5,o+.5);t>=0&&a(t,n+.5,o+.5)}},ft=(e,t,n,r,i)=>dt(e,t,n,r,i,t=>{e.blocked[t]=1}),pt=(e,t,n,r)=>{let i=T(e,t,n);if(i<0||e.kind[i]===null)return null;let a=e.deck[i];if(Math.abs(a-r)<=ct)return a;if(e.blocked[i])return null;let o=e.height[i];return Math.abs(o-r)<=ct?o:null},mt=(e,t,n,r)=>{let i=T(e,t,n);if(i<0)return r;let a=e.height[i],o=e.deck[i];return Math.abs(o-r)<Math.abs(a-r)?o:a},ht=(e,t,n,r)=>{let i=T(e,t,r);if(i<0||n<e.height[i]+.2||n<e.roof[i]+.2)return!0;let a=e.deck[i];return n>a-lt-.2&&n<a+.2},E={plain:0,bark:1,stone:2,mesh:3,brushed:4,lantern:5,brick:6,plank:7,siding:8,tile:9,fir:10,grass:11,drifting:12},gt=[[-1,-1],[1,-1],[1,1],[-1,1]],_t=({positions:e,normals:t,colors:n,extras:r,indices:a},o)=>{let s=new y;return s.setAttribute(`position`,new u(e,3)),s.setAttribute(`normal`,new u(t,3)),s.setAttribute(`tone`,new u(n,3)),s.setAttribute(`extra`,new u(r,4)),s.setIndex(a),new i(s,o)},en=(e=()=>0)=>{let t={surface:new Map,glass:new Map,floor:new Map,water:new Map,veil:new Map},n=new g,r=(n,r,i)=>{let a=`${n===`surface`||n===`glass`?e(r,i):0}|${ot(r,i)}`,o=t[n].get(a);if(o)return o;let s={positions:[],normals:[],colors:[],extras:[],indices:[]};return t[n].set(a,s),s},i=(e,t,n,r,i,a,o,s,c)=>(e.positions.push(t,n,r),e.normals.push(i,a,o),e.colors.push(s[0],s[1],s[2]),e.extras.push(...c),e.positions.length/3-1),a=(e,t,n,a)=>{let o=r(`surface`,e.x,e.z),s=[a.pattern,a.gloss,a.metal,0];t.forEach((r,a)=>{let c=t[(a+1)%3],l=t[(a+2)%3],u=r.clone().normalize(),d=c.clone().cross(l).dot(r)>0;for(let t of[1,-1]){let a=o.positions.length/3;for(let[a,d]of gt)i(o,e.x+r.x*t+c.x*a+l.x*d,e.y+r.y*t+c.y*a+l.y*d,e.z+r.z*t+c.z*a+l.z*d,u.x*t,u.y*t,u.z*t,n,s);let[f,p]=t>0===d?[1,3]:[3,1];o.indices.push(a,a+f,a+2,a,a+2,a+p)}})};return{box:(e,t,n,r,i,o,s,c)=>a(new d(e,t,n),[new d(r/2,0,0),new d(0,i/2,0),new d(0,0,o/2)],s,c),beam:(e,t,n,r,i,o,s)=>{let c=t.clone().sub(e).multiplyScalar(.5),l=n.clone().normalize(),u=c.clone().cross(l).setLength(r/2);a(e.clone().add(t).multiplyScalar(.5),[c,u,l.multiplyScalar(i/2)],o,s)},tube:(e,t,n,a,o)=>{let s=r(`surface`,e[0].x,e[0].z),c=[o.pattern,o.gloss,o.metal,0],l=new d,u=new d,f=new d,p=new d(1,0,0),m=s.positions.length/3;e.forEach((r,o)=>{l.subVectors(e[Math.min(e.length-1,o+1)],e[Math.max(0,o-1)]).normalize(),Math.abs(l.dot(p))>.95&&(p=new d(0,0,1)),f.crossVectors(l,p).normalize(),u.crossVectors(f,l).normalize(),p=u.clone();for(let e=0;e<n;e++){let l=e/n*Math.PI*2,d=u.x*Math.cos(l)+f.x*Math.sin(l),p=u.y*Math.cos(l)+f.y*Math.sin(l),m=u.z*Math.cos(l)+f.z*Math.sin(l),h=t[o];i(s,r.x+d*h,r.y+p*h,r.z+m*h,d,p,m,a,c)}});for(let t=0;t<e.length-1;t++)for(let e=0;e<n;e++){let r=m+t*n+e,i=m+t*n+(e+1)%n;s.indices.push(r,i,r+n,i,i+n,r+n)}},quad:(e,t,n)=>{let[a,o,,s]=e,c=r(`surface`,(a.x+s.x)/2,(a.z+s.z)/2),l=o.clone().sub(a).cross(s.clone().sub(a)).normalize(),u=c.positions.length/3;for(let{x:r,y:a,z:o}of e){let e=[n.pattern,n.gloss,n.metal,0];i(c,r,a,o,l.x,l.y,l.z,t,e)}c.indices.push(u,u+1,u+2,u,u+2,u+3)},ball:([e,t,n],a,o,s,c)=>{let l=r(`surface`,e,n),u=l.positions.length/3,d=[c.pattern,c.gloss,c.metal,0],f=Math.round(o/2);for(let r=0;r<=f;r++){let c=r/f*Math.PI;for(let r=0;r<=o;r++){let u=r/o*Math.PI*2,f=Math.sin(c)*Math.cos(u),p=-Math.cos(c),m=Math.sin(c)*Math.sin(u);i(l,e+f*a,t+p*a,n+m*a,f,p,m,s,d)}}for(let e=0;e<f;e++)for(let t=0;t<o;t++){let n=u+e*(o+1)+t,r=n+o+1;l.indices.push(n,r,n+1,n+1,r,r+1)}},terrain:(e,t,n,a,o,s,c,l)=>{let u=r(`surface`,(e+n)/2,(t+a)/2),f=u.positions.length/3,p=Math.round((n-e)/o),m=Math.round((a-t)/o),h=new d;for(let n=0;n<=m;n++)for(let r=0;r<=p;r++){let a=e+r*o,d=t+n*o;h.set(s(a-.4,d)-s(a+.4,d),.8,s(a,d-.4)-s(a,d+.4)).normalize();let f=[E.grass,c(a,d),0,0];i(u,a,s(a,d),d,h.x,h.y,h.z,l,f)}for(let e=0;e<m;e++)for(let t=0;t<p;t++){let n=f+e*(p+1)+t,r=n+p+1;u.indices.push(n,r,n+1,n+1,r,r+1)}},lathe:([e,t,n],a,o,s,c)=>{let l=r(`surface`,e,n),u=a[a.length-1][1],d=a[0][1];a.slice(1).forEach(([r,f],p)=>{let[m,h]=a[p],g=Math.hypot(r-m,f-h)||1,_=(f-h)/g,v=(m-r)/g,y=l.positions.length/3;for(let a=0;a<=o;a++){let p=a/o*Math.PI*2,g=Math.cos(p),y=Math.sin(p);for(let[a,o]of[[m,h],[r,f]]){let r=(o-d)/(u-d||1),f=[c.pattern,c.gloss,c.metal,r];i(l,e+g*a,t+o,n+y*a,g*_,v,y*_,s,f)}}for(let e=0;e<o;e++){let t=y+e*2;l.indices.push(t,t+1,t+2,t+2,t+1,t+3)}})},pane:(e,t,n,{width:a,height:o,depth:s,glow:c,seed:l,isShop:u})=>{let d=r(`glass`,(e[0]+t[0])/2,(e[2]+t[2])/2),f=Math.hypot(t[0]-e[0],t[2]-e[2]),p=-(t[2]-e[2])/f,m=(t[0]-e[0])/f,h=Math.max(1,Math.round(f/a)),g=d.positions.length/3;for(let[r,a,g]of[[e,0,0],[t,h,0],[t,h,n/o],[e,0,n/o]]){let e=r[1]+(g>0?n:0),t=[a,g,l,+!!u];i(d,r[0],e,r[2],p,0,m,[f/h,o,s+Math.min(.99,c)],t)}d.indices.push(g,g+1,g+2,g,g+2,g+3)},water:(e,t,n,a,o)=>{for(let s=e;s<n;s+=4){let e=Math.min(n,s+4),c=r(`water`,(s+e)/2,(t+a)/2),l=c.positions.length/3;for(let[n,r]of[[s,t],[s,a],[e,a],[e,t]])i(c,n,o,r,0,1,0,[1,1,1],[0,0,0,0]);c.indices.push(l,l+1,l+2,l,l+2,l+3)}},veil:(e,t)=>{e.slice(1).forEach((n,a)=>{let o=e[a],s=r(`veil`,o.foot.x,o.foot.z),c=s.positions.length/3;for(let[e,r]of[[o,0],[n,0],[n,1],[o,1]]){let{x:n,y:a,z:o}=r===0?e.foot:e.head;i(s,n,a,o,0,1,0,[t,0,0],[e.along,r,e.strength,0])}s.indices.push(c,c+1,c+2,c,c+2,c+3)})},floorArea:()=>n.clone(),floor:(e,t,a,o,s,c)=>{n.expandByPoint(new d(e,s,t)).expandByPoint(new d(a,s,o));let l=r(`floor`,(e+a)/2,(t+o)/2),u=l.positions.length/3;for(let[n,r]of[[e,t],[e,o],[a,o],[a,t]])i(l,n,s,r,0,1,0,[1,1,1],[c,0,0,0]);l.indices.push(u,u+1,u+2,u,u+2,u+3)},build:e=>{let n=new S;for(let r of[`surface`,`glass`])for(let[i,a]of t[r])n.add(_t(a,e[r][Number.parseInt(i,10)]));for(let r of[`floor`,`water`,`veil`])for(let i of t[r].values())n.add(_t(i,e[r]));return n}}},tn=w(0xffae42),D=w(0xffcf80),nn=[.015,.11,1],rn=[.12,.42,1],an=[.62,.8,1],on=w(0xffd9a0),sn=w(0xff6fae),cn=w(0xffb9d6),ln=[w(0xff3040),w(3137626),w(4029951),w(0xffb62e),w(0xff4fc0),w(3530982)];w(5916214),w(3817290),w(9067060);var O={none:0,floor:1,tree:2,square:3,swirl:4,pulse:5},un=70,dn=200,fn=62,pn=[{at:0,light:new d(1,1,1)},{at:4,light:new d(.12,.13,.2)},{at:14,light:new d(.2,.3,.55)},{at:28,light:new d(.5,.65,.95)},{at:40,light:new d(.55,.6,1)},{at:44,light:new d(1.05,.95,1.05)},{at:52,light:new d(1.25,1,.9)},{at:54,light:new d(1.7,1.35,.95)},{at:fn,light:new d(1,1,1)}],mn=()=>{let{x0:e,z0:t,x1:n,z1:r}=C.square,i={value:-1},a={value:new d(1,1,1)},o={value:-1};return{uniforms:{show:i,hush:a,hushArea:{value:new ge(e,t,n,r)},clock:o},update:e=>{o.value=e;let t=e<un?-1:(e-un)%dn;if(i.value=t>fn?-1:t,i.value<0){a.value.set(1,1,1);return}let n=Math.max(1,pn.findIndex(({at:e})=>e>=i.value)),r=pn[n-1],s=pn[n],c=(i.value-r.at)/(s.at-r.at);a.value.lerpVectors(r.light,s.light,c*c*(3-2*c))}}},hn=`
  uniform vec3 hush;
  uniform vec4 hushArea;
  vec3 hushAt(vec2 spot) {
    vec2 past = max(hushArea.xy - spot, spot - hushArea.zw);
    return mix(hush, vec3(1.0), smoothstep(-2.0, 6.0, max(past.x, past.y)));
  }
`,{x:gn,z:_n}=C.plaza,er=`
  uniform float show;
  vec3 rainbow(float t) {
    vec3 wave = 0.5 + 0.5 * cos(6.28318 * (t + vec3(0.0, 0.67, 0.33)));
    return wave * wave;
  }
  float bell(float distance, float width) {
    return exp(-(distance * distance) / (width * width));
  }
  vec3 perform(vec3 color, vec3 spot, float act, float seed) {
    if (show < 0.0 || act < 0.5 || act > 3.5) return color;
    vec2 away = spot.xz - vec2(${gn.toFixed(1)}, ${_n.toFixed(1)});
    float radius = length(away);
    float angle = atan(away.y, away.x);
    float level = max(color.r, max(color.g, color.b));
    vec3 ice = vec3(0.3, 0.6, 1.0) * level;
    vec3 gold = vec3(1.0, 0.58, 0.18) * level;
    float finale = smoothstep(42.0, 45.0, show);
    float sparkle = pow(0.5 + 0.5 * sin(show * 5.0 + seed), 14.0);
    vec3 lit = color * 0.05;
    if (act < 1.5) {
      // 床の結晶は、外の輪から中心へ向かって灯る
      float front = 46.0 - (show - 4.0) * 3.0;
      float on = smoothstep(front - 1.0, front + 2.0, radius) * step(4.0, show);
      lit += mix(ice, color, 0.35) * on * (0.55 + 0.45 * sin(radius * 0.55 + show * 1.6));
      lit += ice * 2.2 * bell(radius - front, 1.6) * step(4.0, show);
      vec3 rings = rainbow(radius * 0.035 - show * 0.22) * level * (0.35 + 1.1 * pow(0.5 + 0.5 * sin(radius * 0.5 - show * 3.0), 2.0));
      lit = mix(lit, rings, finale);
    } else if (act < 2.5) {
      // ツリーは、足元から頂へ光が駆け上がる
      float front = (show - 15.0) * 3.7;
      float on = 1.0 - smoothstep(front - 5.0, front, spot.y);
      lit += ice * on * (0.55 + 0.3 * sin(spot.y * 0.5 - show * 1.4) + 1.4 * sparkle);
      lit += vec3(0.8, 0.92, 1.0) * level * 1.8 * bell(spot.y - front, 2.2);
      float turn = angle / 6.28318;
      vec3 spiral = rainbow(turn + spot.y * 0.03 - show * 0.16) * level * (0.5 + 1.0 * pow(0.5 + 0.5 * sin(6.28318 * (turn * 2.0 + spot.y * 0.06 - show * 0.3)), 2.0));
      lit = mix(lit, spiral + color * sparkle, finale);
    } else {
      // 回廊や軒の明かりは最後まで控え、締めくくりで一斉に灯る
      lit = mix(color * 0.1 + color * sparkle * 0.5 * step(28.0, show), color * (0.8 + 0.8 * sparkle), finale);
    }
    // 最後は、広場じゅうが金色に輝く
    float shine = smoothstep(51.5, 53.5, show) * (1.0 - smoothstep(55.0, 60.0, show));
    lit = mix(lit, gold * (1.35 + 1.2 * sparkle), shine);
    float usual = max(1.0 - smoothstep(0.0, 3.5, show), smoothstep(57.0, 62.0, show));
    return mix(lit, color, usual);
  }
`,k=(e,t,n,r,i,a,o,s,c,l)=>{e.bulbs.add(t,n,r,i,a,o,c,l),e.light.add(t,n,r,a,s)},tr=(e,t,n)=>{let r=T(e.grid,t,n);return r<0?0:e.grid.height[r]},nr=(e,t,n,r,i,a)=>{for(let o=-r;o<=r;o+=3)for(let s=-r;s<=r;s+=3){let c=Math.hypot(o,s);c>r||e.light.add(t+o,3,n+s,i,a*(1-c/r*.7))}},rr=new Set([`tunnel`,`court`,`garden`,`snow`]),ir=new Set([`avenue`,`station`]),ar=({x0:e,z0:t,x1:n,z1:r})=>[{facing:[1,0],length:r-t,at:(e,r)=>[n+r,t+e]},{facing:[-1,0],length:r-t,at:(n,r)=>[e-r,t+n]},{facing:[0,1],length:n-e,at:(t,n)=>[e+t,r+n]},{facing:[0,-1],length:n-e,at:(n,r)=>[e+n,t-r]}],or={pattern:E.stone,gloss:.25,metal:0},A={pattern:E.plain,gloss:0,metal:0},j={pattern:E.brushed,gloss:.6,metal:1},sr={pattern:E.mesh,gloss:.5,metal:1},cr=w(4935511),lr=w(0xc9ab78),ur=w(9070148),dr=w(0xc9c6bf),fr=w(0xcdbda4),pr=w(3487549),mr=w(5066581),M=4.1,hr=(e,t,n)=>{let{facing:r,at:i}=n,a=r[0]===0,o=new d(r[0],0,r[1]),s=r[1]===1||r[0]===-1,c={world:e,face:n,random:t,put:(t,n,r,o,s,c,l,u)=>{let[d,f]=i(t,r);e.mesh.box(d,n,f,a?o:c,s,a?c:o,l,u)},bar:(t,n,r,a,s,c,l,u)=>{let[f,p]=i(t,s),[m,h]=i(r,s);e.mesh.beam(new d(f,n,p),new d(m,a,h),o,c,l,u,{...A,gloss:.2})},glass:(n,r,a,o,c)=>{let[l,u]=i(s?n:r,.03),[d,f]=i(s?r:n,.03);e.mesh.pane([l,a,u],[d,a,f],o-a,{width:3.4,height:3.2,depth:5,glow:.26,seed:t.int(1,90),isShop:!1,...c})},sign:(t,n,a,o,s,c)=>{let[l,u]=i(t,a),d={text:s,background:`transparent`,color:c,isBrand:!0};e.signs.add(d,l,n,u,o*s.length*.95,o*1.5,r)},awning:(t,n,a,o,s,l=A)=>{let u=o*.42,[f,p]=i(t,o/2),[m,h]=i(n,o/2),g=new d(r[0]*u,o,r[1]*u),_=a-u/2,v=new d(f,_,p);e.mesh.beam(v,new d(m,_,h),g,Math.hypot(o,u),.07,s,l),c.put((t+n)/2,a-u-.1,o-.02,n-t,.2,.03,s,A)},shopfront:(e,t,n)=>gr(c,e,t,n)};return c},gr=({put:e,glass:t,sign:n},{u0:r,u1:i,ground:a,name:o},s,c)=>{let l=i-r,u=a+M;t(r+.15,i-.15,a+.12,u-.55,{width:4.6,height:3.4299999999999997,depth:6,glow:.5,isShop:!0}),e((r+i)/2,a+.06,.05,l,.12,.14,pr,or),e((r+i)/2,u-.27,.07,l,.56,.16,s,j);let d=Math.max(1,Math.round(l/2.4));for(let t=0;t<=d;t++)e(r+.04+(l-.08)*t/d,a+M/2-.2,.06,.06,3.6999999999999997,.12,s,j);let f=r+(l-.08)*(Math.floor(d/2)+.5)/d;for(let t of[-.95,0,.95])e(f+t,a+1.35,.07,.05,2.5,.1,s,j);e(f,a+2.62,.07,1.95,.06,.1,s,j);for(let t of[-.12,.12])e(f+t,a+1.25,.15,.03,.8,.03,lr,j);n((r+i)/2,u-.27,.165,.24,o,c)},_r=[(e,t)=>{let{put:n,glass:r}=e,{u0:i,u1:a,ground:o,roof:s}=t;gr(e,t,lr,`#2a2118`),r(i,a,o+M,s);let c=Math.round((a-i)/.42);for(let e=0;e<=c;e++)n(i+.03+(a-i-.06)*e/c,(o+M+s)/2,.17,.05,s-o-M,.32,lr,j);for(let e=o+M+3;e<s-1;e+=3)n((i+a)/2,e,.05,a-i,.16,.1,pr,j)},(e,t)=>{let{put:n,glass:r,random:i}=e,{u0:a,u1:o,ground:s,roof:c}=t;gr(e,t,ur,`#241a10`);let l=Math.max(1,Math.round((o-a)/2.8)),u=(o-a)/l,d=s+M;for(let e=0;e<l;e++){let t=i.pick([.5,.8,1.2]),o=a+u*(e+.5),s=(u-t)/2;for(let e of[-1,1])n(o+e*(t+s)/2,(d+c)/2,.15,s,c-d,.3,fr,or);n(o,d+.35,.15,t,.7,.3,fr,or),n(o,c-.35,.15,t,.7,.3,fr,or),r(o-t/2,o+t/2,d+.7,c-.7,{width:t,height:3.6,glow:.34});for(let e of[-1,1])n(o+t/2*e,(d+c)/2,.17,.04,c-d-1.4,.32,ur,j)}},(e,t)=>{let{bar:n,glass:r,put:i}=e,{u0:a,u1:o,ground:s,roof:c}=t;gr(e,t,pr,`#e9d9b4`);let l=s+M;r(a,o,l,c);let u=Math.max(2,Math.round((o-a)/1.7)),d=Math.max(2,Math.round((c-l)/2.2)),f=(o-a)/u,p=(c-l)/d;for(let e=0;e<d;e++)for(let t=0;t<u;t++){let[r,i]=(e+t)%2==0?[t,t+1]:[t+1,t];n(a+r*f,l+e*p,a+i*f,l+(e+1)*p,.1,.11,.18,pr)}i((a+o)/2,c-.06,.1,o-a,.14,.2,pr,j)},(e,t)=>{let{put:n,glass:r,random:i}=e,{u0:a,u1:o,ground:s,roof:c}=t;gr(e,t,cr,`#f4f1ea`);let l=s+M,u=Math.max(1,Math.round((c-l)/2.6)),d=(c-l)/u;for(let e=0;e<u;e++){let t=l+d*e,s=i.range(.16,.36);r(a,o,t+.16,t+d,{height:d,width:2.8}),n((a+o)/2,t+.08,s/2,o-a,.16,s,dr,or);for(let e=1;e<=5;e++){let r=t+.16+(d-.16)*e/6;n((a+o)/2,r,s-.03,o-a,.035,.05,lr,j)}for(let e of[a+.05,o-.05])n(e,t+d/2,s/2,.08,d,s,cr,j)}},(e,t)=>{let{bar:n,glass:r,put:i,random:a}=e,{u0:o,u1:s,ground:c,roof:l}=t;gr(e,t,pr,`#f2ead8`),r(o,s,c+M,l);let u=c+M,d=l-u,f=e=>Math.min(s-.12,Math.max(o+.12,e)),p=(e,t,r,i,o)=>{let s=o===0?l-t:Math.min(l-t,d*a.range(.28,.42));if(s<.05)return;let c=f(e+r*s);n(e,t,c,t+s,.14,i,.26,dr),o!==0&&(p(c,t+s-.04,r+a.range(.3,.6),i*.74,o-1),p(c,t+s-.04,r-a.range(.3,.6),i*.74,o-1))},m=Math.max(2,Math.round((s-o)/2.6));for(let e=0;e<m;e++)p(o+(s-o)*(e+.5)/m,u-.1,a.range(-.25,.25),.42,2);i((o+s)/2,l-.1,.14,s-o,.24,.28,dr,A)},(e,t)=>{let{put:n}=e,{u0:r,u1:i,ground:a,roof:o}=t;gr(e,t,ur,`#fff0d2`);let s=a+M,c=Math.max(1,Math.round((i-r)/1.6)),l=(i-r)/c;for(let e=0;e<c;e++)n(r+l*(e+.5),(s+o)/2,.12,l-.03,o-s,.22,ur,sr)}],ei=[`TSUKIMICHI`,`HOSHIAKARI`,`YOIGURE`,`SHIROGANE`,`MINAMO`,`AKANEYA`,`HIDAMARI`,`KOHAKU`,`YUKIAKARI`],ti=(e,t)=>{let n=[];for(let r=0;r<t.length;r++){let[i,a]=t.at(r+.5,.5),o=T(e,i,a),s=o<0?null:e.kind[o],c=o<0?0:e.height[o],l=o<0?0:Math.max(0,e.roof[o]),u=n[n.length-1];u&&u.kind===s&&u.neighbor===l?u.u1=r+1:n.push({u0:r,u1:r+1,kind:s,ground:c,neighbor:l})}return n},ni=(e,t)=>ar(t).some(n=>ti(e,n).some(({kind:e})=>e!==null&&(ir.has(e)||e===`stairs`&&t.x1<=C.decks[0].x0))),ri=({mesh:e},t,{x0:n,z0:r,x1:i,z1:a,roof:o})=>{let s=i-n,c=a-r,l=(n+i)/2,u=(r+a)/2;for(let t of[-1,1])e.box(l,o+.25,u+t*(c/2-.12),s,.5,.24,pr,A),e.box(l+t*(s/2-.12),o+.25,u,.24,.5,c,pr,A);if(Math.min(s,c)<4)return;let d=t.int(2,4),f=l-d*.65,p=u+t.range(-.2,.2)*c;for(let t=0;t<d;t++)e.box(f+t*1.3+.65,o+.55,p,1.05,.9,.85,w(8751244),{...j,metal:.4}),e.lathe([f+t*1.3+.65,o+1,p],[[.34,0],[.34,.06],[0,.03]],14,pr,A);e.box(l,o+.12,p+.75,s-1.2,.1,.1,cr,j)},ii=(e,t,n,r)=>{let{mesh:i,grid:a,light:o}=e,s=n.x1-n.x0,c=n.z1-n.z0,l=(n.x0+n.x1)/2,u=(n.z0+n.z1)/2;i.box(l,(n.roof-1)/2,u,s,n.roof+1,c,w(7170921),or),i.box(l,n.roof+.02,u,s-.4,.05,c-.4,mr,A),ri(e,t,n);let d=_r[r%_r.length],f=ei[r*4%ei.length];for(let r of ar(n)){let i=hr(e,t,r);for(let{u0:e,u1:t,kind:s,ground:c,neighbor:l}of ti(a,r)){if(s!==null&&!rr.has(s)&&s!==`stairs`&&s!==`river`&&t-e>=2){d(i,{u0:e,u1:t,ground:c,roof:n.roof,name:f});for(let n=e+1.5;n<t;n+=3){let[e,t]=r.at(n,.6);o.add(e,c+1.6,t,w(0xffd9a8),.16)}continue}s!==null&&rr.has(s)&&i.put((e+t)/2,c+.5,.2,t-e,1,.4,w(2242604),A);let a=Math.max(c+2,l+.6);if(!(n.roof-a<1.6))for(let r=e+1.4;r<t-.8;r+=2.6)i.glass(r-.5,r+.5,a,n.roof-.8,{width:1,glow:.12})}}},ai=(e,t,n)=>{let{mesh:r,light:i,signs:a}=e,{x0:o,z0:s,x1:c,z1:l,facing:u}=n,d=ar(n).find(e=>e.facing[0]===u[0]&&e.facing[1]===u[1]);if(!d)return;let f=(o+c)/2,p=(s+l)/2,{put:m,glass:h}=hr(e,t,d),g=d.length/2;r.box(f,4,p,c-o,10,l-s,w(7827818),or),h(.4,d.length-.4,.1,7.6,{width:6.4,height:7.5,depth:12,glow:.3,isShop:!1}),m(g,8.3,.08,d.length,1.4,.2,fr,or),r.box(f+1.4,9.35,p,c-o+2.8,.3,l-s+1.6,pr,j),r.box(f+1.4,9.14,p,c-o+2.4,.14,l-s+1.2,w(0x9a6a42),{...A,pattern:E.bark});for(let e=0;e<=13;e++){let t=.3+(d.length-.6)*e/13;m(t,4.5,.32,.3,9,.5,w(0x9a6a42),{...A,pattern:E.bark});let[n,r]=d.at(t,1.2);i.add(n,3,r,w(0xffd6a0),.42)}for(let e of[2.9,5.3])m(g,e,.08,d.length-.6,.08,.12,cr,j);let[_,v]=d.at(g,.76);m(g,6.6,.68,8.4,1.3,.12,pr,j),a.add({text:`灯ヶ丘駅`,background:`transparent`,color:`#fff4dc`},_,6.6,v,7.4,1.2,u)},N=Math.PI*2,oi=Math.PI*(3-Math.sqrt(5)),si=(e,t,n)=>[e[0]+(t[0]-e[0])*n,e[1]+(t[1]-e[1])*n,e[2]+(t[2]-e[2])*n],ci=(e,t)=>[e[0]*t,e[1]*t,e[2]*t],li=(e,t)=>{let n=e.findIndex(([e])=>e>=t);if(n<0)return e[e.length-1][1];if(n===0)return e[0][1];let[r,i]=e[n-1],[a,o]=e[n],s=(t-r)/(a-r);return i+(o-i)*s*s*(3-2*s)},ui=(e,t)=>{for(let n=0;n<e;n++){let r=1-(n+.5)/e*2,i=Math.sqrt(1-r*r),a=n*oi;t(Math.cos(a)*i,r,Math.sin(a)*i,n)}},di=(e,t,n,r,i,a,o,s,c)=>{let{grid:l}=e,u=T(l,t,n);u<0||l.kind[u]===null||l.blocked[u]||l.height[u]!==0||k(e,t,.04,n,r,i,a,o,c,s)},fi=(e,t,n,r,i,a,o,s)=>{let c=Math.max(1,Math.round(t.distanceTo(n)/r));for(let r=0;r<=c;r++){let l=r/c;k(e,t.x+(n.x-t.x)*l,t.y+(n.y-t.y)*l,t.z+(n.z-t.z)*l,i,a,o,s)}},pi={pattern:E.stone,gloss:.12,metal:0},mi={pattern:E.brick,gloss:0,metal:0},hi={pattern:E.siding,gloss:0,metal:0},gi={pattern:E.plank,gloss:0,metal:0},_i={pattern:E.tile,gloss:.25,metal:0},P={pattern:E.plain,gloss:0,metal:0},ea={pattern:E.plain,gloss:.3,metal:0},ta={pattern:E.brushed,gloss:.6,metal:1},F=w(0xcfc4b0),na=w(0xd8cdb8),ra=w(0xb98f4e),ia=w(2763824),aa=w(1913639),oa=w(4008478),sa=w(0xc3cddd),ca=w(9314090),la={plaza:{bodies:[0xb9ad98,0xc2b6a4,0xada08c],finish:pi,roof:w(4872792)},river:{bodies:[8010540,9062965,6566956,7753788],finish:mi,roof:w(3948357)},gallery:{bodies:[0x9a5a40,0xa89274,7293500,9075302],finish:mi,roof:w(3948357)},cathedral:{bodies:[0xaea28e,0xa3947c,0xb5a893],finish:pi,roof:w(5260348)},wisteria:{bodies:[9406588,0x9a9184],finish:P,roof:w(2961462)},garden:{bodies:[9405554,0x9c927e,8747110],finish:pi,roof:w(5260348)},snow:{bodies:[4861986,5585450,4139552],finish:hi,roof:sa},plain:{bodies:[7170146,7827818,6446942],finish:P,roof:w(5066581)}},ua=(e,t,n)=>e===`plaza`?`plaza`:e===`garden`?`garden`:e===`snow`?`snow`:e===`court`?t<0?`cathedral`:`wisteria`:e===`street`?t<-110?`gallery`:n<-50?`river`:`plaza`:`plain`,da=({put:e,bar:t},n,r,i,a,o)=>{for(let t=0;t<7;t++){let o=(t+.5)/7*i,s=i-Math.sqrt(i*i-o*o);if(!(s<.02))for(let t of[-1,1])e(n+t*o,r+i-s/2,.06,i/7+.01,s,.1,a,P)}for(let e=0;e<8;e++){let[a,s]=[e,e+1].map(e=>e/8*Math.PI);t(n+Math.cos(a)*i,r+Math.sin(a)*i,n+Math.cos(s)*i,r+Math.sin(s)*i,.14,.13,.16,o)}},fa=(e,t,n,r,i,a,o,s)=>{let{put:c,glass:l}=e;l(t-r/2,t+r/2,n,n+i,{width:r,height:i,depth:3,glow:a}),c(t,n+i/2,.06,.05,i,.06,o,ea),c(t,n+i*.55,.06,r,.05,.06,o,ea);for(let e of[-1,1])c(t+e*(r/2+.05),n+i/2,.07,.1,i,.12,s,P);c(t,n+i+.1,.09,r+.34,.2,.18,s,P),c(t,n-.07,.12,r+.34,.12,.24,s,P)},pa=({face:e,put:t,world:n,random:r},i,a,o)=>{let[s,c]=e.facing;for(let l=0;l<46;l++){let u=l/46*N,d=o+r.range(-.07,.07),[f,p]=e.at(i+Math.cos(u)*d,.36),m=a+Math.sin(u)*d;t(i+Math.cos(u)*d,m,.27,.17,.17,.14,r.chance(.5)?aa:w(2640175),P),l%2==0&&k(n,f+s*.02,m,p+c*.02,.045,D,1.7,.006,void 0,O.square)}t(i,a-o,.36,.42,.18,.1,ca,P);for(let e of[-.1,.1])t(i+e,a-o-.24,.34,.12,.4,.05,ca,P)},ma=({face:e,world:t},n,r,i,a,o)=>{for(let s=n+o/2;s<r;s+=o){let[n,r]=e.at(s,a);k(t,n,i,r,.05,D,1.8,.012,void 0,O.square)}},ha=(e,t)=>{let{put:n,awning:r,glass:i,shopfront:a,random:o}=e,{u0:s,u1:c,ground:l,roof:u}=t,d=(s+c)/2,f=c-s;a(t,ra,`#2a1d10`);let p=l+4.1,m=u-.75,h=Math.max(1,Math.round(f/3.4)),g=f/h,_=Math.max(1,Math.round((m-p)/3)),v=(m-p)/_,y=o.pick([ca,w(2046510),w(2371658)]);for(let t=0;t<h;t++){let a=s+g*(t+.5);r(a-g/2+.3,a+g/2-.3,p-.75,1.05,y);for(let t=0;t<_;t++){let r=p+v*t+.6,s=g*.28,c=t===_-1,l=v-1-(c?s*.3:0),u=o.chance(.55)?.3:.08;i(a-s,a+s,r,r+l,{width:s*2,height:l,depth:4,glow:u}),n(a,r+l/2,.06,.06,l,.07,ra,ta),n(a,r+l*.45,.06,s*2,.06,.07,ra,ta),n(a,r-.1,.14,s*2+.4,.2,.28,F,P),c&&l>s*1.6?da(e,a,r+l-s,s,F,na):n(a,r+l+.1,.1,s*2+.3,.2,.2,F,P);for(let e of[-1,1])n(a+e*s,r+l/2,.08,.1,l,.14,F,P)}}for(let t=0;t<=h;t++){let r=Math.min(c-.24,Math.max(s+.24,s+g*t));n(r,(p+m)/2,.16,.44,m-p,.32,F,pi),n(r,l+1.9,.18,.5,3.8,.36,F,pi),n(r,m-.18,.21,.62,.3,.42,na,P),t>0&&t<h&&t%2==1&&pa(e,r,p+1.5,.52)}n(d,p+.12,.22,f,.24,.44,na,P),n(d,m+.1,.24,f,.2,.48,na,P),n(d,m+.32,.34,f,.24,.68,F,P),n(d,m+.6,.3,f,.32,.6,na,P),ma(e,s,c,m-.03,.5,.22)},ga=(e,t)=>{let{put:n,glass:r,awning:i,sign:a,random:o}=e,{u0:s,u1:c,ground:l,roof:u,name:d}=t,f=(s+c)/2,p=c-s,m=l+3.2,h=o.pick([w(2046771),w(2306378),w(4857634),w(2827810)]);n(f,l+.35,.09,p-.3,.7,.18,h,ea),r(s+.3,c-.3,l+.7,m-.5,{width:3.6,height:2.7,depth:5,glow:.38,isShop:!0}),n(f,m-.25,.12,p-.2,.5,.24,h,ea),n(f,m+.04,.18,p-.1,.1,.36,h,ea);let g=Math.max(1,Math.round(p/1.7));for(let e=0;e<=g;e++)n(s+.22+(p-.44)*e/g,l+1.5,.1,.12,3,.2,h,ea);n(f,m-1.1,.09,p-.4,.06,.12,h,ea),a(f,m-.25,.25,.2,d,`#ecd9b0`),o.chance(.6)&&i(s+.4,c-.4,m-.55,1.2,o.pick([ca,w(2771514),w(9075292)]));let _=Math.max(1,Math.round((u-m-.8)/2.9)),v=(u-.7-m)/_,y=Math.max(1,Math.round(p/2.3));for(let t=0;t<_;t++)for(let n=0;n<y;n++){let r=s+p*(n+.5)/y,i=Math.min(1.75,v-.9);fa(e,r,m+v*t+.6,.95,i,o.chance(.35)?.3:.06,na,na)}for(let[e,t]of[[u-.5,.1],[u-.3,.18],[u-.1,.26]])n(f,e,t/2,p,.2,t,w(5913134),mi);for(let t of[s+.22,c-.22]){n(t,m-.75,.3,.16,.26,.16,ra,ta);let[r,i]=e.face.at(t,.42);k(e.world,r,m-.78,i,.07,D,1.7,.12)}},_a=(e,t)=>{let{put:n,random:r}=e,{u0:i,u1:a,ground:o,roof:s}=t,c=(i+a)/2,l=a-i,u=Math.max(2,Math.round((s-o-.7)/3.1)),d=(s-o-.7)/u,f=Math.max(1,Math.round(l/2.5)),p=r.pick([w(3885640),w(4864560),w(4608090)]);n(c,o+.4,.07,l,.8,.14,w(8747626),pi);for(let t=0;t<u;t++){let a=o+d*t;t>0&&n(c,a,.08,l,.18,.16,F,P);for(let o=0;o<f;o++){let s=i+l*(o+.5)/f,c=Math.min(1.9,d-1);fa(e,s,a+.75,.95,c,r.chance(.16)?.2:.03,na,F);for(let e of[-1,1])n(s+e*.83,a+.75+c/2,.07,.42,c,.06,p,hi);if(t===1){n(s,a+.55,.32,1.7,.08,.6,F,P),n(s,a+1.35,.6,1.7,.04,.04,ia,ta);for(let e=0;e<=10;e++)n(s-.85+e*.17,a+.95,.6,.025,.8,.025,ia,ta)}}}for(let e of[i+.2,a-.2])for(let t=o+.9;t<s-1;t+=.9)n(e,t,.06,.4,.42,.12,F,P);n(c,s-.45,.18,l,.2,.36,F,P),n(c,s-.2,.28,l,.3,.56,na,P),n(c,o+.3,.42,l-.4,.6,.5,aa,P)},eo={plaza:ha,river:ga,gallery:ga,cathedral:_a,wisteria:(e,t)=>{let{put:n,glass:r,awning:i,random:a}=e,{u0:o,u1:s,ground:c,roof:l}=t,u=(o+s)/2,d=s-o,f=c+3;r(o+.2,s-.2,c+.5,f-.4,{width:3,height:2.6,depth:3,glow:.12}),n(u,c+.25,.1,d,.5,.2,oa,gi),n(u,f-.2,.1,d,.4,.2,oa,hi);let p=Math.round(d/.17);for(let e=0;e<=p;e++)n(o+d*e/p,c+1.55,.1,.055,2.2,.07,oa,P);n(u,c+1.4,.13,d,.07,.06,oa,P);let m=Math.max(1,Math.round(d/3));for(let e=0;e<=m;e++)n(Math.min(s-.1,Math.max(o+.1,o+d*e/m)),(c+l)/2,.09,.2,l-c,.18,oa,gi);i(o,s,f+.55,1.15,w(3356220),_i);for(let e=f+1.3;e<l-1.6;e+=2.9)for(let t=0;t<m;t++){let i=o+d*(t+.5)/m,s=Math.min(1.7,d/m-.7);if(!(s<.5)){r(i-s/2,i+s/2,e,e+.95,{width:s,height:.95,depth:3,glow:a.chance(.4)?.16:.03});for(let t=0;t<=s/.15;t++)n(i-s/2+t*.15,e+.47,.07,.06,1,.1,oa,P)}}i(o,s,l+.25,1,w(3356220),_i)},garden:_a,snow:(e,t)=>{let{put:n,random:r}=e,{u0:i,u1:a,ground:o,roof:s}=t,c=(i+a)/2,l=a-i;n(c,o+.45,.1,l,.9,.2,w(7301734),pi);let u=Math.max(1,Math.round(l/2.7));for(let t=o+1.3;t<s-2;t+=3)for(let a=0;a<u;a++){let o=i+l*(a+.5)/u;fa(e,o,t,1.05,1.25,r.chance(.3)?.26:.04,na,w(9075304)),n(o,t-.02,.2,1.4,.1,.32,sa,P)}for(let e of[i+.13,a-.13])n(e,(o+s)/2,.1,.26,s-o,.2,w(3022615),gi);n(c,s-.1,.4,l,.2,.8,w(3022615),hi),n(c,s+.14,.36,l,.3,.84,sa,P);for(let e=i+.5;e<a-.3;e+=r.range(.5,1.1))n(e,s-.02,.76,r.range(.3,.6),r.range(.08,.24),.08,sa,P);n(c,o+.16,.5,l,.32,.8,sa,P)},plain:({put:e,glass:t},{u0:n,u1:r,ground:i,roof:a})=>{e((n+r)/2,i+.5,.2,r-n,1,.4,aa,P);for(let e=n+1.4;e<r-.8;e+=2.6)t(e-.5,e+.5,i+2.2,a-.9,{width:1,height:2.6,glow:.05})}},to=[`KAWABE COFFEE`,`YUKIDOKE`,`MATSUBA`,`AKARI-YA`,`KOMOREBI`,`NAGOMI`,`HOTARU`,`TSUMUGI`,`KANADE`],no=(e,t,n,r)=>{let{mesh:i,grid:a,light:o}=e,s=n.x1-n.x0,c=n.z1-n.z0,l=(n.x0+n.x1)/2,u=(n.z0+n.z1)/2,d=ar(n).map(e=>({face:e,runs:ti(a,e)})),f=({kind:e,u0:t,u1:n},r)=>ua(e,...r((t+n)/2,.5)),p=la[d.flatMap(({face:e,runs:t})=>t.map(t=>f(t,e.at))).find(e=>e!==`plain`)??`plain`],m=w(t.pick(p.bodies));i.box(l,(n.roof-1)/2,u,s,n.roof+1,c,m,p.finish),i.box(l,n.roof+.04,u,s-.3,.1,c-.3,p.roof,P);for(let e of[-1,1])i.box(l,n.roof+.22,u+e*(c/2-.12),s,.44,.24,m,p.finish),i.box(l+e*(s/2-.12),n.roof+.22,u,.24,.44,c,m,p.finish);if(Math.min(s,c)>4){let e=l+t.range(-.2,.2)*s,r=u+t.range(-.2,.2)*c;i.box(e,n.roof+.7,r,1.1,1.4,.8,m,p.finish),i.box(e,n.roof+1.45,r,1.3,.14,1,p.roof,P)}let h=to[r%to.length];for(let{face:r,runs:i}of d){let a=hr(e,t,r);for(let e of i){let{u0:t,u1:i,kind:s,ground:c,neighbor:l}=e,u={u0:t,u1:i,ground:c,roof:n.roof,name:h};if(s!==null&&s!==`stairs`&&s!==`river`&&i-t>=2){if(eo[f(e,r.at)](a,u),rr.has(s))continue;for(let e=t+1.5;e<i;e+=3){let[t,n]=r.at(e,.6);o.add(t,c+1.6,n,w(0xffd2a0),.2)}continue}let d=Math.max(c+2,l+.6);if(!(n.roof-d<1.8||s===null&&l===0))for(let e=t+1.4;e<i-.8;e+=2.6)a.glass(e-.45,e+.45,d,Math.min(d+1.5,n.roof-.5),{width:.9,glow:.05})}}},ro=e=>{let t=e>>>0,n=()=>{t=t+0x6d2b79f5>>>0;let e=t;return e=Math.imul(e^e>>>15,e|1),(((e^=e+Math.imul(e^e>>>7,e|61))^e>>>14)>>>0)/4294967296},r=(e,t)=>e+(t-e)*n();return{next:n,range:r,int:(e,t)=>Math.floor(r(e,t+1)),pick:e=>e[Math.floor(n()*e.length)],chance:e=>n()<e}},io=34,ao=3.2,oo=e=>{let t=e.width*e.depth,n=new Int16Array(t).fill(-1),r=new Int32Array(t).fill(-1),i=[];for(let a=0;a<t;a++)e.kind[a]!==null&&(n[a]=0,r[a]=a,i.push(a));for(let a=0;a<i.length;a++){let o=i[a],s=o%e.width,c=[s>0?o-1:-1,s<e.width-1?o+1:-1,o-e.width,o+e.width];for(let e of c)e<0||e>=t||n[e]>=0||(n[e]=n[o]+1,r[e]=r[o],i.push(e))}return{distance:n,origin:r}},so=e=>{let{grid:t,random:n}=e,{distance:r,origin:i}=oo(t),a=new Uint8Array(r.length),o=(e,n)=>{if(e<0||n<0||e>=t.width||n>=t.depth)return!1;let i=n*t.width+e;return t.kind[i]===null&&!a[i]&&r[i]<=io&&t.roof[i]<0},s=(e,t)=>e<t+4?Math.min(e,t+4):t,c=[];for(let e=0;e<t.depth;e++)for(let l=0;l<t.width;l++){if(!o(l,e))continue;let u=i[e*t.width+l],d=t.kind[u]??`street`,f=1;for(;f<16&&o(l+f,e);)f++;let p=s(f,n.int(6,10)),m=e=>Array.from({length:p},(e,t)=>t).every(t=>o(l+t,e)),h=1;for(;h<16&&m(e+h);)h++;let g=s(h,n.int(6,10)),_=io;for(let n=0;n<g;n++)for(let i=0;i<p;i++){let o=(e+n)*t.width+l+i;a[o]=1,_=Math.min(_,r[o])}let v=C.maxBuildingHeight,y=_>1?n.range(.8,1.2):n.range(.5,1),b=Math.max(2,Math.round(v*y/ao))*ao+.8,x={x0:l+t.minX,z0:e+t.minZ,x1:l+p+t.minX,z1:e+g+t.minZ,kind:d,roof:b};c.push(x);for(let n=0;n<g;n++)for(let r=0;r<p;r++)t.roof[(e+n)*t.width+l+r]=b}return c},co=e=>{let{grid:t}=e,{station:n}=C;for(let e=n.z0;e<n.z1;e++)for(let r=n.x0;r<n.x1;r++){let n=T(t,r+.5,e+.5);n>=0&&(t.roof[n]=10)}let r=so(e),i=ro(C.seed+70),a=ro(C.seed+90),o=0;for(let[n,s]of r.entries())ni(t,s)?ii(e,i,s,o++):no(e,a,s,n);ai(e,i,n)},lo=e=>{let{random:t,solid:n,glow:r}=e;for(let e=0;e<190;e++){let i=e/190*Math.PI*2+t.range(-.02,.02),a=t.range(1,1.7),o=Math.cos(i)*225*a,s=Math.sin(i)*180*a,c=t.range(9,18),l=t.range(9,18),u=t.range(20,70);n.add(o,u/2-1,s,c,u+2,l,w(3752282));for(let e=5;e<u-2;e+=3.4)for(let n=0;n<4;n++){if(!t.chance(.4))continue;let i=w(t.pick([0xffcf90,0xffe2b8,0xcfe0ff]),t.range(.25,.55)),a=(n-1.5)*.22;t.chance(.5)?r.add(o-c/2*Math.sign(o),e,s+a*l,.2,1.2,1.4,i):r.add(o+a*c,e,s-l/2*Math.sign(s),1.4,1.2,.2,i)}u>46&&r.add(o,u+1.5,s,.7,.7,.7,[2.4,.12,.1])}},uo=w(0xf0c8a4),fo=new d(1,0,0),po=new d(0,1,0),I=(e,t,n,r,i)=>({size:e,pivot:t,offset:n,swing:r,color:i}),mo=()=>{let e=w(0xc89a62),t=w(0xb5874f),n=w(0xc4262e),r=w(3810328),i=w(4860958),a=w(2368042);return[I([.15,.34,.16],[-.1,.72,0],[0,-.3,0],.55,a),I([.15,.34,.16],[.1,.72,0],[0,-.3,0],-.55,a),I([.17,.32,.22],[-.1,.72,0],[0,-.56,.02],.55,i),I([.17,.32,.22],[.1,.72,0],[0,-.56,.02],-.55,i),I([.42,.42,.27],[0,1.12,0],[0,0,0],0,e),I([.48,.22,.33],[0,.84,0],[0,0,0],0,e),I([.54,.2,.38],[0,.65,0],[0,0,0],0,t),I([.44,.06,.29],[0,.96,0],[0,0,0],0,t),I([.13,.5,.15],[-.27,1.3,0],[0,-.23,0],-.45,e),I([.13,.5,.15],[.27,1.3,0],[0,-.23,0],.45,e),I([.11,.1,.12],[-.27,1.3,0],[0,-.52,0],-.45,w(0xf2ece4)),I([.11,.1,.12],[.27,1.3,0],[0,-.52,0],.45,w(0xf2ece4)),I([.36,.13,.34],[0,1.37,0],[0,0,0],0,n),I([.12,.46,.05],[.09,1.34,-.19],[0,-.21,0],.12,n),I([.3,.3,.3],[0,1.57,.01],[0,0,0],0,uo),I([.34,.12,.34],[0,1.72,0],[0,0,0],0,r),I([.34,.5,.1],[0,1.53,-.15],[0,0,0],0,r),I([.05,.36,.24],[-.165,1.56,-.05],[0,0,0],0,r),I([.05,.36,.24],[.165,1.56,-.05],[0,0,0],0,r),I([.05,.05,.02],[-.07,1.57,.165],[0,0,0],0,a),I([.05,.05,.02],[.07,1.57,.165],[0,0,0],0,a)]},ho=e=>{let t=w(e.pick([2830658,5917246,9211798,6958904,3493951,0xc8b89a,2039844,4874112])),n=w(e.pick([2106156,3356746,4866104])),r=w(e.pick([1840660,3022615,5519402])),i=w(e.pick([0xd8d2c4,0xb83a3a,3829413,0xd9a441,4946522])),a=e.chance(.3)?i:r;return[I([.17,.68,.2],[-.11,.72,0],[0,-.36,0],.55,n),I([.17,.68,.2],[.11,.72,0],[0,-.36,0],-.55,n),I([.46,.78,.28],[0,1.02,0],[0,0,0],0,t),I([.14,.6,.17],[-.3,1.36,0],[0,-.27,0],-.45,t),I([.14,.6,.17],[.3,1.36,0],[0,-.27,0],.45,t),I([.34,.12,.32],[0,1.43,0],[0,0,0],0,i),I([.3,.28,.3],[0,1.62,0],[0,0,0],0,uo),I([.34,.14,.34],[0,1.76,-.01],[0,0,0],0,a),I([.34,.26,.1],[0,1.62,-.14],[0,0,0],0,r)]},go=(e,t)=>{let n=w(e.pick([0xd8cdb8,8007220,3493951,4874112])),r=w(e.pick([2106156,3356746,4866104])),i=w(e.pick([1840660,3022615,5519402])),a=w(e.pick([0xb8282e,0xe4dccb,3103296])),o=w(0xf2ece4),s=(e,t)=>{let r=[e*.3,1.15,0];return[I([.14,.32,.17],[e*.3,1.36,0],[0,-.13,0],0,n),I([.12,.12,.3],r,[0,0,.18],t,n),I([.13,.13,.04],r,[0,0,.32],t,o),I([.1,.1,.1],r,[0,0,.38],t,uo)]};return[I([.17,.68,.2],[-.11,.72,0],[0,-.36,0],0,r),I([.17,.68,.2],[.11,.72,0],[0,-.36,0],0,r),I([.46,.78,.28],[0,1.02,0],[0,0,0],0,n),I([.34,.36,.02],[0,1.2,.15],[0,0,0],0,t),I([.49,.46,.31],[0,.8,0],[0,0,0],0,t),...s(-1,.07),...s(1,.24),I([.34,.1,.31],[0,1.44,0],[0,0,0],0,o),I([.3,.28,.3],[0,1.62,0],[0,0,0],0,uo),I([.34,.26,.1],[0,1.62,-.14],[0,0,0],0,i),I([.35,.08,.35],[0,1.75,-.01],[0,0,0],0,o),I([.32,.12,.32],[0,1.84,-.01],[0,0,0],0,a),I([.1,.1,.1],[0,1.94,-.01],[0,0,0],0,o)]},_o=(e,t)=>{let n=e.reduce((e,t)=>e+t.parts.length,0),r=new s(new ie(1,1,1),t,n);r.instanceMatrix.setUsage(p),r.frustumCulled=!1;let i=new oe,a=0;for(let t of e)for(let e of t.parts)r.setColorAt(a++,i.setRGB(e.color[0],e.color[1],e.color[2]));let o=new m,c=new m,l=new m,u=new ae,f=new ae,h=new d,g=new d,_=new d(1,1,1),v=new ae;return{mesh:r,update:()=>{let t=0;for(let{parts:n,pose:i,isHidden:a}of e){u.setFromAxisAngle(po,i.heading),o.compose(h.set(i.x,i.y,i.z),u,g.setScalar(a?0:i.scale));let e=Math.sin(i.phase)*i.stride;for(let i of n)f.setFromAxisAngle(fo,e*i.swing),c.compose(h.set(i.pivot[0],i.pivot[1],i.pivot[2]),f,_),l.compose(h.set(i.offset[0],i.offset[1],i.offset[2]),v,g.set(i.size[0],i.size[1],i.size[2])),r.setMatrixAt(t++,c.premultiply(o).multiply(l))}r.instanceMatrix.needsUpdate=!0},dispose:()=>{r.geometry.dispose(),r.dispose()}}},es=new Map([[`b`,w(0xc8641e)],[`c`,w(0xffdca8)],[`e`,w(2780415)],[`g`,w(0xffae30)],[`i`,w(4892927)],[`o`,w(0xff6a14)],[`q`,w(2681052)],[`r`,w(0xff2018)],[`s`,w(0xffa478)],[`w`,w(0xe6f0ff)],[`y`,w(0xffd61e)]]),ts=.4,L=(e,t,n)=>({size:[e[0].length,e.length,t],cell:(t,r,i)=>{let a=e[r]?.[t]??`.`;if(a===`.`)return null;let o=es.get(i>0&&n?n:a);return o?i>0&&n?ci(o,ts):o:null}}),ns=()=>({root:new S,drones:[],light:1}),rs=(e,[t,n,r])=>{let i=new S;return i.position.set(t,n,r),e.add(i),i},R=({drones:e},t,n,{size:[r,i,a],cell:o},[s,c,l=(a-1)/2])=>{let u=rs(t,n),f=(e,t,n)=>e>=0&&t>=0&&n>=0&&e<r&&t<i&&n<a&&o(e,t,n)!==null;for(let t=0;t<i;t++)for(let n=0;n<r;n++)for(let r=0;r<a;r++){let i=o(n,t,r);i&&(f(n-1,t,r)&&f(n+1,t,r)&&f(n,t-1,r)&&f(n,t+1,r)&&f(n,t,r-1)&&f(n,t,r+1)||e.push({joint:u,at:new d(n-s,c-t,l-r),color:i}))}return u},is=(e,t,{front:n,hind:r,y:i,z:a},o,s,c)=>[n,r].flatMap((n,r)=>[a,-a].map((a,l)=>{let u=(o[0].length-1)/2,d=R(e,t,[n,i,a],L(o,c),[u,0]);return{upper:d,lower:R(e,d,[0,-o.length,0],L(s,c),[u,0]),phase:r*Math.PI+l*.6}})),as=(e,t)=>{for(let{upper:n,lower:r,phase:i}of e)n.rotation.z=.6*Math.sin(t+i),r.rotation.z=-.55-.55*Math.cos(t+i)},os=w(0xff2430),ss=w(0xffb83c),cs=w(0xfff2d0),ls=[`bbb.`,`bebb`,`bbbb`],us=[`bbb.`,`bebr`,`bbbb`],ds=[`g.g.g`,`g.g.g`,`.ggg.`,`..g..`],fs=(e,t,n)=>{let r=R(e,t,[0,0,0],L([`bbbbbbbb`,`bbbbbbbb`,`bbbbbbbb`,`wcccccc.`],3),[4,2]),i=R(e,r,[3,2,0],L([`bb`,`bb`,`cc`,`cc`],2),[.5,3]);i.rotation.z=-.5;let a=R(e,i,[0,4,0],L(n,2),[.5,2]);a.rotation.z=.3;for(let t of[1,-1])R(e,a,[0,3,t],L(ds,1),[2,3]).rotation.x=t*.4;return{body:r,legs:is(e,r,{front:2.5,hind:-3.5,y:-2,z:1},[`b`,`b`,`b`],[`b`,`b`,`c`],1)}},ps=[`gg.............`,`rgg..........gg`,`rrrr........gg.`,`rrrrrrrrrrrrrg.`,`rrrrrrrrrrrrrr.`,`rggggggggggggr.`,`.rrrrrrrrrrrr..`,`..g.......g...g`,`ggggggggggggggg`],ms=[`..ww.`,`..rr.`,`.rrrr`,`.ssss`,`.ssww`,`rrrww`,`rrrrr`,`rgggr`],hs=4,gs=(e,t)=>e===hs||t===hs?ss:os,_s={size:[9,7,9],cell:(e,t,n)=>e===0||n===0||e===8||n===8||t===6?gs(e,n):null},ec=[3,5,7],tc=e=>({size:[e,e,e],cell:(t,n,r)=>t===(e-1)/2||r===(e-1)/2?ss:os}),nc={size:[9,2,9],cell:(e,t,n)=>gs(e,n)},rc=new Map([[`M`,[`##....##`,`###..###`,`########`,`##.##.##`,`##.##.##`,`##....##`,`##....##`,`##....##`]],[`E`,[`######`,`######`,`##....`,`#####.`,`#####.`,`##....`,`######`,`######`]],[`R`,[`#####.`,`######`,`##..##`,`##..##`,`#####.`,`####..`,`##.##.`,`##..##`]],[`Y`,[`##..##`,`##..##`,`##..##`,`.####.`,`..##..`,`..##..`,`..##..`,`..##..`]],[`C`,[`.####.`,`######`,`##..##`,`##....`,`##....`,`##..##`,`######`,`.####.`]],[`H`,[`##..##`,`##..##`,`##..##`,`######`,`######`,`##..##`,`##..##`,`##..##`]],[`I`,[`##`,`##`,`##`,`##`,`##`,`##`,`##`,`##`]],[`S`,[`.#####`,`######`,`##....`,`#####.`,`.#####`,`....##`,`######`,`#####.`]],[`T`,[`######`,`######`,`..##..`,`..##..`,`..##..`,`..##..`,`..##..`,`..##..`]],[`A`,[`.####.`,`######`,`##..##`,`##..##`,`######`,`######`,`##..##`,`##..##`]]]),ic=.8,ac=2,oc=[{text:`MERRY`,y:8.4,color:cs},{text:`CHRISTMAS`,y:-.4,color:ss}],sc=[[`...w...`,`.w.w.w.`,`..iwi..`,`wwwiwww`,`..iwi..`,`.w.w.w.`,`...w...`],[`..g..`,`.ggg.`,`.ggg.`,`ggggg`,`ggggg`,`..r..`],[`...y...`,`...y...`,`yyyyyyy`,`.yyyyy.`,`..yyy..`,`.yy.yy.`,`.y...y.`],[`.wrr.`,`rr.ww`,`ww.rr`,`...ww`,`...rr`,`...ww`,`...rr`]],cc=14,lc=[[-100,-4,-10],[-45,0,6],[0,3,14],[32,7,6],[42,10,-12],[28,13,-32],[0,9,-38],[-30,5,-32],[-42,3,-12],[-30,0,8],[0,-1,14],[32,4,6],[42,9,-12],[26,14,-28],[-4,17,-22],[-32,11,-28],[-44,6,-12],[-32,3,8],[-10,1,12],[40,8,0],[140,34,-10]],uc=new fe(lc.map(([e,t,n])=>new d(e,t,n)),!1,`centripetal`);uc.arcLengthDivisions=(lc.length-1)*40;var dc=uc.getLength(),fc=26,pc=[16,30],mc=1.5,hc=uc.getLengths()[720]/fc-mc,gc=2.8,_c=.6,el=(e,t)=>{let n=e=>{let{x:t,y:n,z:r}=uc.getTangentAt(Math.min(1,Math.max(0,e/dc)));return{yaw:Math.atan2(-r,t),pitch:Math.atan2(n,Math.hypot(t,r))}};uc.getPointAt(Math.min(1,Math.max(0,t/dc)),e.position);let{yaw:r,pitch:i}=n(t),a=n(t+4).yaw-n(t-4).yaw,o=Math.min(_c,Math.max(-.6,-Math.atan2(Math.sin(a),Math.cos(a))*1.4));e.rotation.set(o,r,i,`YZX`)},z={grow:2.8,shake:5.7,open:7.5,hush:11.5,dark:11.8,text:12.8,props:15.8,end:23.5,gone:23.8},tl=.8,nl=.13,rl=.28,il=hc+z.gone+3,al=(e,t,n)=>li([[t,1],[n,0]],e),ol=e=>e<0?0:Math.min(1,e/.12)*(1.1+1.3*Math.exp(-e*4)),sl=8,cl=14,ll=.35,ul=2.4,dl=()=>Array.from({length:sl},(e,t)=>{let n=ns();for(let e=0;e<cl;e++){let r=(e+t%2*.5)/cl*N,i=new d(Math.cos(r),0,Math.sin(r));n.drones.push({joint:n.root,at:i,color:t%2?cs:ss})}return n}),fl=()=>oc.flatMap(({text:e,y:t,color:n})=>{let r=[...e].map(e=>rc.get(e)??[`#`]),i=-r.reduce((e,t)=>e+t[0].length+ac,-2)/2;return r.map(e=>{let r=ns(),a={size:[e[0].length,e.length,1],cell:(t,r)=>e[r]?.[t]===`#`?n:null};return R(r,r.root,[0,0,0],a,[(e[0].length-1)/2,(e.length-1)/2]),r.root.position.set((i+e[0].length/2)*ic,t,0),r.root.scale.setScalar(ic),i+=e[0].length+ac,r})}),pl=()=>Array.from({length:cc},(e,t)=>{let n=ns(),r=sc[t%sc.length];R(n,n.root,[0,0,0],L(r,1),[(r[0].length-1)/2,(r.length-1)/2]);let i=t*5%cc/cc*N;return{puppet:n,home:new d(Math.cos(i)*38,4+Math.sin(i)*15,5*Math.sin(i))}}),ml=()=>{let e=ns(),t=rs(e.root,[0,0,0]);R(e,t,[0,-3,0],L(ps,5),[7,4]),R(e,t,[2.5,-1,0],L(ms,3),[2,7]);let n=rs(t,[-3.5,-1,0]),r=[ls,us].map((t,n)=>{let r=rs(e.root,[0,0,0]);return{rider:r,ahead:pc[n],...fs(e,r,t)}}),i=Array.from({length:12},(t,n)=>{let r=rs(e.root,[0,0,0]);return R(e,r,[0,-1,2],L([`g`],1),[0,0]),{rider:r,ahead:8+n*2}}),a=ns();R(a,a.root,[0,0,0],_s,[hs,3]);let o=R(a,a.root,[0,4,-4],nc,[hs,1,8]);R(a,o,[0,2,hs],L([`gg.gg`,`.ggg.`],1),[2,1]);let s=ec.map(e=>{let t=ns(),n=(e-1)/2;return R(t,t.root,[0,1,0],tc(e),[n,n]),t}),c=dl(),l=fl(),u=pl(),d=e=>{let n=e*fc;el(t,n);for(let{rider:e,ahead:t}of[...r,...i])el(e,n+t);t.updateMatrix()};d(hc+mc);let f=n.position.clone().applyMatrix4(t.matrix),p=t.rotation.y,m=uc.getTangentAt(fc*(hc+mc)/dc).multiplyScalar(fc),h=(t,n)=>{let i=n*7;r.forEach(({body:e,legs:t},n)=>{as(t,i+n*1.2),e.position.y=.5*Math.sin(i+n*1.2)});let a=t+mc;d(a);let o=li([[0,0],[.4,1]],t),s=li([[2.6,1],[4.2,0]],t-hc);e.light=o*s},g=(e,t,n,r)=>{let i=1-r;return e*i*i*(1+2*r)+t*gc*r*i*i+n*r*r*(3-2*r)},_=e=>{let{root:r}=a;if(e<0){r.position.copy(n.position).applyMatrix4(t.matrix),r.rotation.copy(t.rotation),r.scale.setScalar(1);return}let i=Math.min(1,e/gc);r.position.set(g(f.x,m.x,0,i),g(f.y,m.y,-3,i)-4*Math.sin(i*Math.PI)**2,g(f.z,m.z,0,i)),r.scale.setScalar(li([[z.grow,1],[z.grow+tl*3,1.9]],e));let o=li([[0,p],[5.5,N+.55]],e),s=e>z.shake&&e<z.open;r.rotation.set(0,o,s?.06*Math.sin((e-z.shake)*N*4):0,`XYZ`)},v=t=>{_(t);let{position:n,rotation:r,scale:i}=a.root,c=t<z.grow?0:Math.floor((t-z.grow)/tl)+1;s.forEach((a,o)=>{a.root.position.copy(n),a.root.rotation.copy(r),a.root.scale.copy(i),a.light=o===c?t<0?e.light:1:0});let l=t>z.shake&&t<z.open?.1*Math.abs(Math.sin((t-z.shake)*N*2)):0;o.rotation.x=li([[z.open,0],[z.open+.9,-2]],t)-l,a.light=c<ec.length?0:(1+l*6)*al(t,z.hush,z.dark)},y=e=>{c.forEach(({root:t},n)=>{let r=(e-z.open-.4-n*ll)/ul,i=r>0&&r<1;t.position.set(0,5+21*r,0),t.scale.setScalar(4+13*Math.max(0,r)),t.rotation.y=.55+r*1.2,c[n].light=i?Math.min(1,r*6,(1-r)*3)*1.3*al(e,z.hush,z.dark):0})},b=e=>{let t=al(e,z.end,z.gone);l.forEach((n,r)=>{n.light=ol(e-z.text-r*nl)*t}),u.forEach(({puppet:n,home:r},i)=>{let{root:a}=n;n.light=ol(e-z.props-i*rl)*t,a.position.set(r.x+.9*Math.cos(e*.8+i),r.y+.9*Math.sin(e*1.1+i*2),r.z),a.rotation.y=.6*Math.sin(e*1.4+i),a.rotation.z=.25*Math.sin(e*.9+i*1.7)})};return{puppets:[e,...s,a,...c,...l,...u.map(({puppet:e})=>e)],pose:e=>{let t=e%il,n=t-hc;h(t,e),v(n),y(n),b(n)}}},hl=.25,gl=[0,0,0],_l=({spots:e,tints:t,blinks:n})=>{let r=ro(1),i=(e,t,n,r)=>{for(let i=0;i<t;i++){let a=e[n*t+i];e[n*t+i]=e[r*t+i],e[r*t+i]=a}};for(let a=e.length/4-1;a>0;a--){let o=r.int(0,a);i(e,4,a,o),i(t,3,a,o),i(n,4,a,o)}},eu=(e,t)=>{_l(e);let{spots:n,tints:o,blinks:s}=e,c=new a;c.setAttribute(`position`,new u([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],3)),c.setIndex([0,1,2,0,2,3]),c.setAttribute(`spot`,new r(new Float32Array(n),4)),c.setAttribute(`tint`,new r(new Float32Array(o),3)),c.setAttribute(`blink`,new r(new Float32Array(s),4)),c.instanceCount=n.length/4;let l=[];for(let e=0;e<n.length;e+=4)l.push(new d(n[e],n[e+1],n[e+2]));let f=new me().setFromPoints(l);return f.radius+=1,c.boundingSphere=f,{mesh:new i(c,t),geometry:c,count:n.length/4}},tu=()=>{let e=new Map;return{add:(t,n,r,i,a,o,s=gl,c=O.none)=>{let l=ot(t,r),u=e.get(l)??{spots:[],tints:[],blinks:[]};e.set(l,u),u.spots.push(t,n,r,i),u.tints.push(a[0]*o,a[1]*o,a[2]*o),u.blinks.push(s[0],s[1],s[2],c)},build:t=>{let n=new S,r=[...e.values()].map(e=>eu(e,t));for(let{mesh:e}of r)n.add(e);return{group:n,thin:(e,t)=>{for(let{geometry:n,count:i}of r){let{boundingSphere:r}=n,a=r?r.distanceToPoint(e):0,o=Math.min(1,Math.max(hl,70/Math.max(1,a)));n.instanceCount=Math.ceil(i*o*t)}}}}}},{x:nu,z:ru,rx:iu,rz:au}=C.wisteria,ou=2.4,su=20,cu=e=>e.toFixed(4),lu=(e,t,n,r=0)=>t+Math.hypot(e,n)+r*ou,uu=(e,t)=>lu(e,su,t),du=`
  // 立ち上がりも引き際もなだらかにして、点滅に見せない
  float swell(float path) {
    float wave = 0.5 + 0.5 * cos((path - clock * ${cu(5.5)}) * ${cu(N/44)});
    return wave * wave;
  }
  // 電球の色。波の来ていない所も、花の色が分かる明るさを保つ
  vec3 pulseBulb(vec3 color, float path) {
    float lift = swell(path);
    float level = max(color.r, max(color.g, color.b));
    vec3 white = vec3(${an.map(cu).join(`, `)}) * level;
    // 紫の花は明るいと白っぽく見えるので、桃色の花より色を濃く、少し暗くする
    float violet = smoothstep(0.0, 0.5, (color.b - color.r) / max(level, 0.0001));
    vec3 deep = color * mix(vec3(1.0), vec3(0.82, 0.45, 0.8), violet);
    return mix(deep, white, lift * 0.16 * (1.0 - violet)) * (0.58 + 0.72 * lift);
  }
  // 床や人を照らす光に掛ける倍率。藤棚の外では1
  float pulseAt(vec2 spot) {
    vec2 away = spot - vec2(${cu(nu)}, ${cu(ru)});
    float edge = length(away / vec2(${cu(iu)}, ${cu(au)}));
    if (edge > 1.15) return 1.0;
    float lit = 0.76 + 0.64 * swell(length(away) + ${cu(su)});
    return mix(lit, 1.0, smoothstep(0.95, 1.15, edge));
  }
`,{x0:fu,x1:pu,z:mu,radius:hu,wall:gu}=C.tunnel,B=e=>e.toFixed(4),_u=`
  uniform float clock;
  
  // x は1本だけある白い帯、y は残りの青い帯の明るさ
  vec2 ribbons(vec3 spot) {
    float angle = atan(spot.z - ${B(mu)}, spot.y - ${B(gu)});
    float turn = fract((angle - clock * ${B(.95)}) / 6.28318 + spot.x / ${B(34)}) * 3.0;
    float across = abs(fract(turn) - 0.5) * 2.0;
    // 1本だけ白く太くして、回る向きを目で追えるようにする
    return turn < 1.0 ? vec2(1.0 - smoothstep(0.15, 0.8, across), 0.0) : vec2(0.0, 1.0 - smoothstep(0.1, 0.66, across));
  }
  // 電球の色。depth は帯から外れたときに暗くなる深さ
  vec3 swirlBulb(vec3 color, vec3 spot, float depth) {
    if (clock < 0.0) return color * (1.0 - depth * 0.5);
    vec2 band = ribbons(spot);
    float level = max(color.r, max(color.g, color.b));
    // 出口では藤棚の紫を残す
    float whiten = 0.8 - 0.45 * smoothstep(${B(pu-16)}, ${B(pu)}, spot.x);
    vec3 white = mix(color, vec3(${an.map(B).join(`, `)}) * level, whiten) * 1.3;
    return mix(color * (1.0 - depth * (1.0 - band.y)), white, band.x);
  }
  // 床や人を照らす光に掛ける倍率。トンネルの外では1
  vec3 swirlAt(vec3 spot) {
    float past = max(abs(spot.z - ${B(mu)}) - ${B(hu)}, max(${B(fu)} - spot.x, spot.x - ${B(pu)}));
    past = max(past, spot.y - ${B(gu+hu)});
    if (past > 2.0) return vec3(1.0);
    vec2 band = ribbons(spot);
    vec3 lit = 0.4 + band.y * vec3(1.0) + band.x * vec3(3.4, 2.0, 1.3);
    return mix(lit, vec3(1.0), smoothstep(0.2, 2.0, past));
  }

  ${du}
  vec3 flowBulb(vec3 color, vec3 spot, vec4 blink) {
    if (blink.w > ${(O.pulse-.5).toFixed(1)}) return pulseBulb(color, blink.x);
    return swirlBulb(color, spot, blink.z);
  }
  vec3 flowAt(vec3 spot) {
    if (clock < 0.0) return vec3(1.0);
    return swirlAt(spot) * pulseAt(spot.xz);
  }
`,ed=new oe(594216),td=[.095,.105,.175],nd=.0036,rd=.0019,id=`
  uniform vec3 fogTint;
  uniform float fogDensity;
  vec3 applyFog(vec3 color, float distanceToEye) {
    float amount = 1.0 - exp(-pow(distanceToEye * fogDensity, 2.0));
    return mix(color, fogTint, amount);
  }
`,ad=(e,t,n,r)=>new x({uniforms:{lightMap:{value:t},area:{value:new ge(e.minX,e.minZ,e.width,e.depth)},ambient:{value:new oe(...td)},noiseAmount:{value:n},hush:r.uniforms.hush,hushArea:r.uniforms.hushArea,clock:r.uniforms.clock,fogTint:{value:ed},fogDensity:{value:nd}},vertexShader:`
      varying vec3 vWorld;
      varying vec3 vNormal;
      varying vec3 vColor;
      void main() {
        vec4 world = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        vNormal = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
        vColor = instanceColor;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,fragmentShader:`
      uniform sampler2D lightMap;
      uniform vec4 area;
      uniform vec3 ambient;
      uniform float noiseAmount;
      varying vec3 vWorld;
      varying vec3 vNormal;
      varying vec3 vColor;
      ${id}
      ${hn}
      ${_u}
      float hash(vec3 p) {
        p = fract(p * 0.3183099 + 0.1);
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }
      void main() {
        vec3 n = normalize(vNormal);
        float eye = distance(cameraPosition, vWorld);
        // 壁の内側ではなく、壁の少し手前の明るさを拾う
        vec2 spot = vWorld.xz + n.xz * 0.7;
        vec4 light = texture2D(lightMap, (spot - area.xy) / area.zw);
        light.rgb *= hushAt(vWorld.xz) * flowAt(vec3(vWorld.x, 0.0, vWorld.z));
        float vertical = (vWorld.y - light.a) / 8.0;
        float reach = 1.0 / (1.0 + vertical * vertical * 2.0);
        float shade = n.y > 0.5 ? 1.0 : (n.y < -0.5 ? 0.55 : (abs(n.x) > abs(n.z) ? 0.86 : 0.74));
        float grain = hash(floor((vWorld - n * 0.02) * 4.0) + 0.5) - 0.5;
        float grainFade = 1.0 - smoothstep(14.0, 45.0, eye);
        vec3 albedo = vColor * (1.0 + grain * noiseAmount * grainFade);
        vec3 color = albedo * shade * (ambient + light.rgb * reach);
        gl_FragColor = vec4(applyFog(color, eye), 1.0);
      }
    `}),od=()=>new x({uniforms:{minAngle:{value:rd},fogTint:{value:ed},fogDensity:{value:nd*.7}},vertexShader:`
      uniform float minAngle;
      varying vec3 vWorld;
      varying vec3 vColor;
      void main() {
        vec4 center = modelMatrix * vec4(instanceMatrix[3].xyz, 1.0);
        vec4 world = modelMatrix * instanceMatrix * vec4(position, 1.0);
        float size = max(length(instanceMatrix[0].xyz), max(length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)));
        float grow = max(1.0, distance(cameraPosition, center.xyz) * minAngle / size);
        world.xyz = center.xyz + (world.xyz - center.xyz) * grow;
        vWorld = world.xyz;
        vColor = instanceColor;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,fragmentShader:`
      varying vec3 vWorld;
      varying vec3 vColor;
      ${id}
      void main() {
        gl_FragColor = vec4(applyFog(vColor, distance(cameraPosition, vWorld)), 1.0);
      }
    `}),sd=e=>new x({blending:5,blendSrc:201,blendDst:205,transparent:!0,depthWrite:!1,uniforms:{minAngle:{value:rd},time:{value:0},gain:{value:1},show:e.uniforms.show,clock:e.uniforms.clock,fogTint:{value:ed},fogDensity:{value:nd*.7}},vertexShader:`
      uniform float minAngle;
      uniform float time;
      uniform float gain;
      attribute vec4 spot;
      attribute vec3 tint;
      attribute vec4 blink;
      varying vec3 vTint;
      varying vec2 vCorner;
      varying float vDistance;
      varying float vNear;
      ${er}
      ${_u}
      void main() {
        vec3 toEye = cameraPosition - spot.xyz;
        vDistance = length(toEye);
        float size = max(spot.w * 1.15, vDistance * minAngle);
        // 近くの電球だけ、にじみの分まで四角を広げる。遠くまで広げると塗る面積が増えて重い
        vNear = smoothstep(0.0022, 0.011, size / vDistance);
        float spread = mix(1.0, 3.2, vNear);
        // 壁や葉に埋もれないよう、少しだけ手前に出す
        vec4 view = viewMatrix * vec4(spot.xyz + toEye / vDistance * spot.w * 0.5, 1.0);
        view.xy += position.xy * 2.0 * size * spread;
        // 大きく描いた分だけ暗くして、遠くの光の塊が白く飛ぶのを防ぐ
        float level = 1.0 - blink.z * (0.5 + 0.5 * sin(time * blink.y + blink.x));
        vec3 lit = blink.w > 3.5 ? flowBulb(tint, spot.xyz, blink) : tint * level;
        // 間引いた分は、残りの電球を明るくして補う
        float share = clamp(${70 .toFixed(1)} / vDistance, ${hl.toFixed(2)}, 1.0);
        vTint = perform(lit, spot.xyz, blink.w, spot.x * 71.3 + spot.y * 37.7 + spot.z * 53.9) * gain * pow(spot.w * 1.15 / size, 0.7) / sqrt(share);
        vCorner = position.xy * 2.0 * spread;
        gl_Position = projectionMatrix * view;
      }
    `,fragmentShader:`
      uniform float fogDensity;
      varying vec3 vTint;
      varying vec2 vCorner;
      varying float vDistance;
      varying float vNear;
      void main() {
        float r = length(vCorner);
        float edge = mix(1.0, 3.2, vNear);
        if (r > edge) discard;
        float core = 1.0 - smoothstep(mix(0.2, 0.34, vNear), mix(0.85, 0.5, vNear), r);
        float fade = 1.0 - r / edge;
        float halo = fade * fade * (0.05 + 0.3 / (1.0 + r * r * 5.0)) * vNear;
        // 芯の中心だけ白熱させ、色はにじみの側で見せる
        vec3 white = max(vTint.r, max(vTint.g, vTint.b)) * vec3(1.0, 0.9, 0.78);
        vec3 hot = mix(vTint, white, 0.4 * vNear * (1.0 - smoothstep(0.0, 0.42, r)));
        float clear = exp(-pow(vDistance * fogDensity, 2.0));
        gl_FragColor = vec4((hot * core * 1.25 + vTint * halo) * clear, core);
      }
    `}),cd=.34,ld=1.7,ud=.3,dd=.07,fd=.01,pd={createCast:ml,gap:1.15,height:75},md=({createCast:e,gap:t,height:n},o,s)=>{let c=new S;c.position.set(o,n,s),c.rotation.set(ud,0,0,`YXZ`),c.scale.setScalar(t);let{puppets:l,pose:f}=e();for(let{root:e}of l)c.add(e);let m=l.reduce((e,{drones:t})=>e+t.length,0),h=new r(new Float32Array(m*4),4).setUsage(p),g=new r(new Float32Array(m*3),3).setUsage(p),_=new a;_.setAttribute(`position`,new u([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],3)),_.setIndex([0,1,2,0,2,3]),_.setAttribute(`spot`,h),_.setAttribute(`tint`,g),_.setAttribute(`blink`,new r(new Float32Array(m*4),4)),_.instanceCount=0;let v=sd(mn()),y=new i(_,v);y.frustumCulled=!1,y.renderOrder=-1;let b=l.map(e=>({puppet:e,lamps:e.drones.map(({color:e})=>({at:new d,color:e,size:0,strength:0,far:0}))})),x=[],ee=0;return{group:y,update:(e,t,n)=>{_.instanceCount===0&&(c.rotation.y=Math.atan2(t-o,n-s)),ee+=e,f(ee),c.updateMatrixWorld(!0),x.length=0;for(let{puppet:e,lamps:r}of b){let{root:i,drones:a,light:o}=e;if(o<fd)continue;let s=cd*Math.min(1.35,i.scale.x);a.forEach(({joint:e,at:i},a)=>{let c=r[a],l=ee*1.7+a*oi;c.at.copy(i).applyMatrix4(e.matrixWorld),c.at.x+=Math.sin(l)*dd,c.at.y+=Math.cos(l*.8)*dd,c.size=s,c.strength=ld*o,c.far=Math.hypot(c.at.x-t,c.at.y,c.at.z-n),x.push(c)})}x.sort((e,t)=>t.far-e.far),x.forEach(({at:e,color:t,size:n,strength:r},i)=>{h.setXYZW(i,e.x,e.y,e.z,n),g.setXYZ(i,t[0]*r,t[1]*r,t[2]*r)}),_.instanceCount=x.length,h.needsUpdate=!0,g.needsUpdate=!0},dispose:()=>{_.dispose(),v.dispose()}}},hd=w(1923640),gd=w(3504458),_d=w(4929579),ef={pattern:E.bark,gloss:0,metal:0},tf=w(0xffc98a),nf=new d(0,1,0),rf=e=>e.chance(.3)?[e.range(0,N),N/e.range(2.5,6),e.range(.5,.85)]:void 0,af=(e,t,n,r,i,a)=>{let o=new d().crossVectors(r,nf).normalize(),s={pattern:E.fir,gloss:a,metal:0},c=si(hd,gd,t.next()),l=(t,n,r)=>{let a=t.clone().addScaledVector(n,r);a.y-=r*.16,e.mesh.tube([t,a],[i*.15,i*.03],3,c,s)};l(n,r,i*1.1);for(let e of[.05,.4,.72])for(let a of[-1,1]){let s=r.clone().multiplyScalar(.72).addScaledVector(o,a*t.range(.6,.85));s.y+=t.range(-.08,.16),l(n.clone().addScaledVector(r,i*e),s.normalize(),i*(.85-e*.5))}},of=(e,t,n,r,i)=>{let{height:a,radius:o,bottom:s,gaps:c,spray:l,lamps:u,sizes:f,act:p}=i,{mesh:m}=e,h=tr(e,n,r),g=a-s,_=e=>{let t=(1-(1-e)**1.25)*i.layers%1*.26;return o*(1-e)**.88*(1.06-t)+l*.15};m.tube([new d(n,h,r),new d(n,h+a*.5,r),new d(n,h+a,r)],[o*.075,o*.05,.03],14,_d,ef),m.lathe([n,h+s,r],Array.from({length:13},(e,t)=>{let n=t/12;return[t===0||t===12?0:o*(1-n)**.88*.5,n*g+(t===0?.4:0)]}),24,hd,{pattern:E.fir,gloss:.08,metal:0});let v=[],y=0;for(let i=0;y<g-l*.3;i++){let a=y/g,f=_(a),p=Math.max(5,Math.round(N*f/(l*1.15))),b=.06+a*.75;for(let g=0;g<p;g++){let _=(g+i%2*.5)/p*N+t.range(-.5,.5)/p,x=f*t.range(.86,1.06),ee=new d(Math.cos(_),0,Math.sin(_)),te=y+t.range(-.55,.55)*c[0]*(1-a*.5),ne=e=>new d(n,h+s+te,r).addScaledVector(ee,x*e).add(new d(0,x*(b*e-.3*e+.14*e*e),0)),S=Math.min(.55,1-l*2.2/x),re=Math.max(.1,S);m.tube([ne(re*.8),ne(.96)],[o*.012,o*.004],4,_d,ef);let ie=Math.max(1,Math.round(x*(1-re)/(l*.75)));for(let n=0;n<=ie;n++){let r=re+(1-re)*n/ie-l*.5/Math.max(x,l),i=ne(Math.max(.05,r)),o=ne(Math.min(1.1,r+.12)).sub(i).normalize(),s=(n+1)/(ie+1),c=l*t.range(.85,1.15)*(1-a*.25);af(e,t,i,o,c,.35+.65*s);let f=new d().crossVectors(o,nf).normalize(),p=e=>{let n=i.clone().addScaledVector(o,c*t.range(.1,1.15)).addScaledVector(f,c*t.range(-.6,.6));n.y+=t.range(-.3,.22)*c,v.push({at:n,isBig:e})};for(let e=0;e<u[0];e++)p(!1);for(let e=0;e<u[1];e++)p(!0)}}y+=(c[0]+(c[1]-c[0])*a)*t.range(.9,1.1)}let b=i.power/v.length;for(let{at:n,isBig:r}of v){let a=r?t.pick(ln):i.warm??tf,o=f[+!!r]*t.range(.85,1.15),s=r?2.1:t.range(1.5,2.6);k(e,n.x,n.y,n.z,o,a,s,b,r?void 0:rf(t),p)}},sf=[...[-1,1].flatMap(e=>[{heading:new d(0,e,0),reach:1},{heading:new d(e,0,0),reach:1},{heading:new d(0,0,e),reach:1}]),...[-1,1].flatMap(e=>[-1,1].flatMap(t=>[{heading:new d(e,t,0).normalize(),reach:.66},{heading:new d(0,t,e).normalize(),reach:.66}]))],cf=(e,t,n,r,i,a=O.none)=>{let o=w(0xffcf7a),s=Math.min(.085,i*.05),c=s*1.9,l=[];for(let{heading:e,reach:a}of sf){let o=i*a,s=new d(e.z,0,-e.x);s.lengthSq()===0&&s.set(1,0,0),s.normalize();let u=new d().crossVectors(e,s),f=Math.round(o/c);for(let p=1;p<=f;p++){let m=p/f,h=i*.17*a*(1-m),g=Math.max(1,Math.round(N*h/c));for(let i=0;i<g;i++){let a=(i+p%2*.5)/g*N,c=new d(t,n,r).addScaledVector(e,o*m).addScaledVector(s,Math.cos(a)*h).addScaledVector(u,Math.sin(a)*h);l.push({at:c,t:m})}}}let u=i*6.4/l.length;for(let{at:t,t:n}of l)k(e,t.x,t.y,t.z,s*(1-n*.5),o,1.5+n*1.3,u,void 0,a);k(e,t,n,r,i*.3,o,1.6,0,void 0,a)},lf=(e,t,n,r,i)=>{let a=tr(e,t,n),o={pattern:E.plain,gloss:.35,metal:0};e.mesh.lathe([t,a,n],[[r,0],[r,i*.85],[r-.06,i],[r-.5,i],[r-.55,i*.7],[0,i*.75]],Math.max(24,Math.round(r*6)),w(8222834),o),r<3&&ft(e.grid,t-r*.7,n-r*.7,t+r*.7,n+r*.7)},uf=`"Klee", "YuKyokasho", "UD Digi Kyokasho NP-R", "UD Digi Kyokasho NP", "Hiragino Mincho ProN", "Yu Mincho", YuMincho, "BIZ UDPMincho", "Noto Serif CJK JP", "Noto Serif JP", "MS PMincho", serif`,df=`"Palatino Linotype", Palatino, "Book Antiqua", "URW Palladio L", P052, "Noto Serif", Georgia, serif`,ff=(e,{text:t,x:n,y:r,size:i,width:a,font:o,spacing:s=0,align:c=`center`},l)=>{let u=t=>{e.font=o.replace(`$`,`${t}px`),e.letterSpacing=`${t*s}px`};u(i);let d=i*Math.min(1,a/e.measureText(t).width);u(d),e.textAlign=`left`,e.textBaseline=`alphabetic`;let f=e.measureText(t).width-d*s,p=c===`left`?n:c===`right`?n-f:n-f/2,m=e.measureText(/^[ -ÿ]+$/.test(t)?`H`:`国`);return l(p,r+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2),[p,p+f]},pf=(e,t,n,r)=>{e.beginPath();for(let i=0;i<10;i++){let a=i/10*N-N/4,o=i%2==0?r:r*.42;e.lineTo(t+Math.cos(a)*o,n+Math.sin(a)*o)}e.closePath(),e.fill()},mf=e=>(t,n,r)=>{t.fillStyle=`#1d2823`,t.fillRect(0,0,n,r);for(let e=0;e<26;e++)t.save(),t.translate(e*.618%1*n,e*.377%1*r),t.rotate(-.5+e*.21%1*.5),t.fillStyle=`rgba(230, 240, 230, 0.022)`,t.fillRect(-n*.25,-r*.02,n*.5,r*.045),t.restore();let i={text:`おしながき`,x:n/2,y:r*.14,size:n*.125,width:n*.8,font:`600 $ ${uf}`,spacing:.12};t.fillStyle=`#ffd98a`,ff(t,i,(e,n)=>t.fillText(i.text,e,n)),t.fillRect(n*.12,r*.225,n*.32,r*.004),t.fillRect(n*.56,r*.225,n*.32,r*.004),pf(t,n/2,r*.227,n*.028),e.forEach(([e,i],a)=>{let o=r*(.35+a*.155),s={y:o,size:n*.092,font:`600 $ ${uf}`};t.fillStyle=`#f6f2e6`;let[,c]=ff(t,{...s,text:e,x:n*.09,width:n*.62,align:`left`},(n,r)=>t.fillText(e,n,r)),[l]=ff(t,{...s,text:`${i}`,x:n*.91,width:n*.24,align:`right`},(e,n)=>t.fillText(`${i}`,e,n));t.fillStyle=`rgba(246, 242, 230, 0.55)`;for(let e=c+n*.03;e<l-n*.02;e+=n*.026)t.fillRect(e,o+r*.012,n*.008,n*.008)});let a={text:`Frohe Weihnachten`,x:n/2,y:r*.87,size:n*.085,width:n*.8,font:`italic 500 $ ${df}`};t.fillStyle=`#f0a9a0`,ff(t,a,(e,n)=>t.fillText(a.text,e,n))},V=3.4,H=2.2,U=1.07,W=2.4,G={pattern:E.plank,gloss:0,metal:0},hf={pattern:E.siding,gloss:0,metal:0},K={pattern:E.bark,gloss:.1,metal:0},q={pattern:E.plain,gloss:0,metal:0},J={pattern:E.plain,gloss:.45,metal:0},gf={pattern:E.brushed,gloss:.6,metal:.7},_f={pattern:E.lantern,gloss:0,metal:0},ep={pattern:E.fir,gloss:.7,metal:0},tp=w(9068348),np=w(0xb98a58),Y=w(4862241),X=w(0xf0e4cc),Z=w(0xb3202a),rp=w(2829360),ip=w(0xd07a45),ap=w(2055738),op=w(4886358),sp=(e,t,{x:n,z:r,facing:i})=>{let a=tr(e,n,r),o=new d(i[0],0,i[1]),s=new d(i[1],0,-i[0]),c=i[0]===0,l=(e,t,i)=>new d(n,a+t,r).addScaledVector(s,e).addScaledVector(o,H/2+i);return{world:e,random:t,right:s,front:o,at:l,slab:(t,n,r,i,a,o)=>{let s=l(...t),[u,d]=c?[n,i]:[i,n];e.mesh.box(s.x,s.y,s.z,u,r,d,a,o)},beam:(t,n,r,i,a,s)=>e.mesh.beam(l(...t),l(...n),o,r,i,a,s),lathe:(t,n,r,i,a)=>{let o=l(...t);e.mesh.lathe([o.x,o.y,o.z],n,r,i,a)},tube:(t,n,r,i,a)=>e.mesh.tube(t.map(e=>l(...e)),t.map(()=>n),r,i,a),ball:(t,n,r,i,a=8)=>{let o=l(...t);e.mesh.ball([o.x,o.y,o.z],n,a,r,i)},plate:([t,n,r],i,a,o)=>{let s=l(t,n,r);i.forEach(([c,u],d)=>{let[f,p]=i[(d+1)%i.length],m=l(t+f,n+p,r);e.mesh.quad([s,l(t+c,n+u,r),m,m],a,o)})},lamp:(t,n,r,i,a)=>{let{x:o,y:s,z:c}=l(...t);k(e,o,s,c,n,r,i,a,void 0,O.square)}}},cp=({world:e,random:t,at:n},r,i,a)=>{let o=Math.round(i/.05),s=Array.from({length:o+1},(e,t)=>n(...r(t/o))),c=si(ap,op,.2);e.mesh.tube(s,s.map(()=>a*.4),5,c,ep);for(let[n,r]of s.entries()){let i=s[Math.min(o,n+1)].clone().sub(s[Math.max(0,n-1)]).normalize();for(let n=0;n<4;n++){let n=new d(t.range(-1,1),t.range(-1,1),t.range(-1,1)).normalize().addScaledVector(i,.7).normalize().multiplyScalar(a*t.range(1,1.5)).add(r);e.mesh.tube([r,n],[.014,.004],3,si(ap,op,t.next()),ep)}}},lp=(e,[t,n,r],i,a,o,s)=>{for(let c=0;c<a;c++){let l=(c+.5)/a,u=i*Math.sqrt(l),d=c*oi,f=[t+Math.cos(d)*u,n+(1-l)*i*.45,r+Math.sin(d)*u];e.ball(f,o*e.random.range(.85,1.15),si(s,Y,e.random.range(0,.4)),J)}},up=(e,t)=>Array.from({length:t},(n,r)=>{let i=r/t*N;return[Math.cos(i)*e,Math.sin(i)*e]}),dp=w(0xa8622c),fp=w(8011550),pp=w(2381626),mp=w(4859412),hp=w(0xff9a3c),gp=w(0xd050c8),_p=({tube:e,ball:t},[n,r,i],a,o)=>{for(let t of[-1,1])e([[0,0],[.55,.42],[1,.3],[.9,-.1],[0,0]].map(([e,o])=>[n+t*e*a,r+o*a,i]),a*.13,6,o,J),e([[n,r,i],[n+t*a*.3,r-a*.7,i],[n+t*a*.55,r-a*1.3,i]],a*.11,6,o,J);t([n,r,i+a*.06],a*.2,o,J)},em=({tube:e},[t,n,r],{lean:i,scale:a=1,hook:o=1,stripes:s=9})=>{let c=[[0,0],[0,.06],[0,.12],[0,.175],[.01,.2],[.03,.215],[.052,.205],[.06,.18]].map(([e,s])=>new d(t+(e*o+s*i)*a,n+s*a,r)),l=new fe(c).getSpacedPoints(s).map(e=>[e.x,e.y,e.z]);l.slice(1).forEach((t,n)=>{e([l[n],t],.009*a,a>1?10:5,n%2==0?Z:X,J)})},tm=(e,[t,n,r],i,a)=>{let o=Array.from({length:24},(e,t)=>{let n=-t/24*N,r=16*Math.sin(n)**3,a=13*Math.cos(n)-5*Math.cos(2*n)-2*Math.cos(3*n)-Math.cos(4*n);return[r/17*i,a/17*i]});e.plate([t,n,r],o,dp,q);let s=(a,s,c,l)=>e.tube([...o,o[0]].map(([e,i])=>[t+e*a,n+i*a,r+s]),c*i,5,l,q);if(s(1,-.006,.108,dp),s(.84,.004,.054,X),s(.36,.004,.069,Z),a===void 0)return;let c=[[t,n+i*.28,r],[t,a,r]];e.tube(c,.004,4,Z,q)},nm=(e,[t,n,r],i)=>{let{random:a}=e,o=[w(4856926),w(7152470),w(9187150)];[3,4,5,4,3,2,1].forEach((s,c)=>{for(let l=0;l<s;l++){let u=l-(s-1)/2,d=(1-Math.abs(u)/2.6)*i*1.4,f=[t+u*i*1.75,n-(c+.6)*i*1.5,r+d];if(e.ball(f,i*a.range(.95,1.1),a.pick(o),J,12),(l+c)%3!=0)continue;let p=[f[0]+i*.85,f[1]-i*.6,f[2]+i*.75];e.lamp(p,.018,gp,1.9,.006)}})},rm=(e,[t,n,r],i,a)=>{let o=Array.from({length:10},(e,t)=>{let n=t/10*N+a,r=i*(t%2==0?1:.62);return[Math.cos(n)*r,Math.sin(n)*r]});e.plate([t,n,r],o,si(w(4164174),w(9083452),e.random.next()*.6),q);for(let[a,s]of o.filter((e,t)=>t%2==0)){let o=[[t,n,r+.003],[t+a*.85,n+s*.85,r+.003]];e.tube(o,i*.03,4,w(0xb9c98a),q)}},im=({lathe:e},t,n)=>{e(t,[[0,0],...Array.from({length:7},(e,t)=>{let r=Math.sin((t+.8)/7.6*Math.PI)**.8*n*.36,i=t/7*n;return[[r*.62,i],[r,i+n/7*.55]]}).flat(),[0,n]],12,w(8213043),K)},am=({beam:e,lamp:t,ball:n},[r,i,a],o)=>{let s=(n,s,c,l)=>{let u=Math.cos(s),d=Math.sin(s),f=[r+n[0],i+n[1],a];e(f,[f[0]+u*c,f[1]+d*c,a],o*.07,.016,X,J);let p=Math.max(1,Math.round(c/.045));for(let e=1;e<=p;e++){let n=c*e/p,r=l?an:rn;t([f[0]+u*n,f[1]+d*n,a+.02],.016,r,2,.004)}};for(let e=0;e<6;e++){let t=e/6*N+N/4;s([0,0],t,o,!0);for(let[e,n]of[[.42,.24],[.68,.26]]){let r=[Math.cos(t)*o*e,Math.sin(t)*o*e];for(let e of[-1,1])s(r,t+e*N/6,o*n,!1)}}n([r,i,a+.01],o*.09,X,J)},om=({plate:e,lamp:t},[n,r,i],a)=>{let o=Array.from({length:10},(e,t)=>{let n=t/10*N+N/4,r=t%2==0?a:a*.42;return[Math.cos(n)*r,Math.sin(n)*r]});e([n,r,i],o,[1.25,.72,.24],_f),o.forEach(([e,a],s)=>{let[c,l]=o[(s+1)%o.length];for(let o of[0,.5])t([n+e+(c-e)*o,r+a+(l-a)*o,i+.02],.018,tn,1.9,.006)})},sm=([e,t,n],r,i,a=0)=>[e+Math.sin(i*N)*r,t+Math.cos(i*N)*r,n+a],cm=({plate:e},t,n,r)=>{let i=Math.atan2(n[1]-t[1],n[0]-t[0]),a=Math.hypot(n[0]-t[0],n[1]-t[1])/2,o=Array.from({length:16},(e,t)=>{let n=t<8,o=i-N/4+(n?t:t-1)/7*(N/2),s=n?a:-a;return[Math.cos(i)*s+Math.cos(o)*r,Math.sin(i)*s+Math.sin(o)*r]});e([(t[0]+n[0])/2,(t[1]+n[1])/2,t[2]],o,dp,q)},lm=(e,t,n,r)=>{let{tube:i,ball:a,plate:o}=e,s=r+.012,c=e=>i(e.map(([e,r])=>[t+e,n+r,s]),.012,6,X,q);o([t,n+.74,r],up(.155,24),dp,q),cm(e,[t,n+.36,r],[t,n+.5,r],.16);for(let i of[-1,1])cm(e,[t+i*.08,n+.52,r],[t+i*.32,n+.57,r],.072),cm(e,[t+i*.08,n+.32,r],[t+i*.17,n+.09,r],.085),c([[i*.3,.505],[i*.325,.54],[i*.295,.575],[i*.315,.625]]),c([[i*.09,.1],[i*.125,.14],[i*.17,.11],[i*.205,.155],[i*.235,.14]]),a([t+i*.055,n+.775,s],.02,mp,J);c(Array.from({length:7},(e,t)=>{let n=N/2+.45+t/6*(N/2-.9);return[Math.cos(n)*.085,.74+Math.sin(n)*.085]})),[Z,X,pp].forEach((e,r)=>{a([t,n+.47-r*.085,s],.024,e,J)}),_p(e,[t,n+.6,r+.03],.09,Z)},um={bead:w(8202856),ribbon:w(9183034),lights:[gp,w(0xff3f6a)],gable:e=>{let{tube:t,lamp:n}=e,r=[[-1,2.62],[-.72,3],[-.36,3.08],[0,3.38],[.36,3.08],[.72,3],[1,2.62]].map(([e,t])=>new d(e,t,.13)),i=new fe(r).getSpacedPoints(36).map(e=>[e.x,e.y,e.z]);t(i,.022,7,Y,K),i.forEach(([e,t,r],i)=>{i%2==1&&n([e,t+.035,r+.03],.02,D,1.9,.006)}),nm(e,[0,3.26,.16],.062);for(let n of[-1,1])nm(e,[n*.66,2.92,.16],.043),rm(e,[n*.17,3.24,.2],.14,n*.4),rm(e,[n*.53,2.98,.2],.11,n*.9),rm(e,[n*.84,2.86,.2],.1,n*.2),t(Array.from({length:16},(e,t)=>{let r=.07*(1-t/18),i=t*.75;return[n*(.32+Math.sin(i)*r),2.94+Math.cos(i)*r,.15]}),.007,5,w(7309893),q)},panel:e=>{let t=[0,.53,.07];cp(e,e=>sm(t,.23,e),1.45,.075);for(let n=0;n<14;n++){let r=(n+.5)/14;n%2==0?e.lamp(sm(t,.23,r,.08),.02,D,1.8,.005):e.ball(sm(t,.23,r,.06),.026,n%4==1?w(8202856):Z,J)}_p(e,[0,.33,.16],.1,w(9183034))}},dm=w(0xc99a3c),fm={bead:fp,ribbon:dm,lights:[hp,tn],gable:e=>{let{ball:t,lamp:n,tube:r}=e,i=[0,2.95,.14];cp(e,e=>sm(i,.36,e),2.3,.115);for(let n=0;n<9;n++){let[r,a,o]=sm(i,.36,(n+.5)/9,.09);if(n%3==1)im(e,[r,a-.075,o],.15);else for(let[e,n]of[[-.035,0],[.035,.01],[0,.05]])t([r+e,a+n,o],.034,fp,J,10)}for(let e=0;e<26;e++)n(sm(i,e%2==0?.29:.43,e/26,.08),.021,e%3==0?hp:D,1.9,.007);om(e,[0,2.95,.13],.17),_p(e,[0,2.61,.27],.13,dm);for(let t of[-1,1]){for(let[i,a]of[[.68,2.66],[.86,2.5]])r([[t*i,a+.17,.13],[t*i,2.95,.13]],.006,4,dm,q),im(e,[t*i,a,.13],.18),n([t*i,a+.2,.17],.02,hp,1.9,.01);cp(e,e=>[t*(.58+e*.38),2.97-e*.06,.12],.4,.06)}},panel:e=>{cp(e,e=>[(e-.5)*.76,.72-Math.sin(e*Math.PI)*.08,.07],.8,.075);for(let[t,n]of[[-.24,.42],[0,.3],[.24,.42]]){let r=[[t,n+.18,.1],[t,.68,.1]];e.tube(r,.006,4,dm,q),im(e,[t,n,.1],.19)}for(let t=0;t<7;t++)e.lamp([-.33+t*.11,.7,.15],.02,hp,1.8,.006);_p(e,[0,.68,.17],.1,dm)}},pm={bead:X,ribbon:Z,lights:[an,rn],gable:e=>{for(let t of[-1,1]){let n=t>0?.13:.2;em(e,[t*-.26,2.5,n],{lean:t*.7,scale:3.4,hook:t,stripes:15}),am(e,[t*.74,2.71,.12],.21)}am(e,[0,3.45,.12],.15),cp(e,e=>[(e-.5)*.5,2.8-Math.sin(e*Math.PI)*.05,.22],.52,.07),_p(e,[0,2.87,.29],.15,Z)},panel:e=>am(e,[0,.53,.07],.29)},mm={bead:w(0xc99a3c),ribbon:w(3107496),lights:ln,gable:e=>{lm(e,0,2.5,.12);for(let t of[-1,1]){tm(e,[t*.72,2.68,.12],.17);for(let n=0;n<9;n++){let r=(n+.5)/9,i=ln[(n+(t>0?3:0))%ln.length];e.lamp([t*1.12*(1-r),2.5+1.15*r,.13],.036,i,2,.008)}}},panel:e=>{tm(e,[0,.55,.08],.27);for(let t=0;t<12;t++){let n=t%2==0?-1:1,r=.24+Math.floor(t/2)*.12;e.lamp([n*.41,r,.08],.03,ln[t%ln.length],1.9,.006)}}},hm=w(6950944),gm=w(4859412),_m=w(0xf08a24),eh=w(0xa98a5e),th=[1.18,1.58,1.98],nh=-1.94,rh=(e,[t,n,r],i,a)=>{e.lathe([t,n,r],[[.036,0],[.044,.014],[.044,.1],[.037,.1],[.037,.084]],10,i,J),e.lathe([t,n,r],[[.038,.086],[0,.086]],10,a,J);let o=[[.04,.082],[.07,.078],[.074,.05],[.066,.026],[.04,.022]].map(([e,i])=>[t+e,n+i,r]);e.tube(o,.007,5,i,J)},ih=(e,t,n)=>{e.lathe(t,[[.038,0],[.04,.17],[.034,.2],[.014,.235],[.014,.3],[0,.302]],9,n,J),e.lathe(t,[[.0412,.05],[.0412,.13]],9,X,q)},ah=(e,t,n,r)=>{e.lathe(t,[[.052,0],[.058,.02],[.058,.16],[.046,.18]],10,n,J),e.lathe(t,[[.052,.178],[.052,.21],[0,.214]],10,r,gf)},oh=(e,[t,n,r],i)=>{let a=e.random.range(.1,.22);e.slab([t,n+a/2,r],.17,a,.16,i,q),e.slab([t,n+a/2,r],.025,a+.008,.168,X,J);for(let i of[-1,1]){let o=[[t,n+a,r],[t+i*.05,n+a+.045,r],[t+i*.02,n+a+.005,r+.03]];e.tube(o,.009,4,X,J)}},sh=(e,[t,n,r],i)=>{e.lathe([t,n,r],[[.15,0],[.17,.03],[.23,.09],[.25,.2],[.235,.33],[.255,.345],[.225,.35],[.225,.3]],22,ip,gf),e.lathe([t,n,r],[[.228,.31],[0,.31]],22,i,J);for(let i of[-1,1]){let a=[[.24,.24],[.29,.27],[.29,.3],[.24,.31]].map(([e,a])=>[t+i*e,n+a,r]);e.tube(a,.012,6,rp,gf)}e.tube([[t+.02,n+.26,r],[t+.12,n+.5,r-.1],[t+.15,n+.52,r-.13]],.009,6,rp,gf)},ch=(e,t,n,r)=>e.lathe(t,[[n*.6,0],[n*.9,.05],[n,.1],[n*.92,.1],[n*.8,.055],[0,.05]],16,r,G),lh=[[-.42,.52],[-.12,.02],[.1,-.2],[.5,-.35],[.85,.05],[.75,.55],[.35,.8],[0,.62],[-.35,.8],[-.75,.55],[-.85,.05],[-.5,-.35],[-.1,-.2],[.12,.02],[.42,.52]],uh=(e,[t,n,r],i)=>{let a=lh.map(([e,a],o)=>{let s=(o/(lh.length-1)-.5)*i*.3;return new d(t+e*i,n+a*i,r+s)}),o=new fe(a).getPoints(34).map(e=>[e.x,e.y,e.z]);e.tube(o,i*.13,7,dp,J)},dh=(e,t,n)=>{e.slab([t,U+.015,-.27],.66,.03,.44,Y,G);for(let r=0;r<4;r++)for(let i=0;i<6;i++){let a=[t-.26+i*.104,U+.03,-.43+r*.105],o=(t,n,r)=>e.lathe(a,[[t,0],[t,n*.7],[0,n]],10,r,q);o(.044,.022,dp),o(.03,.03,n[(r+i)%n.length])}},fh=(e,t)=>{e.lathe(t,[[.17,0],[.24,.08],[.25,.24],[.2,.4],[.24,.47],[.19,.46],[.18,.4],[0,.4]],14,eh,q),lp(e,[t[0],t[1]+.42,t[2]],.17,34,.032,fp)},ph=(e,t)=>{let n=e=>.24+Math.sin(e*Math.PI)*.055,r=Array.from({length:8},(e,t)=>[n(t/7),t/7*.78]);e.lathe(t,[...r,[.215,.78],[.215,.75],[0,.75]],18,tp,G);for(let r of[.08,.3,.7,.92]){let i=n(r)+.006;e.lathe(t,[[i,r*.78-.02],[i,r*.78+.02]],18,rp,gf)}},mh=(e,t,n)=>{th.forEach((r,i)=>{let a=Math.floor(3/t);for(let t=0;t<=a;t++)e.random.chance(.06)||n([-1.5+3/a*t,r+.015,nh+e.random.range(-.03,.03)],t+i*3)})},hh=[Z,pp,X],gh=[{title:`ホットワイン`,menu:[[`赤ワイン`,700],[`白ワイン`,700],[`りんごジュース`,500]],paint:w(8003370),apron:w(9051947),decor:um,keepers:[-.15],dress:e=>{sh(e,[.66,U,-.29],hm),sh(e,[1.27,U,-.29],w(0xc98a34));for(let t=0;t<3;t++)for(let n=0;n<6;n++)rh(e,[-1.5+n*.145,U,-.5+t*.18],hh[(n+t)%3],hm);ch(e,[.16,U,-.12],.15,np);for(let[t,n,r]of[[-.06,.1,.02],[.06,.1,.03],[0,.1,-.06],[0,.17,0]])e.ball([.16+t,U+n,-.12+r],.052,_m,J);let t=[w(2046500),w(3805720),w(5913108)];mh(e,.17,(n,r)=>ih(e,n,t[(r>>2)%3])),ph(e,[2.02,0,-.5])}},{title:`焼き栗`,menu:[[`焼き栗 小`,600],[`焼き栗 大`,1e3],[`栗のポタージュ`,500]],paint:w(6963232),apron:w(4151868),decor:fm,keepers:[0],dress:e=>{e.lathe([.95,U,-.28],[[.3,0],[.3,.1]],24,rp,gf),e.lathe([.95,U,-.28],[[.303,.035],[.303,.06]],24,[1.5,.32,.05],_f),e.lathe([.95,U,-.28],[[.29,.1],[.35,.17],[.33,.17],[.28,.12],[0,.12]],24,rp,gf),lp(e,[.95,U+.14,-.28],.27,90,.03,fp),e.lamp([.95,U+.05,.04],.03,w(0xff6a20),1.2,.08),e.slab([-1.08,U+.05,-.24],.84,.1,.42,np,G);for(let t=0;t<2;t++)for(let n=0;n<5;n++){let r=[-1.4+n*.16,U+.09,-.34+t*.2];e.lathe(r,[[.02,0],[.058,.16],[0,.15]],10,n%2==0?X:Z,q),lp(e,[r[0],r[1]+.16,r[2]],.045,5,.026,fp)}mh(e,.2,(t,n)=>ah(e,t,n%3==0?w(0xc98a34):fp,n%2?ip:Z)),fh(e,[2.02,0,-.35]),fh(e,[2.06,0,-.92])}},{title:`ココア`,menu:[[`ホットココア`,600],[`マシュマロ入り`,700],[`ビターココア`,650]],paint:w(2381626),apron:w(5911584),decor:pm,keepers:[.05],dress:e=>{sh(e,[1.22,U,-.29],gm);for(let t=0;t<3;t++)for(let n=0;n<5;n++){let r=[-1.46+n*.17,U,-.5+t*.18];rh(e,r,hh[(n+t)%3],gm),t!==0&&e.lathe([r[0],U+.09,r[2]],[[.036,0],[.036,.018],[.022,.034],[.018,.044],[0,.062]],9,X,q)}for(let t of[.58,.8]){e.lathe([t,U,-.2],[[.05,0],[.06,.12],[.052,.12],[0,.1]],12,t<.7?pp:X,J);for(let n=0;n<4;n++)em(e,[t-.03+n*.018,U+.06,-.225+n%2*.05],{lean:(n-1.5)*.18})}ch(e,[.3,U,-.12],.14,np);for(let t=0;t<16;t++){let n=t*2.4,r=.026*Math.sqrt(t),i=[.3+Math.cos(n)*r,U+.1-r*.25,-.12+Math.sin(n)*r];e.slab(i,.036,.036,.036,t%3==0?w(0xf0b8c4):X,q)}let t=[gm,Z,pp,X];mh(e,.18,(n,r)=>ah(e,n,t[r%4],ip)),ph(e,[2.02,0,-.5])}},{title:`焼き菓子`,menu:[[`レープクーヘン`,500],[`シュトーレン`,800],[`プレッツェル`,400]],paint:w(2573934),apron:w(0xb3202a),decor:mm,keepers:[-.32,.42],dress:e=>{dh(e,-1.12,[X,Z,pp]),dh(e,1.12,[X,gm,_m]),e.slab([.05,U+.012,-.2],.78,.024,.3,np,G);for(let t of[-.2,.05,.3]){for(let[n,r]of[[-.28,.05],[-.2,.062],[-.12,.05]])e.ball([t,U+.05,n],r,X,q);e.slab([t,U+.04,-.2],.09,.04,.22,dp,q)}for(let t of[-1.35,-1.02,1.02,1.35])tm(e,[t,1.96,-.12],.13,2.27);for(let t of[-.7,.7]){uh(e,[t,1.93,-.12],.13);let n=[[t,2.03,-.12],[t,2.27,-.12]];e.tube(n,.004,4,Z,q)}let t=[Z,pp,w(2573934),dp,w(0xc99a3c)];mh(e,.23,(n,r)=>oh(e,n,t[r*2%5])),e.slab([2,.2,-.5],.42,.4,.5,np,G),e.slab([1.98,.55,-.55],.36,.3,.4,tp,G),oh(e,[2,.7,-.5],Z)}}],_h=V/2,eg=4.15,tg=2.05,ng=.5,rg=-H-.22,ig=Math.hypot(_h,eg-W),ag=_h/ig,og=(eg-W)/ig,sg=tg/ag,cg=w(7031354),lg=w(9398864),ug=w(0xffe4c0),dg=(e,t,n,r=0)=>[e*(t*ag+r*og),eg-t*og+r*ag,n],fg=(e,{paint:t})=>{let{slab:n,beam:r}=e,i=-H/2;n([0,.05,i],V+.08,.1,H+.08,w(7301732),q),n([0,W/2,-H+.04],V,W,.08,np,G),n([0,W+.02,i],V,.04,H,tp,G);for(let e of[-1,1]){n([e*(_h-.04),W/2,i],.08,W,H,tp,hf);for(let t of[-.02,-H+.02])n([e*_h,W/2,t],.15,W,.15,Y,K);for(let t of[.16,1.02,W-.08])n([e*(_h+.01),t,i],.1,.12,H,Y,K);let t=e*(_h+.005);n([t,1.65,i],.02,.62,.72,[.95,.5,.17],_f),n([t,1.65,i],.05,.62,.04,Y,q),n([t,1.65,i],.05,.04,.72,Y,q);for(let e of[1.32,1.98])n([t,e,i],.09,.06,.86,Y,q);for(let e of[-.39,.39])n([t,1.65,i+e],.07,.62,.06,Y,q)}n([0,.5,-.05],V-.1,.96,.08,t,G);for(let e of[.13,.94])n([0,e,.01],V-.1,.12,.08,Y,K);for(let e of[-1,1])n([e*.56,.53,.01],.11,.72,.08,Y,K),r([e*.62,.2,0],[e*1.6,.87,0],.09,.05,Y,K),r([e*.62,.87,.004],[e*1.6,.2,.004],.09,.05,Y,K);n([0,U-.035,-.26],V-.12,.07,.76,np,hf),n([0,U-.06,.125],V+.06,.12,.04,Y,K),n([0,W-.08,0],V,.17,.14,Y,K);for(let e of th)n([0,e,nh],V-.18,.03,.3,Y,hf)},pg=e=>{let{world:t,random:n,right:r,front:i,at:a,slab:o,beam:s,plate:c}=e,{mesh:l}=t,u=sg/9,f=(ng-rg)/13;for(let e of[-1,1]){let t=r.clone().multiplyScalar(e*og).add(new d(0,ag,0)),i=r.clone().multiplyScalar(e*ag).add(new d(0,-og,0)),p=a(...dg(e,sg/2,rg,.03)),m=a(...dg(e,sg/2,ng,.03));l.beam(p,m,t,sg,.06,Y,hf);let h=t.clone().addScaledVector(i,-.06).normalize();for(let t=0;t<9;t++){let r=t%2*f*.5;for(let i=0;i<=13;i++){let o=Math.max(rg,rg+i*f-r),s=Math.min(ng,rg+(i+1)*f-r);if(s-o<.03)continue;let c=(t+.5)*u+n.range(-.012,.012),d=.085+n.range(0,.008),p=a(...dg(e,c,o+.005,d)),m=a(...dg(e,c,s-.005,d)),g=si(cg,lg,n.next());l.beam(p,m,h,u+.07,.024,g,K)}}s(dg(e,-.04,.52),dg(e,sg,.52),.2,.05,X,q);for(let t=0;t<17;t++)c(dg(e,.16+(sg-.22)*t/16,.53,-.1),up(.07,12),X,q);o([e*tg,eg-sg*og+.04,(ng+rg)/2],.05,.14,2.92,X,q);let g=a(...dg(e,.08,rg-.02,.12));l.beam(g,a(...dg(e,.08,.54,.12)),t,.2,.03,Y,hf),s([e*_h,W,.05],[0,4.1000000000000005,.05],.15,.06,Y,K)}for(let[e,t]of[[.02,1],[-H,-1]]){let n=a(0,eg,e);l.quad([a(-_h*t,W,e),a(_h*t,W,e),n,n],tp,G)}l.beam(a(0,W,.03),a(0,4.050000000000001,.03),i,.12,.06,Y,K)},mg=(e,{title:t,menu:n})=>{let{world:r,right:i,front:a,at:o}=e,{mesh:s,signs:c}=r,l=a.clone().addScaledVector(i,.28).add(new d(0,.2,0)).normalize(),u=new d(0,1,0).addScaledVector(l,-l.y).normalize(),f=u.clone().cross(l),p=o(-1.92,.58,.42),m=(e,t,n=0)=>p.clone().addScaledVector(f,e).addScaledVector(u,t).addScaledVector(l,n);s.beam(m(0,-.42),m(0,.42),l,.6,.02,Y,q);for(let e of[-1,1]){s.beam(m(e*.3,-.6),m(e*.3,.45),l,.05,.05,np,K),s.beam(m(0,e*.42),m(0,e*.42+.05),l,.6,.05,np,K);let t=m(e*.26,-.56).addScaledVector(a,-.42);s.beam(m(e*.26,.4,-.04),t,a,.04,.03,np,K)}c.poster(t,mf(n),m(0,0,.014),l,.56,.8)},hg=(e,{decor:t})=>{let{random:n,ball:r,lamp:i,tube:a,lathe:o}=e,{bead:s,ribbon:c,lights:l}=t;t.gable(e),t.panel(e);let u=e=>[(e-.5)*(V-.1),2.28-Math.abs(Math.sin(e*Math.PI*3))*.13,.12];cp(e,u,3.6,.075);for(let e=0;e<=38;e++){let[t,a,o]=u(e/38),c=e%4==0?l[e/4%l.length]:D;i([t,a+n.range(-.05,.04),o+.075],e%4==0?.034:.022,c,2,.007),e%5==2&&r([t,a-.055,o+.06],.026,s,J)}for(let t of[1/3,2/3])_p(e,[u(t)[0],u(t)[1]-.01,.2],.09,c);for(let e of[-1,1]){for(let t=.05;t<sg;t+=.1)i(dg(e,t,.5700000000000001,.02),.026,D,2,.005);for(let t=rg;t<ng;t+=.13)i([e*2.0999999999999996,eg-sg*og-.04,t],.026,D,1.9,.005)}for(let e of[-.95,.95])a([[e,W,-.55],[e,2.24,-.55]],.007,4,rp,q),o([e,2.12,-.55],[[.15,0],[.13,.03],[.04,.1],[.03,.14],[0,.14]],16,Z,J),i([e,2.11,-.55],.06,D,2,.3)},gg=(e,t,n,r)=>{let{x:i,z:a,facing:o}=n,[s,c]=o[0]===0?[_h,H/2]:[H/2,_h];ft(e.grid,i-s,a-c,i+s,a+c);let l=sp(e,t,n);fg(l,r),pg(l),mg(l,r),hg(l,r),r.dress(l);let u=l.at(0,1.9,-1.2);e.light.add(u.x,u.y,u.z,ug,.55)},_g=(e,t,n)=>{let r=ro(n);t.forEach((t,n)=>{gg(e,r,t,gh[n%gh.length])})},e_=(e,t,n)=>{let r=ro(t+1),i=e.flatMap(({x:e,z:t,facing:[n,i]},a)=>{let{keepers:o,apron:s}=gh[a%gh.length];return o.map(a=>{let o=H/2-1.2,c={x:e+i*a+n*o,y:.1,z:t-n*a+i*o,heading:Math.atan2(n,i)+r.range(-.18,.18),scale:r.range(.93,1),phase:r.range(0,N),stride:1};return{parts:go(r,s),pose:c}})}),a=_o(i,n);return a.update(),{group:a.mesh,update:e=>{for(let{pose:t}of i)t.phase+=e*1.7;a.update()},dispose:a.dispose}},t_=9,n_=4,r_=20,i_=e=>{let t=new Map;return{add:(n,r,i,[a,o,s],c)=>{let l=T(e,n,i);if(c<=0||l<0)return;let u=Math.min(19,Math.max(0,Math.floor(r/n_))),d=l*r_+u,f=t.get(d);if(!f){t.set(d,{x:n,y:r,z:i,r:a*c,g:o*c,b:s*c,power:c});return}let p=c/(f.power+c);f.x+=(n-f.x)*p,f.y+=(r-f.y)*p,f.z+=(i-f.z)*p,f.r+=a*c,f.g+=o*c,f.b+=s*c,f.power+=c},toTexture:()=>{let n=e.width*e.depth,r=new Float32Array(n*5);for(let n of t.values()){let t=Math.floor(n.x-e.minX),i=Math.floor(n.z-e.minZ);for(let a=Math.max(0,i-t_);a<=Math.min(e.depth-1,i+t_);a++)for(let i=Math.max(0,t-t_);i<=Math.min(e.width-1,t+t_);i++){let t=a*e.width+i,o=i+.5+e.minX-n.x,s=a+.5+e.minZ-n.z,c=Math.hypot(o,s);if(c>t_)continue;let l=Math.max(0,n.y-e.height[t]),u=1/(1+(c/3)**2)**2*(1-c/t_)/(1+(l/9)**2),d=n.power*u,f=t*5;r[f]+=n.r*u,r[f+1]+=n.g*u,r[f+2]+=n.b*u,r[f+3]+=n.y*d,r[f+4]+=d}}let i=new Uint16Array(n*4);for(let t=0;t<n;t++){let n=t*5,a=r[n+4];i[t*4]=pe.toHalfFloat(r[n]),i[t*4+1]=pe.toHalfFloat(r[n+1]),i[t*4+2]=pe.toHalfFloat(r[n+2]),i[t*4+3]=pe.toHalfFloat(a>0?r[n+3]/a:e.height[t]+3)}let a=new v(i,e.width,e.depth,ue,l);return a.magFilter=he,a.minFilter=he,a.wrapS=b,a.wrapT=b,a.needsUpdate=!0,a}}},a_=.36,o_=()=>new x({depthTest:!1,depthWrite:!1,uniforms:{source:{value:null},reach:{value:new c}},vertexShader:`
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,fragmentShader:`
      uniform sampler2D source;
      uniform vec2 reach;
      varying vec2 vUv;
      void main() {
        vec3 sum = vec3(0.0);
        float total = 0.0;
        for (int i = -7; i <= 7; i++) {
          float t = float(i) / 7.0;
          float weight = exp(-t * t * 3.0);
          // 縦に伸ばしながら、左右にも少しだけ散らす
          vec2 shift = vec2((mod(float(i + 7), 3.0) - 1.0) * reach.x, t * reach.y);
          sum += texture2D(source, vUv + shift).rgb * weight;
          total += weight;
        }
        gl_FragColor = vec4(sum / total, 1.0);
      }
    `}),s_=t=>{let r=()=>new n(1,1,{type:l}),i=r();i.depthBuffer=!0;let a=r(),o=r(),s=o_(),u=new _e(s),f=new de,p={sharp:{value:a.texture},wide:{value:o.texture},matrix:{value:new m}},h=new c,g=new e,_=new m,v=new d,y=new d,b=new ge,x=new ge,ee=()=>{let e=f.matrixWorldInverse.elements;b.set(e[4],e[5],e[6],0),b.w=-(b.x*e[12]+b.y*e[13]+b.z*e[14]);let t=f.projectionMatrix.elements;x.set((Math.sign(b.x)+t[8])/t[0],(Math.sign(b.y)+t[9])/t[5],-1,(1+t[10])/t[14]),b.multiplyScalar(2/b.dot(x)),t[2]=b.x,t[6]=b.y,t[10]=b.z+1,t[14]=b.w},te=(e,t,n,r,i)=>{s.uniforms.source.value=t.texture,s.uniforms.reach.value.set(r,i),e.setRenderTarget(n),u.render(e)};return{mirror:p,render:(e,n,r)=>{if(n.updateMatrixWorld(),g.setFromProjectionMatrix(_.multiplyMatrices(n.projectionMatrix,n.matrixWorldInverse)),n.position.y<=0||!g.intersectsBox(t))return;if(e.getDrawingBufferSize(h).multiplyScalar(a_).ceil(),i.width!==h.x||i.height!==h.y)for(let e of[i,a,o])e.setSize(h.x,h.y);n.getWorldDirection(v),y.set(0,1,0).applyQuaternion(n.quaternion),f.position.set(n.position.x,-n.position.y,n.position.z),f.up.set(-y.x,y.y,-y.z),f.lookAt(f.position.x+v.x,f.position.y-v.y,f.position.z+v.z),f.updateMatrixWorld(),f.projectionMatrix.copy(n.projectionMatrix),p.matrix.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(f.projectionMatrix).multiply(f.matrixWorldInverse),ee();let s=e.getRenderTarget();e.setRenderTarget(i),e.clear(),r(f),te(e,i,a,6e-4,.03),te(e,a,o,.003,.13),e.setRenderTarget(s)},dispose:()=>{for(let e of[i,a,o])e.dispose();s.dispose(),u.dispose()}}},c_=(e,n,r,i)=>{let a=new ce(i,{type:l,generateMipmaps:!0,minFilter:t});return e.probe.value.copy(n),e.boxMin.value.copy(r.min),e.boxMax.value.copy(r.max),{capture:(t,r)=>{let i=new h(.1,400,a);i.position.copy(n),e.env.value=null,i.update(t,r),e.env.value=a.texture},dispose:()=>{e.env.value=null,a.dispose()}}},l_=`"Hiragino Kaku Gothic ProN", "Noto Sans CJK JP", "Noto Sans JP", "Yu Gothic", Meiryo, sans-serif`,u_=`"Optima", "Futura", "Avenir Next", "Helvetica Neue", Arial, sans-serif`,d_=(e,t)=>{let n=document.createElement(`canvas`);n.width=t>=1?Math.round(128*t):128,n.height=t>=1?128:Math.round(128/t);let r=n.getContext(`2d`),i=new re(n);if(i.colorSpace=se,i.minFilter=he,i.generateMipmaps=!1,!r)return i;r.fillStyle=e.background,r.fillRect(0,0,n.width,n.height),r.fillStyle=e.color,r.textAlign=`center`,r.textBaseline=`middle`;let a=[...e.text],o=Math.min(n.height*.68,n.width*.9/a.length);return e.isBrand?(r.font=`500 ${o}px ${u_}`,r.letterSpacing=`${o*.22}px`):r.font=`bold ${o}px ${l_}`,r.fillText(e.text,n.width/2,n.height*.54),i},f_=800,p_=(e,t,n)=>{let r=document.createElement(`canvas`);r.width=Math.round(t*f_),r.height=Math.round(n*f_);let i=r.getContext(`2d`);i&&e(i,r.width,r.height);let a=new re(r);return a.colorSpace=se,a.anisotropy=8,a},m_=()=>{let e=new S,t=new le(1,1),n=new Map;return{group:e,poster:(r,a,s,c,l,u)=>{let d=`poster|${r}`,f=n.get(d)??new o({map:p_(a,l,u),color:0xb4b4b4});n.set(d,f);let p=new i(t,f);p.position.copy(s),p.lookAt(s.clone().add(c)),p.scale.set(l,u,1),e.add(p)},add:(r,a,s,c,l,u,[d,f])=>{let p=Math.round(l/u*10)/10,m=`${r.text}|${r.background}|${r.color}|${p}`,h=n.get(m)??new o({map:d_(r,l/u),color:0xb4b4b4,transparent:r.background===`transparent`});n.set(m,h);let g=new i(t,h);g.position.set(a,s,c),g.scale.set(l,u,1),g.rotation.y=Math.atan2(d,f),e.add(g)},dispose:()=>{t.dispose();for(let e of n.values())e.map?.dispose(),e.dispose()}}},h_=[.05,.062,.115],g_=()=>({env:{value:null},probe:{value:new d},boxMin:{value:new d(-1,-1,-1)},boxMax:{value:new d(1,1,1)}}),__=(e=``)=>`
  uniform float time;
  attribute vec3 tone;
  attribute vec4 extra;
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying vec3 vTone;
  varying vec4 vExtra;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    ${e}
    vWorld = world.xyz;
    vNormal = normal;
    vTone = tone;
    vExtra = extra;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`,e1=`
    if (extra.x > 11.5) {
      // ランタンは、それぞれの調子でゆっくり漂う
      world.y += sin(time * 0.24 + extra.y * 6.28) * 1.3;
      world.x += sin(time * 0.13 + extra.y * 40.0) * 0.9;
    }
`,t1=`
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying vec3 vTone;
  varying vec4 vExtra;
  float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
  }
`,n1=`
  uniform sampler2D lightMap;
  uniform vec4 area;
  uniform vec3 ambient;
  ${hn}
  ${_u}
  vec4 lightAt(vec2 spot) {
    vec4 light = texture2D(lightMap, (spot - area.xy) / area.zw);
    return vec4(light.rgb * hushAt(spot) * flowAt(vec3(spot.x, 0.0, spot.y)), light.a);
  }
  float brightness(vec2 spot) {
    return dot(lightAt(spot).rgb, vec3(0.3, 0.5, 0.2));
  }
  // 明るさの傾きから光の来る向きを推し量り、凹凸に陰影を付ける
  vec3 gather(vec3 world, vec3 n) {
    vec2 spot = world.xz + n.xz * 0.7;
    vec4 light = lightAt(spot);
    float here = dot(light.rgb, vec3(0.3, 0.5, 0.2)) + 0.02;
    vec2 slope = vec2(
      brightness(spot + vec2(1.2, 0.0)) - brightness(spot - vec2(1.2, 0.0)),
      brightness(spot + vec2(0.0, 1.2)) - brightness(spot - vec2(0.0, 1.2))
    ) / here;
    vec3 toLight = normalize(vec3(slope.x * 2.0, clamp((light.a - world.y) * 0.2, -0.9, 0.9) + 0.15, slope.y * 2.0));
    float facing = 0.42 + 0.58 * clamp(dot(n, toLight) * 0.7 + 0.3, 0.0, 1.0);
    float vertical = (world.y - light.a) / 8.0;
    return ambient * (0.75 + 0.25 * n.y) + light.rgb * facing / (1.0 + vertical * vertical * 2.0);
  }
`,r1=`
  
  float awayFromZero(float value) {
    return value < 0.0 ? min(value, -0.0001) : max(value, 0.0001);
  }

  uniform samplerCube env;
  uniform vec3 probe;
  uniform vec3 boxMin;
  uniform vec3 boxMax;
  vec3 surroundings(vec3 world, vec3 ray, float blur) {
    vec3 from = clamp(world, boxMin + 0.05, boxMax - 0.05);
    vec3 safe = vec3(awayFromZero(ray.x), awayFromZero(ray.y), awayFromZero(ray.z));
    vec3 far = max((boxMax - from) / safe, (boxMin - from) / safe);
    float reach = min(far.x, min(far.y, far.z));
    return textureLod(env, from + ray * reach - probe, blur).rgb;
  }
`,i1=(e,t,n)=>({hush:n.uniforms.hush,hushArea:n.uniforms.hushArea,clock:n.uniforms.clock,lightMap:{value:t},area:{value:new ge(e.minX,e.minZ,e.width,e.depth)},ambient:{value:new oe(...h_)},fogTint:{value:ed},fogDensity:{value:nd}}),a1=(e,t,n,r,i)=>new x({uniforms:{...i1(e,t,r),...n,time:i},vertexShader:__(e1),fragmentShader:`
      ${t1}
      ${id}
      ${n1}
      ${r1}
      void main() {
        vec3 n = normalize(vNormal);
        vec3 eye = vWorld - cameraPosition;
        float distanceToEye = length(eye);
        vec3 view = eye / distanceToEye;
        float pattern = floor(vExtra.x + 0.5);
        float gloss = vExtra.y;
        float metal = vExtra.z;
        if (pattern == 5.0 || pattern == 12.0) {
          // 紙のランタン。下の炎に近いほど明るい
          float flame = mix(1.0, 0.3, smoothstep(0.0, 1.0, vExtra.w));
          float rim = 0.65 + 0.35 * abs(dot(n, view));
          gl_FragColor = vec4(applyFog(vTone * flame * rim * hushAt(vWorld.xz) * flowAt(vWorld), distanceToEye * 0.7), 1.0);
          return;
        }
        if (pattern == 10.0) {
          // モミの葉。枝の中の電球に照らされるので、場所ごとの光の色を葉の側で決める
          float needle = noise(vec2(dot(vWorld, vec3(31.0, 9.0, 27.0)), dot(vWorld, vec3(-19.0, 13.0, 33.0))));
          float patchy = noise(vWorld.xz * 0.9 + vWorld.y * vec2(0.7, -0.5));
          float cool = noise(vWorld.zx * 0.35 + vWorld.y * vec2(0.4, 0.3) + 20.0);
          vec3 glow = mix(vec3(1.0, 0.68, 0.36), vec3(0.55, 0.75, 1.0), smoothstep(0.55, 0.85, cool));
          float inner = vExtra.y;
          vec3 light = ambient * 1.6 + glow * hushAt(vWorld.xz) * (0.12 + 0.75 * patchy * patchy) * inner;
          float top = 0.6 + 0.4 * n.y;
          vec3 color = vTone * (0.45 + 0.9 * needle) * light * top;
          gl_FragColor = vec4(applyFog(color, distanceToEye), 1.0);
          return;
        }
        if (pattern == 11.0) {
          // 冬枯れの混じる短い草と、踏み固められた砂利の小道
          vec2 spot = vWorld.xz;
          float near = 1.0 - smoothstep(5.0, 28.0, distanceToEye);
          float blade = noise(spot * vec2(46.0, 13.0) + noise(spot * 4.0) * 4.0);
          float patchy = noise(spot * 0.55) * 0.6 + noise(spot * 2.3) * 0.4;
          vec3 grass = mix(vTone, vec3(0.2, 0.17, 0.08), patchy * 0.55) * mix(1.0, 0.45 + blade * 1.1, near);
          float pebble = hash(floor(spot * 26.0));
          vec3 gravel = vec3(0.3, 0.26, 0.2) * (0.75 + 0.5 * mix(0.5, pebble, near));
          float path = smoothstep(0.35, 0.65, gloss + (noise(spot * 5.0) - 0.5) * 0.35);
          vec3 bump = vec3(blade - 0.5, 0.0, noise(spot * 30.0) - 0.5) * 0.5 * near;
          vec3 color = mix(grass, gravel, path) * gather(vWorld, normalize(n + bump));
          gl_FragColor = vec4(applyFog(color, distanceToEye), 1.0);
          return;
        }
        vec3 side = abs(n.y) > 0.8 ? vec3(1.0, 0.0, 0.0) : normalize(vec3(n.z, 0.0, -n.x));
        vec2 at = abs(n.y) > 0.8 ? vWorld.xz : vec2(dot(vWorld, side), vWorld.y);
        float detail = 1.0 - smoothstep(12.0, 50.0, distanceToEye);
        vec3 albedo = vTone;
        if (pattern == 1.0) {
          float ridge = noise(vec2(at.x * 38.0 + noise(at * 5.0) * 3.0, at.y * 7.0));
          albedo *= mix(1.0, 0.55 + ridge * 0.8, detail);
          n = normalize(n + side * (ridge - 0.5) * 0.8 * detail);
        } else if (pattern == 2.0) {
          vec2 size = vec2(1.2, 0.8);
          vec2 cell = floor(at / size);
          vec2 edge = min(fract(at / size), 1.0 - fract(at / size)) * size;
          float gap = min(edge.x, edge.y);
          float line = fwidth(at.x) + fwidth(at.y);
          float joint = (1.0 - smoothstep(0.006, 0.008 + line, gap)) * min(1.0, 0.02 / max(line, 0.001));
          float vein = noise(at * vec2(1.2, 9.0) + hash(cell) * 20.0);
          albedo *= (0.9 + hash(cell + 7.0) * 0.16) * (0.93 + vein * 0.14 * detail) * (1.0 - joint * 0.6);
        } else if (pattern == 3.0) {
          // 大小の穴で濃淡を付けた金属板。奥の明かりが穴から漏れる
          vec2 cell = floor(at / 0.16);
          vec2 inside = fract(at / 0.16) - 0.5;
          float wave = noise(cell * 0.11) * 0.6 + 0.4 * noise(cell * 0.05 + 9.0);
          float radius = 0.08 + 0.36 * smoothstep(0.25, 0.75, wave);
          float blur = fwidth(at.x) / 0.16 + 0.04;
          float hole = 1.0 - smoothstep(radius - blur, radius + blur, length(inside));
          hole = mix(hole, 3.14 * radius * radius, smoothstep(0.35, 0.9, blur));
          vec3 leak = vec3(0.3, 0.19, 0.09) * hole * smoothstep(0.0, 1.0, noise(cell * 0.03 + 3.0) + 0.2);
          vec3 light = gather(vWorld, n);
          vec3 shine = surroundings(vWorld, reflect(view, n), 4.5);
          vec3 plate = albedo * (light * 0.35 + shine * 0.9) * (1.0 - hole);
          gl_FragColor = vec4(applyFog(plate + leak, distanceToEye), 1.0);
          return;
        } else if (pattern == 6.0) {
          vec2 size = vec2(0.23, 0.078);
          vec2 laid = vec2(at.x / size.x + 0.5 * mod(floor(at.y / size.y), 2.0), at.y / size.y);
          vec2 cell = floor(laid);
          vec2 edge = min(fract(laid), 1.0 - fract(laid)) * size;
          float line = fwidth(at.x) + fwidth(at.y);
          float near = 1.0 - smoothstep(0.012, 0.05, line);
          float joint = (1.0 - smoothstep(0.004, 0.007 + line, min(edge.x, edge.y))) * near;
          float tone = mix(1.0, 0.68 + hash(cell) * 0.6, near) * (0.85 + 0.3 * noise(at * 0.7));
          albedo = mix(albedo * tone, vec3(0.3, 0.28, 0.26), joint * 0.7);
          n = normalize(n + side * (hash(cell + 3.0) - 0.5) * 0.25 * near);
        } else if (pattern == 7.0 || pattern == 8.0) {
          vec2 grain = pattern == 7.0 ? at : at.yx;
          float board = grain.x / 0.15;
          float gap = min(fract(board), 1.0 - fract(board)) * 0.15;
          float line = fwidth(grain.x);
          float joint = (1.0 - smoothstep(0.004, 0.008 + line, gap)) * min(1.0, 0.015 / max(line, 0.001));
          float fiber = noise(vec2(grain.x * 60.0, grain.y * 2.2) + hash(vec2(floor(board), 1.0)) * 30.0);
          albedo *= (0.8 + 0.35 * hash(vec2(floor(board), 4.0))) * (0.85 + 0.3 * fiber * detail) * (1.0 - joint * 0.7);
        } else if (pattern == 9.0) {
          vec2 cell = vec2(at.x / 0.27, vWorld.y / 0.1);
          float near = 1.0 - smoothstep(0.03, 0.14, fwidth(at.x));
          float round = sin(fract(cell.x) * 3.14159);
          albedo *= mix(0.85, (0.45 + 0.65 * round) * (0.85 + 0.3 * hash(floor(cell))), near);
          n = normalize(n + side * (fract(cell.x) - 0.5) * 1.2 * near);
        } else if (pattern == 4.0) {
          albedo *= 0.9 + 0.2 * noise(vec2(at.x * 90.0, at.y * 1.5)) * detail;
        } else {
          albedo *= 0.95 + 0.1 * noise(at * 6.0) * detail;
        }
        vec3 color = albedo * (1.0 - metal * 0.75) * gather(vWorld, n);
        if (gloss > 0.0) {
          float fresnel = pow(1.0 - clamp(-dot(view, n), 0.0, 1.0), 5.0);
          vec3 shine = surroundings(vWorld, reflect(view, n), mix(6.0, 1.0, gloss));
          color += shine * mix(vec3(0.04 + 0.5 * fresnel), albedo * (1.0 + fresnel), metal) * mix(0.6, 1.0, gloss);
        }
        gl_FragColor = vec4(applyFog(color, distanceToEye), 1.0);
      }
    `}),o1=e=>new x({uniforms:{...e,fogTint:{value:ed},fogDensity:{value:nd}},vertexShader:__(),fragmentShader:`
      ${t1}
      ${id}
      ${r1}
      float ellipse(vec2 p, vec2 center, vec2 size) {
        return length((p - center) / size) - 1.0;
      }
      // コートを着たマネキンの影絵
      float mannequin(vec2 p) {
        float body = ellipse(p, vec2(0.0, 1.62), vec2(0.095, 0.13));
        body = min(body, ellipse(p, vec2(0.0, 1.22), vec2(0.21, 0.27)));
        float skirt = 0.13 + (1.25 - p.y) * 0.16;
        if (p.y > 0.62 && p.y < 1.25) body = min(body, abs(p.x) / skirt - 1.0);
        if (p.y > 0.08 && p.y < 0.66) body = min(body, abs(abs(p.x) - 0.08) / 0.05 - 1.0);
        return body;
      }
      vec3 room(vec2 at, vec3 size, vec3 ray, float seed, float isShop, float glow) {
        vec3 warm = mix(vec3(1.0, 0.64, 0.34), vec3(1.0, 0.76, 0.52), hash(vec2(seed, 1.0)));
        ray = vec3(awayFromZero(ray.x), awayFromZero(ray.y), max(ray.z, 0.0001));
        float tx = ((ray.x > 0.0 ? size.x : 0.0) - at.x) / ray.x;
        float ty = ((ray.y > 0.0 ? size.y : 0.0) - at.y) / ray.y;
        float tz = size.z / ray.z;
        float t = min(tx, min(ty, tz));
        vec3 hit = vec3(at, 0.0) + ray * t;
        float deep = hit.z / size.z;
        vec3 paint = mix(vec3(0.85, 0.74, 0.66), vec3(0.5, 0.4, 0.36), hash(vec2(seed, 2.0)));
        vec3 color;
        if (t == tz) {
          color = paint * (0.55 + 0.5 * hit.y / size.y);
          if (isShop > 0.5) {
            // 奥の棚と、間接照明に照らされた商品
            float shelf = fract(hit.y / 0.62);
            float column = floor(hit.x / 0.34);
            float level = floor(hit.y / 0.62);
            float pick = hash(vec2(column + seed * 17.0, level));
            vec3 goods = mix(vec3(0.75, 0.62, 0.46), vec3(0.32, 0.17, 0.11), fract(pick * 7.0));
            float isGoods = step(0.35, pick) * step(shelf, 0.3 + pick * 0.35) * step(0.1, fract(hit.x / 0.34));
            color = mix(color, goods * 0.6, isGoods * step(hit.y, 2.6));
            color += warm * 0.7 * smoothstep(0.75, 1.0, shelf) * step(hit.y, 2.6);
          }
        } else if (t == ty && ray.y > 0.0) {
          vec2 grid = fract(hit.xz / vec2(1.1, 1.2)) - 0.5;
          color = paint * 0.42 + warm * 3.2 * (1.0 - smoothstep(0.05, 0.09, length(grid)));
        } else if (t == ty) {
          color = vec3(0.3, 0.21, 0.14) * (0.8 + 0.3 * hash(floor(hit.xz * vec2(1.4, 6.0))));
        } else {
          color = paint * (0.5 + 0.4 * hit.y / size.y);
        }
        color *= warm * (1.0 - 0.45 * deep);
        if (isShop > 0.5) {
          float near = 0.7 / ray.z;
          vec3 stand = vec3(at, 0.0) + ray * near;
          float slot = floor(stand.x / 1.15);
          float who = hash(vec2(slot + seed * 31.0, 5.0));
          bool isInside = near < t && stand.x > 0.1 && stand.x < size.x - 0.1 && stand.y > 0.0;
          if (isInside && who > 0.45) {
            vec2 local = vec2(stand.x - (slot + 0.5) * 1.15 - (who - 0.7) * 0.5, stand.y - 0.15);
            float soft = 0.04 + near * 0.004;
            float body = 1.0 - smoothstep(-soft, soft, mannequin(local));
            vec3 cloth = mix(vec3(0.62, 0.52, 0.4), vec3(0.12, 0.13, 0.17), step(0.72, who));
            cloth = mix(cloth, vec3(0.42, 0.1, 0.1), step(0.9, who));
            if (local.y > 1.47) cloth = vec3(0.5, 0.43, 0.37);
            // 上からの明かりと丸みの陰影で、平らな影絵に見えないようにする
            float round = 1.0 - 0.6 * smoothstep(0.0, 0.24, abs(local.x + 0.05));
            float shade = (0.35 + 0.75 * smoothstep(0.2, 1.6, local.y)) * round;
            color = mix(color, cloth * warm * shade, body);
          }
        }
        return color * glow;
      }
      void main() {
        vec3 n = normalize(vNormal);
        vec3 eye = vWorld - cameraPosition;
        float distanceToEye = length(eye);
        vec3 view = eye / distanceToEye;
        vec3 right = vec3(n.z, 0.0, -n.x);
        vec3 size = vec3(vTone.xy, floor(vTone.z + 0.001));
        float glow = fract(vTone.z + 0.001);
        vec2 cell = floor(vExtra.xy);
        float seed = hash(cell + floor(vExtra.z + 0.5) * 3.7);
        // 上の階は、部屋ごとに明かりの付き方を変える
        float lit = vExtra.w > 0.5 ? 1.0 : (seed > 0.62 ? 1.0 : 0.12);
        vec3 ray = vec3(dot(view, right), view.y, max(-dot(view, n), 0.0));
        vec3 inside = room(fract(vExtra.xy) * size.xy, size, ray, seed, vExtra.w, glow * lit);

        // 板ガラスのわずかな歪みで、映った光を揺らす
        vec2 at = vec2(dot(vWorld, right), vWorld.y);
        vec2 warp = vec2(noise(at * 0.7) - 0.5, noise(at * 0.7 + 40.0) - 0.5) * 0.012;
        vec3 bent = normalize(n + right * warp.x + vec3(0.0, warp.y, 0.0));
        float fresnel = 0.1 + 0.9 * pow(1.0 - clamp(-dot(view, bent), 0.0, 1.0), 4.0);
        vec3 color = inside * (1.0 - fresnel) + surroundings(vWorld, reflect(view, bent), 0.6) * fresnel;
        gl_FragColor = vec4(applyFog(color, distanceToEye), 1.0);
      }
    `}),s1=(e,t,n,r)=>new x({uniforms:{...i1(e,t,r),mirrorSharp:n.sharp,mirrorWide:n.wide,mirrorMatrix:n.matrix},vertexShader:__(),fragmentShader:`
      uniform sampler2D mirrorSharp;
      uniform sampler2D mirrorWide;
      uniform mat4 mirrorMatrix;
      ${t1}
      ${id}
      ${n1}
      void main() {
        vec3 eye = vWorld - cameraPosition;
        float distanceToEye = length(eye);
        vec3 view = eye / distanceToEye;
        vec2 at = vWorld.xz;
        float paving = floor(vExtra.x + 0.5);
        if (paving == 3.0) {
          // 踏み固められた雪。くぼみに影が落ち、ところどころ氷の粒がきらめく
          float near = 1.0 - smoothstep(6.0, 30.0, distanceToEye);
          vec2 slope = vec2(noise(at * 1.3) - noise(at * 1.3 + vec2(0.3, 0.0)), noise(at * 1.3) - noise(at * 1.3 + vec2(0.0, 0.3)));
          slope += (vec2(noise(at * 11.0), noise(at * 11.0 + 30.0)) - 0.5) * 0.5 * near;
          vec3 snow = vec3(0.5, 0.55, 0.64) * (0.82 + 0.3 * noise(at * 0.5));
          vec3 color = snow * gather(vWorld, normalize(vec3(slope.x, 1.0, slope.y)));
          vec4 projected = mirrorMatrix * vec4(vWorld, 1.0);
          color += texture2D(mirrorWide, projected.xy / projected.w + slope * 0.03).rgb * 0.1;
          vec2 flake = floor(at * 60.0);
          float glint = step(0.994, hash(flake + floor(view.xz * 30.0))) * (1.0 - smoothstep(3.0, 12.0, distanceToEye));
          color += lightAt(at).rgb * glint * 1.6;
          gl_FragColor = vec4(applyFog(color, distanceToEye), 1.0);
          return;
        }
        float isCobble = paving == 2.0 ? 1.0 : 0.0;
        float isFine = paving == 4.0 ? 1.0 : 0.0;
        float isSmall = paving == 1.0 ? 1.0 : isCobble;
        vec2 size = mix(vec2(1.2, 0.6), vec2(0.3, 0.3), isSmall);
        if (isCobble > 0.5) size = vec2(0.2, 0.16);
        if (isFine > 0.5) size = vec2(1.6, 1.6);
        float row = floor(at.y / size.y);
        vec2 shifted = vec2(at.x / size.x + 0.5 * mod(row, 2.0) * (1.0 - isFine), at.y / size.y);
        vec2 cell = floor(shifted);
        vec2 edge = min(fract(shifted), 1.0 - fract(shifted)) * size;
        vec2 line = fwidth(at);
        // 遠くの目地は、細かなちらつきになる前に薄める
        vec2 joints = (1.0 - smoothstep(vec2(0.003), vec2(0.005) + line, edge)) * min(vec2(1.0), 0.012 / max(line, 0.0005));
        float joint = max(joints.x, joints.y);
        float grainFade = 1.0 - smoothstep(4.0, 16.0, distanceToEye);
        float pick = hash(cell + 11.0);
        float cloud = noise(at * 0.45);

        vec3 stone = mix(vec3(0.13, 0.13, 0.135), vec3(0.24, 0.23, 0.225), pick * 0.6 + cloud * 0.4);
        stone *= 1.0 + (hash(floor(at * 170.0)) - 0.5) * 0.5 * grainFade;
        stone *= 1.0 - joint * 0.65;
        stone *= mix(1.0, 0.72, isFine);
        // 丸い石は、縁へ向かって暗く落ちる
        float cobbleFade = isCobble * (1.0 - smoothstep(0.02, 0.1, max(line.x, line.y)));
        vec2 bulge = (fract(shifted) - 0.5) * cobbleFade;
        stone *= 1.0 - 1.6 * dot(bulge, bulge);
        vec3 color = stone * gather(vWorld, normalize(vec3(bulge.x, 1.0, bulge.y)));

        // 石板ごとのごくわずかな傾きで、映る光が目地でずれる
        vec2 tilt = vec2(hash(cell + 3.0), hash(cell + 5.0)) - 0.5;
        tilt += (vec2(noise(at * 9.0), noise(at * 9.0 + 50.0)) - 0.5) * 0.7 * grainFade;
        tilt += bulge * 3.0;
        vec4 projected = mirrorMatrix * vec4(vWorld, 1.0);
        vec2 spot = projected.xy / projected.w + tilt * vec2(0.006, 0.02);
        float polish = mix(1.0 + 0.25 * isFine, 0.55, isSmall) * (0.72 + 0.28 * pick) * (0.8 + 0.3 * cloud);
        vec3 shine = texture2D(mirrorSharp, spot).rgb * 0.45 * polish + texture2D(mirrorWide, spot).rgb * 0.75;
        float grazing = 1.0 - clamp(-view.y, 0.0, 1.0);
        float fresnel = 0.07 + 0.6 * pow(grazing, 3.5);
        color += shine * fresnel * polish * (1.0 - joint * 0.7);
        gl_FragColor = vec4(applyFog(color, distanceToEye), 1.0);
      }
    `}),c1=e=>new x({blending:2,side:2,transparent:!0,depthWrite:!1,uniforms:{time:e,fogDensity:{value:nd*.7}},vertexShader:`
      attribute vec3 tone;
      attribute vec4 extra;
      varying vec3 vWorld;
      varying vec2 vAt;
      varying float vStrength;
      varying float vSeed;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        vAt = extra.xy;
        vStrength = extra.z;
        vSeed = tone.x;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,fragmentShader:`
      uniform float time;
      uniform float fogDensity;
      varying vec3 vWorld;
      varying vec2 vAt;
      varying float vStrength;
      varying float vSeed;
      float hash(float p) {
        return fract(sin(p * 127.1 + vSeed * 31.7) * 43758.5453);
      }
      float noise(float p) {
        float i = floor(p);
        float f = fract(p);
        return mix(hash(i), hash(i + 1.0), f * f * (3.0 - 2.0 * f));
      }
      void main() {
        float along = vAt.x;
        float up = vAt.y;
        // 細かな筋と大きなひだを、違う速さで横へ流す
        float rays = noise(along * 2.6 + time * 0.22) * 0.55 + noise(along * 7.0 - time * 0.3) * 0.45;
        float fold = noise(along * 0.32 - time * 0.09);
        float body = (0.25 + 0.95 * rays * rays) * (0.35 + 0.9 * fold);
        vec3 green = vec3(0.05, 0.95, 0.38);
        vec3 color = mix(vec3(1.0, 0.14, 0.6), green, smoothstep(0.02, 0.12, up));
        color = mix(color, vec3(0.05, 0.6, 0.75), smoothstep(0.25, 0.55, up));
        color = mix(color, vec3(0.48, 0.1, 1.0), smoothstep(0.45, 0.85, up));
        // 裾は明るく締まり、上は筋ごとに違う高さで消える
        float height = 0.55 + 0.45 * noise(along * 1.4 + 9.0 + time * 0.12);
        float fade = smoothstep(0.0, 0.035, up) * pow(max(0.0, 1.0 - up / height), 1.35);
        float hem = exp(-up * 14.0) * 0.6;
        float clear = exp(-pow(distance(cameraPosition, vWorld) * fogDensity, 2.0));
        gl_FragColor = vec4(color * body * (fade + hem * smoothstep(0.0, 0.03, up)) * vStrength * clear, 1.0);
      }
    `}),l1=(e,t,n,r)=>new x({uniforms:{lightMap:{value:t},area:{value:new ge(e.minX,e.minZ,e.width,e.depth)},mirrorSharp:n.sharp,mirrorWide:n.wide,mirrorMatrix:n.matrix,time:r,fogTint:{value:ed},fogDensity:{value:nd}},vertexShader:`
      varying vec3 vWorld;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,fragmentShader:`
      uniform sampler2D lightMap;
      uniform vec4 area;
      uniform sampler2D mirrorSharp;
      uniform sampler2D mirrorWide;
      uniform mat4 mirrorMatrix;
      uniform float time;
      varying vec3 vWorld;
      ${id}
      vec2 hash2(vec2 p) {
        vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.103, 0.0973));
        q += dot(q, q.yzx + 33.33);
        return fract((q.xx + q.yz) * q.zy);
      }
      // 値と、その傾き
      vec3 swell(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        vec2 du = 6.0 * f * (1.0 - f);
        float a = hash2(i).x;
        float b = hash2(i + vec2(1.0, 0.0)).x;
        float c = hash2(i + vec2(0.0, 1.0)).x;
        float d = hash2(i + 1.0).x;
        float k = a - b - c + d;
        return vec3(a + (b - a) * u.x + (c - a) * u.y + k * u.x * u.y, du * (vec2(b - a, c - a) + k * u.yx));
      }
      // 沈めた電球。芯の光と、水ににじむ光を分けて足す
      vec3 sunken(vec2 at, float size, float blur) {
        vec2 cell = floor(at / size);
        vec3 sum = vec3(0.0);
        for (int i = -1; i <= 1; i++) {
          for (int j = -1; j <= 1; j++) {
            vec2 here = cell + vec2(float(i), float(j));
            vec2 pick = hash2(here);
            vec2 other = hash2(here + 71.0);
            float away = length(at - (here + 0.5 + (pick - 0.5) * 0.8) * size);
            vec3 color = other.x < 0.68 ? vec3(0.02, 0.16, 1.0) : (other.x < 0.94 ? vec3(0.14, 0.5, 1.0) : vec3(1.0, 0.72, 0.36));
            float beat = 0.72 + 0.28 * sin(time * 0.9 + other.y * 6.28 + here.x * 0.2);
            float spread = 0.03 + blur;
            float core = exp(-away * away / (spread * spread)) * 0.0011 / (spread * spread);
            sum += color * beat * (core * 3.4 + 0.13 / (1.0 + away * away * 40.0));
          }
        }
        return sum;
      }
      void main() {
        vec3 eye = vWorld - cameraPosition;
        float distanceToEye = length(eye);
        vec3 view = eye / distanceToEye;
        vec2 at = vWorld.xz;
        // 西へ、大小のさざ波が流れる
        vec2 drift = vec2(time * 0.45, 0.0);
        vec2 slope = swell((at + drift) * vec2(0.5, 0.8)).yz * 0.05;
        slope += swell((at + drift * 1.5 + vec2(0.0, time * 0.12)) * 1.7).yz * 0.045;
        slope += swell((at + drift * 2.0 - vec2(0.0, time * 0.2)) * 5.0).yz * 0.03 * (1.0 - smoothstep(12.0, 45.0, distanceToEye));
        vec3 n = normalize(vec3(-slope.x, 1.0, -slope.y));
        float facing = clamp(-dot(view, n), 0.0, 1.0);

        vec3 ray = refract(view, n, 0.75);
        vec2 bed = at + ray.xz / max(-ray.y, 0.2) * 0.75;
        // 遠くや斜めでは1粒が画素より小さくなるので、にじませて明るさだけを残す
        float blur = clamp(length(fwidth(at)) * 0.55, 0.0, 0.4);
        vec3 lights = sunken(bed, 0.46, blur) + sunken(bed * 0.97 + 13.0, 0.62, blur + 0.035) * 0.7;
        vec3 shore = texture2D(lightMap, (at - area.xy) / area.zw).rgb;
        vec3 deep = vec3(0.002, 0.012, 0.045) + shore * vec3(0.01, 0.02, 0.035);
        vec3 color = (deep + lights) * (0.6 + 0.4 * facing);

        vec4 projected = mirrorMatrix * vec4(vWorld, 1.0);
        vec2 spot = projected.xy / projected.w + slope * vec2(0.22, 0.7) / (1.0 + distanceToEye * 0.04);
        vec3 shine = mix(texture2D(mirrorSharp, spot).rgb, texture2D(mirrorWide, spot).rgb, 0.35);
        float fresnel = 0.04 + 0.8 * pow(1.0 - facing, 4.5);
        color = color * (1.0 - fresnel * 0.6) + shine * fresnel * 1.15;
        gl_FragColor = vec4(applyFog(color, distanceToEye), 1.0);
      }
    `}),u1=.35,d1=[0,1,2,3,4],f1={station:[w(0x9a958f),w(9078401)],avenue:[w(0xa89c8c),w(9931644)],plaza:[w(0xb3aca4),w(9407112)],tunnel:[w(9410470),w(8357782)],street:[w(9736332),w(8749438)],stairs:[w(0x9c9288),w(9471870)],river:[w(2766928),w(2503498)],court:[w(0x9c958e),w(8749180)],garden:[w(5925464),w(5267535)],snow:[w(0xb4c0d2),w(10925e3)]},p1={pattern:E.plain,gloss:.3,metal:0},m1=40,h1=({grid:e,mesh:t},n)=>{let{width:r,depth:i,minX:a,minZ:o}=e,s=Array(r*i).fill(null);dt(e,a,o,-a,-o,(t,r,i)=>{let a=e.kind[t];a!==null&&(a===`stairs`?s[t]=`stairs|${e.height[t]}`:e.height[t]===0&&(s[t]=n(a,r,i)?.toString()??null))});let c=new Uint8Array(r*i);for(let n=0;n<s.length;n++){let i=s[n];if(i===null)continue;c[n]=1;let l=n%r,u=1;for(;l+u<r&&u<m1&&s[n+u]===i;)u++;let d=e=>{for(let t=0;t<u;t++)if(s[e+t]!==i)return!1;return!0},f=1;for(;f<m1&&n+f*r<s.length&&d(n+f*r);)f++;for(let e=0;e<f;e++)for(let t=0;t<u;t++)c[n+e*r+t]=1,s[n+e*r+t]=null;let p=l+a,m=Math.floor(n/r)+o,h=d1.find(e=>e.toString()===i);if(h!==void 0){t.floor(p,m,p+u,m+f,0,h);continue}let g=e.height[n];t.box(p+u/2,g/2-.25,m+f/2,u,g+.5,f,w(9407108),p1)}return c},g1=(e,t)=>{let{grid:n,solid:r}=e;r.add(0,-1.6,0,900,1,900,w(2895936));let i=t?h1(e,t):null,a=(e,t,a,o)=>{let s=n.kind[e];if(s===null||i?.[e]||i&&s===`garden`)return;let c=n.height[e],l=Math.floor(t/2)+Math.floor(a/2)&1;r.add(t,(c-1.5)/2,a,o,c+1.5,o,f1[s][l])};for(let e=n.minZ;e<-n.minZ;e+=2)for(let t=n.minX;t<-n.minX;t+=2){let r=[];if(dt(n,t,e,t+2,e+2,(e,t,n)=>r.push([e,t,n])),r.length===0)continue;let[o]=r[0];if(r.every(([e])=>n.kind[e]===n.kind[o]&&n.height[e]===n.height[o]&&i?.[e]===i?.[o])&&r.length===4)a(o,t+1,e+1,2);else for(let[e,t,n]of r)a(e,t,n,1)}},_1=(e,t,n)=>{let r=e.map(({box:{min:e,max:r}})=>Math.hypot(Math.max(e.x-t,0,t-r.x),Math.max(e.z-n,0,n-r.z)));return Math.max(0,r.indexOf(Math.min(...r)))},e0=(e,t,n=[])=>({grid:e,random:ro(t),solid:st(),glow:st(),bulbs:tu(),mesh:en((e,t)=>_1(n,e,t)),light:i_(e),signs:m_()}),t0=(e,t=[],n=!1)=>{let{grid:r}=e,a=e.light.toTexture(),o=mn(),c=ad(r,a,.3,o),l=ad(r,a,0,o),u=od(),d=sd(o),{time:f}=d.uniforms,p=e.mesh.floorArea(),m=s_(p),h=t.map(({at:e,box:t,size:n})=>{let r=g_();return{around:r,probe:c_(r,e,t,n)}}),g=h.length>0?h.map(({around:e})=>e):[g_()],_=g.map(e=>a1(r,a,e,o,f)),v=g.map(o1),y=s1(r,a,m.mirror,o),b=l1(r,a,m.mirror,f),x=c1(f),ee=e.bulbs.build(d),te=e.mesh.build({surface:_,glass:v,floor:y,water:b,veil:x}),ne=new S;ne.add(e.solid.build(c),e.glow.build(u),ee.group,te);let re=new S;return re.add(ne,e.signs.group),{group:re,actorMaterial:l,tick:e=>{d.uniforms.time.value+=e,n&&o.update(d.uniforms.time.value)},prepare:(e,t)=>{let{minAngle:n}=d.uniforms,r=n.value;n.value=r*1.8;for(let{probe:n}of h)n.capture(e,t);n.value=r},beforeRender:(e,t,n)=>{ee.thin(n.position,1),p.isEmpty()||(m.render(e,n,r=>{let{minAngle:i,gain:a}=d.uniforms,o=i.value;ee.thin(n.position,u1),a.value=.8/u1,i.value=o*1.8,y.visible=!1,b.visible=!1,e.render(t,r),y.visible=!0,b.visible=!0,i.value=o,a.value=1}),ee.thin(n.position,1))},dispose:()=>{m.dispose();for(let{probe:e}of h)e.dispose();e.signs.dispose(),a.dispose();for(let e of[c,l,u,d,..._,...v,y,b,x])e.dispose();ne.traverse(e=>{e instanceof i&&e.geometry.dispose(),e instanceof s&&e.dispose()})}}},n0=[tn,rn,ln[4]],r0=(e,t,n,r,i,a=O.none)=>{let{random:o}=e,s=Math.round(80*r);for(let c=0;c<s;c++){let s=o.range(0,N),c=o.range(.5,1.9)*r,l=o.range(5.5,9.5)*r,u=o.range(0,2.5);for(let r=.04;r<1.75;r+=.06){let o=l*(2*r-r*r)*.75+.2;if(o<.1)break;let d=t+Math.cos(s)*c*r,f=n+Math.sin(s)*c*r,p=[u-r*4.5,2.6,.62];k(e,d,o,f,.058,si(on,i,Math.min(1,r)),2.2-r*.7,.0019,p,a)}}e.mesh.lathe([t,0,n],[[.42,0],[.42,.1],[.2,.32],[0,.34]],20,w(6971222),{pattern:E.brushed,gloss:.5,metal:.8})},i0=e=>{for(let{x:t,z:n,size:r,color:i}of C.fountains){let{x0:a,z0:o,x1:s,z1:c}=C.square,l=t>a&&t<s&&n>o&&n<c;r0(e,t,n,r,n0[i],l?O.square:O.none),ft(e.grid,t-.4,n-.4,t+.4,n+.4)}},a0=[.3,.04,1],o0=[.62,.3,1],s0=w(0xff62d8),c0=w(6968646),l0=w(7035452),u0={pattern:E.bark,gloss:0,metal:0},{x:Q,z:$,rx:d0,rz:f0,openings:p0}=C.wisteria,m0=(e,t)=>11-Math.min(1,Math.hypot(e/d0,t/f0))**2*4.6,h0=(e,t,n)=>{let r=Math.cos(e)*d0*t,i=Math.sin(e)*f0*t;return new d(Q+r,m0(r,i)+n,$+i)},g0=e=>[e,0,0],_0=(e,t)=>{let{mesh:n}=e;ft(e.grid,Q-1.6,$-1.6,Q+1.6,$+1.6);for(let r=0;r<9;r++){let i=r/9*N+t.range(-.15,.15),a=t.range(.26,.38),o=e=>{let t=.62+Math.max(0,e-4)**1.5*.15+Math.max(0,1.5-e)**1.4*.75,n=i+e*a;return new d(Q+Math.cos(n)*t,e,$+Math.sin(n)*t)},s=Array.from({length:21},(e,t)=>o(t/20*10)),c=t.range(.34,.5);n.tube(s,s.map((e,t)=>c*(1.15-t/20*.55)),10,c0,u0);for(let n=.3;n<9.6;n+=.05){let r=o(n),a=n*7+i,s=c*(1.15-n*.055)+.03,l=t.chance(.3)?an:o0,u=r.x+Math.cos(a)*s,d=r.z+Math.sin(a)*s;k(e,u,n,d,.05,l,1.7,.006,g0(lu(u-Q,n,d-$)),O.pulse)}}for(let r=0;r<26;r++){let i=r/26*N+t.range(-.08,.08),a=Array.from({length:10},(e,t)=>{let n=.05+t/9*.93;return h0(i+Math.sin(n*5+r)*.13,n,.3+Math.sin(n*9+r*2)*.12)});n.tube(a,a.map((e,t)=>.24*(1.1-t/9)+.03),7,c0,u0);for(let t=0;t<a.length-1;t++){let n=Math.ceil(a[t].distanceTo(a[t+1])/.12);for(let r=0;r<n;r++){let i=r/n,{x:o,y:s,z:c}=a[t].clone().lerp(a[t+1],i);k(e,o,s-.24*(1.1-(t+i)/9)-.06,c,.05,o0,1.7,.004,g0(lu(o-Q,s,c-$)),O.pulse)}}}},ev=({mesh:e,grid:t})=>{let n=(t,n)=>e.tube(t,t.map(()=>n),6,l0,u0),r=2.9;for(let e=-d0+1;e<d0;e+=r){let t=f0*Math.sqrt(1-(e/d0)**2);n(Array.from({length:11},(n,r)=>{let i=-t+t*2*r/10;return new d(Q+e,m0(e,i)+.1,$+i)}),.045)}for(let e=-f0+1;e<f0;e+=r){let t=d0*Math.sqrt(1-(e/f0)**2);n(Array.from({length:11},(n,r)=>{let i=-t+t*2*r/10;return new d(Q+i,m0(i,e)+.17,$+e)}),.045)}n(Array.from({length:61},(e,t)=>h0(t/60*N,.98,.1)),.09);for(let e=0;e<22;e++){let r=(e+.5)/22*N,i=Q+Math.cos(r)*d0*.97,a=$+Math.sin(r)*f0*.97;p0.some(([e,t])=>Math.hypot(i-e,a-t)<4)||(n([new d(i,0,a),new d(i,6.6,a)],.12),ft(t,i-.2,a-.2,i+.2,a+.2))}},tv=(e,t,n,r,i,a,o)=>{let s=Math.round(a*23),c=t.range(-.1,.1),l=t.range(-.1,.1);for(let u=0;u<s;u++){let d=u/s,f=.32*(1-d)**.75*Math.min(1,.4+d*5)+.025,p=u*2.4,m=si(o,an,d**2.5*.5),h=n+Math.cos(p)*f+c*d*a,g=r+Math.sin(p)*f+l*d*a,_=i-d*a+t.range(-.04,.04),v=lu(n-Q,i,r-$,d*a);k(e,h,_,g,t.range(.066,.088),m,1.75-d*.3,.0045,g0(v),O.pulse)}},nv=e=>{let t=ro(C.seed+160);_0(e,t),ev(e);let n=1.4;for(let r=-d0;r<=d0;r+=n)for(let i=-f0;i<=f0;i+=n){let n=r+t.range(-.5,.5),a=i+t.range(-.5,.5),o=Math.hypot(n/d0,a/f0);if(o>1||Math.hypot(n,a)<2.6)continue;let s=.5+.5*Math.sin(Math.atan2(a,n)*2+o*3.4),c=si(t.chance(.25)?o0:a0,s0,s**3*.9),l=m0(n,a),u=.6+.4*Math.sin(n*.35)*Math.cos(a*.4),d=Math.min(l-2.7,t.range(1.6,3.6)+u*2);tv(e,t,Q+n,$+a,l,d,c)}for(let n=0;n<6500;n++){let n=Math.sqrt(t.next())*1.12,r=t.range(0,N),i=t.chance(.3)?cn:t.chance(.5)?o0:a0,a=Math.cos(r)*d0*n,o=Math.sin(r)*f0*n;di(e,Q+a,$+o,.042,i,1.5,.005,O.pulse,g0(uu(a,o)))}},rv=1.7,iv=.0022,av=new Set([`KeyW`,`KeyA`,`KeyS`,`KeyD`,`ArrowUp`,`ArrowDown`,`ArrowLeft`,`ArrowRight`,`ShiftLeft`,`ShiftRight`]),ov=(e,t)=>{let n=new Set,r=0,i=0,a=()=>document.pointerLockElement===e,o=(e,t)=>Number(n.has(e))-Number(n.has(t)),s=e=>{!av.has(e.code)||e.ctrlKey||e.metaKey||e.altKey||(e.preventDefault(),n.add(e.code))},c=e=>{n.delete(e.code)},l=()=>n.clear(),u=e=>{a()&&(r+=e.movementX,i+=e.movementY)},d=()=>{a()||Promise.resolve(e.requestPointerLock()).catch(()=>void 0)},f=()=>t(a());return window.addEventListener(`keydown`,s),window.addEventListener(`keyup`,c),window.addEventListener(`blur`,l),document.addEventListener(`mousemove`,u),document.addEventListener(`pointerlockchange`,f),e.addEventListener(`click`,d),{walk:()=>({forward:o(`KeyW`,`KeyS`),right:o(`KeyD`,`KeyA`)}),isHurrying:()=>n.has(`ShiftLeft`)||n.has(`ShiftRight`),takeLook:e=>{let t=o(`ArrowRight`,`ArrowLeft`)*rv*e+r*iv,n=o(`ArrowUp`,`ArrowDown`)*rv*.7*e-i*iv;return r=0,i=0,{yaw:t,pitch:n}},dispose:()=>{window.removeEventListener(`keydown`,s),window.removeEventListener(`keyup`,c),window.removeEventListener(`blur`,l),document.removeEventListener(`mousemove`,u),document.removeEventListener(`pointerlockchange`,f),e.removeEventListener(`click`,d),a()&&document.exitPointerLock()}}},sv=()=>{let e=new S,t=new f(500,24,16),n=new x({side:1,depthWrite:!1,uniforms:{horizon:{value:ed}},vertexShader:`
      varying vec3 vDirection;
      void main() {
        vDirection = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,fragmentShader:`
      uniform vec3 horizon;
      varying vec3 vDirection;
      void main() {
        float height = clamp(normalize(vDirection).y, 0.0, 1.0);
        vec3 zenith = vec3(0.0022, 0.0048, 0.021);
        gl_FragColor = vec4(mix(horizon * 1.7, zenith, pow(height, 0.5)), 1.0);
      }
    `}),r=new i(t,n);r.renderOrder=-1;let a=ro(3),o=[],s=[];for(let e=0;e<420;e++){let e=a.range(0,Math.PI*2),t=a.range(.18,1),n=Math.sqrt(1-t*t);o.push(Math.cos(e)*n*460,t*460,Math.sin(e)*n*460);let r=a.next()**3*.8+.12;s.push(r*.9,r*.95,r)}let c=new y;c.setAttribute(`position`,new u(o,3)),c.setAttribute(`color`,new u(s,3));let l=new _({size:2,sizeAttenuation:!1,vertexColors:!0,fog:!1});return e.add(r,new ne(c,l)),{group:e,dispose:()=>{for(let e of[t,n,c,l])e.dispose()}}},cv=4.6,lv=9.5,uv=.3,dv=4.3,fv=.5,pv=1.62,mv=1.3,hv=.16,gv=62,_v=.06,ey=(e,t,r)=>{let i=new te({antialias:!1,powerPreference:`high-performance`});i.setPixelRatio(Math.min(window.devicePixelRatio,1.5)),i.toneMapping=7,i.toneMappingExposure=1,e.append(i.domElement);let a=new ee,o=sv();a.add(o.group);let s=new de(gv,1,.1,1400),u=new tt(i,new n(1,1,{type:l,samples:4})),f=new nt(new c(256,256),hv,0,1);f.compositeMaterial.uniforms.bloomFactors.value=[1,.7,.35,.1,0],u.addPass(new rt(a,s)),u.addPass(f),u.addPass(new et);let p=r(),m=0,h=0,g=0,_=dv,v=0,y=!1,b=0,x={x:0,y:0,z:0,heading:0,scale:.95,phase:0,stride:0},ne=()=>_o([{parts:mo(),pose:x}],p.actorMaterial),S=ne(),re=()=>{let{start:e,grid:t}=p;m=mt(t,e.x,e.z,0),Object.assign(x,{x:e.x,y:m,z:e.z,heading:Math.PI/2-e.yaw,phase:0,stride:0}),h=e.yaw,g=.12,_=dv,v=0,b=e.yaw+Math.PI,a.add(p.group),p.prepare(i,a),a.add(S.mesh)},ie=()=>{a.remove(p.group,S.mesh),S.dispose(),p.dispose()};re();let ae=ov(i.domElement,t),oe=(e,t,n)=>{for(let r of[-.3,uv])for(let i of[-.3,uv])if(pt(p.grid,e+r,t+i,n)===null)return null;return pt(p.grid,e,t,n)},se=e=>{let t=ae.walk(),n=Math.hypot(t.forward,t.right),r=n>0;if(x.stride+=(+!!r-x.stride)*Math.min(1,e*10),r){let r=ae.isHurrying()?lv:cv,i=t.forward/n,a=t.right/n,o=(Math.cos(h)*i-Math.sin(h)*a)*r*e,s=(Math.sin(h)*i+Math.cos(h)*a)*r*e,c=oe(x.x+o,x.z,m);c!==null&&(x.x+=o,m=c);let l=oe(x.x,x.z+s,m);l!==null&&(x.z+=s,m=l);let u=Math.atan2(o,s),d=Math.atan2(Math.sin(u-x.heading),Math.cos(u-x.heading));x.heading+=d*Math.min(1,e*10),x.phase+=e*r*(ae.isHurrying()?2:3.2)}x.y+=(m-x.y)*Math.min(1,e*16),S.update()},ce=new d,le=new d,ue=e=>{let{grid:t}=p;le.set(Math.cos(h)*Math.cos(g),Math.sin(g),Math.sin(h)*Math.cos(g));let n=t.deck[T(t,x.x,x.z)]===m;v+=((n?mv:0)-v)*Math.min(1,e*2.5);let r=x.y+pv+v,i=0;for(;i<fv&&!ht(t,x.x-Math.sin(h)*(i+.25),r,x.z+Math.cos(h)*(i+.25));)i+=.05;ce.set(x.x-Math.sin(h)*i,r+.1,x.z+Math.cos(h)*i);let a=0;for(;a<dv;){let e=a+.1,r=ce.y-le.y*e,i=Math.max(r,x.y+.4),o=ce.x-le.x*e,s=ce.z-le.z*e;if(ht(t,o,i,s)||n&&m-mt(t,o,s,m)>2)break;a=e}_=a<_?a:_+(a-_)*Math.min(1,e*4),s.position.copy(ce).addScaledVector(le,-_),s.position.y=Math.max(s.position.y,x.y+.4),s.up.set(0,1,0),s.lookAt(s.position.x+le.x,s.position.y+le.y,s.position.z+le.z),S.mesh.visible=_>.9},fe=(e,{y:t,distance:n,eye:r})=>{b+=e*_v,s.position.set(Math.cos(b)*n,r,Math.sin(b)*n),s.lookAt(0,t,0),S.mesh.visible=!0},pe=()=>{let t=Math.max(1,e.clientWidth),n=Math.max(1,e.clientHeight);i.setSize(t,n),u.setPixelRatio(i.getPixelRatio()),u.setSize(t,n),s.aspect=t/n,s.updateProjectionMatrix()},me=new ResizeObserver(pe);me.observe(e),pe();let he=performance.now();return i.setAnimationLoop(e=>{let t=Math.min(.05,Math.max(0,(e-he)/1e3));he=e;let n=ae.takeLook(t);y&&p.overview?(b+=n.yaw,fe(t,p.overview)):(h+=n.yaw,g=Math.min(1.15,Math.max(-.95,g+n.pitch)),se(t),ue(t)),p.update(t,x.x,x.z,s.position,m),o.group.position.copy(s.position),p.beforeRender(i,a,s),u.render(t)}),{enter:e=>{ie(),p=e(),S=ne(),re()},setOverview:e=>{y=e},dispose:()=>{i.setAnimationLoop(null),me.disconnect(),ae.dispose(),ie(),o.dispose(),u.dispose(),f.dispose(),i.dispose(),i.domElement.remove()}}};export{ln as $,as as A,di as B,od as C,rs as D,is as E,ro as F,tr as G,ui as H,oi as I,nn as J,nr as K,N as L,ho as M,co as N,ns as O,lo as P,cn as Q,li as R,nd as S,R as T,fi as U,si as V,k as W,rn as X,tn as Y,D as Z,lf as _,c0 as a,T as at,md as b,m0 as c,mt as ct,g1 as d,sn as et,e0 as f,of as g,e_ as h,s0 as i,ft as it,_o as j,L as k,r0 as l,w as lt,_g as m,l0 as n,on as nt,a0 as o,ut as ot,t0 as p,O as q,o0 as r,E as rt,nv as s,dt as st,ey as t,an as tt,i0 as u,cf as v,id as w,ed as x,pd as y,ci as z};