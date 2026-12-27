// 材質の一覧。色と質感は GLSL の断片で書く。

import type { Texture } from 'three';
import type { PictureName } from './pictures';
import { COLUMN_HEIGHTS } from './plan';

// 材質の見た目。main と pars は fragment shader に差し込む GLSL
export type Look = {
  key: string;
  color: string;
  rough?: number;
  shine?: number;
  metal?: boolean;
  // 自分で光る強さ。窓ガラスやランプに使う
  glow?: number;
  // 窓ガラス。面している側の空の明るさに合わせる
  pane?: boolean;
  street?: boolean;
  // 頂点の色を使う
  tinted?: boolean;
  clear?: number;
  cut?: boolean;
  both?: boolean;
  map?: Texture;
  pictures?: PictureName[];
  pars?: string;
  main?: string;
};

const STONE_SHADER = `
float grain(vec3 p,float size,float px){return (noise3(p/size)-.5)*2.*(1.-smoothstep(size*.35,size*1.4,px));}
/** A joint of half width w between blocks. at is the place inside the block, from 0, size its size. */
float seam(vec2 at,vec2 size,float w,float px){vec2 d=min(at,size-at);return max(thin(d.x,w,px),thin(d.y,w,px));}
/** Along a wall and up it, whichever way the wall faces. */
vec2 along(vec3 p,vec3 n){return vec2(abs(n.x)>abs(n.z)?p.z:p.x,p.y);}
/** Blocks in courses that do not line up: x and y inside the block, z a number of its own, w the length. */
vec4 blocks(vec2 q,float high,float wide){
  float row=floor(q.y/high),len=wide*(.75+.5*hash1(vec2(row,3.7))),x=q.x/len+hash1(vec2(row,9.1)),i=floor(x);
  return vec4((x-i)*len,q.y-row*high,hash1(vec2(i,row)),len);
}
/** Drums of a column with a pale joint between them, in blocks that differ a little. Uses uv: around, height. */
vec4 drums(vec2 at,float high,float wide,float px){
  float row=floor((at.y-.15)/high),x=at.x/wide+row*.5,i=floor(x);
  float own=hash1(vec2(i,row)),level=hash1(vec2(row,5.));
  return vec4(seam(vec2((x-i)*wide,at.y-.15-row*high),vec2(wide,high),.004,px),own,level,row);
}
`;

const drumShader = (high: number, wide: number, vary: number, speckle: number, joint = 0.25) => `
  vec4 d=drums(at,${high.toFixed(3)},${wide.toFixed(3)},px);
  diffuseColor.rgb*=1.+${vary.toFixed(3)}*(d.y*.45+d.z*.55-.5)*2.;
  diffuseColor.rgb*=1.+${speckle.toFixed(3)}*(grain(p,.012,px)+.7*grain(p,.03,px))+.05*(cloud3(p*.9)-.5);
  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.35+${(joint * 0.12).toFixed(3)},d.x*${joint.toFixed(2)});
`;

const pittedShader = (pits: number, clouds: number) => `
  float s=grain(p,.02,px),t=grain(p+7.,.045,px);
  diffuseColor.rgb*=1.-${pits.toFixed(3)}*(smoothstep(.25,.8,s)+.6*smoothstep(.35,.8,t));
  diffuseColor.rgb*=1.+${clouds.toFixed(3)}*(cloud3(p*vec3(.7,.25,.7))-.5)*2.+.04*(cloud3(p*3.1)-.5);
`;

const ashlarShader = (high: number, wide: number, vary: number) => `
  // Twice as large round the doors of the Passion end (nave-l).
  float large=1.+step(p.x,-29.65)*step(abs(p.z-.07),3.9)*step(p.y,8.6);
  vec4 b=blocks(along(p,face),${high.toFixed(3)}*large,${wide.toFixed(3)}*large*large);
  float up=step(abs(face.y),.6),j=seam(b.xy,vec2(b.w,${high.toFixed(3)}*large),.006,px)*up;
  diffuseColor.rgb*=1.+${vary.toFixed(3)}*(b.z-.5)*2.*up;
  diffuseColor.rgb*=mix(vec3(1.),vec3(1.05,1.,.9),(fract(b.z*7.3)-.5)*up);
  diffuseColor.rgb*=1.+.1*(cloud3(p*1.3)-.5)+.09*grain(p,.05,px)+.08*grain(p,.014,px);
  diffuseColor.rgb*=1.-(.42-.16*(large-1.))*j;
  // The pier between those doors looks gray in the blue light from across the church.
  diffuseColor.rgb*=mix(vec3(1.),vec3(.93,1.07,1.45),step(p.x,-29.65)*step(abs(p.z-.07),.86)*step(p.y,6.7));
`;

const ASHLAR_TINT_SHADER = `
  diffuseColor.rgb*=mix(vec3(1.),vec3(1.2,1.27,1.36),smoothstep(49.5,50.5,p.z)*step(abs(p.x),16.));
  diffuseColor.rgb*=mix(vec3(1.),vec3(1.25,1.7,2.3),smoothstep(30.7,31.6,p.x)*step(abs(p.z),4.2)*smoothstep(6.4,8.,p.y)*smoothstep(19.,17.,p.y));`;

const slabShader = (wide: number, deep: number, vein: string, vary: number, joint = 0.35, veins = 0.14) => `
  vec2 q=p.xz/vec2(${wide.toFixed(3)},${deep.toFixed(3)}),i=floor(q),o=(q-i)*vec2(${wide.toFixed(3)},${deep.toFixed(3)});
  float own=hash1(i+31.7);
  vec2 w=p.xz*(own>.5?1.:-1.)+own*17.;
  float c=cloud(w*2.3),line=smoothstep(.47,.5,cloud(w*.8+c*.6))*smoothstep(.55,.52,cloud(w*.8+c*.6));
  diffuseColor.rgb*=1.+.1*(own-.5)+${vary.toFixed(3)}*(c-.5)+${(vary * 0.4).toFixed(3)}*grain(p,.012,px);
  diffuseColor.rgb=mix(diffuseColor.rgb,${vein},line*${veins.toFixed(2)});
  float k=seam(o,vec2(${wide.toFixed(3)},${deep.toFixed(3)}),.0022,px);
  diffuseColor.rgb*=1.-(${joint.toFixed(2)})*k;rough+=.4*k;
`;

const FLOOR_SHADE_SHADER = `
float shaded(vec2 p){
  vec2 k=floor(p/7.5+.5),a=abs(k);
  float r=a.x>1.5?(k.y>1.5?.553:.94):(a.y<1.5?1.147:a.y<2.5?.94:.795),
    column=step(.5,a.x)*step(a.x,2.5)*step(.5,a.y)*step(-2.5,k.y)*step(k.y,6.5),
    o=1.-.42*column*smoothstep(1.1,0.,length(p-k*7.5)-r);
  float near1=step(p.y,11.2),i=near1>.5?(p.y+2.68)/1.32:(p.y-12.7)/1.5,n=floor(i+.5),
    there=step(-.5,n)*(near1>.5?step(n,9.5)*step(.5,abs(n-2.)):step(n,11.5)),
    side=smoothstep(.9,1.5,abs(p.x))*smoothstep(5.9,5.2,abs(p.x));
  return o*(1.-side*there*(.22+.38*smoothstep(.62,.2,abs((i-n)*(near1>.5?1.32:1.5)+.15))));
}
`;

const PAVING_SHADER = `
float columnAt(vec2 k,float west){
  float x=k.x+k.y+1.,z=k.x-k.y;
  return west>.5?step(.5,mod(x,2.))*step(1.5,abs(z)):step(mod(abs(x),2.),.5)*step(.5,abs(x));
}
struct Paved{float joint;float dark;float gray;float rosy;float own;float on;};
Paved paved(vec2 p,float px){
  Paved o;
  float west=step(p.x,-6.7)*step(-7.5,p.y)*step(p.y,6.7);
  o.on=max(west,step(6.75,p.y)*step(abs(p.x),21.));
  vec2 c=west>.5?vec2(p.x+11.25,p.y):vec2(p.x,p.y-11.2);
  vec2 u=vec2(c.x+c.y,c.x-c.y)/7.5,k=floor(u),f=u-k,side=step(.5,f),d=mix(f,1.-f,side)*5.3033;
  o.rosy=columnAt(k,west);
  o.gray=(1.-o.rosy)*step(min(d.x,d.y),.42);
  // Slabs: the border, then two whole ones, then what is left in the middle.
  vec2 step3=step(.42,d)+step(1.2,d)+step(2.,d),lo=mix(vec2(0.),mix(vec2(.42),mix(vec2(1.2),vec2(2.),step(2.5,step3)),step(1.5,step3)),step(.5,step3)),
    hi=mix(vec2(.42),mix(vec2(1.2),mix(vec2(2.),vec2(2.652),step(2.5,step3)),step(1.5,step3)),step(.5,step3));
  o.own=hash1(k*8.+side*4.+step3+3.7);
  vec2 e=min(d-lo,hi-d);
  o.joint=max(thin(e.x,.0022,px),thin(e.y,.0022,px));
  float past=columnAt(k+(d.x<d.y?vec2(side.x*2.-1.,0.):vec2(0.,side.y*2.-1.)),west);
  o.dark=(1.-o.rosy)*(1.-past)*thin(min(d.x,d.y),.005,px);
  // Square slabs along the strip.
  float across=west>.5?abs(p.y):abs(p.x),down=west>.5?p.x:p.y;
  if(o.gray<.5&&across<1.15&&across>.6){
    float j=floor(down/1.13),g=(down/1.13-j)*1.13,half1=step(.94,across);
    o.joint=max(thin(min(g,1.13-g),.0022,px),thin(min(abs(across-.94),1.15-across),.0022,px));
    o.own=hash1(vec2(j,half1+sign(west>.5?p.y:p.x)*3.+11.));
  }
  return o;
}
`;

const woodShader = (grain: number) => `
  float g=noise1(vec2(at.x*1.4,at.y*38.))*.6+noise1(vec2(at.x*5.,at.y*120.))*.4*(1.-smoothstep(.004,.02,px));
  diffuseColor.rgb*=1.+${grain.toFixed(2)}*(g-.5)+.12*(noise1(vec2(at.x*.5,floor(at.y/.14)*3.))-.5);
`;

const LEAD_BLUE_SHADER =
  'float pure=max(0.,diffuseColor.b-max(diffuseColor.r,diffuseColor.g));diffuseColor.rgb+=pure*vec3(-.1,.085,.04);diffuseColor.r=max(0.,diffuseColor.r);';

const windowPicture = (picture: PictureName): Omit<Look, 'key'> => ({
  color: '#ffffff',
  glow: 1.1,
  pane: true,
  tinted: true,
  pictures: [picture],
  main: `vec3 g=texture2D(${picture}Map,at).rgb;g=pow(max(vec3(0.),mix(vec3(dot(g,vec3(.3,.55,.15))),g,1.2)),vec3(1.65));diffuseColor.rgb*=g;${LEAD_BLUE_SHADER}`
});

const polishShader = (height: number, rough: number, shade = 0.8) =>
  `float low=1.-smoothstep(${height.toFixed(3)},${(height + 0.01).toFixed(3)},p.y);rough=mix(rough,${rough.toFixed(2)},low);diffuseColor.rgb*=mix(1.,${shade.toFixed(2)},low);`;

const LOOKS: Record<string, Omit<Look, 'key'>> = {
  granite: {
    color: '#a29e98',
    rough: 0.75,
    main: drumShader(1, 1.25, 0.09, 0.2, 0.3) + polishShader(COLUMN_HEIGHTS.polish.granite, 0.55, 0.86)
  },
  porphyry: {
    color: '#847770',
    rough: 0.7,
    main: drumShader(1, 1.8, 0.05, 0.1, 0.3) + polishShader(COLUMN_HEIGHTS.polish.porphyry, 0.28)
  },
  basalt: {
    color: '#6f706f',
    rough: 0.75,
    main: drumShader(1, 1.45, 0.07, 0.12, 0.3) + polishShader(COLUMN_HEIGHTS.polish.basalt, 0.45, 0.72)
  },
  sandstone: { color: '#b9b396', rough: 0.85, main: drumShader(1, 0.87, 0.09, 0.08, 0.2) },
  ring: { color: '#a8a096', rough: 0.8, main: drumShader(1, 1.17, 0.08, 0.09, 0.25) },
  knot: { color: '#b9b4ac', rough: 0.85, main: pittedShader(0.12, 0.08) },
  branch: {
    color: '#b7b4b5',
    rough: 0.85,
    main:
      pittedShader(0.1, 0.07) +
      `
  float row=floor(at.y/1.05),e=min(fract(at.y/1.05),1.-fract(at.y/1.05))*1.05;
  diffuseColor.rgb*=(1.+.08*(hash1(vec2(row,2.))-.5))*(1.-.22*thin(e,.004,px));`
  },
  petal: { color: '#55575a', rough: 0.7, main: pittedShader(0.1, 0.1) },
  concrete: { color: '#ada495', rough: 0.9, main: pittedShader(0.16, 0.09) },
  star: {
    color: '#9a8b73',
    rough: 0.8,
    main: `
  // The golden bell over the apse, lit from inside, with tiles that go from dark to gold toward its top.
  if(p.z<-15.&&p.y>56.5){
    float far1=max(at.x,.2),turn=at.y/far1,lean=turn+acos(clamp(.8/far1,0.,1.))*.55,k=lean/6.28319*48.,i1=floor(k),
      off=(k-i1-.5)*far1*6.28319/48.,wide1=.021+.006*far1,low1=76.2-p.y,row=floor((off+9.)/.1),
      brick=floor(low1/.6+hash1(vec2(row,i1))),own=hash1(vec2(brick+row*.37,i1+row)),
      glint=hash1(vec2(floor(low1/.09),i1*3.+floor(off/.03))),tile=thin(abs(off),wide1,px);
    diffuseColor.rgb=vec3(.624,.423,.287)*mix(vec3(.11,.09,.04),mix(vec3(.36,.28,.02),vec3(.7,.6,.36),smoothstep(12.,18.,low1)),smoothstep(3.,9.,low1))*(1.+.22*(own-.5)*(1.-smoothstep(.06,.4,px)));
    vec3 inlay=glint>.8?vec3(.75,.68,.5):glint>.6?vec3(.42,.27,.1):vec3(.09,.09,.14);
    inlay=mix(inlay,vec3(.17,.13,.04),smoothstep(.008,.045,px));
    inlay=mix(vec3(.5,.34,.1)*(.7+.6*glint),inlay,smoothstep(3.6,5.2,low1));
    diffuseColor.rgb=mix(diffuseColor.rgb,inlay,tile*.9*smoothstep(1.6,2.8,low1));
    extra+=diffuseColor.rgb*vec3(1.,.7,.0)*.55*smoothstep(3.5,9.,low1)*smoothstep(20.,13.,low1);
  }else{
  float far1=max(at.x,.2),turn=at.y/far1,lines=48.,
    // The straight lines of a hyperboloid pass its waist at a slant.
    lean=turn+acos(clamp(.8/far1,0.,1.))*.55,k=lean/6.28319*lines,i1=floor(k),
    off=(k-i1-.5)*far1*6.28319/lines,wide1=.021+.006*far1;
  float ring=floor(at.x/.3),along1=fract(at.x/.3)*.3,row=floor((off+9.)/.075),
    own=hash1(vec2(ring+row*.37,i1+row));
  diffuseColor.rgb*=1.+.3*(own-.5)*(1.-smoothstep(.06,.4,px))+.08*(cloud3(p)-.5);
  diffuseColor.rgb*=mix(vec3(1.),vec3(1.06,.93,.84),step(.72,own)*(1.-smoothstep(.1,.4,px))*.6);
  diffuseColor.rgb*=1.-.25*thin(min(along1,.3-along1),.006,px);
  // One fine straight row of small tiles on every line, gold near the opening, then olive with some gold.
  float tile=thin(abs(off),.013+.004*far1,px)*mix(step(.2,fract(at.x/.11)),.8,smoothstep(.02,.07,px)),
    glint=hash1(vec2(floor(at.x/.11),i1)),gold=mix(1.,.25+.3*step(.6,hash1(vec2(i1,3.))),smoothstep(1.4,3.2,at.x));
  vec3 inlay=mix(vec3(.2,.21,.1),vec3(.6,.43,.17),gold)*mix(.65+.8*glint,1.,smoothstep(.02,.08,px));
  diffuseColor.rgb=mix(diffuseColor.rgb,inlay,tile*.9);
  }`
  },
  fold: {
    color: '#dfdeae',
    rough: 0.9,
    tinted: true,
    main:
      pittedShader(0.16, 0.12) +
      `
  open*=mix(mix(.7,1.,smoothstep(22.45,21.6,abs(p.x))),1.,smoothstep(17.5,19.,p.y));
  // Light that has bounced about between the folds evens them out.
  n=normalize(n-vec3(sign(p.x)*.6,0.,0.));
  float line1=floor(p.z/7.5+.5)*7.5;
  if(line1>20.&&line1<40.&&p.y>6.2){
    vec3 to=vec3(sign(p.x)*21.75,6.35,line1+clamp(p.z-line1,-.35,.35))-p;
    float far=length(to);
    extra+=diffuseColor.rgb*vec3(1.,.6,.16)*max(0.,dot(face,to/far)+.15)*1.7/(1.+far*far*.2)*smoothstep(10.3,9.6,p.y)*smoothstep(1.35,.95,abs(p.z-line1));
  }`
  },
  gallery: { color: '#b1a388', rough: 0.9, main: pittedShader(0.14, 0.12) },
  ashlar: { color: '#baa88e', rough: 0.9, main: ashlarShader(0.32, 0.62, 0.1) + ASHLAR_TINT_SHADER },
  dressed: {
    color: '#b6a587',
    rough: 0.9,
    main:
      pittedShader(0.12, 0.1) +
      `diffuseColor.rgb*=1.+.07*grain(p,.09,px);
  // Arches over the chapel windows, whose length along the curve comes as uv.x from 100 on: a joint every 0.42 m.
  if(at.x>99.){float e=fract(at.x/.42);diffuseColor.rgb*=1.-.4*thin(min(e,1.-e)*.42,.005,px);}` +
      ASHLAR_TINT_SHADER
  },
  floor: {
    color: '#a89866',
    rough: 0.12,
    main: `
  Paved o=paved(p.xz,px);
  if(o.on<.5){
    vec2 q=p.xz,size=vec2(1.22,.61);
    if(p.z<-13.){vec2 to=p.xz-vec2(0.,-21.5);float far=length(to);q=vec2((atan(to.x,-to.y)+3.2)*13.,far);size=vec2(1.24,.9);}
    q.x+=step(.5,mod(floor(q.y/size.y),2.))*size.x*.5;
    vec2 i=floor(q/size);
    o.own=hash1(i+31.7);o.joint=seam(q-i*size,size,.0022,px);o.gray=0.;o.rosy=0.;o.dark=0.;
  }
  vec2 w=p.xz*(o.own>.5?1.:-1.)+o.own*17.;
  float c=cloud(w*2.3),fine=cloud(w*7.+c*2.);
  vec3 cream=diffuseColor.rgb*(1.+.12*(o.own-.5)+.14*(c-.5)+.08*(fine-.5));
  cream=mix(cream,vec3(.62,.5,.36),.1*smoothstep(.035,.0,abs(cloud(w*.8+c*.6)-.5)));
  vec3 rosy=diffuseColor.rgb*vec3(.9,.82,.76)*(1.+.1*(o.own-.5)+.22*(cloud(p.xz*.55+3.)-.5)+.12*(c-.5));
  float vein=smoothstep(.022,.004,abs(cloud(w*vec2(1.3,2.6)+c*1.5)-.5))+.6*smoothstep(.02,.004,abs(cloud(w.yx*vec2(3.1,1.7)+fine)-.46));
  vec3 gray=diffuseColor.rgb*vec3(.66,.71,.74)*(1.+.3*(o.own-.5)+.5*(c-.5)+.25*(fine-.5));
  gray=mix(gray,vec3(.6,.59,.54),min(1.,vein)*.22*(1.-smoothstep(.006,.03,px)));
  diffuseColor.rgb=mix(mix(cream,rosy,o.rosy),gray,o.gray)*(1.+.05*grain(p,.012,px));
  diffuseColor.rgb*=(1.-.34*o.joint)*(1.-.75*o.dark);
  rough+=.4*max(o.joint,o.dark);
  open*=shaded(p.xz);`
  },
  marble: {
    color: '#b79b68',
    rough: 0.14,
    main: `
  vec2 m=vec2(p.x+.45,p.z+17.68),size=vec2(.9,.535);
  m.x+=.45*mod(floor(m.y/size.y),2.);
  vec2 i=floor(m/size),o=m-i*size,to=p.xz-vec2(0.,-23.5);
  float k=seam(o,size,.002,px);
  if(to.y<0.){
    float turn=atan(to.x,-to.y)/.2618+.5,ray=fract(turn);
    i=vec2(floor(turn),77.);k=thin(min(ray,1.-ray)*.2618*length(to),.002,px);
  }
  float own=hash1(i+31.7);
  vec2 w=p.xz*(own>.5?1.:-1.)+own*17.;
  float c=cloud(w*2.3);
  diffuseColor.rgb*=1.+.16*(own-.5)+.2*(c-.5)+.07*grain(p,.012,px);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.6,.42,.24),.1*smoothstep(.035,0.,abs(cloud(w*.8+c*.6)-.5)));
  float lean=own*6.28,fossil=noise3(vec3(mat2(cos(lean),-sin(lean),sin(lean),cos(lean))*p.xz*vec2(60.,150.),own*9.));
  diffuseColor.rgb*=1.-.3*smoothstep(.79,.9,fossil)*(1.-smoothstep(.004,.012,px));
  diffuseColor.rgb*=1.-.4*k;rough+=.4*k;`
  },
  white: { color: '#b6aa9d', rough: 0.3, main: slabShader(1.6, 1.6, 'vec3(.6,.6,.62)', 0.08, 0.15) },
  red: { color: '#614a3b', rough: 0.35, main: slabShader(0.94, 0.94, 'vec3(.2,.11,.1)', 0.5) },
  strip: {
    color: '#74624c',
    rough: 0.1,
    main:
      slabShader(1.22, 1.22, 'vec3(.2,.14,.11)', 0.14, -0.6)
        .replace('p.xz/vec2', '(p.xz+.61)/vec2')
        .replace('float own=hash1(i+31.7);', 'Paved slab=paved(p.xz,px);float own=slab.on>.5?slab.own:hash1(i+31.7);')
        .replace(/(float k=)(seam\(.*\));/, '$1slab.on>.5?max(slab.joint,slab.dark):$2;') +
      `
  float near2=1.-smoothstep(.002,.008,px);
  diffuseColor.rgb*=1.+near2*(.5*smoothstep(.7,.86,noise3(p*vec3(330.,1.,330.)))-.22*smoothstep(.4,.2,noise3(p*vec3(240.,1.,240.)+5.)));
  open*=shaded(p.xz);`
  },
  field: { color: '#6c4825', rough: 0.12, main: slabShader(1.22, 1.22, 'vec3(.34,.22,.15)', 0.16) },
  broken: {
    color: '#68533c',
    rough: 0.16,
    main: `
  vec2 q=p.xz/.1,i=floor(q);float a1=9.,b1=9.;
  for(int u=-1;u<2;u++)for(int w=-1;w<2;w++){
    vec2 c=i+vec2(u,w),o=c+.5+.42*(vec2(hash1(c),hash1(c+19.3))*2.-1.);
    float d1=distance(q,o);if(d1<a1){b1=a1;a1=d1;}else b1=min(b1,d1);}
  float k=thin((b1-a1)*.05,.0028,px);
  diffuseColor.rgb*=1.+.5*(hash1(i+3.)-.5)+.25*grain(p,.01,px);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.42,.3),k);rough+=.4*k;`
  },
  gray: { color: '#958c7e', rough: 0.12, main: slabShader(1.25, 0.94, 'vec3(.6,.59,.54)', 0.3, 0.35, 0.3) },
  veined: {
    color: '#88735e',
    rough: 0.25,
    main: `
  // Slanting, angular veins: sheets through the block, broken by steps in the noise.
  vec3 q=vec3(p.x+.5*p.y,p.y-.4*p.z,p.z+.3*p.x);
  float c1=cloud3(p*1.7),c2=cloud3(p*4.3+9.),jag=.35*c1+.12*abs(fract(c2*5.)-.5)+.05*abs(fract(cloud3(p*13.)*4.)-.5),
    vein1=smoothstep(.011,.002,abs(cloud3(q*vec3(1.1,2.1,1.1)+jag*2.4)-.5)),
    vein2=smoothstep(.009,.001,abs(cloud3(q.zxy*vec3(2.9,1.5,2.9)+jag*3.+4.)-.48)),
    vein3=smoothstep(.008,.001,abs(cloud3(q.yzx*vec3(4.6,3.1,4.6)+jag*2.+11.)-.52))*c2;
  diffuseColor.rgb*=1.+.3*(c1-.5)+.2*(c2-.5)+.08*grain(p,.012,px);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.55,.47),clamp(vein1*.6+vein2*.35+vein3*.4,0.,.7));`
  },
  jmj: {
    color: '#ffffff',
    rough: 0.25,
    pictures: ['jmj'],
    main: `diffuseColor.rgb=texture2D(jmjMap,at).rgb;
  // The small one in front of the seats is of a stronger blue.
  if(p.z<-15.)diffuseColor.rgb*=mix(vec3(1.),vec3(.8,.75,2.),clamp((diffuseColor.b-diffuseColor.r)*9.,0.,1.));`
  },
  step: {
    color: '#5f503d',
    rough: 0.3,
    main: `
  // The broad steps in front are paler than the ones between the stalls.
  if(p.z>-12.)diffuseColor.rgb*=vec3(2.4,2.1,1.85);
  float row=floor((p.y+.02)/.1477),x1=p.x/1.15+hash1(vec2(row,4.))*3.,i1=floor(x1),e=min(fract(x1),1.-fract(x1))*1.15;
  diffuseColor.rgb*=(1.+.22*(hash1(vec2(i1,row))-.5))*(1.-.45*thin(e,.003,px))*(1.+.3*grain(p,.012,px));
  diffuseColor.rgb*=mix(vec3(1.),vec3(1.1,.95,.88),hash1(vec2(row,i1+7.)));`
  },
  oak: { color: '#9b781f', rough: 0.55, main: woodShader(0.3) },
  parquet: {
    color: '#ac8844',
    rough: 0.3,
    main: `
  float row=floor(p.x/.092),z1=p.z/1.05+hash1(vec2(row,2.7))*5.,i1=floor(z1),own=hash1(vec2(i1,row)),
    e=min(min(fract(p.x/.092),1.-fract(p.x/.092))*.092,min(fract(z1),1.-fract(z1))*1.05),
    g=noise1(vec2(p.z*1.3+own*40.,p.x*70.))*.6+noise1(vec2(p.z*4.+own*9.,p.x*190.))*.4*(1.-smoothstep(.003,.012,px));
  diffuseColor.rgb*=(1.+.42*(own-.5))*(1.+.34*(g-.5))*(1.-.4*thin(e,.0012,px));
  diffuseColor.rgb*=mix(vec3(1.),vec3(1.06,.93,.8),hash1(vec2(row,i1+3.)));`
  },
  walnut: { color: '#684c21', rough: 0.55, main: woodShader(0.35) },
  altar: { color: '#6c5b4a', rough: 0.6, main: 'diffuseColor.rgb*=1.+.22*grain(p,.012,px)+.18*(cloud3(p*4.)-.5);' },
  table: {
    color: '#c3a692',
    rough: 0.7,
    main: 'diffuseColor.rgb*=mix(vec3(.24,.2,.17),vec3(1.),smoothstep(-.7,.1,n.z));diffuseColor.rgb*=1.+.3*grain(p,.012,px)+.2*(cloud3(p*4.)-.5);'
  },
  iron: { color: '#4d4a34', rough: 0.6 },
  steel: { color: '#b9bcc0', rough: 0.35, metal: true },
  tin: {
    color: '#c3c8cc',
    rough: 0.3,
    metal: true,
    main: `
  vec3 aside=normalize(cross(vec3(0.,1.,0.),eye)+1e-4);
  float s=dot(n,aside),line1=smoothstep(.22,.03,abs(s+.36)),line2=smoothstep(.12,.01,abs(s-.14)),line3=smoothstep(.16,.02,abs(s-.62)),up=smoothstep(6.,7.8,p.y+.4*cos(p.x*2.));
  vec3 window=mix(mix(vec3(1.1,1.15,1.),vec3(.35,.6,1.9),smoothstep(4.9,5.9,p.y)),vec3(1.7,1.6,.6),up);
  diffuseColor.rgb*=.24+.16*(1.-s*s)+line1*1.45*window+line2*.85*mix(vec3(1.1,1.05,.95),window,.4)+line3*.75*window;`
  },
  gold: { color: '#d8a548', rough: 0.35, metal: true },
  bronze: { color: '#4a4238', rough: 0.5 },
  letters: {
    color: '#6d6864',
    rough: 0.45,
    main: `
  vec2 q=along(p,face)/vec2(.066,.1),i=floor(q),f=(q-i)*vec2(6.,8.),b=floor(f);
  float gap=step(.16,hash1(i+vec2(3.,9.))),in1=step(.5,b.x)*step(b.x,4.5)*step(.5,b.y)*step(b.y,6.5),
    bit=step(.5,hash1(i*13.+b+.5)+(b.x<1.5?.35:0.)),near=1.-smoothstep(.004,.016,px);
  float up=gap*in1*bit;
  diffuseColor.rgb*=1.+near*(1.1*up-.35)+.3*(cloud(p.xy*1.7)-.5);`
  },
  pure: { color: '#ece9e4', rough: 0.45 },
  skin: { color: '#c79a72', rough: 0.7 },
  timber: {
    color: '#ae6e3e',
    rough: 0.55,
    main: `${woodShader(0.3)}if(p.x<-29.)diffuseColor.rgb*=abs(p.z)>9.?vec3(.5,.5,.62):vec3(.74,1.,1.3);`
  },
  beam: { color: '#c0905a', rough: 0.55, main: woodShader(0.3) },
  wax: { color: '#e9e2cf', rough: 0.6 },
  dark: { color: '#1d1b1a', rough: 0.9 },
  glass: {
    color: '#ffffff',
    glow: 1.1,
    pane: true,
    tinted: true,
    pictures: ['glass'],
    main: `
  vec3 t=diffuseColor.rgb;
  vec4 like=vec4(t.b-max(t.r,t.g*.75),t.g-max(t.r*.95,t.b*.8),t.r-t.g*1.9,min(t.r,t.g*1.25)-t.b);
  float most=max(max(like.x,like.y),max(like.z,like.w));
  vec2 cell=most==like.x?vec2(0.,.5):most==like.y?vec2(.5,.5):most==like.z?vec2(0.):vec2(.5,0.);
  vec2 q=along(p,face)/3.1+vec2(hash1(floor(t.rg*97.)),hash1(floor(t.gb*83.+3.)));
  q=.004+.992*abs(mod(q,2.)-1.);
  vec2 gx=dFdx(along(p,face))/6.2,gy=dFdy(along(p,face))/6.2;
  vec3 c=textureGrad(glassMap,cell+q*.5,gx,gy).rgb,mean=textureLod(glassMap,cell+q*.5,6.6).rgb;
  /* Pale panes show few strong pieces. */
  c=mix(c,mean*(.55+.45*smoothstep(.02,.2,dot(c,vec3(.3,.6,.1)))),.6*smoothstep(.3,.75,min(t.r,t.g)));
  diffuseColor.rgb=mix(c,c*min(vec3(3.),(t+.02)/(mean+.02)),.7);${LEAD_BLUE_SHADER}`
  },
  clear: { color: '#e8f0ff', glow: 1.6, pane: true, tinted: true },
  etched: {
    color: '#e9efe6',
    glow: 1.9,
    pane: true,
    tinted: true,
    main: `
  vec2 q=along(p,face);
  float c=cloud(q*vec2(1.6,.7)),
    line=smoothstep(.035,.006,abs(cloud(q*vec2(3.4,1.1)+c*1.4)-.5))+.7*smoothstep(.03,.008,abs(cloud(q*vec2(6.,1.9)+c+7.)-.47));
  diffuseColor.rgb*=mix(vec3(1.),vec3(.55,.72,.7),min(1.,line)*step(50.,p.z)*step(10.5,p.y)*(1.-smoothstep(.02,.16,px)))*(.86+.28*c);`
  },
  outside: {
    color: '#ffffff',
    glow: 1,
    street: true,
    tinted: true,
    main: `
  vec2 q=along(p,face);
  float sort1=floor(at.x*.01+1e-4);vec2 on=vec2(at.x-sort1*100.,at.y);
  if(sort1<.5)diffuseColor.rgb*=.86+.28*cloud(q*vec2(1.6,.7));
  else if(sort1<2.5){
    float high=sort1<1.5?.62:.335;
    vec4 b=blocks(on,high,high*(sort1<1.5?1.7:2.));
    diffuseColor.rgb*=1.+.14*(b.z-.5)+.2*(cloud(on*2.1)-.5)+.1*grain(p,.03,px);
    diffuseColor.rgb*=1.-.42*seam(b.xy,vec2(b.w,high),.007,px);
  }else if(sort1<3.5){
    // Bronze letters in rows; only shapes, nothing to read.
    vec2 c=on/vec2(.075,.115),i=floor(c),d=(c-i)*vec2(6.,8.),e=floor(d);
    float gap=step(.16,hash1(i+vec2(3.,9.))),in1=step(.5,e.x)*step(e.x,4.5)*step(.5,e.y)*step(e.y,6.5),
      bit=step(.5,hash1(i*13.+e+.5)+(e.x<1.5?.35:0.)),near=1.-smoothstep(.006,.024,px);
    diffuseColor.rgb*=1.+near*(3.2*gap*in1*bit*(.4+hash1(i+e))-.7)+.5*(cloud(on*2.7)-.5);
  }else if(sort1>4.5){
    vec2 c=mod(on,.92);
    diffuseColor.rgb*=(1.+.12*(hash1(floor(on/.92))-.5)+.16*(cloud(on*1.7)-.5))*(1.-.4*seam(c,vec2(.92),.004,px));
  }else diffuseColor.rgb*=1.+.22*(noise1(on*vec2(.8,19.))-.5)+.16*(cloud(on*vec2(2.2,.6))-.5);
  // The trees, by their green: leaves in clusters.
  float leafy=step(40.,abs(p.x))*step(abs(face.y),.5)*smoothstep(1.03,1.12,diffuseColor.g/max(diffuseColor.b,1e-4))*(1.-smoothstep(.06,.4,px));
  if(leafy>0.){
    float big=cloud(q*1.3),fine=cloud(q*vec2(7.,5.5)+big*2.);
    diffuseColor.rgb*=mix(1.,.5+1.05*smoothstep(.32,.68,big*.35+fine*.65),leafy);
  }`
  },
  sheer: {
    color: '#c9d8da',
    rough: 0.08,
    clear: 0.16,
    main: `
  // The panes of the doors are clean: they show no light of their own, only a faint mirror image of the far windows (nave-l).
  if(abs(p.x)>30.4&&p.y<19.5){
    diffuseColor.rgb*=.12;shine=0.;
    #ifdef MIRRORS
      vec3 way2=reflect(-eye,face),far1=max(vec3(0.),mirrored(p,way2,.004)-.35)*1.7;
      // Of the way out over the Nativity doors it shows the outline: two round steps on each side, the glass far behind them,
      // dark ivy below and pale stone above.
      if(way2.x>.2){
        vec3 q=p+way2*((31.5-p.x)/way2.x),r=p+way2*((35.2-p.x)/way2.x);
        float a=abs(q.z),k=sign(q.z);
        if(a<3.4&&q.y>1.5&&q.y<7.1){
          vec2 d1=abs(vec2(a-1.65,q.y-4.5))-vec2(1.05,1.7),d2=abs(vec2(a-1.685,q.y-5.))-vec2(.665,1.82);
          float d=min(length(max(d1,0.)),length(max(d2,0.)))-.3*step(d2.y,.2),w=length(fwidth(q.yz))*.7,
            in1=smoothstep(w,-w,d)*step(4.5,q.y)*step(.2,r.z*k)*step(r.z*k,3.12),
            edge1=5.35+.3*smoothstep(.35,.65,noise1(vec2(r.z*5.,3.)))-.25*abs(r.z*k-1.6),c=cloud(r.zy*vec2(2.6,2.2));
          far1=in1*mix(vec3(.05,.06,.08),vec3(1.15,1.3,1.3)*(.35+1.1*c),smoothstep(edge1-.04,edge1+.04,r.y+.06*noise1(r.zy*14.)));
        }
      }
      extra+=far1*(p.x<0.&&abs(p.z)>9.?.045:.1)/diffuseColor.a;
    #endif
  }`
  },
  lamp: { color: '#fff1d6', glow: 1.6, tinted: true },
  bulb: { color: '#ffe6b8', glow: 4 },
  band: {
    color: '#f3deb0',
    glow: 0.74,
    pictures: ['band'],
    main: `
  vec2 q=clamp(vec2(at.x,fract(at.y)),.004,.996);
  diffuseColor.rgb=textureGrad(bandMap,vec2(q.x,1.-(floor(at.y)+1.-q.y)/15.),dFdx(at)*vec2(1.,.0667),dFdy(at)*vec2(1.,.0667)).rgb;`
  },
  passion: windowPicture('passion'),
  nativity: windowPicture('nativity'),
  joseph: windowPicture('joseph'),
  chapels: windowPicture('chapels'),
  cool0: windowPicture('cool0'),
  cool: windowPicture('cool'),
  cool2: windowPicture('cool2'),
  warm0: windowPicture('warm0'),
  warm: windowPicture('warm'),
  warm2: windowPicture('warm2'),
  emblem: {
    color: '#ffffff',
    glow: 1.15,
    pictures: ['emblems'],
    main: `
  vec2 cell=floor(at),q=clamp(fract(at),.003,.997);
  diffuseColor.rgb=textureGrad(emblemsMap,vec2((cell.x+q.x)*.25,1.-(cell.y+1.-q.y)*.25),dFdx(at)*.25,dFdy(at)*.25).rgb;
  // The glasses in the vaults are duller than the ones in the knots. (Places that all take one color of the sheet stay.)
  if(p.y>28.&&length(fwidth(at))>1e-6)diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.55,.15))),diffuseColor.rgb,.75)*vec3(.62,.66,.62);`
  }
};

export const MATERIALS = Object.fromEntries(
  Object.entries(LOOKS).map(([key, look]): [string, Look] => [
    key,
    {
      key,
      pars:
        'main' in look
          ? STONE_SHADER + (key === 'floor' || key === 'strip' ? PAVING_SHADER + FLOOR_SHADE_SHADER : '')
          : undefined,
      ...look
    }
  ])
);
