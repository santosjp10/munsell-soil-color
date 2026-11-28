const fs=require('fs');const html=fs.readFileSync(process.argv[2]||'../index.html','utf8');
const grab=(a,b)=>html.split(a)[1].split(b)[0];
const data=grab('/*DATA-START*/','/*DATA-END*/'), core=grab('/*CORE-START*/','/*CORE-END*/');
const api=new Function(data+core+';return {MUNSELL,CC_XYZ,xyz2lab,lab2xyz,xyz2srgb,de2000,fitAffine,applyAffine,homography,applyH,adapt,D65,D50,LIN,sampleRegion,parseMunsell,hueSteps,munsellName,lab50toXYZ65,median};')();
const {MUNSELL,CC_XYZ,xyz2lab,lab2xyz,de2000,fitAffine,applyAffine,homography,applyH,D65,LIN,sampleRegion,parseMunsell,hueSteps,munsellName,lab50toXYZ65}=api;
let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++;};
// 1) CIEDE2000 – pares de Sharma et al. (2005)
const sh=[[[50,2.6772,-79.7751],[50,0,-82.7485],2.0425],[[50,3.1571,-77.2803],[50,0,-82.7485],2.8615],[[50,2.8361,-74.02],[50,0,-82.7485],3.4412],[[50,-1.3802,-84.2814],[50,0,-82.7485],1.0],[[50,2.5,0],[50,0,-2.5],4.3065],[[50,2.5,0],[73,25,-18],27.1492],[[50,2.5,0],[61,-5,29],22.8977],[[50,2.5,0],[56,-27,-3],31.903],[[60.2574,-34.0099,36.2677],[60.4626,-34.1751,39.4387],1.2644],[[63.0109,-31.0961,-5.8663],[62.8187,-29.7946,-4.0864],1.263],[[2.0776,0.0795,-1.135],[0.9033,-0.0636,-0.5514],0.9082]];
let maxerr=0;sh.forEach(t=>{const d=de2000(t[0],t[1]);maxerr=Math.max(maxerr,Math.abs(d-t[2]));});
ok(maxerr<1e-3,'CIEDE2000 bate com tabela de Sharma (erro máx '+maxerr.toExponential(1)+')');
// 2) Lab<->XYZ ida e volta
const l=[52,17,23];const rt=xyz2lab(lab2xyz(l));ok(Math.hypot(rt[0]-l[0],rt[1]-l[1],rt[2]-l[2])<1e-9,'Lab↔XYZ ida e volta');
// 3) homografia
const quad=[[100,80],[620,120],[600,420],[90,380]];const H=homography([[0,0],[1,0],[1,1],[0,1]],quad);
const e=[[0,0],[1,0],[1,1],[0,1]].map((u,i)=>{const p=applyH(H,u[0],u[1]);return Math.hypot(p[0]-quad[i][0],p[1]-quad[i][1]);});
ok(Math.max(...e)<1e-6,'homografia reproduz os 4 cantos');
// 4) DB sanity
ok(MUNSELL.length>=350,'base com '+MUNSELL.length+' chips');
const names=new Set(MUNSELL.map(c=>c[0]));ok(names.size===MUNSELL.length,'sem notações duplicadas');
const nn=MUNSELL.find(c=>c[0]==='N 5/');ok(Math.abs(nn[2])<1e-9&&Math.abs(nn[3])<1e-9,'neutro N 5/ tem a*=b*=0');
ok(CC_XYZ.length===24,'ColorChecker 24 patches');
// 5) parse / nomes / passos de matiz
ok(parseMunsell('7,5yr 4/6').text==='7.5YR 4/6','parse aceita vírgula e minúsculas');
ok(parseMunsell('N 5/').neutral,'parse neutro');
ok(hueSteps(parseMunsell('10R 4/6').hueIdx,parseMunsell('2.5YR 4/6').hueIdx)===1,'10R→2.5YR = 1 passo');
ok(hueSteps(parseMunsell('5YR 4/6').hueIdx,parseMunsell('5YR 4/6').hueIdx)===0,'passo zero');
console.log('  nomes:',['2.5YR 3/6','5YR 5/8','10YR 5/3','10YR 3/1','10YR 8/2','2.5Y 6/4','5GY 5/1'].map(n=>n+'→'+munsellName(n)).join(' | '));
// 6) SIMULAÇÃO ponta a ponta com ruído POR PIXEL passando por sampleRegion (mediana, como no app)
function rng(s){return()=> (s=(s*1664525+1013904223)>>>0)/4294967296;}
const R=rng(7),gauss=()=>Math.sqrt(-2*Math.log(R()+1e-12))*Math.cos(2*Math.PI*R());
const enc=c=>{c=Math.min(1,Math.max(0,c));return c<=0.0031308?12.92*c:1.055*Math.pow(c,1/2.4)-0.055;};
const XYZ2RGB=[[3.2404542,-1.5371385,-0.4985314],[-0.9692660,1.8760108,0.0415560],[0.0556434,-0.2040259,1.0572252]];
function scenario(name,mix,tint,expo,flare,sdLevels){
  const pxl=xyz=>{let v=XYZ2RGB.map(r=>r[0]*xyz[0]+r[1]*xyz[1]+r[2]*xyz[2]);v=mix.map(r=>r[0]*v[0]+r[1]*v[1]+r[2]*v[2]);return v.map((c,i)=>enc(c*tint[i]*expo+flare)*255);};
  const measure=xyz=>{const base=pxl(xyz),W=41,d=new Uint8ClampedArray(W*W*4);for(let i=0;i<W*W;i++){for(let c=0;c<3;c++)d[i*4+c]=Math.round(base[c]+gauss()*sdLevels);d[i*4+3]=255;}return sampleRegion(d,W,W,20,20,14).rgb;};
  const ccm=CC_XYZ.map(measure);const M=fitAffine(ccm,CC_XYZ);
  const mean=ccm.reduce((s,p,i)=>s+de2000(xyz2lab(applyAffine(M,p)),xyz2lab(CC_XYZ[i])),0)/24;
  let tot=0,top1=0,top3=0,hOK=0,vOK=0,cOK=0,all=0;
  MUNSELL.forEach(c=>{const hp=c[0].split(' ')[0];if(c[0].startsWith('N ')||/GY|G$|BG|B$|PB|^10Y$/.test(hp))return;
    const lab=xyz2lab(applyAffine(M,measure(lab2xyz([c[1],c[2],c[3]]))));
    const rk=MUNSELL.map(m=>({n:m[0],de:de2000(lab,[m[1],m[2],m[3]])})).sort((a,b)=>a.de-b.de);tot++;
    if(rk[0].n===c[0])top1++;if(rk.slice(0,3).some(r=>r.n===c[0]))top3++;
    const A=parseMunsell(rk[0].n),B=parseMunsell(c[0]);const h=hueSteps(A.hueIdx,B.hueIdx)<=1,v=Math.abs(A.value-B.value)<=1,ch=Math.abs(A.chroma-B.chroma)<=1;
    if(h)hOK++;if(v)vOK++;if(ch)cOK++;if(h&&v&&ch)all++;});
  const p=k=>(100*k/tot).toFixed(0).padStart(3)+'%';
  console.log(`${name.padEnd(36)} cal ΔE ${mean.toFixed(2)} | exato ${p(top1)} top3 ${p(top3)} | H±1 ${p(hOK)} V±1 ${p(vOK)} C±1 ${p(cOK)} | todos±1 ${p(all)}`);
  return {top1:top1/tot,all:all/tot,hOK:hOK/tot};
}
const I=[[1,0,0],[0,1,0],[0,0,1]],S1=[[0.8,0.15,0.05],[0.1,0.85,0.05],[0.05,0.2,0.75]],S2=[[0.75,0.2,0.05],[0.1,0.8,0.1],[0.05,0.25,0.7]];
const A=scenario('ideal, ruído 0',I,[1,1,1],0.9,0,0);
const B=scenario('sensor real, luz neutra, ruído 2 níveis',S1,[1,1,1],0.85,0.002,2);
const C=scenario('luz quente + flare, ruído 2 níveis',S1,[1.18,1,0.78],0.7,0.006,2);
const D=scenario('luz fria, pouca luz, ruído 4 níveis',S2,[0.85,1,1.2],0.5,0.004,4);
const E=scenario('luz quente + flare, ruído 4 níveis',S1,[1.18,1,0.78],0.7,0.006,4);
ok(A.top1>0.97,'câmera ideal recupera ≥97% dos chips exatos');
ok(B.all>0.9,'sensor real/luz neutra: ≥90% com H, V e C dentro de ±1');
ok(C.all>0.85,'luz quente + flare: ≥85% dentro de ±1');
// 7) regressão: erro de código antigo (sem linearizar) para comparação
console.log(fail?('\n'+fail+' FALHAS'):'\nTodos os testes passaram');process.exit(fail?1:0);
