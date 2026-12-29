import{A as e,B as t,Bt as n,F as r,G as i,I as a,K as o,L as s,Lt as c,M as l,O as u,Rt as d,St as f,T as p,W as m,_ as h,a as g,at as _,b as v,c as y,f as b,gt as x,ht as ee,i as te,it as S,j as C,l as w,o as ne,ot as T,p as re,pt as ie,r as ae,rt as E,st as oe,tt as se,x as ce,xt as le,z as ue,zt as de}from"./three.module-EH1jwUqG.js";import{a as et,n as tt,r as nt,t as rt}from"./UnrealBloomPass-vYJvq1mr.js";import{t as it}from"./RenderPass-CFf-y7Gj.js";var at=new d(0,0,1),ot=40,st=(e,t)=>`${Math.floor(e/ot)},${Math.floor(t/ot)}`,D=(e,t=1)=>{let n=new re(e);return[n.r*t,n.g*t,n.b*t]},ct=()=>{let e=new Map,t=new T,n=(t,n,r)=>{let i=st(t,n),a=e.get(i);a?a.push(r):e.set(i,[r])};return{add:(e,r,i,a,o,s,c)=>{let l=new m().compose(new d(e,r,i),t,new d(a,o,s));n(e,i,{matrix:l,color:c})},stick:(e,t,r,i)=>{let a=t.clone().sub(e),o=a.length(),s=new T().setFromUnitVectors(at,a.normalize()),c=e.clone().add(t).multiplyScalar(.5),l=new m().compose(c,s,new d(r,r,o));n(c.x,c.z,{matrix:l,color:i})},build:t=>{let n=new C,r=new re;for(let i of e.values()){let e=new s(new ne(1,1,1),t,i.length);i.forEach((t,n)=>{e.setMatrixAt(n,t.matrix),e.setColorAt(n,r.setRGB(t.color[0],t.color[1],t.color[2]))}),n.add(e)}return n}}},lt=.6,ut=.5,dt=(e=380,t=310)=>{let n=e*t;return{width:e,depth:t,minX:-e/2,minZ:-t/2,kind:Array(n).fill(null),height:new Float32Array(n),deck:new Float32Array(n).fill(NaN),roof:new Float32Array(n).fill(-1/0),blocked:new Uint8Array(n)}},O=(e,t,n)=>{let r=Math.floor(t-e.minX),i=Math.floor(n-e.minZ);return r<0||i<0||r>=e.width||i>=e.depth?-1:i*e.width+r},en=(e,t,n,r,i,a)=>{for(let o=Math.floor(n);o<i;o++)for(let n=Math.floor(t);n<r;n++){let t=O(e,n+.5,o+.5);t>=0&&a(t,n+.5,o+.5)}},tn=(e,t,n,r,i)=>en(e,t,n,r,i,t=>{e.blocked[t]=1}),nn=(e,t,n,r)=>{let i=O(e,t,n);if(i<0||e.kind[i]===null)return null;let a=e.deck[i];if(Math.abs(a-r)<=lt)return a;if(e.blocked[i])return null;let o=e.height[i];return Math.abs(o-r)<=lt?o:null},rn=(e,t,n,r)=>{let i=O(e,t,n);if(i<0)return r;let a=e.height[i],o=e.deck[i];return Math.abs(o-r)<Math.abs(a-r)?o:a},an=(e,t,n,r)=>{let i=O(e,t,r);if(i<0||n<e.height[i]+.2||n<e.roof[i]+.2)return!0;let a=e.deck[i];return n>a-ut-.2&&n<a+.2},k={plain:0,bark:1,stone:2,mesh:3,brushed:4,lantern:5,brick:6,plank:7,siding:8,tile:9,fir:10,grass:11,drifting:12},on=[[-1,-1],[1,-1],[1,1],[-1,1]],sn=({positions:e,normals:t,colors:n,extras:r,indices:a},o)=>{let s=new y;return s.setAttribute(`position`,new u(e,3)),s.setAttribute(`normal`,new u(t,3)),s.setAttribute(`tone`,new u(n,3)),s.setAttribute(`extra`,new u(r,4)),s.setIndex(a),new i(s,o)},cn=(e=()=>0)=>{let t={surface:new Map,glass:new Map,floor:new Map,water:new Map,veil:new Map},n=new g,r=(n,r,i)=>{let a=`${n===`surface`||n===`glass`?e(r,i):0}|${st(r,i)}`,o=t[n].get(a);if(o)return o;let s={positions:[],normals:[],colors:[],extras:[],indices:[]};return t[n].set(a,s),s},i=(e,t,n,r,i,a,o,s,c)=>(e.positions.push(t,n,r),e.normals.push(i,a,o),e.colors.push(s[0],s[1],s[2]),e.extras.push(...c),e.positions.length/3-1),a=(e,t,n,a)=>{let o=r(`surface`,e.x,e.z),s=[a.pattern,a.gloss,a.metal,0];t.forEach((r,a)=>{let c=t[(a+1)%3],l=t[(a+2)%3],u=r.clone().normalize(),d=c.clone().cross(l).dot(r)>0;for(let t of[1,-1]){let a=o.positions.length/3;for(let[a,d]of on)i(o,e.x+r.x*t+c.x*a+l.x*d,e.y+r.y*t+c.y*a+l.y*d,e.z+r.z*t+c.z*a+l.z*d,u.x*t,u.y*t,u.z*t,n,s);let[f,p]=t>0===d?[1,3]:[3,1];o.indices.push(a,a+f,a+2,a,a+2,a+p)}})};return{box:(e,t,n,r,i,o,s,c)=>a(new d(e,t,n),[new d(r/2,0,0),new d(0,i/2,0),new d(0,0,o/2)],s,c),beam:(e,t,n,r,i,o,s)=>{let c=t.clone().sub(e).multiplyScalar(.5),l=n.clone().normalize(),u=c.clone().cross(l).setLength(r/2);a(e.clone().add(t).multiplyScalar(.5),[c,u,l.multiplyScalar(i/2)],o,s)},tube:(e,t,n,a,o)=>{let s=r(`surface`,e[0].x,e[0].z),c=[o.pattern,o.gloss,o.metal,0],l=new d,u=new d,f=new d,p=new d(1,0,0),m=s.positions.length/3;e.forEach((r,o)=>{l.subVectors(e[Math.min(e.length-1,o+1)],e[Math.max(0,o-1)]).normalize(),Math.abs(l.dot(p))>.95&&(p=new d(0,0,1)),f.crossVectors(l,p).normalize(),u.crossVectors(f,l).normalize(),p=u.clone();for(let e=0;e<n;e++){let l=e/n*Math.PI*2,d=u.x*Math.cos(l)+f.x*Math.sin(l),p=u.y*Math.cos(l)+f.y*Math.sin(l),m=u.z*Math.cos(l)+f.z*Math.sin(l),h=t[o];i(s,r.x+d*h,r.y+p*h,r.z+m*h,d,p,m,a,c)}});for(let t=0;t<e.length-1;t++)for(let e=0;e<n;e++){let r=m+t*n+e,i=m+t*n+(e+1)%n;s.indices.push(r,i,r+n,i,i+n,r+n)}},quad:(e,t,n)=>{let[a,o,,s]=e,c=r(`surface`,(a.x+s.x)/2,(a.z+s.z)/2),l=o.clone().sub(a).cross(s.clone().sub(a)).normalize(),u=c.positions.length/3;for(let{x:r,y:a,z:o}of e){let e=[n.pattern,n.gloss,n.metal,0];i(c,r,a,o,l.x,l.y,l.z,t,e)}c.indices.push(u,u+1,u+2,u,u+2,u+3)},ball:([e,t,n],a,o,s,c)=>{let l=r(`surface`,e,n),u=l.positions.length/3,d=[c.pattern,c.gloss,c.metal,0],f=Math.round(o/2);for(let r=0;r<=f;r++){let c=r/f*Math.PI;for(let r=0;r<=o;r++){let u=r/o*Math.PI*2,f=Math.sin(c)*Math.cos(u),p=-Math.cos(c),m=Math.sin(c)*Math.sin(u);i(l,e+f*a,t+p*a,n+m*a,f,p,m,s,d)}}for(let e=0;e<f;e++)for(let t=0;t<o;t++){let n=u+e*(o+1)+t,r=n+o+1;l.indices.push(n,r,n+1,n+1,r,r+1)}},terrain:(e,t,n,a,o,s,c,l)=>{let u=r(`surface`,(e+n)/2,(t+a)/2),f=u.positions.length/3,p=Math.round((n-e)/o),m=Math.round((a-t)/o),h=new d;for(let n=0;n<=m;n++)for(let r=0;r<=p;r++){let a=e+r*o,d=t+n*o;h.set(s(a-.4,d)-s(a+.4,d),.8,s(a,d-.4)-s(a,d+.4)).normalize();let f=[k.grass,c(a,d),0,0];i(u,a,s(a,d),d,h.x,h.y,h.z,l,f)}for(let e=0;e<m;e++)for(let t=0;t<p;t++){let n=f+e*(p+1)+t,r=n+p+1;u.indices.push(n,r,n+1,n+1,r,r+1)}},lathe:([e,t,n],a,o,s,c)=>{let l=r(`surface`,e,n),u=a[a.length-1][1],d=a[0][1];a.slice(1).forEach(([r,f],p)=>{let[m,h]=a[p],g=Math.hypot(r-m,f-h)||1,_=(f-h)/g,v=(m-r)/g,y=l.positions.length/3;for(let a=0;a<=o;a++){let p=a/o*Math.PI*2,g=Math.cos(p),y=Math.sin(p);for(let[a,o]of[[m,h],[r,f]]){let r=(o-d)/(u-d||1),f=[c.pattern,c.gloss,c.metal,r];i(l,e+g*a,t+o,n+y*a,g*_,v,y*_,s,f)}}for(let e=0;e<o;e++){let t=y+e*2;l.indices.push(t,t+1,t+2,t+2,t+1,t+3)}})},pane:(e,t,n,{width:a,height:o,depth:s,glow:c,seed:l,isShop:u})=>{let d=r(`glass`,(e[0]+t[0])/2,(e[2]+t[2])/2),f=Math.hypot(t[0]-e[0],t[2]-e[2]),p=-(t[2]-e[2])/f,m=(t[0]-e[0])/f,h=Math.max(1,Math.round(f/a)),g=d.positions.length/3;for(let[r,a,g]of[[e,0,0],[t,h,0],[t,h,n/o],[e,0,n/o]]){let e=r[1]+(g>0?n:0),t=[a,g,l,+!!u];i(d,r[0],e,r[2],p,0,m,[f/h,o,s+Math.min(.99,c)],t)}d.indices.push(g,g+1,g+2,g,g+2,g+3)},water:(e,t,n,a,o)=>{for(let s=e;s<n;s+=4){let e=Math.min(n,s+4),c=r(`water`,(s+e)/2,(t+a)/2),l=c.positions.length/3;for(let[n,r]of[[s,t],[s,a],[e,a],[e,t]])i(c,n,o,r,0,1,0,[1,1,1],[0,0,0,0]);c.indices.push(l,l+1,l+2,l,l+2,l+3)}},veil:(e,t)=>{e.slice(1).forEach((n,a)=>{let o=e[a],s=r(`veil`,o.foot.x,o.foot.z),c=s.positions.length/3;for(let[e,r]of[[o,0],[n,0],[n,1],[o,1]]){let{x:n,y:a,z:o}=r===0?e.foot:e.head;i(s,n,a,o,0,1,0,[t,0,0],[e.along,r,e.strength,0])}s.indices.push(c,c+1,c+2,c,c+2,c+3)})},floorArea:()=>n.clone(),floor:(e,t,a,o,s,c)=>{n.expandByPoint(new d(e,s,t)).expandByPoint(new d(a,s,o));let l=r(`floor`,(e+a)/2,(t+o)/2),u=l.positions.length/3;for(let[n,r]of[[e,t],[e,o],[a,o],[a,t]])i(l,n,s,r,0,1,0,[1,1,1],[c,0,0,0]);l.indices.push(u,u+1,u+2,u,u+2,u+3)},build:e=>{let n=new C;for(let r of[`surface`,`glass`])for(let[i,a]of t[r])n.add(sn(a,e[r][Number.parseInt(i,10)]));for(let r of[`floor`,`water`,`veil`])for(let i of t[r].values())n.add(sn(i,e[r]));return n}}},ln=D(0xffae42),un=D(0xffcf80),dn=[.015,.11,1],er=[.12,.42,1],tr=[.62,.8,1],nr=D(0xffd9a0),rr=D(0xff6fae),ir=D(0xffb9d6),ar=[D(0xff3040),D(3137626),D(4029951),D(0xffb62e),D(0xff4fc0),D(3530982)];D(5916214),D(3817290),D(9067060);var or=[1,0],sr=[-1,0],cr=[0,1],lr=[0,-1],ur=.5,A={x0:-110,z0:18,x1:-36,z1:72},j={x:-73,z:46},dr=(e,t)=>{let n=Math.min(e-A.x0,A.x1-e,t-A.z0,A.z1-t)/10,r=Math.min(1,Math.max(0,n)),i=6*Math.exp(-(((e-j.x)/20)**2)-((t-j.z)/17)**2),a=2.2*Math.exp(-(((e+99)/9)**2)-((t-33)/10)**2),o=2.4*Math.exp(-(((e+47)/9)**2)-((t-59)/9)**2);return(i+a+o)*r*r*(3-2*r)},ei=e=>ur*(Math.floor(e)+1),M=(e,t,n)=>Array.from({length:Math.floor((t-e)/n)+1},(t,r)=>e+r*n),ti=[{kind:`station`,x0:-150,z0:-30,x1:-118,z1:30},{kind:`street`,x0:-142,z0:-104,x1:-118,z1:-30},{kind:`street`,x0:-142,z0:30,x1:-118,z1:98},{kind:`avenue`,x0:-118,z0:-12,x1:-30,z1:12},{kind:`plaza`,x0:-30,z0:-50,x1:84,z1:50},{kind:`street`,x0:-118,z0:-104,x1:74,z1:-72},{kind:`river`,x0:-110,z0:-94,x1:64,z1:-82,height:()=>-.5},{kind:`river`,x0:64,z0:-104,x1:74,z1:-72,height:()=>-.5},{kind:`street`,x0:-58,z0:-94,x1:-52,z1:-82},{kind:`street`,x0:44,z0:-94,x1:50,z1:-82},{kind:`street`,x0:-6,z0:-72,x1:14,z1:-50},{kind:`street`,x0:56,z0:50,x1:74,z1:72},{kind:`court`,x0:0,z0:72,x1:74,z1:124},{kind:`tunnel`,x0:-118,z0:78,x1:0,z1:98},{kind:`court`,x0:-88,z0:-49,x1:-30,z1:-27},{kind:`court`,x0:-108,z0:-60,x1:-88,z1:-16},{kind:`court`,x0:-118,z0:-45,x1:-108,z1:-31},{kind:`garden`,...A,height:dr},{kind:`garden`,x0:A.x1,z0:34,x1:-30,z1:42},{kind:`garden`,x0:-118,z0:46,x1:A.x0,z1:52},{kind:`snow`,x0:-96,z0:-136,x1:-8,z1:-104},{kind:`street`,x0:-64,z0:-18,x1:-58,z1:-12},{kind:`street`,x0:-64,z0:12,x1:-58,z1:18},{kind:`stairs`,x0:-58,z0:-18,x1:-30,z1:-12,height:e=>ei(e+58)},{kind:`stairs`,x0:-58,z0:12,x1:-30,z1:18,height:e=>ei(e+58)},{kind:`stairs`,x0:8,z0:-104,x1:36,z1:-99,height:e=>ei(36-e)-ur},{kind:`stairs`,x0:62,z0:72,x1:68,z1:100,height:(e,t)=>ei(100-t)-ur}],ni={station:{x:-134,z:0,r:4},a1:{x:-112,z:0,r:2.5},a2:{x:-61,z:0,r:1.5},a3:{x:-32,z:0,r:2.5},pw:{x:-12,z:0,r:2.5},pnw:{x:4,z:-26,r:3},pn:{x:30,z:-31,r:3},pne:{x:56,z:-26,r:3},pe:{x:62,z:0,r:3},pse:{x:56,z:26,r:3},ps:{x:30,z:31,r:3},psw:{x:4,z:26,r:3},n1:{x:0,z:-48,r:2},n2:{x:-1,z:-75.5,r:1.5},r1:{x:47,z:-75.5,r:1.5},r2:{x:47,z:-98,r:1},r3:{x:-55,z:-75.5,r:1.5},r4:{x:-55,z:-100.5,r:1.5},r5:{x:-114,z:-75.5,r:1.5},r6:{x:-114,z:-100.5,r:1.5},nw:{x:-130,z:-88,r:4},m1:{x:61,z:60,r:1},m2:{x:56,z:78,r:2},m3:{x:32,z:80,r:4},m4:{x:32,z:117,r:4},m5:{x:56,z:108,r:3},t1:{x:4,z:88,r:3},t2:{x:-60,z:88,r:4},t3:{x:-114,z:88,r:4},sw:{x:-130,z:93,r:1.5},sw2:{x:-130,z:34,r:2},c1:{x:-33,z:-38,r:2.5},c2:{x:-92,z:-38,r:3},c3:{x:-112,z:-38,r:2},c4:{x:-128,z:-38,r:2},g1:{x:-62,z:26,r:1},g2:{x:-68,z:41,r:1},g3:{x:-46,z:41,r:1},g4:{x:-32,z:38,r:2},g5:{x:-92,z:47,r:1},g6:{x:-114,z:49,r:1.5},g7:{x:-128,z:49,r:1.5},s1:{x:-30,z:-111,r:3},s2:{x:-72,z:-111,r:3},s3:{x:-50,z:-126,r:2},un:{x:-61,z:-15,r:1.5},us:{x:-61,z:15,r:1.5},dn:{x:-27,z:-15,r:1.5,y:14},ds:{x:-27,z:15,r:1.5,y:14},dnw:{x:-26,z:-47.5,r:1.5,y:14},dnn:{x:5,z:-47.5,r:1.5,y:14},dne:{x:81,z:-47.5,r:1.5,y:14},dse:{x:81,z:47.5,r:1.5,y:14},dss:{x:65,z:47.5,r:1.5,y:14},dsw:{x:-26,z:47.5,r:1.5,y:14},b1:{x:5,z:-101.5,r:1.5,y:14},b2:{x:39,z:-101.5,r:1.5},b3:{x:65,z:103,r:1.5}},N={seed:11,areas:ti,decks:[{x0:-30,z0:-50,x1:-22,z1:50},{x0:-22,z0:-50,x1:84,z1:-45},{x0:-22,z0:45,x1:84,z1:50},{x0:78,z0:-45,x1:84,z1:45},{x0:2,z0:-104,x1:8,z1:-50},{x0:62,z0:50,x1:68,z1:72}],square:{x0:-30,z0:-50,x1:84,z1:50},avenue:{z:0,treeXs:M(-113,-36,7),rows:[5,9.6],treeHeight:10.5,gateX:-117},tunnel:{z:88,x0:-114,x1:-3,radius:8,wall:2.4},plaza:{x:30,z:0,treeHeight:46,treeRadius:12,poles:M(0,11,1).map(e=>{let t=(e+.5)/12*Math.PI*2;return[Math.round(30+Math.cos(t)*42),Math.round(Math.sin(t)*42)]})},river:{x0:-110,x1:64,z0:-94,z1:-82,crossings:[-55,47]},pool:{x0:64,z0:-104,x1:74,z1:-72},cathedral:{x:-104,z:-38,gateXs:M(-89,-38,8.5)},wisteria:{x:30,z:98,rx:29,rz:24,openings:[[4,88],[48,79],[50,111]]},garden:{...A,summit:j,trails:[[[-61,17],[-58,26],[-66,34],[j.x,j.z]],[[-30,38],[-42,39],[-54,47],[-64,43],[j.x,j.z]],[[-118,49],[-106,50],[-94,43],[-84,49],[j.x,j.z]]]},aurora:{x0:-118,x1:14,curtains:[{z:-110,bottom:19,tall:24,phase:0,strength:1.1},{z:-123,bottom:15,tall:30,phase:2.1,strength:1.25},{z:-137,bottom:11,tall:37,phase:4.4,strength:1.15}],firs:[[-93,-133,6.4],[-70,-134,5],[-45,-133.5,7],[-29,-134,5.4],[-11,-133,6.6],[-94,-123,4.6],[-10,-119,4.8]],deer:[{x:-88,z:-117,scale:1.3,turn:.4},{x:-80,z:-128,scale:1.9,turn:5.6},{x:-63,z:-131,scale:1.2,turn:.9},{x:-51,z:-116,scale:1.9,turn:2.7},{x:-37,z:-130,scale:1.3,turn:3.6},{x:-22,z:-124,scale:1.8,turn:2.4},{x:-15,z:-112,scale:1.2,turn:3.9}]},fountains:[...[-126,-121].flatMap(e=>[-9.5,9.5].map(t=>({x:e,z:t,size:.7,color:e<-125?0:2}))),...[-8,8].map(e=>({x:-19,z:e,size:1,color:1})),...[-55,-21].map(e=>({x:-95,z:e,size:.9,color:0})),...[-68,-62,-56].flatMap((e,t)=>[-4,12].map(n=>({x:n,z:e,size:.62,color:t}))),...[52,58,64].flatMap((e,t)=>[57.5,72].map(n=>({x:n,z:e,size:.62,color:2-t})))],lanterns:{x0:-152,x1:-114,z0:-104,z1:26,count:900,gap:{z0:-66,z1:-12,top:48}},blossoms:[...M(-106,59,9).map(e=>[e,-80]),...M(-106,59,9).map(e=>[e,-96])].filter(([e,t])=>![-55,47].some(t=>Math.abs(e-t)<4)&&(Math.abs(e-5)>5||t>-90)),ornaments:[{x:-136.5,z:41,radius:4.6,colors:[0,3]},{x:-123,z:55,radius:3.8,colors:[4,5]},{x:-137,z:70,radius:4.2,colors:[1,3]},{x:-123.5,z:86,radius:3.4,colors:[2,5]}],canes:[{x:-121,z:34,lean:-1},{x:-140,z:54,lean:1},{x:-120,z:64,lean:-1},{x:-140,z:82,lean:1}],lightBoxes:[{x:-122.5,z:43.5,size:6},{x:-123,z:73,size:7},{x:-138,z:91,size:5},{x:-141,z:-20,size:3},{x:-145,z:-15,size:2},{x:68,z:116,size:5},{x:6,z:116,size:4}],stalls:[...[-14,-7,60,67].map(e=>({x:e,z:-42,facing:cr})),...[-14,-7,53,46].map(e=>({x:e,z:42,facing:lr})),...[-9,0,9].map(e=>({x:75,z:e,facing:sr}))],station:{x0:-166,z0:-26,x1:-150,z1:26,facing:or},smallTrees:[[-122,-20],[-122,20],[-146,22],[-122,-28],[-138,-46],[-122,-56],[-138,-66],[-122,-70]],garlands:[...M(-70,-53,4).map(e=>({from:[-6,e],to:[14,e+2]})),...M(52,70,4).map(e=>({from:[56,e],to:[74,e+2]})),...M(-98,-36,7).map(e=>({from:[-142,e],to:[-118,e+3]}))],maxBuildingHeight:11,start:{x:-134,z:0,yaw:0},nodes:ni,routes:[[`station`,`a1`,`a2`,`a3`,`pw`,`pnw`,`pn`,`pne`,`pe`,`pse`,`ps`,`psw`,`pw`],[`pnw`,`n1`,`n2`,`r3`,`r5`,`nw`,`station`],[`n2`,`r1`,`r2`,`b2`],[`r3`,`r4`,`r6`,`r5`],[`pse`,`m1`,`m2`,`m3`,`t1`,`t2`,`t3`,`sw`,`sw2`,`station`],[`m2`,`m5`,`m4`,`t1`],[`m5`,`b3`],[`a2`,`un`,`dn`,`dnw`,`dnn`,`dne`,`dse`,`dss`,`dsw`,`ds`,`us`,`a2`],[`dn`,`ds`],[`pnw`,`c1`,`c2`,`c3`,`c4`,`nw`],[`c4`,`station`],[`us`,`g1`,`g2`,`g3`,`g4`,`psw`],[`g2`,`g5`,`g6`,`g7`,`sw2`],[`g7`,`sw`],[`r4`,`s1`,`s3`,`s2`,`r4`],[`dnn`,`b1`,`b2`],[`dss`,`b3`]],spots:[{x:-8,z:0,rx:5,rz:16,count:22,look:[30,0]},{x:30,z:33,rx:18,rz:4,count:18,look:[30,0]},{x:66,z:0,rx:4,rz:14,count:12,look:[30,0]},{x:-22.8,z:0,rx:.2,rz:38,y:14,count:13,look:[30,0]},{x:-29.2,z:0,rx:.2,rz:9,y:14,count:5,look:[-120,0]},{x:30,z:-45.7,rx:40,rz:.2,y:14,count:8,look:[30,0]},{x:7.4,z:-86,rx:.2,rz:10,y:14,count:5,look:[68,-88]},{x:54,z:-76,rx:5,rz:3,count:10,look:[5,-88]},{x:30,z:84,rx:16,rz:5,count:14,look:[30,98]},{x:30,z:111,rx:14,rz:5,count:8,look:[30,98]},{x:-92,z:-38,rx:3,rz:14,count:14,look:[-104,-38]},{x:-29.2,z:-38,rx:.2,rz:8,y:14,count:6,look:[-104,-38]},{x:-29.2,z:38,rx:.2,rz:7,y:14,count:5,look:[-73,46]},{x:-70,z:41,rx:6,rz:2.5,count:6,look:[-73,46]},{x:-52,z:-108,rx:34,rz:3,count:14,look:[-52,-132]},{x:-134,z:-14,rx:9,rz:6,count:10,look:[-130,-70]},{x:-130,z:60,rx:2,rz:25,count:8,look:[-137,60]}]},P={none:0,floor:1,tree:2,square:3,swirl:4,pulse:5},ri=70,ii=200,ai=62,oi=[{at:0,light:new d(1,1,1)},{at:4,light:new d(.12,.13,.2)},{at:14,light:new d(.2,.3,.55)},{at:28,light:new d(.5,.65,.95)},{at:40,light:new d(.55,.6,1)},{at:44,light:new d(1.05,.95,1.05)},{at:52,light:new d(1.25,1,.9)},{at:54,light:new d(1.7,1.35,.95)},{at:ai,light:new d(1,1,1)}],si=()=>{let{x0:e,z0:t,x1:n,z1:r}=N.square,i={value:-1},a={value:new d(1,1,1)},o={value:-1};return{uniforms:{show:i,hush:a,hushArea:{value:new de(e,t,n,r)},clock:o},update:e=>{o.value=e;let t=e<ri?-1:(e-ri)%ii;if(i.value=t>ai?-1:t,i.value<0){a.value.set(1,1,1);return}let n=Math.max(1,oi.findIndex(({at:e})=>e>=i.value)),r=oi[n-1],s=oi[n],c=(i.value-r.at)/(s.at-r.at);a.value.lerpVectors(r.light,s.light,c*c*(3-2*c))}}},ci=`
  uniform vec3 hush;
  uniform vec4 hushArea;
  vec3 hushAt(vec2 spot) {
    vec2 past = max(hushArea.xy - spot, spot - hushArea.zw);
    return mix(hush, vec3(1.0), smoothstep(-2.0, 6.0, max(past.x, past.y)));
  }
`,{x:li,z:ui}=N.plaza,di=`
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
    vec2 away = spot.xz - vec2(${li.toFixed(1)}, ${ui.toFixed(1)});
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
`,F=(e,t,n,r,i,a,o,s,c,l)=>{e.bulbs.add(t,n,r,i,a,o,c,l),e.light.add(t,n,r,a,s)},ea=(e,t,n)=>{let r=O(e.grid,t,n);return r<0?0:e.grid.height[r]},ta=(e,t,n,r,i,a)=>{for(let o=-r;o<=r;o+=3)for(let s=-r;s<=r;s+=3){let c=Math.hypot(o,s);c>r||e.light.add(t+o,3,n+s,i,a*(1-c/r*.7))}},na=new Set([`tunnel`,`court`,`garden`,`snow`]),ra=new Set([`avenue`,`station`]),ia=({x0:e,z0:t,x1:n,z1:r})=>[{facing:[1,0],length:r-t,at:(e,r)=>[n+r,t+e]},{facing:[-1,0],length:r-t,at:(n,r)=>[e-r,t+n]},{facing:[0,1],length:n-e,at:(t,n)=>[e+t,r+n]},{facing:[0,-1],length:n-e,at:(n,r)=>[e+n,t-r]}],I={pattern:k.stone,gloss:.25,metal:0},L={pattern:k.plain,gloss:0,metal:0},R={pattern:k.brushed,gloss:.6,metal:1},aa={pattern:k.mesh,gloss:.5,metal:1},oa=D(4935511),sa=D(0xc9ab78),ca=D(9070148),la=D(0xc9c6bf),ua=D(0xcdbda4),z=D(3487549),da=D(5066581),B=4.1,eo=(e,t,n)=>{let{facing:r,at:i}=n,a=r[0]===0,o=new d(r[0],0,r[1]),s=r[1]===1||r[0]===-1,c={world:e,face:n,random:t,put:(t,n,r,o,s,c,l,u)=>{let[d,f]=i(t,r);e.mesh.box(d,n,f,a?o:c,s,a?c:o,l,u)},bar:(t,n,r,a,s,c,l,u)=>{let[f,p]=i(t,s),[m,h]=i(r,s);e.mesh.beam(new d(f,n,p),new d(m,a,h),o,c,l,u,{...L,gloss:.2})},glass:(n,r,a,o,c)=>{let[l,u]=i(s?n:r,.03),[d,f]=i(s?r:n,.03);e.mesh.pane([l,a,u],[d,a,f],o-a,{width:3.4,height:3.2,depth:5,glow:.26,seed:t.int(1,90),isShop:!1,...c})},sign:(t,n,a,o,s,c)=>{let[l,u]=i(t,a),d={text:s,background:`transparent`,color:c,isBrand:!0};e.signs.add(d,l,n,u,o*s.length*.95,o*1.5,r)},awning:(t,n,a,o,s,l=L)=>{let u=o*.42,[f,p]=i(t,o/2),[m,h]=i(n,o/2),g=new d(r[0]*u,o,r[1]*u),_=a-u/2,v=new d(f,_,p);e.mesh.beam(v,new d(m,_,h),g,Math.hypot(o,u),.07,s,l),c.put((t+n)/2,a-u-.1,o-.02,n-t,.2,.03,s,L)},shopfront:(e,t,n)=>to(c,e,t,n)};return c},to=({put:e,glass:t,sign:n},{u0:r,u1:i,ground:a,name:o},s,c)=>{let l=i-r,u=a+B;t(r+.15,i-.15,a+.12,u-.55,{width:4.6,height:3.4299999999999997,depth:6,glow:.5,isShop:!0}),e((r+i)/2,a+.06,.05,l,.12,.14,z,I),e((r+i)/2,u-.27,.07,l,.56,.16,s,R);let d=Math.max(1,Math.round(l/2.4));for(let t=0;t<=d;t++)e(r+.04+(l-.08)*t/d,a+B/2-.2,.06,.06,3.6999999999999997,.12,s,R);let f=r+(l-.08)*(Math.floor(d/2)+.5)/d;for(let t of[-.95,0,.95])e(f+t,a+1.35,.07,.05,2.5,.1,s,R);e(f,a+2.62,.07,1.95,.06,.1,s,R);for(let t of[-.12,.12])e(f+t,a+1.25,.15,.03,.8,.03,sa,R);n((r+i)/2,u-.27,.165,.24,o,c)},no=[(e,t)=>{let{put:n,glass:r}=e,{u0:i,u1:a,ground:o,roof:s}=t;to(e,t,sa,`#2a2118`),r(i,a,o+B,s);let c=Math.round((a-i)/.42);for(let e=0;e<=c;e++)n(i+.03+(a-i-.06)*e/c,(o+B+s)/2,.17,.05,s-o-B,.32,sa,R);for(let e=o+B+3;e<s-1;e+=3)n((i+a)/2,e,.05,a-i,.16,.1,z,R)},(e,t)=>{let{put:n,glass:r,random:i}=e,{u0:a,u1:o,ground:s,roof:c}=t;to(e,t,ca,`#241a10`);let l=Math.max(1,Math.round((o-a)/2.8)),u=(o-a)/l,d=s+B;for(let e=0;e<l;e++){let t=i.pick([.5,.8,1.2]),o=a+u*(e+.5),s=(u-t)/2;for(let e of[-1,1])n(o+e*(t+s)/2,(d+c)/2,.15,s,c-d,.3,ua,I);n(o,d+.35,.15,t,.7,.3,ua,I),n(o,c-.35,.15,t,.7,.3,ua,I),r(o-t/2,o+t/2,d+.7,c-.7,{width:t,height:3.6,glow:.34});for(let e of[-1,1])n(o+t/2*e,(d+c)/2,.17,.04,c-d-1.4,.32,ca,R)}},(e,t)=>{let{bar:n,glass:r,put:i}=e,{u0:a,u1:o,ground:s,roof:c}=t;to(e,t,z,`#e9d9b4`);let l=s+B;r(a,o,l,c);let u=Math.max(2,Math.round((o-a)/1.7)),d=Math.max(2,Math.round((c-l)/2.2)),f=(o-a)/u,p=(c-l)/d;for(let e=0;e<d;e++)for(let t=0;t<u;t++){let[r,i]=(e+t)%2==0?[t,t+1]:[t+1,t];n(a+r*f,l+e*p,a+i*f,l+(e+1)*p,.1,.11,.18,z)}i((a+o)/2,c-.06,.1,o-a,.14,.2,z,R)},(e,t)=>{let{put:n,glass:r,random:i}=e,{u0:a,u1:o,ground:s,roof:c}=t;to(e,t,oa,`#f4f1ea`);let l=s+B,u=Math.max(1,Math.round((c-l)/2.6)),d=(c-l)/u;for(let e=0;e<u;e++){let t=l+d*e,s=i.range(.16,.36);r(a,o,t+.16,t+d,{height:d,width:2.8}),n((a+o)/2,t+.08,s/2,o-a,.16,s,la,I);for(let e=1;e<=5;e++){let r=t+.16+(d-.16)*e/6;n((a+o)/2,r,s-.03,o-a,.035,.05,sa,R)}for(let e of[a+.05,o-.05])n(e,t+d/2,s/2,.08,d,s,oa,R)}},(e,t)=>{let{bar:n,glass:r,put:i,random:a}=e,{u0:o,u1:s,ground:c,roof:l}=t;to(e,t,z,`#f2ead8`),r(o,s,c+B,l);let u=c+B,d=l-u,f=e=>Math.min(s-.12,Math.max(o+.12,e)),p=(e,t,r,i,o)=>{let s=o===0?l-t:Math.min(l-t,d*a.range(.28,.42));if(s<.05)return;let c=f(e+r*s);n(e,t,c,t+s,.14,i,.26,la),o!==0&&(p(c,t+s-.04,r+a.range(.3,.6),i*.74,o-1),p(c,t+s-.04,r-a.range(.3,.6),i*.74,o-1))},m=Math.max(2,Math.round((s-o)/2.6));for(let e=0;e<m;e++)p(o+(s-o)*(e+.5)/m,u-.1,a.range(-.25,.25),.42,2);i((o+s)/2,l-.1,.14,s-o,.24,.28,la,L)},(e,t)=>{let{put:n}=e,{u0:r,u1:i,ground:a,roof:o}=t;to(e,t,ca,`#fff0d2`);let s=a+B,c=Math.max(1,Math.round((i-r)/1.6)),l=(i-r)/c;for(let e=0;e<c;e++)n(r+l*(e+.5),(s+o)/2,.12,l-.03,o-s,.22,ca,aa)}],ro=[`TSUKIMICHI`,`HOSHIAKARI`,`YOIGURE`,`SHIROGANE`,`MINAMO`,`AKANEYA`,`HIDAMARI`,`KOHAKU`,`YUKIAKARI`],io=(e,t)=>{let n=[];for(let r=0;r<t.length;r++){let[i,a]=t.at(r+.5,.5),o=O(e,i,a),s=o<0?null:e.kind[o],c=o<0?0:e.height[o],l=o<0?0:Math.max(0,e.roof[o]),u=n[n.length-1];u&&u.kind===s&&u.neighbor===l?u.u1=r+1:n.push({u0:r,u1:r+1,kind:s,ground:c,neighbor:l})}return n},ao=(e,t)=>ia(t).some(n=>io(e,n).some(({kind:e})=>e!==null&&(ra.has(e)||e===`stairs`&&t.x1<=N.decks[0].x0))),oo=({mesh:e},t,{x0:n,z0:r,x1:i,z1:a,roof:o})=>{let s=i-n,c=a-r,l=(n+i)/2,u=(r+a)/2;for(let t of[-1,1])e.box(l,o+.25,u+t*(c/2-.12),s,.5,.24,z,L),e.box(l+t*(s/2-.12),o+.25,u,.24,.5,c,z,L);if(Math.min(s,c)<4)return;let d=t.int(2,4),f=l-d*.65,p=u+t.range(-.2,.2)*c;for(let t=0;t<d;t++)e.box(f+t*1.3+.65,o+.55,p,1.05,.9,.85,D(8751244),{...R,metal:.4}),e.lathe([f+t*1.3+.65,o+1,p],[[.34,0],[.34,.06],[0,.03]],14,z,L);e.box(l,o+.12,p+.75,s-1.2,.1,.1,oa,R)},so=(e,t,n,r)=>{let{mesh:i,grid:a,light:o}=e,s=n.x1-n.x0,c=n.z1-n.z0,l=(n.x0+n.x1)/2,u=(n.z0+n.z1)/2;i.box(l,(n.roof-1)/2,u,s,n.roof+1,c,D(7170921),I),i.box(l,n.roof+.02,u,s-.4,.05,c-.4,da,L),oo(e,t,n);let d=no[r%no.length],f=ro[r*4%ro.length];for(let r of ia(n)){let i=eo(e,t,r);for(let{u0:e,u1:t,kind:s,ground:c,neighbor:l}of io(a,r)){if(s!==null&&!na.has(s)&&s!==`stairs`&&s!==`river`&&t-e>=2){d(i,{u0:e,u1:t,ground:c,roof:n.roof,name:f});for(let n=e+1.5;n<t;n+=3){let[e,t]=r.at(n,.6);o.add(e,c+1.6,t,D(0xffd9a8),.16)}continue}s!==null&&na.has(s)&&i.put((e+t)/2,c+.5,.2,t-e,1,.4,D(2242604),L);let a=Math.max(c+2,l+.6);if(!(n.roof-a<1.6))for(let r=e+1.4;r<t-.8;r+=2.6)i.glass(r-.5,r+.5,a,n.roof-.8,{width:1,glow:.12})}}},co=(e,t,n)=>{let{mesh:r,light:i,signs:a}=e,{x0:o,z0:s,x1:c,z1:l,facing:u}=n,d=ia(n).find(e=>e.facing[0]===u[0]&&e.facing[1]===u[1]);if(!d)return;let f=(o+c)/2,p=(s+l)/2,{put:m,glass:h}=eo(e,t,d),g=d.length/2;r.box(f,4,p,c-o,10,l-s,D(7827818),I),h(.4,d.length-.4,.1,7.6,{width:6.4,height:7.5,depth:12,glow:.3,isShop:!1}),m(g,8.3,.08,d.length,1.4,.2,ua,I),r.box(f+1.4,9.35,p,c-o+2.8,.3,l-s+1.6,z,R),r.box(f+1.4,9.14,p,c-o+2.4,.14,l-s+1.2,D(0x9a6a42),{...L,pattern:k.bark});for(let e=0;e<=13;e++){let t=.3+(d.length-.6)*e/13;m(t,4.5,.32,.3,9,.5,D(0x9a6a42),{...L,pattern:k.bark});let[n,r]=d.at(t,1.2);i.add(n,3,r,D(0xffd6a0),.42)}for(let e of[2.9,5.3])m(g,e,.08,d.length-.6,.08,.12,oa,R);let[_,v]=d.at(g,.76);m(g,6.6,.68,8.4,1.3,.12,z,R),a.add({text:`灯ヶ丘駅`,background:`transparent`,color:`#fff4dc`},_,6.6,v,7.4,1.2,u)},V=Math.PI*2,lo=Math.PI*(3-Math.sqrt(5)),uo=(e,t,n)=>[e[0]+(t[0]-e[0])*n,e[1]+(t[1]-e[1])*n,e[2]+(t[2]-e[2])*n],es=(e,t)=>[e[0]*t,e[1]*t,e[2]*t],ts=(e,t)=>{let n=e.findIndex(([e])=>e>=t);if(n<0)return e[e.length-1][1];if(n===0)return e[0][1];let[r,i]=e[n-1],[a,o]=e[n],s=(t-r)/(a-r);return i+(o-i)*s*s*(3-2*s)},ns=(e,t)=>{for(let n=0;n<e;n++){let r=1-(n+.5)/e*2,i=Math.sqrt(1-r*r),a=n*lo;t(Math.cos(a)*i,r,Math.sin(a)*i,n)}},rs=(e,t,n,r,i,a,o,s,c)=>{let{grid:l}=e,u=O(l,t,n);u<0||l.kind[u]===null||l.blocked[u]||l.height[u]!==0||F(e,t,.04,n,r,i,a,o,c,s)},is=(e,t,n,r,i,a,o,s)=>{let c=Math.max(1,Math.round(t.distanceTo(n)/r));for(let r=0;r<=c;r++){let l=r/c;F(e,t.x+(n.x-t.x)*l,t.y+(n.y-t.y)*l,t.z+(n.z-t.z)*l,i,a,o,s)}},as={pattern:k.stone,gloss:.12,metal:0},os={pattern:k.brick,gloss:0,metal:0},ss={pattern:k.siding,gloss:0,metal:0},cs={pattern:k.plank,gloss:0,metal:0},ls={pattern:k.tile,gloss:.25,metal:0},H={pattern:k.plain,gloss:0,metal:0},us={pattern:k.plain,gloss:.3,metal:0},ds={pattern:k.brushed,gloss:.6,metal:1},U=D(0xcfc4b0),W=D(0xd8cdb8),ec=D(0xb98f4e),tc=D(2763824),nc=D(1913639),rc=D(4008478),ic=D(0xc3cddd),ac=D(9314090),oc={plaza:{bodies:[0xb9ad98,0xc2b6a4,0xada08c],finish:as,roof:D(4872792)},river:{bodies:[8010540,9062965,6566956,7753788],finish:os,roof:D(3948357)},gallery:{bodies:[0x9a5a40,0xa89274,7293500,9075302],finish:os,roof:D(3948357)},cathedral:{bodies:[0xaea28e,0xa3947c,0xb5a893],finish:as,roof:D(5260348)},wisteria:{bodies:[9406588,0x9a9184],finish:H,roof:D(2961462)},garden:{bodies:[9405554,0x9c927e,8747110],finish:as,roof:D(5260348)},snow:{bodies:[4861986,5585450,4139552],finish:ss,roof:ic},plain:{bodies:[7170146,7827818,6446942],finish:H,roof:D(5066581)}},sc=(e,t,n)=>e===`plaza`?`plaza`:e===`garden`?`garden`:e===`snow`?`snow`:e===`court`?t<0?`cathedral`:`wisteria`:e===`street`?t<-110?`gallery`:n<-50?`river`:`plaza`:`plain`,cc=({put:e,bar:t},n,r,i,a,o)=>{for(let t=0;t<7;t++){let o=(t+.5)/7*i,s=i-Math.sqrt(i*i-o*o);if(!(s<.02))for(let t of[-1,1])e(n+t*o,r+i-s/2,.06,i/7+.01,s,.1,a,H)}for(let e=0;e<8;e++){let[a,s]=[e,e+1].map(e=>e/8*Math.PI);t(n+Math.cos(a)*i,r+Math.sin(a)*i,n+Math.cos(s)*i,r+Math.sin(s)*i,.14,.13,.16,o)}},lc=(e,t,n,r,i,a,o,s)=>{let{put:c,glass:l}=e;l(t-r/2,t+r/2,n,n+i,{width:r,height:i,depth:3,glow:a}),c(t,n+i/2,.06,.05,i,.06,o,us),c(t,n+i*.55,.06,r,.05,.06,o,us);for(let e of[-1,1])c(t+e*(r/2+.05),n+i/2,.07,.1,i,.12,s,H);c(t,n+i+.1,.09,r+.34,.2,.18,s,H),c(t,n-.07,.12,r+.34,.12,.24,s,H)},uc=({face:e,put:t,world:n,random:r},i,a,o)=>{let[s,c]=e.facing;for(let l=0;l<46;l++){let u=l/46*V,d=o+r.range(-.07,.07),[f,p]=e.at(i+Math.cos(u)*d,.36),m=a+Math.sin(u)*d;t(i+Math.cos(u)*d,m,.27,.17,.17,.14,r.chance(.5)?nc:D(2640175),H),l%2==0&&F(n,f+s*.02,m,p+c*.02,.045,un,1.7,.006,void 0,P.square)}t(i,a-o,.36,.42,.18,.1,ac,H);for(let e of[-.1,.1])t(i+e,a-o-.24,.34,.12,.4,.05,ac,H)},dc=({face:e,world:t},n,r,i,a,o)=>{for(let s=n+o/2;s<r;s+=o){let[n,r]=e.at(s,a);F(t,n,i,r,.05,un,1.8,.012,void 0,P.square)}},el=(e,t)=>{let{put:n,awning:r,glass:i,shopfront:a,random:o}=e,{u0:s,u1:c,ground:l,roof:u}=t,d=(s+c)/2,f=c-s;a(t,ec,`#2a1d10`);let p=l+4.1,m=u-.75,h=Math.max(1,Math.round(f/3.4)),g=f/h,_=Math.max(1,Math.round((m-p)/3)),v=(m-p)/_,y=o.pick([ac,D(2046510),D(2371658)]);for(let t=0;t<h;t++){let a=s+g*(t+.5);r(a-g/2+.3,a+g/2-.3,p-.75,1.05,y);for(let t=0;t<_;t++){let r=p+v*t+.6,s=g*.28,c=t===_-1,l=v-1-(c?s*.3:0),u=o.chance(.55)?.3:.08;i(a-s,a+s,r,r+l,{width:s*2,height:l,depth:4,glow:u}),n(a,r+l/2,.06,.06,l,.07,ec,ds),n(a,r+l*.45,.06,s*2,.06,.07,ec,ds),n(a,r-.1,.14,s*2+.4,.2,.28,U,H),c&&l>s*1.6?cc(e,a,r+l-s,s,U,W):n(a,r+l+.1,.1,s*2+.3,.2,.2,U,H);for(let e of[-1,1])n(a+e*s,r+l/2,.08,.1,l,.14,U,H)}}for(let t=0;t<=h;t++){let r=Math.min(c-.24,Math.max(s+.24,s+g*t));n(r,(p+m)/2,.16,.44,m-p,.32,U,as),n(r,l+1.9,.18,.5,3.8,.36,U,as),n(r,m-.18,.21,.62,.3,.42,W,H),t>0&&t<h&&t%2==1&&uc(e,r,p+1.5,.52)}n(d,p+.12,.22,f,.24,.44,W,H),n(d,m+.1,.24,f,.2,.48,W,H),n(d,m+.32,.34,f,.24,.68,U,H),n(d,m+.6,.3,f,.32,.6,W,H),dc(e,s,c,m-.03,.5,.22)},tl=(e,t)=>{let{put:n,glass:r,awning:i,sign:a,random:o}=e,{u0:s,u1:c,ground:l,roof:u,name:d}=t,f=(s+c)/2,p=c-s,m=l+3.2,h=o.pick([D(2046771),D(2306378),D(4857634),D(2827810)]);n(f,l+.35,.09,p-.3,.7,.18,h,us),r(s+.3,c-.3,l+.7,m-.5,{width:3.6,height:2.7,depth:5,glow:.38,isShop:!0}),n(f,m-.25,.12,p-.2,.5,.24,h,us),n(f,m+.04,.18,p-.1,.1,.36,h,us);let g=Math.max(1,Math.round(p/1.7));for(let e=0;e<=g;e++)n(s+.22+(p-.44)*e/g,l+1.5,.1,.12,3,.2,h,us);n(f,m-1.1,.09,p-.4,.06,.12,h,us),a(f,m-.25,.25,.2,d,`#ecd9b0`),o.chance(.6)&&i(s+.4,c-.4,m-.55,1.2,o.pick([ac,D(2771514),D(9075292)]));let _=Math.max(1,Math.round((u-m-.8)/2.9)),v=(u-.7-m)/_,y=Math.max(1,Math.round(p/2.3));for(let t=0;t<_;t++)for(let n=0;n<y;n++){let r=s+p*(n+.5)/y,i=Math.min(1.75,v-.9);lc(e,r,m+v*t+.6,.95,i,o.chance(.35)?.3:.06,W,W)}for(let[e,t]of[[u-.5,.1],[u-.3,.18],[u-.1,.26]])n(f,e,t/2,p,.2,t,D(5913134),os);for(let t of[s+.22,c-.22]){n(t,m-.75,.3,.16,.26,.16,ec,ds);let[r,i]=e.face.at(t,.42);F(e.world,r,m-.78,i,.07,un,1.7,.12)}},nl=(e,t)=>{let{put:n,random:r}=e,{u0:i,u1:a,ground:o,roof:s}=t,c=(i+a)/2,l=a-i,u=Math.max(2,Math.round((s-o-.7)/3.1)),d=(s-o-.7)/u,f=Math.max(1,Math.round(l/2.5)),p=r.pick([D(3885640),D(4864560),D(4608090)]);n(c,o+.4,.07,l,.8,.14,D(8747626),as);for(let t=0;t<u;t++){let a=o+d*t;t>0&&n(c,a,.08,l,.18,.16,U,H);for(let o=0;o<f;o++){let s=i+l*(o+.5)/f,c=Math.min(1.9,d-1);lc(e,s,a+.75,.95,c,r.chance(.16)?.2:.03,W,U);for(let e of[-1,1])n(s+e*.83,a+.75+c/2,.07,.42,c,.06,p,ss);if(t===1){n(s,a+.55,.32,1.7,.08,.6,U,H),n(s,a+1.35,.6,1.7,.04,.04,tc,ds);for(let e=0;e<=10;e++)n(s-.85+e*.17,a+.95,.6,.025,.8,.025,tc,ds)}}}for(let e of[i+.2,a-.2])for(let t=o+.9;t<s-1;t+=.9)n(e,t,.06,.4,.42,.12,U,H);n(c,s-.45,.18,l,.2,.36,U,H),n(c,s-.2,.28,l,.3,.56,W,H),n(c,o+.3,.42,l-.4,.6,.5,nc,H)},rl={plaza:el,river:tl,gallery:tl,cathedral:nl,wisteria:(e,t)=>{let{put:n,glass:r,awning:i,random:a}=e,{u0:o,u1:s,ground:c,roof:l}=t,u=(o+s)/2,d=s-o,f=c+3;r(o+.2,s-.2,c+.5,f-.4,{width:3,height:2.6,depth:3,glow:.12}),n(u,c+.25,.1,d,.5,.2,rc,cs),n(u,f-.2,.1,d,.4,.2,rc,ss);let p=Math.round(d/.17);for(let e=0;e<=p;e++)n(o+d*e/p,c+1.55,.1,.055,2.2,.07,rc,H);n(u,c+1.4,.13,d,.07,.06,rc,H);let m=Math.max(1,Math.round(d/3));for(let e=0;e<=m;e++)n(Math.min(s-.1,Math.max(o+.1,o+d*e/m)),(c+l)/2,.09,.2,l-c,.18,rc,cs);i(o,s,f+.55,1.15,D(3356220),ls);for(let e=f+1.3;e<l-1.6;e+=2.9)for(let t=0;t<m;t++){let i=o+d*(t+.5)/m,s=Math.min(1.7,d/m-.7);if(!(s<.5)){r(i-s/2,i+s/2,e,e+.95,{width:s,height:.95,depth:3,glow:a.chance(.4)?.16:.03});for(let t=0;t<=s/.15;t++)n(i-s/2+t*.15,e+.47,.07,.06,1,.1,rc,H)}}i(o,s,l+.25,1,D(3356220),ls)},garden:nl,snow:(e,t)=>{let{put:n,random:r}=e,{u0:i,u1:a,ground:o,roof:s}=t,c=(i+a)/2,l=a-i;n(c,o+.45,.1,l,.9,.2,D(7301734),as);let u=Math.max(1,Math.round(l/2.7));for(let t=o+1.3;t<s-2;t+=3)for(let a=0;a<u;a++){let o=i+l*(a+.5)/u;lc(e,o,t,1.05,1.25,r.chance(.3)?.26:.04,W,D(9075304)),n(o,t-.02,.2,1.4,.1,.32,ic,H)}for(let e of[i+.13,a-.13])n(e,(o+s)/2,.1,.26,s-o,.2,D(3022615),cs);n(c,s-.1,.4,l,.2,.8,D(3022615),ss),n(c,s+.14,.36,l,.3,.84,ic,H);for(let e=i+.5;e<a-.3;e+=r.range(.5,1.1))n(e,s-.02,.76,r.range(.3,.6),r.range(.08,.24),.08,ic,H);n(c,o+.16,.5,l,.32,.8,ic,H)},plain:({put:e,glass:t},{u0:n,u1:r,ground:i,roof:a})=>{e((n+r)/2,i+.5,.2,r-n,1,.4,nc,H);for(let e=n+1.4;e<r-.8;e+=2.6)t(e-.5,e+.5,i+2.2,a-.9,{width:1,height:2.6,glow:.05})}},il=[`KAWABE COFFEE`,`YUKIDOKE`,`MATSUBA`,`AKARI-YA`,`KOMOREBI`,`NAGOMI`,`HOTARU`,`TSUMUGI`,`KANADE`],al=(e,t,n,r)=>{let{mesh:i,grid:a,light:o}=e,s=n.x1-n.x0,c=n.z1-n.z0,l=(n.x0+n.x1)/2,u=(n.z0+n.z1)/2,d=ia(n).map(e=>({face:e,runs:io(a,e)})),f=({kind:e,u0:t,u1:n},r)=>sc(e,...r((t+n)/2,.5)),p=oc[d.flatMap(({face:e,runs:t})=>t.map(t=>f(t,e.at))).find(e=>e!==`plain`)??`plain`],m=D(t.pick(p.bodies));i.box(l,(n.roof-1)/2,u,s,n.roof+1,c,m,p.finish),i.box(l,n.roof+.04,u,s-.3,.1,c-.3,p.roof,H);for(let e of[-1,1])i.box(l,n.roof+.22,u+e*(c/2-.12),s,.44,.24,m,p.finish),i.box(l+e*(s/2-.12),n.roof+.22,u,.24,.44,c,m,p.finish);if(Math.min(s,c)>4){let e=l+t.range(-.2,.2)*s,r=u+t.range(-.2,.2)*c;i.box(e,n.roof+.7,r,1.1,1.4,.8,m,p.finish),i.box(e,n.roof+1.45,r,1.3,.14,1,p.roof,H)}let h=il[r%il.length];for(let{face:r,runs:i}of d){let a=eo(e,t,r);for(let e of i){let{u0:t,u1:i,kind:s,ground:c,neighbor:l}=e,u={u0:t,u1:i,ground:c,roof:n.roof,name:h};if(s!==null&&s!==`stairs`&&s!==`river`&&i-t>=2){if(rl[f(e,r.at)](a,u),na.has(s))continue;for(let e=t+1.5;e<i;e+=3){let[t,n]=r.at(e,.6);o.add(t,c+1.6,n,D(0xffd2a0),.2)}continue}let d=Math.max(c+2,l+.6);if(!(n.roof-d<1.8||s===null&&l===0))for(let e=t+1.4;e<i-.8;e+=2.6)a.glass(e-.45,e+.45,d,Math.min(d+1.5,n.roof-.5),{width:.9,glow:.05})}}},ol=e=>{let t=e>>>0,n=()=>{t=t+0x6d2b79f5>>>0;let e=t;return e=Math.imul(e^e>>>15,e|1),(((e^=e+Math.imul(e^e>>>7,e|61))^e>>>14)>>>0)/4294967296},r=(e,t)=>e+(t-e)*n();return{next:n,range:r,int:(e,t)=>Math.floor(r(e,t+1)),pick:e=>e[Math.floor(n()*e.length)],chance:e=>n()<e}},sl=34,cl=3.2,ll=e=>{let t=e.width*e.depth,n=new Int16Array(t).fill(-1),r=new Int32Array(t).fill(-1),i=[];for(let a=0;a<t;a++)e.kind[a]!==null&&(n[a]=0,r[a]=a,i.push(a));for(let a=0;a<i.length;a++){let o=i[a],s=o%e.width,c=[s>0?o-1:-1,s<e.width-1?o+1:-1,o-e.width,o+e.width];for(let e of c)e<0||e>=t||n[e]>=0||(n[e]=n[o]+1,r[e]=r[o],i.push(e))}return{distance:n,origin:r}},ul=e=>{let{grid:t,random:n}=e,{distance:r,origin:i}=ll(t),a=new Uint8Array(r.length),o=(e,n)=>{if(e<0||n<0||e>=t.width||n>=t.depth)return!1;let i=n*t.width+e;return t.kind[i]===null&&!a[i]&&r[i]<=sl&&t.roof[i]<0},s=(e,t)=>e<t+4?Math.min(e,t+4):t,c=[];for(let e=0;e<t.depth;e++)for(let l=0;l<t.width;l++){if(!o(l,e))continue;let u=i[e*t.width+l],d=t.kind[u]??`street`,f=1;for(;f<16&&o(l+f,e);)f++;let p=s(f,n.int(6,10)),m=e=>Array.from({length:p},(e,t)=>t).every(t=>o(l+t,e)),h=1;for(;h<16&&m(e+h);)h++;let g=s(h,n.int(6,10)),_=sl;for(let n=0;n<g;n++)for(let i=0;i<p;i++){let o=(e+n)*t.width+l+i;a[o]=1,_=Math.min(_,r[o])}let v=N.maxBuildingHeight,y=_>1?n.range(.8,1.2):n.range(.5,1),b=Math.max(2,Math.round(v*y/cl))*cl+.8,x={x0:l+t.minX,z0:e+t.minZ,x1:l+p+t.minX,z1:e+g+t.minZ,kind:d,roof:b};c.push(x);for(let n=0;n<g;n++)for(let r=0;r<p;r++)t.roof[(e+n)*t.width+l+r]=b}return c},dl=e=>{let{grid:t}=e,{station:n}=N;for(let e=n.z0;e<n.z1;e++)for(let r=n.x0;r<n.x1;r++){let n=O(t,r+.5,e+.5);n>=0&&(t.roof[n]=10)}let r=ul(e),i=ol(N.seed+70),a=ol(N.seed+90),o=0;for(let[n,s]of r.entries())ao(t,s)?so(e,i,s,o++):al(e,a,s,n);co(e,i,n)},eu=e=>{let{random:t,solid:n,glow:r}=e;for(let e=0;e<190;e++){let i=e/190*Math.PI*2+t.range(-.02,.02),a=t.range(1,1.7),o=Math.cos(i)*225*a,s=Math.sin(i)*180*a,c=t.range(9,18),l=t.range(9,18),u=t.range(20,70);n.add(o,u/2-1,s,c,u+2,l,D(3752282));for(let e=5;e<u-2;e+=3.4)for(let n=0;n<4;n++){if(!t.chance(.4))continue;let i=D(t.pick([0xffcf90,0xffe2b8,0xcfe0ff]),t.range(.25,.55)),a=(n-1.5)*.22;t.chance(.5)?r.add(o-c/2*Math.sign(o),e,s+a*l,.2,1.2,1.4,i):r.add(o+a*c,e,s-l/2*Math.sign(s),1.4,1.2,.2,i)}u>46&&r.add(o,u+1.5,s,.7,.7,.7,[2.4,.12,.1])}},tu=D(0xf0c8a4),nu=new d(1,0,0),ru=new d(0,1,0),G=(e,t,n,r,i)=>({size:e,pivot:t,offset:n,swing:r,color:i}),iu=()=>{let e=D(0xc89a62),t=D(0xb5874f),n=D(0xc4262e),r=D(3810328),i=D(4860958),a=D(2368042);return[G([.15,.34,.16],[-.1,.72,0],[0,-.3,0],.55,a),G([.15,.34,.16],[.1,.72,0],[0,-.3,0],-.55,a),G([.17,.32,.22],[-.1,.72,0],[0,-.56,.02],.55,i),G([.17,.32,.22],[.1,.72,0],[0,-.56,.02],-.55,i),G([.42,.42,.27],[0,1.12,0],[0,0,0],0,e),G([.48,.22,.33],[0,.84,0],[0,0,0],0,e),G([.54,.2,.38],[0,.65,0],[0,0,0],0,t),G([.44,.06,.29],[0,.96,0],[0,0,0],0,t),G([.13,.5,.15],[-.27,1.3,0],[0,-.23,0],-.45,e),G([.13,.5,.15],[.27,1.3,0],[0,-.23,0],.45,e),G([.11,.1,.12],[-.27,1.3,0],[0,-.52,0],-.45,D(0xf2ece4)),G([.11,.1,.12],[.27,1.3,0],[0,-.52,0],.45,D(0xf2ece4)),G([.36,.13,.34],[0,1.37,0],[0,0,0],0,n),G([.12,.46,.05],[.09,1.34,-.19],[0,-.21,0],.12,n),G([.3,.3,.3],[0,1.57,.01],[0,0,0],0,tu),G([.34,.12,.34],[0,1.72,0],[0,0,0],0,r),G([.34,.5,.1],[0,1.53,-.15],[0,0,0],0,r),G([.05,.36,.24],[-.165,1.56,-.05],[0,0,0],0,r),G([.05,.36,.24],[.165,1.56,-.05],[0,0,0],0,r),G([.05,.05,.02],[-.07,1.57,.165],[0,0,0],0,a),G([.05,.05,.02],[.07,1.57,.165],[0,0,0],0,a)]},au=e=>{let t=D(e.pick([2830658,5917246,9211798,6958904,3493951,0xc8b89a,2039844,4874112])),n=D(e.pick([2106156,3356746,4866104])),r=D(e.pick([1840660,3022615,5519402])),i=D(e.pick([0xd8d2c4,0xb83a3a,3829413,0xd9a441,4946522])),a=e.chance(.3)?i:r;return[G([.17,.68,.2],[-.11,.72,0],[0,-.36,0],.55,n),G([.17,.68,.2],[.11,.72,0],[0,-.36,0],-.55,n),G([.46,.78,.28],[0,1.02,0],[0,0,0],0,t),G([.14,.6,.17],[-.3,1.36,0],[0,-.27,0],-.45,t),G([.14,.6,.17],[.3,1.36,0],[0,-.27,0],.45,t),G([.34,.12,.32],[0,1.43,0],[0,0,0],0,i),G([.3,.28,.3],[0,1.62,0],[0,0,0],0,tu),G([.34,.14,.34],[0,1.76,-.01],[0,0,0],0,a),G([.34,.26,.1],[0,1.62,-.14],[0,0,0],0,r)]},ou=(e,t)=>{let n=e.reduce((e,t)=>e+t.parts.length,0),r=new s(new ne(1,1,1),t,n);r.instanceMatrix.setUsage(p),r.frustumCulled=!1;let i=new re,a=0;for(let t of e)for(let e of t.parts)r.setColorAt(a++,i.setRGB(e.color[0],e.color[1],e.color[2]));let o=new m,c=new m,l=new m,u=new T,f=new T,h=new d,g=new d,_=new d(1,1,1),v=new T;return{mesh:r,update:()=>{let t=0;for(let{parts:n,pose:i,isHidden:a}of e){u.setFromAxisAngle(ru,i.heading),o.compose(h.set(i.x,i.y,i.z),u,g.setScalar(a?0:i.scale));let e=Math.sin(i.phase)*i.stride;for(let i of n)f.setFromAxisAngle(nu,e*i.swing),c.compose(h.set(i.pivot[0],i.pivot[1],i.pivot[2]),f,_),l.compose(h.set(i.offset[0],i.offset[1],i.offset[2]),v,g.set(i.size[0],i.size[1],i.size[2])),r.setMatrixAt(t++,c.premultiply(o).multiply(l))}r.instanceMatrix.needsUpdate=!0},dispose:()=>{r.geometry.dispose(),r.dispose()}}},su=D(1923640),cu=D(3504458),lu=D(4929579),uu={pattern:k.bark,gloss:0,metal:0},du=D(0xffc98a),ed=new d(0,1,0),td=e=>e.chance(.3)?[e.range(0,V),V/e.range(2.5,6),e.range(.5,.85)]:void 0,nd=(e,t,n,r,i,a)=>{let o=new d().crossVectors(r,ed).normalize(),s={pattern:k.fir,gloss:a,metal:0},c=uo(su,cu,t.next()),l=(t,n,r)=>{let a=t.clone().addScaledVector(n,r);a.y-=r*.16,e.mesh.tube([t,a],[i*.15,i*.03],3,c,s)};l(n,r,i*1.1);for(let e of[.05,.4,.72])for(let a of[-1,1]){let s=r.clone().multiplyScalar(.72).addScaledVector(o,a*t.range(.6,.85));s.y+=t.range(-.08,.16),l(n.clone().addScaledVector(r,i*e),s.normalize(),i*(.85-e*.5))}},rd=(e,t,n,r,i)=>{let{height:a,radius:o,bottom:s,gaps:c,spray:l,lamps:u,sizes:f,act:p}=i,{mesh:m}=e,h=ea(e,n,r),g=a-s,_=e=>{let t=(1-(1-e)**1.25)*i.layers%1*.26;return o*(1-e)**.88*(1.06-t)+l*.15};m.tube([new d(n,h,r),new d(n,h+a*.5,r),new d(n,h+a,r)],[o*.075,o*.05,.03],14,lu,uu),m.lathe([n,h+s,r],Array.from({length:13},(e,t)=>{let n=t/12;return[t===0||t===12?0:o*(1-n)**.88*.5,n*g+(t===0?.4:0)]}),24,su,{pattern:k.fir,gloss:.08,metal:0});let v=[],y=0;for(let i=0;y<g-l*.3;i++){let a=y/g,f=_(a),p=Math.max(5,Math.round(V*f/(l*1.15))),b=.06+a*.75;for(let g=0;g<p;g++){let _=(g+i%2*.5)/p*V+t.range(-.5,.5)/p,x=f*t.range(.86,1.06),ee=new d(Math.cos(_),0,Math.sin(_)),te=y+t.range(-.55,.55)*c[0]*(1-a*.5),S=e=>new d(n,h+s+te,r).addScaledVector(ee,x*e).add(new d(0,x*(b*e-.3*e+.14*e*e),0)),C=Math.min(.55,1-l*2.2/x),w=Math.max(.1,C);m.tube([S(w*.8),S(.96)],[o*.012,o*.004],4,lu,uu);let ne=Math.max(1,Math.round(x*(1-w)/(l*.75)));for(let n=0;n<=ne;n++){let r=w+(1-w)*n/ne-l*.5/Math.max(x,l),i=S(Math.max(.05,r)),o=S(Math.min(1.1,r+.12)).sub(i).normalize(),s=(n+1)/(ne+1),c=l*t.range(.85,1.15)*(1-a*.25);nd(e,t,i,o,c,.35+.65*s);let f=new d().crossVectors(o,ed).normalize(),p=e=>{let n=i.clone().addScaledVector(o,c*t.range(.1,1.15)).addScaledVector(f,c*t.range(-.6,.6));n.y+=t.range(-.3,.22)*c,v.push({at:n,isBig:e})};for(let e=0;e<u[0];e++)p(!1);for(let e=0;e<u[1];e++)p(!0)}}y+=(c[0]+(c[1]-c[0])*a)*t.range(.9,1.1)}let b=i.power/v.length;for(let{at:n,isBig:r}of v){let a=r?t.pick(ar):i.warm??du,o=f[+!!r]*t.range(.85,1.15),s=r?2.1:t.range(1.5,2.6);F(e,n.x,n.y,n.z,o,a,s,b,r?void 0:td(t),p)}},id=[...[-1,1].flatMap(e=>[{heading:new d(0,e,0),reach:1},{heading:new d(e,0,0),reach:1},{heading:new d(0,0,e),reach:1}]),...[-1,1].flatMap(e=>[-1,1].flatMap(t=>[{heading:new d(e,t,0).normalize(),reach:.66},{heading:new d(0,t,e).normalize(),reach:.66}]))],ad=(e,t,n,r,i,a=P.none)=>{let o=D(0xffcf7a),s=Math.min(.085,i*.05),c=s*1.9,l=[];for(let{heading:e,reach:a}of id){let o=i*a,s=new d(e.z,0,-e.x);s.lengthSq()===0&&s.set(1,0,0),s.normalize();let u=new d().crossVectors(e,s),f=Math.round(o/c);for(let p=1;p<=f;p++){let m=p/f,h=i*.17*a*(1-m),g=Math.max(1,Math.round(V*h/c));for(let i=0;i<g;i++){let a=(i+p%2*.5)/g*V,c=new d(t,n,r).addScaledVector(e,o*m).addScaledVector(s,Math.cos(a)*h).addScaledVector(u,Math.sin(a)*h);l.push({at:c,t:m})}}}let u=i*6.4/l.length;for(let{at:t,t:n}of l)F(e,t.x,t.y,t.z,s*(1-n*.5),o,1.5+n*1.3,u,void 0,a);F(e,t,n,r,i*.3,o,1.6,0,void 0,a)},od=(e,t,n,r,i)=>{let a=ea(e,t,n),o={pattern:k.plain,gloss:.35,metal:0};e.mesh.lathe([t,a,n],[[r,0],[r,i*.85],[r-.06,i],[r-.5,i],[r-.55,i*.7],[0,i*.75]],Math.max(24,Math.round(r*6)),D(8222834),o),r<3&&tn(e.grid,t-r*.7,n-r*.7,t+r*.7,n+r*.7)},sd=.25,cd=[0,0,0],ld=({spots:e,tints:t,blinks:n})=>{let r=ol(1),i=(e,t,n,r)=>{for(let i=0;i<t;i++){let a=e[n*t+i];e[n*t+i]=e[r*t+i],e[r*t+i]=a}};for(let a=e.length/4-1;a>0;a--){let o=r.int(0,a);i(e,4,a,o),i(t,3,a,o),i(n,4,a,o)}},ud=(e,t)=>{ld(e);let{spots:n,tints:o,blinks:s}=e,c=new a;c.setAttribute(`position`,new u([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],3)),c.setIndex([0,1,2,0,2,3]),c.setAttribute(`spot`,new r(new Float32Array(n),4)),c.setAttribute(`tint`,new r(new Float32Array(o),3)),c.setAttribute(`blink`,new r(new Float32Array(s),4)),c.instanceCount=n.length/4;let l=[];for(let e=0;e<n.length;e+=4)l.push(new d(n[e],n[e+1],n[e+2]));let f=new le().setFromPoints(l);return f.radius+=1,c.boundingSphere=f,{mesh:new i(c,t),geometry:c,count:n.length/4}},dd=()=>{let e=new Map;return{add:(t,n,r,i,a,o,s=cd,c=P.none)=>{let l=st(t,r),u=e.get(l)??{spots:[],tints:[],blinks:[]};e.set(l,u),u.spots.push(t,n,r,i),u.tints.push(a[0]*o,a[1]*o,a[2]*o),u.blinks.push(s[0],s[1],s[2],c)},build:t=>{let n=new C,r=[...e.values()].map(e=>ud(e,t));for(let{mesh:e}of r)n.add(e);return{group:n,thin:(e,t)=>{for(let{geometry:n,count:i}of r){let{boundingSphere:r}=n,a=r?r.distanceToPoint(e):0,o=Math.min(1,Math.max(sd,70/Math.max(1,a)));n.instanceCount=Math.ceil(i*o*t)}}}}}},ef=9,tf=4,nf=20,rf=e=>{let t=new Map;return{add:(n,r,i,[a,o,s],c)=>{let l=O(e,n,i);if(c<=0||l<0)return;let u=Math.min(19,Math.max(0,Math.floor(r/tf))),d=l*nf+u,f=t.get(d);if(!f){t.set(d,{x:n,y:r,z:i,r:a*c,g:o*c,b:s*c,power:c});return}let p=c/(f.power+c);f.x+=(n-f.x)*p,f.y+=(r-f.y)*p,f.z+=(i-f.z)*p,f.r+=a*c,f.g+=o*c,f.b+=s*c,f.power+=c},toTexture:()=>{let n=e.width*e.depth,r=new Float32Array(n*5);for(let n of t.values()){let t=Math.floor(n.x-e.minX),i=Math.floor(n.z-e.minZ);for(let a=Math.max(0,i-ef);a<=Math.min(e.depth-1,i+ef);a++)for(let i=Math.max(0,t-ef);i<=Math.min(e.width-1,t+ef);i++){let t=a*e.width+i,o=i+.5+e.minX-n.x,s=a+.5+e.minZ-n.z,c=Math.hypot(o,s);if(c>ef)continue;let l=Math.max(0,n.y-e.height[t]),u=1/(1+(c/3)**2)**2*(1-c/ef)/(1+(l/9)**2),d=n.power*u,f=t*5;r[f]+=n.r*u,r[f+1]+=n.g*u,r[f+2]+=n.b*u,r[f+3]+=n.y*d,r[f+4]+=d}}let i=new Uint16Array(n*4);for(let t=0;t<n;t++){let n=t*5,a=r[n+4];i[t*4]=ce.toHalfFloat(r[n]),i[t*4+1]=ce.toHalfFloat(r[n+1]),i[t*4+2]=ce.toHalfFloat(r[n+2]),i[t*4+3]=ce.toHalfFloat(a>0?r[n+3]/a:e.height[t]+3)}let a=new v(i,e.width,e.depth,oe,l);return a.magFilter=ue,a.minFilter=ue,a.wrapS=b,a.wrapT=b,a.needsUpdate=!0,a}}},{x:af,z:of,rx:sf,rz:cf}=N.wisteria,lf=2.4,uf=20,K=e=>e.toFixed(4),df=(e,t,n,r=0)=>t+Math.hypot(e,n)+r*lf,ep=(e,t)=>df(e,uf,t),tp=`
  // 立ち上がりも引き際もなだらかにして、点滅に見せない
  float swell(float path) {
    float wave = 0.5 + 0.5 * cos((path - clock * ${K(5.5)}) * ${K(V/44)});
    return wave * wave;
  }
  // 電球の色。波の来ていない所も、花の色が分かる明るさを保つ
  vec3 pulseBulb(vec3 color, float path) {
    float lift = swell(path);
    float level = max(color.r, max(color.g, color.b));
    vec3 white = vec3(${tr.map(K).join(`, `)}) * level;
    // 紫の花は明るいと白っぽく見えるので、桃色の花より色を濃く、少し暗くする
    float violet = smoothstep(0.0, 0.5, (color.b - color.r) / max(level, 0.0001));
    vec3 deep = color * mix(vec3(1.0), vec3(0.82, 0.45, 0.8), violet);
    return mix(deep, white, lift * 0.16 * (1.0 - violet)) * (0.58 + 0.72 * lift);
  }
  // 床や人を照らす光に掛ける倍率。藤棚の外では1
  float pulseAt(vec2 spot) {
    vec2 away = spot - vec2(${K(af)}, ${K(of)});
    float edge = length(away / vec2(${K(sf)}, ${K(cf)}));
    if (edge > 1.15) return 1.0;
    float lit = 0.76 + 0.64 * swell(length(away) + ${K(uf)});
    return mix(lit, 1.0, smoothstep(0.95, 1.15, edge));
  }
`,{x0:np,x1:rp,z:ip,radius:ap,wall:op}=N.tunnel,q=e=>e.toFixed(4),sp=`
  uniform float clock;
  
  // x は1本だけある白い帯、y は残りの青い帯の明るさ
  vec2 ribbons(vec3 spot) {
    float angle = atan(spot.z - ${q(ip)}, spot.y - ${q(op)});
    float turn = fract((angle - clock * ${q(.95)}) / 6.28318 + spot.x / ${q(34)}) * 3.0;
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
    float whiten = 0.8 - 0.45 * smoothstep(${q(rp-16)}, ${q(rp)}, spot.x);
    vec3 white = mix(color, vec3(${tr.map(q).join(`, `)}) * level, whiten) * 1.3;
    return mix(color * (1.0 - depth * (1.0 - band.y)), white, band.x);
  }
  // 床や人を照らす光に掛ける倍率。トンネルの外では1
  vec3 swirlAt(vec3 spot) {
    float past = max(abs(spot.z - ${q(ip)}) - ${q(ap)}, max(${q(np)} - spot.x, spot.x - ${q(rp)}));
    past = max(past, spot.y - ${q(op+ap)});
    if (past > 2.0) return vec3(1.0);
    vec2 band = ribbons(spot);
    vec3 lit = 0.4 + band.y * vec3(1.0) + band.x * vec3(3.4, 2.0, 1.3);
    return mix(lit, vec3(1.0), smoothstep(0.2, 2.0, past));
  }

  ${tp}
  vec3 flowBulb(vec3 color, vec3 spot, vec4 blink) {
    if (blink.w > ${(P.pulse-.5).toFixed(1)}) return pulseBulb(color, blink.x);
    return swirlBulb(color, spot, blink.z);
  }
  vec3 flowAt(vec3 spot) {
    if (clock < 0.0) return vec3(1.0);
    return swirlAt(spot) * pulseAt(spot.xz);
  }
`,J=new re(594216),cp=[.095,.105,.175],Y=.0036,lp=.0019,up=`
  uniform vec3 fogTint;
  uniform float fogDensity;
  vec3 applyFog(vec3 color, float distanceToEye) {
    float amount = 1.0 - exp(-pow(distanceToEye * fogDensity, 2.0));
    return mix(color, fogTint, amount);
  }
`,dp=(e,t,n,r)=>new x({uniforms:{lightMap:{value:t},area:{value:new de(e.minX,e.minZ,e.width,e.depth)},ambient:{value:new re(...cp)},noiseAmount:{value:n},hush:r.uniforms.hush,hushArea:r.uniforms.hushArea,clock:r.uniforms.clock,fogTint:{value:J},fogDensity:{value:Y}},vertexShader:`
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
      ${up}
      ${ci}
      ${sp}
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
    `}),em=()=>new x({uniforms:{minAngle:{value:lp},fogTint:{value:J},fogDensity:{value:Y*.7}},vertexShader:`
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
      ${up}
      void main() {
        gl_FragColor = vec4(applyFog(vColor, distance(cameraPosition, vWorld)), 1.0);
      }
    `}),tm=e=>new x({blending:5,blendSrc:201,blendDst:205,transparent:!0,depthWrite:!1,uniforms:{minAngle:{value:lp},time:{value:0},gain:{value:1},show:e.uniforms.show,clock:e.uniforms.clock,fogTint:{value:J},fogDensity:{value:Y*.7}},vertexShader:`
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
      ${di}
      ${sp}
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
        float share = clamp(${70 .toFixed(1)} / vDistance, ${sd.toFixed(2)}, 1.0);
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
    `}),nm=.36,rm=()=>new x({depthTest:!1,depthWrite:!1,uniforms:{source:{value:null},reach:{value:new c}},vertexShader:`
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
    `}),im=t=>{let r=()=>new n(1,1,{type:l}),i=r();i.depthBuffer=!0;let a=r(),o=r(),s=rm(),u=new et(s),f=new se,p={sharp:{value:a.texture},wide:{value:o.texture},matrix:{value:new m}},h=new c,g=new e,_=new m,v=new d,y=new d,b=new de,x=new de,ee=()=>{let e=f.matrixWorldInverse.elements;b.set(e[4],e[5],e[6],0),b.w=-(b.x*e[12]+b.y*e[13]+b.z*e[14]);let t=f.projectionMatrix.elements;x.set((Math.sign(b.x)+t[8])/t[0],(Math.sign(b.y)+t[9])/t[5],-1,(1+t[10])/t[14]),b.multiplyScalar(2/b.dot(x)),t[2]=b.x,t[6]=b.y,t[10]=b.z+1,t[14]=b.w},te=(e,t,n,r,i)=>{s.uniforms.source.value=t.texture,s.uniforms.reach.value.set(r,i),e.setRenderTarget(n),u.render(e)};return{mirror:p,render:(e,n,r)=>{if(n.updateMatrixWorld(),g.setFromProjectionMatrix(_.multiplyMatrices(n.projectionMatrix,n.matrixWorldInverse)),n.position.y<=0||!g.intersectsBox(t))return;if(e.getDrawingBufferSize(h).multiplyScalar(nm).ceil(),i.width!==h.x||i.height!==h.y)for(let e of[i,a,o])e.setSize(h.x,h.y);n.getWorldDirection(v),y.set(0,1,0).applyQuaternion(n.quaternion),f.position.set(n.position.x,-n.position.y,n.position.z),f.up.set(-y.x,y.y,-y.z),f.lookAt(f.position.x+v.x,f.position.y-v.y,f.position.z+v.z),f.updateMatrixWorld(),f.projectionMatrix.copy(n.projectionMatrix),p.matrix.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(f.projectionMatrix).multiply(f.matrixWorldInverse),ee();let s=e.getRenderTarget();e.setRenderTarget(i),e.clear(),r(f),te(e,i,a,6e-4,.03),te(e,a,o,.003,.13),e.setRenderTarget(s)},dispose:()=>{for(let e of[i,a,o])e.dispose();s.dispose(),u.dispose()}}},am=(e,n,r,i)=>{let a=new ae(i,{type:l,generateMipmaps:!0,minFilter:t});return e.probe.value.copy(n),e.boxMin.value.copy(r.min),e.boxMax.value.copy(r.max),{capture:(t,r)=>{let i=new h(.1,400,a);i.position.copy(n),e.env.value=null,i.update(t,r),e.env.value=a.texture},dispose:()=>{e.env.value=null,a.dispose()}}},om=`"Hiragino Kaku Gothic ProN", "Noto Sans CJK JP", "Noto Sans JP", "Yu Gothic", Meiryo, sans-serif`,sm=`"Optima", "Futura", "Avenir Next", "Helvetica Neue", Arial, sans-serif`,cm=(e,t)=>{let n=document.createElement(`canvas`);n.width=t>=1?Math.round(128*t):128,n.height=t>=1?128:Math.round(128/t);let r=n.getContext(`2d`),i=new w(n);if(i.colorSpace=ie,i.minFilter=ue,i.generateMipmaps=!1,!r)return i;r.fillStyle=e.background,r.fillRect(0,0,n.width,n.height),r.fillStyle=e.color,r.textAlign=`center`,r.textBaseline=`middle`;let a=[...e.text],o=Math.min(n.height*.68,n.width*.9/a.length);return e.isBrand?(r.font=`500 ${o}px ${sm}`,r.letterSpacing=`${o*.22}px`):r.font=`bold ${o}px ${om}`,r.fillText(e.text,n.width/2,n.height*.54),i},lm=()=>{let e=new C,t=new E(1,1),n=new Map;return{group:e,add:(r,a,s,c,l,u,[d,f])=>{let p=Math.round(l/u*10)/10,m=`${r.text}|${r.background}|${r.color}|${p}`,h=n.get(m)??new o({map:cm(r,l/u),color:0xb4b4b4,transparent:r.background===`transparent`});n.set(m,h);let g=new i(t,h);g.position.set(a,s,c),g.scale.set(l,u,1),g.rotation.y=Math.atan2(d,f),e.add(g)},dispose:()=>{t.dispose();for(let e of n.values())e.map?.dispose(),e.dispose()}}},um=[.05,.062,.115],dm=()=>({env:{value:null},probe:{value:new d},boxMin:{value:new d(-1,-1,-1)},boxMax:{value:new d(1,1,1)}}),eh=(e=``)=>`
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
`,th=`
    if (extra.x > 11.5) {
      // ランタンは、それぞれの調子でゆっくり漂う
      world.y += sin(time * 0.24 + extra.y * 6.28) * 1.3;
      world.x += sin(time * 0.13 + extra.y * 40.0) * 0.9;
    }
`,nh=`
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
`,rh=`
  uniform sampler2D lightMap;
  uniform vec4 area;
  uniform vec3 ambient;
  ${ci}
  ${sp}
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
`,ih=`
  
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
`,ah=(e,t,n)=>({hush:n.uniforms.hush,hushArea:n.uniforms.hushArea,clock:n.uniforms.clock,lightMap:{value:t},area:{value:new de(e.minX,e.minZ,e.width,e.depth)},ambient:{value:new re(...um)},fogTint:{value:J},fogDensity:{value:Y}}),oh=(e,t,n,r,i)=>new x({uniforms:{...ah(e,t,r),...n,time:i},vertexShader:eh(th),fragmentShader:`
      ${nh}
      ${up}
      ${rh}
      ${ih}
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
    `}),sh=e=>new x({uniforms:{...e,fogTint:{value:J},fogDensity:{value:Y}},vertexShader:eh(),fragmentShader:`
      ${nh}
      ${up}
      ${ih}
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
    `}),ch=(e,t,n,r)=>new x({uniforms:{...ah(e,t,r),mirrorSharp:n.sharp,mirrorWide:n.wide,mirrorMatrix:n.matrix},vertexShader:eh(),fragmentShader:`
      uniform sampler2D mirrorSharp;
      uniform sampler2D mirrorWide;
      uniform mat4 mirrorMatrix;
      ${nh}
      ${up}
      ${rh}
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
    `}),lh=e=>new x({blending:2,side:2,transparent:!0,depthWrite:!1,uniforms:{time:e,fogDensity:{value:Y*.7}},vertexShader:`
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
    `}),uh=(e,t,n,r)=>new x({uniforms:{lightMap:{value:t},area:{value:new de(e.minX,e.minZ,e.width,e.depth)},mirrorSharp:n.sharp,mirrorWide:n.wide,mirrorMatrix:n.matrix,time:r,fogTint:{value:J},fogDensity:{value:Y}},vertexShader:`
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
      ${up}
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
    `}),dh=.35,eg=[0,1,2,3,4],tg={station:[D(0x9a958f),D(9078401)],avenue:[D(0xa89c8c),D(9931644)],plaza:[D(0xb3aca4),D(9407112)],tunnel:[D(9410470),D(8357782)],street:[D(9736332),D(8749438)],stairs:[D(0x9c9288),D(9471870)],river:[D(2766928),D(2503498)],court:[D(0x9c958e),D(8749180)],garden:[D(5925464),D(5267535)],snow:[D(0xb4c0d2),D(10925e3)]},ng={pattern:k.plain,gloss:.3,metal:0},rg=40,ig=({grid:e,mesh:t},n)=>{let{width:r,depth:i,minX:a,minZ:o}=e,s=Array(r*i).fill(null);en(e,a,o,-a,-o,(t,r,i)=>{let a=e.kind[t];a!==null&&(a===`stairs`?s[t]=`stairs|${e.height[t]}`:e.height[t]===0&&(s[t]=n(a,r,i)?.toString()??null))});let c=new Uint8Array(r*i);for(let n=0;n<s.length;n++){let i=s[n];if(i===null)continue;c[n]=1;let l=n%r,u=1;for(;l+u<r&&u<rg&&s[n+u]===i;)u++;let d=e=>{for(let t=0;t<u;t++)if(s[e+t]!==i)return!1;return!0},f=1;for(;f<rg&&n+f*r<s.length&&d(n+f*r);)f++;for(let e=0;e<f;e++)for(let t=0;t<u;t++)c[n+e*r+t]=1,s[n+e*r+t]=null;let p=l+a,m=Math.floor(n/r)+o,h=eg.find(e=>e.toString()===i);if(h!==void 0){t.floor(p,m,p+u,m+f,0,h);continue}let g=e.height[n];t.box(p+u/2,g/2-.25,m+f/2,u,g+.5,f,D(9407108),ng)}return c},ag=(e,t)=>{let{grid:n,solid:r}=e;r.add(0,-1.6,0,900,1,900,D(2895936));let i=t?ig(e,t):null,a=(e,t,a,o)=>{let s=n.kind[e];if(s===null||i?.[e]||i&&s===`garden`)return;let c=n.height[e],l=Math.floor(t/2)+Math.floor(a/2)&1;r.add(t,(c-1.5)/2,a,o,c+1.5,o,tg[s][l])};for(let e=n.minZ;e<-n.minZ;e+=2)for(let t=n.minX;t<-n.minX;t+=2){let r=[];if(en(n,t,e,t+2,e+2,(e,t,n)=>r.push([e,t,n])),r.length===0)continue;let[o]=r[0];if(r.every(([e])=>n.kind[e]===n.kind[o]&&n.height[e]===n.height[o]&&i?.[e]===i?.[o])&&r.length===4)a(o,t+1,e+1,2);else for(let[e,t,n]of r)a(e,t,n,1)}},og=(e,t,n)=>{let r=e.map(({box:{min:e,max:r}})=>Math.hypot(Math.max(e.x-t,0,t-r.x),Math.max(e.z-n,0,n-r.z)));return Math.max(0,r.indexOf(Math.min(...r)))},sg=(e,t,n=[])=>({grid:e,random:ol(t),solid:ct(),glow:ct(),bulbs:dd(),mesh:cn((e,t)=>og(n,e,t)),light:rf(e),signs:lm()}),cg=(e,t=[],n=!1)=>{let{grid:r}=e,a=e.light.toTexture(),o=si(),c=dp(r,a,.3,o),l=dp(r,a,0,o),u=em(),d=tm(o),{time:f}=d.uniforms,p=e.mesh.floorArea(),m=im(p),h=t.map(({at:e,box:t,size:n})=>{let r=dm();return{around:r,probe:am(r,e,t,n)}}),g=h.length>0?h.map(({around:e})=>e):[dm()],_=g.map(e=>oh(r,a,e,o,f)),v=g.map(sh),y=ch(r,a,m.mirror,o),b=uh(r,a,m.mirror,f),x=lh(f),ee=e.bulbs.build(d),te=e.mesh.build({surface:_,glass:v,floor:y,water:b,veil:x}),S=new C;S.add(e.solid.build(c),e.glow.build(u),ee.group,te);let w=new C;return w.add(S,e.signs.group),{group:w,actorMaterial:l,tick:e=>{d.uniforms.time.value+=e,n&&o.update(d.uniforms.time.value)},prepare:(e,t)=>{let{minAngle:n}=d.uniforms,r=n.value;n.value=r*1.8;for(let{probe:n}of h)n.capture(e,t);n.value=r},beforeRender:(e,t,n)=>{ee.thin(n.position,1),p.isEmpty()||(m.render(e,n,r=>{let{minAngle:i,gain:a}=d.uniforms,o=i.value;ee.thin(n.position,dh),a.value=.8/dh,i.value=o*1.8,y.visible=!1,b.visible=!1,e.render(t,r),y.visible=!0,b.visible=!0,i.value=o,a.value=1}),ee.thin(n.position,1))},dispose:()=>{m.dispose();for(let{probe:e}of h)e.dispose();e.signs.dispose(),a.dispose();for(let e of[c,l,u,d,..._,...v,y,b,x])e.dispose();S.traverse(e=>{e instanceof i&&e.geometry.dispose(),e instanceof s&&e.dispose()})}}},lg=[ln,er,ar[4]],ug=(e,t,n,r,i,a=P.none)=>{let{random:o}=e,s=Math.round(80*r);for(let c=0;c<s;c++){let s=o.range(0,V),c=o.range(.5,1.9)*r,l=o.range(5.5,9.5)*r,u=o.range(0,2.5);for(let r=.04;r<1.75;r+=.06){let o=l*(2*r-r*r)*.75+.2;if(o<.1)break;let d=t+Math.cos(s)*c*r,f=n+Math.sin(s)*c*r,p=[u-r*4.5,2.6,.62];F(e,d,o,f,.058,uo(nr,i,Math.min(1,r)),2.2-r*.7,.0019,p,a)}}e.mesh.lathe([t,0,n],[[.42,0],[.42,.1],[.2,.32],[0,.34]],20,D(6971222),{pattern:k.brushed,gloss:.5,metal:.8})},dg=e=>{for(let{x:t,z:n,size:r,color:i}of N.fountains){let{x0:a,z0:o,x1:s,z1:c}=N.square,l=t>a&&t<s&&n>o&&n<c;ug(e,t,n,r,lg[i],l?P.square:P.none),tn(e.grid,t-.4,n-.4,t+.4,n+.4)}},e_=[.3,.04,1],t_=[.62,.3,1],n_=D(0xff62d8),r_=D(6968646),i_=D(7035452),a_={pattern:k.bark,gloss:0,metal:0},{x:X,z:Z,rx:Q,rz:$,openings:o_}=N.wisteria,s_=(e,t)=>11-Math.min(1,Math.hypot(e/Q,t/$))**2*4.6,c_=(e,t,n)=>{let r=Math.cos(e)*Q*t,i=Math.sin(e)*$*t;return new d(X+r,s_(r,i)+n,Z+i)},l_=e=>[e,0,0],u_=(e,t)=>{let{mesh:n}=e;tn(e.grid,X-1.6,Z-1.6,X+1.6,Z+1.6);for(let r=0;r<9;r++){let i=r/9*V+t.range(-.15,.15),a=t.range(.26,.38),o=e=>{let t=.62+Math.max(0,e-4)**1.5*.15+Math.max(0,1.5-e)**1.4*.75,n=i+e*a;return new d(X+Math.cos(n)*t,e,Z+Math.sin(n)*t)},s=Array.from({length:21},(e,t)=>o(t/20*10)),c=t.range(.34,.5);n.tube(s,s.map((e,t)=>c*(1.15-t/20*.55)),10,r_,a_);for(let n=.3;n<9.6;n+=.05){let r=o(n),a=n*7+i,s=c*(1.15-n*.055)+.03,l=t.chance(.3)?tr:t_,u=r.x+Math.cos(a)*s,d=r.z+Math.sin(a)*s;F(e,u,n,d,.05,l,1.7,.006,l_(df(u-X,n,d-Z)),P.pulse)}}for(let r=0;r<26;r++){let i=r/26*V+t.range(-.08,.08),a=Array.from({length:10},(e,t)=>{let n=.05+t/9*.93;return c_(i+Math.sin(n*5+r)*.13,n,.3+Math.sin(n*9+r*2)*.12)});n.tube(a,a.map((e,t)=>.24*(1.1-t/9)+.03),7,r_,a_);for(let t=0;t<a.length-1;t++){let n=Math.ceil(a[t].distanceTo(a[t+1])/.12);for(let r=0;r<n;r++){let i=r/n,{x:o,y:s,z:c}=a[t].clone().lerp(a[t+1],i);F(e,o,s-.24*(1.1-(t+i)/9)-.06,c,.05,t_,1.7,.004,l_(df(o-X,s,c-Z)),P.pulse)}}}},d_=({mesh:e,grid:t})=>{let n=(t,n)=>e.tube(t,t.map(()=>n),6,i_,a_),r=2.9;for(let e=-Q+1;e<Q;e+=r){let t=$*Math.sqrt(1-(e/Q)**2);n(Array.from({length:11},(n,r)=>{let i=-t+t*2*r/10;return new d(X+e,s_(e,i)+.1,Z+i)}),.045)}for(let e=-$+1;e<$;e+=r){let t=Q*Math.sqrt(1-(e/$)**2);n(Array.from({length:11},(n,r)=>{let i=-t+t*2*r/10;return new d(X+i,s_(i,e)+.17,Z+e)}),.045)}n(Array.from({length:61},(e,t)=>c_(t/60*V,.98,.1)),.09);for(let e=0;e<22;e++){let r=(e+.5)/22*V,i=X+Math.cos(r)*Q*.97,a=Z+Math.sin(r)*$*.97;o_.some(([e,t])=>Math.hypot(i-e,a-t)<4)||(n([new d(i,0,a),new d(i,6.6,a)],.12),tn(t,i-.2,a-.2,i+.2,a+.2))}},e1=(e,t,n,r,i,a,o)=>{let s=Math.round(a*23),c=t.range(-.1,.1),l=t.range(-.1,.1);for(let u=0;u<s;u++){let d=u/s,f=.32*(1-d)**.75*Math.min(1,.4+d*5)+.025,p=u*2.4,m=uo(o,tr,d**2.5*.5),h=n+Math.cos(p)*f+c*d*a,g=r+Math.sin(p)*f+l*d*a,_=i-d*a+t.range(-.04,.04),v=df(n-X,i,r-Z,d*a);F(e,h,_,g,t.range(.066,.088),m,1.75-d*.3,.0045,l_(v),P.pulse)}},t1=e=>{let t=ol(N.seed+160);u_(e,t),d_(e);let n=1.4;for(let r=-Q;r<=Q;r+=n)for(let i=-$;i<=$;i+=n){let n=r+t.range(-.5,.5),a=i+t.range(-.5,.5),o=Math.hypot(n/Q,a/$);if(o>1||Math.hypot(n,a)<2.6)continue;let s=.5+.5*Math.sin(Math.atan2(a,n)*2+o*3.4),c=uo(t.chance(.25)?t_:e_,n_,s**3*.9),l=s_(n,a),u=.6+.4*Math.sin(n*.35)*Math.cos(a*.4),d=Math.min(l-2.7,t.range(1.6,3.6)+u*2);e1(e,t,X+n,Z+a,l,d,c)}for(let n=0;n<6500;n++){let n=Math.sqrt(t.next())*1.12,r=t.range(0,V),i=t.chance(.3)?ir:t.chance(.5)?t_:e_,a=Math.cos(r)*Q*n,o=Math.sin(r)*$*n;rs(e,X+a,Z+o,.042,i,1.5,.005,P.pulse,l_(ep(a,o)))}},n1=1.7,r1=.0022,i1=new Set([`KeyW`,`KeyA`,`KeyS`,`KeyD`,`ArrowUp`,`ArrowDown`,`ArrowLeft`,`ArrowRight`,`ShiftLeft`,`ShiftRight`]),a1=(e,t)=>{let n=new Set,r=0,i=0,a=()=>document.pointerLockElement===e,o=(e,t)=>Number(n.has(e))-Number(n.has(t)),s=e=>{!i1.has(e.code)||e.ctrlKey||e.metaKey||e.altKey||(e.preventDefault(),n.add(e.code))},c=e=>{n.delete(e.code)},l=()=>n.clear(),u=e=>{a()&&(r+=e.movementX,i+=e.movementY)},d=()=>{a()||Promise.resolve(e.requestPointerLock()).catch(()=>void 0)},f=()=>t(a());return window.addEventListener(`keydown`,s),window.addEventListener(`keyup`,c),window.addEventListener(`blur`,l),document.addEventListener(`mousemove`,u),document.addEventListener(`pointerlockchange`,f),e.addEventListener(`click`,d),{walk:()=>({forward:o(`KeyW`,`KeyS`),right:o(`KeyD`,`KeyA`)}),isHurrying:()=>n.has(`ShiftLeft`)||n.has(`ShiftRight`),takeLook:e=>{let t=o(`ArrowRight`,`ArrowLeft`)*n1*e+r*r1,n=o(`ArrowUp`,`ArrowDown`)*n1*.7*e-i*r1;return r=0,i=0,{yaw:t,pitch:n}},dispose:()=>{window.removeEventListener(`keydown`,s),window.removeEventListener(`keyup`,c),window.removeEventListener(`blur`,l),document.removeEventListener(`mousemove`,u),document.removeEventListener(`pointerlockchange`,f),e.removeEventListener(`click`,d),a()&&document.exitPointerLock()}}},o1=()=>{let e=new C,t=new f(500,24,16),n=new x({side:1,depthWrite:!1,uniforms:{horizon:{value:J}},vertexShader:`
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
    `}),r=new i(t,n);r.renderOrder=-1;let a=ol(3),o=[],s=[];for(let e=0;e<420;e++){let e=a.range(0,Math.PI*2),t=a.range(.18,1),n=Math.sqrt(1-t*t);o.push(Math.cos(e)*n*460,t*460,Math.sin(e)*n*460);let r=a.next()**3*.8+.12;s.push(r*.9,r*.95,r)}let c=new y;c.setAttribute(`position`,new u(o,3)),c.setAttribute(`color`,new u(s,3));let l=new _({size:2,sizeAttenuation:!1,vertexColors:!0,fog:!1});return e.add(r,new S(c,l)),{group:e,dispose:()=>{for(let e of[t,n,c,l])e.dispose()}}},s1=4.6,c1=9.5,l1=.3,u1=4.3,d1=.5,e0=1.62,t0=1.3,n0=.16,r0=62,i0=.06,a0=(e,t,r)=>{let i=new te({antialias:!1,powerPreference:`high-performance`});i.setPixelRatio(Math.min(window.devicePixelRatio,1.5)),i.toneMapping=7,i.toneMappingExposure=1,e.append(i.domElement);let a=new ee,o=o1();a.add(o.group);let s=new se(r0,1,.1,1400),u=new nt(i,new n(1,1,{type:l,samples:4})),f=new rt(new c(256,256),n0,0,1);f.compositeMaterial.uniforms.bloomFactors.value=[1,.7,.35,.1,0],u.addPass(new it(a,s)),u.addPass(f),u.addPass(new tt);let p=r(),m=0,h=0,g=0,_=u1,v=0,y=!1,b=0,x={x:0,y:0,z:0,heading:0,scale:.95,phase:0,stride:0},S=()=>ou([{parts:iu(),pose:x}],p.actorMaterial),C=S(),w=()=>{let{start:e,grid:t}=p;m=rn(t,e.x,e.z,0),Object.assign(x,{x:e.x,y:m,z:e.z,heading:Math.PI/2-e.yaw,phase:0,stride:0}),h=e.yaw,g=.12,_=u1,v=0,b=e.yaw+Math.PI,a.add(p.group),p.prepare(i,a),a.add(C.mesh)},ne=()=>{a.remove(p.group,C.mesh),C.dispose(),p.dispose()};w();let T=a1(i.domElement,t),re=(e,t,n)=>{for(let r of[-.3,l1])for(let i of[-.3,l1])if(nn(p.grid,e+r,t+i,n)===null)return null;return nn(p.grid,e,t,n)},ie=e=>{let t=T.walk(),n=Math.hypot(t.forward,t.right),r=n>0;if(x.stride+=(+!!r-x.stride)*Math.min(1,e*10),r){let r=T.isHurrying()?c1:s1,i=t.forward/n,a=t.right/n,o=(Math.cos(h)*i-Math.sin(h)*a)*r*e,s=(Math.sin(h)*i+Math.cos(h)*a)*r*e,c=re(x.x+o,x.z,m);c!==null&&(x.x+=o,m=c);let l=re(x.x,x.z+s,m);l!==null&&(x.z+=s,m=l);let u=Math.atan2(o,s),d=Math.atan2(Math.sin(u-x.heading),Math.cos(u-x.heading));x.heading+=d*Math.min(1,e*10),x.phase+=e*r*(T.isHurrying()?2:3.2)}x.y+=(m-x.y)*Math.min(1,e*16),C.update()},ae=new d,E=new d,oe=e=>{let{grid:t}=p;E.set(Math.cos(h)*Math.cos(g),Math.sin(g),Math.sin(h)*Math.cos(g));let n=t.deck[O(t,x.x,x.z)]===m;v+=((n?t0:0)-v)*Math.min(1,e*2.5);let r=x.y+e0+v,i=0;for(;i<d1&&!an(t,x.x-Math.sin(h)*(i+.25),r,x.z+Math.cos(h)*(i+.25));)i+=.05;ae.set(x.x-Math.sin(h)*i,r+.1,x.z+Math.cos(h)*i);let a=0;for(;a<u1;){let e=a+.1,r=ae.y-E.y*e,i=Math.max(r,x.y+.4),o=ae.x-E.x*e,s=ae.z-E.z*e;if(an(t,o,i,s)||n&&m-rn(t,o,s,m)>2)break;a=e}_=a<_?a:_+(a-_)*Math.min(1,e*4),s.position.copy(ae).addScaledVector(E,-_),s.position.y=Math.max(s.position.y,x.y+.4),s.up.set(0,1,0),s.lookAt(s.position.x+E.x,s.position.y+E.y,s.position.z+E.z),C.mesh.visible=_>.9},ce=(e,{y:t,distance:n,eye:r})=>{b+=e*i0,s.position.set(Math.cos(b)*n,r,Math.sin(b)*n),s.lookAt(0,t,0),C.mesh.visible=!0},le=()=>{let t=Math.max(1,e.clientWidth),n=Math.max(1,e.clientHeight);i.setSize(t,n),u.setPixelRatio(i.getPixelRatio()),u.setSize(t,n),s.aspect=t/n,s.updateProjectionMatrix()},ue=new ResizeObserver(le);ue.observe(e),le();let de=performance.now();return i.setAnimationLoop(e=>{let t=Math.min(.05,Math.max(0,(e-de)/1e3));de=e;let n=T.takeLook(t);y&&p.overview?(b+=n.yaw,ce(t,p.overview)):(h+=n.yaw,g=Math.min(1.15,Math.max(-.95,g+n.pitch)),ie(t),oe(t)),p.update(t,x.x,x.z,s.position),o.group.position.copy(s.position),p.beforeRender(i,a,s),u.render(t)}),{enter:e=>{ne(),p=e(),C=S(),w()},setOverview:e=>{y=e},dispose:()=>{i.setAnimationLoop(null),ue.disconnect(),T.dispose(),ne(),o.dispose(),u.dispose(),f.dispose(),i.dispose(),i.domElement.remove()}}};export{tn as $,es as A,si as B,au as C,lo as D,ol as E,eo as F,er as G,dr as H,F as I,ar as J,un as K,ea as L,uo as M,ns as N,V as O,is as P,k as Q,ta as R,ou as S,eu as T,dn as U,N as V,ln as W,tr as X,rr as Y,nr as Z,em as _,r_ as a,od as b,s_ as c,ag as d,O as et,sg as f,tm as g,Y as h,n_ as i,D as it,rs as j,ts as k,ug as l,J as m,i_ as n,en as nt,e_ as o,cg as p,ir as q,t_ as r,rn as rt,t1 as s,a0 as t,dt as tt,dg as u,up as v,dl as w,ad as x,rd as y,P as z};