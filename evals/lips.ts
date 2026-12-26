/** Teaches the teachers' mouths which shape goes with which sound, from speech already saved on this computer and the words it says. It costs nothing and takes about four minutes.
 * It prints how well it does on lines it was not taught with, and writes src/lib/lips.json. `npx tsx evals/lips.ts` */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { language, LANGUAGES, spokenIn } from '../shared/languages.ts';
import { TEACHERS, voiceOf } from '../shared/teachers.ts';
import { pieces } from '../src/lib/tutor.ts';
import { bandsOf } from '../src/lib/lips.ts';
const DATA = path.join(import.meta.dirname, '../.data'), R = path.join(DATA, 'speech') + '/';

// ---------- Which saved clip says what ----------
const have = new Set(fs.readdirSync(R).map((f) => f.replace('.mp3', ''))), texts = new Set<string>(), found = new Map<string, any>();
const walk = (x: any) => { if (Array.isArray(x)) x.forEach(walk); else if (x && typeof x === 'object') { if (typeof x.say === 'string') { texts.add(x.say); try { pieces({ say: x.say, caption: x.caption ?? x.say, focus: [] }).forEach((p) => texts.add(p.say)); } catch { /* not a line */ } } Object.values(x).forEach(walk); } };
for (const d of ['lessons', 'hellos']) if (fs.existsSync(path.join(DATA, d))) for (const f of fs.readdirSync(path.join(DATA, d))) if (f.endsWith('.json')) walk(JSON.parse(fs.readFileSync(path.join(DATA, d, f), 'utf8')));
for (const text of texts) for (const { id } of LANGUAGES) for (const t of TEACHERS) { const l = language(spokenIn(text, id)), v = voiceOf(l.id, t.id), key = createHash('sha256').update([v.speaker, v.pace, v.pitch, l.tts, text].join('|')).digest('hex').slice(0, 32); if (have.has(key)) found.set(key, { key, text, who: t.id, lang: l.id }); }
const clips = [...found.values()].filter((c) => ['hinglish', 'hi', 'en'].includes(c.lang));
if (clips.length < 50) throw new Error('There are too few saved lines to learn from.');

// ---------- From words to shapes, and from sound to numbers ----------
const C=['rest','M','A','N','E','O','U','F','L','S'];
const V:any={'अ':'N','आ':'A','इ':'E','ई':'E','उ':'U','ऊ':'U','ए':'E','ऐ':'E','ओ':'O','औ':'O','ऑ':'O','ऋ':'E','ा':'A','ि':'E','ी':'E','ु':'U','ू':'U','े':'E','ै':'E','ो':'O','ौ':'O','ॉ':'O','ृ':'E','ॅ':'E'};
const K:any={}; for(const [s,k] of [['पफबभम','M'],['व','F'],['तथदधनटठडढणलर','L'],['सशषचछजझ','S'],['कखगघङहयञ','N']] as any) for(const c of s) K[c]=k; K['फ']='F';
const LAT:any={a:'A',e:'E',i:'E',y:'E',o:'O',u:'U',w:'U',m:'M',b:'M',p:'M',f:'F',v:'F',l:'L',t:'L',d:'L',n:'L',r:'L',s:'S',c:'N',j:'S',z:'S',x:'S',k:'N',g:'N',h:'N',q:'N'};
function seq(text:string){ const out:string[]=['rest']; for(const w of text.normalize('NFC').split(/[\s,.;:?!।"“”()\-–—]+/).filter(Boolean)){ const t:string[]=[]; const ch=[...w];
  for(let i=0;i<ch.length;i++){ const c=ch[i],n=ch[i+1]; if(V[c]) t.push(V[c]); else if(K[c]){ if(n==='़'){ i++; } t.push(K[c]); const m=ch[i+1]; if(!(m&&(V[m]&&/[\u093e-\u094c]/.test(m)||m==='्')) && i<ch.length-1) t.push('N'); } else if(c==='ं') t.push('L'); else if(c==='ँ'||c==='्'||c==='़') {} else { const l=c.toLowerCase(); if(l==='h'&&/[sc]/.test((ch[i-1]??'').toLowerCase())) { t[t.length-1]='S'; continue; } if(l==='e'&&i===ch.length-1&&ch.length>3) continue; if(LAT[l]) t.push(LAT[l]); } }
  const u=t.filter((x,i)=>x!==t[i-1]); if(u.length) out.push(...u,'rest'); } return out; }
const N=2048, RATE=48000, HOP=800, edges:number[]=[]; { const mel=(f:number)=>2595*Math.log10(1+f/700), inv=(m:number)=>700*(10**(m/2595)-1); for(let i=0;i<=17;i++) edges.push(inv(mel(150)+(mel(7800)-mel(150))*i/17)); }
const win=Float64Array.from({length:N},(_,i)=>0.42-0.5*Math.cos(2*Math.PI*i/N)+0.08*Math.cos(4*Math.PI*i/N));
function fft(re:Float64Array,im:Float64Array){const n=re.length;for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){[re[i],re[j]]=[re[j],re[i]];}}for(let len=2;len<=n;len<<=1){const a=-2*Math.PI/len,h=len>>1;for(let k=0;k<h;k++){const c=Math.cos(a*k),s=Math.sin(a*k);for(let i=k;i<n;i+=len){const j=i+h,x=re[j]*c-im[j]*s,y=re[j]*s+im[j]*c;re[j]=re[i]-x;im[j]=im[i]-y;re[i]+=x;im[i]+=y;}}}}
/** The same numbers an AnalyserNode gives: dB per bin, no smoothing. */
function db(x:Float32Array,at:number){const re=new Float64Array(N),im=new Float64Array(N);for(let i=0;i<N;i++)re[i]=(x[at+i]??0)*win[i];fft(re,im);const o=new Float32Array(N/2);for(let i=0;i<N/2;i++)o[i]=20*Math.log10(Math.hypot(re[i],im[i])/N+1e-12);return o;}
const pick=clips.map((c:any,i:number)=>({...c,test:i%5===0})).slice(0,420), t0=Date.now();
const data=pick.map((c:any)=>{const b=execFileSync('ffmpeg',['-v','error','-i',R+c.key+'.mp3','-ac','1','-ar',String(RATE),'-f','f32le','-'],{maxBuffer:1e9}),x=new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length));const f:number[][]=[];let peak=-60;for(let a=-N+HOP;a+N<x.length+HOP*3;a+=HOP){const s=a<0?(()=>{const y=new Float32Array(N);y.set(x.subarray(0,N+a),-a);return y})():x.subarray(a,a+N);const q=bandsOf(db(s,0),RATE,peak);peak=q.peak;f.push(q.features);}return{...c,f,s:seq(c.text)};}).filter((c:any)=>c.f.length>c.s.length*1.2);
console.log(data.length,'clips',data.reduce((n:number,c:any)=>n+c.f.length,0),'frames',Date.now()-t0,'ms');
const D=data[0].f[0].length, train=data.filter((c:any)=>!c.test), test=data.filter((c:any)=>c.test);
type G={m:number[],v:number[]}[]; const gauss=(lab:(c:any)=>number[],set=train)=>{const n=C.map(()=>1e-3),m=C.map(()=>Array(D).fill(0)),v=C.map(()=>Array(D).fill(0));for(const c of set){const l=lab(c);c.f.forEach((f:number[],i:number)=>{const k=l[i];n[k]++;for(let d=0;d<D;d++)m[k][d]+=f[d];});}m.forEach((a,k)=>a.forEach((_,d)=>a[d]/=n[k]));for(const c of set){const l=lab(c);c.f.forEach((f:number[],i:number)=>{const k=l[i];for(let d=0;d<D;d++)v[k][d]+=(f[d]-m[k][d])**2;});}return C.map((_,k)=>({m:m[k],v:v[k].map((x)=>x/n[k]+0.02)}));};
const ll=(g:G,f:number[])=>g.map(({m,v})=>{let s=0;for(let d=0;d<D;d++)s-=0.5*((f[d]-m[d])**2/v[d]+Math.log(v[d]));return s*0.5;});
/** The best way to lay these sounds along the clip. A pause between words may be left out. */
function align(like:number[][],s:number[]){const T=like.length,S=s.length,rest=0;let p=Array(S).fill(-1e9);p[0]=like[0][s[0]];if(s[0]===rest&&S>1)p[1]=like[0][s[1]];const back:Int32Array[]=[new Int32Array(S)];for(let t=1;t<T;t++){const q=Array(S).fill(-1e9),b=new Int32Array(S);for(let j=0;j<S;j++){let best=p[j],w=j;if(j&&p[j-1]>best){best=p[j-1];w=j-1;}if(j>1&&s[j-1]===rest&&p[j-2]>best){best=p[j-2];w=j-2;}q[j]=best+like[t][s[j]];b[j]=w;}back.push(b);p=q;}let j=S-1;if(p[S-2]>p[j])j=S-2;const score=p[j]/T,o=Array(T);for(let t=T-1;t>=0;t--){o[t]=s[j];j=back[t][j];}return{o,score};}
const id=(c:any)=>c.ids??=c.s.map((x:string)=>C.indexOf(x));
let g=gauss((c)=>{const L=D-2,loud=c.f.map((f:number[])=>f[L]),on=loud.map((x:number)=>x>-1.2),n=on.filter(Boolean).length,s=id(c).filter((x:number)=>x);let k=0;return c.f.map((_:any,i:number)=>on[i]?s[Math.min(s.length-1,Math.floor(k++/n*s.length))]:0);});
for(let it=0;it<14;it++){let sc=0;for(const c of train){const a=align(c.f.map((f:number[])=>ll(g,f)),id(c));c.lab=a.o;sc+=a.score;}g=gauss((c)=>c.lab);if(it%4===1||it===13)console.log('pass',it,(sc/train.length).toFixed(3));}
for(const c of data)c.lab=align(c.f.map((f:number[])=>ll(g,f)),id(c)).o;
// A small network that says which shape a moment of sound is, given only the sound.
const H=20; const rnd=(()=>{let s=7;return()=>{s=(s*16807)%2147483647;return s/2147483647-0.5}})();
const mu=Array(D).fill(0),sd=Array(D).fill(0);{let n=0;for(const c of train)for(const f of c.f){n++;f.forEach((x:number,d:number)=>mu[d]+=x);}mu.forEach((_,d)=>mu[d]/=n);for(const c of train)for(const f of c.f)f.forEach((x:number,d:number)=>sd[d]+=(x-mu[d])**2);sd.forEach((x,d)=>sd[d]=Math.sqrt(x/n));}
const X:Float64Array[]=[],Y:number[]=[];for(const c of train)c.f.forEach((f:number[],i:number)=>{X.push(Float64Array.from(f,(x,d)=>(x-mu[d])/sd[d]));Y.push(c.lab[i]);});
const W1=Array.from({length:H},()=>Float64Array.from({length:D+1},()=>rnd()*0.5)),W2=Array.from({length:C.length},()=>Float64Array.from({length:H+1},()=>rnd()*0.5));
const run=(x:ArrayLike<number>)=>{const h=W1.map((w)=>{let s=w[D];for(let d=0;d<D;d++)s+=w[d]*x[d];return Math.tanh(s)});const o=W2.map((w)=>{let s=w[H];for(let i=0;i<H;i++)s+=w[i]*h[i];return s});const m=Math.max(...o),e=o.map((v)=>Math.exp(v-m)),z=e.reduce((a,b)=>a+b);return{h,p:e.map((v)=>v/z)}};
const cnt=C.map((_,k)=>Y.filter((y)=>y===k).length),wt=cnt.map((n)=>Math.min(2.5,Math.sqrt(X.length/C.length/Math.max(1,n))));
for(let ep=0;ep<14;ep++){const lr=0.02*(0.75**ep);for(let q=0;q<X.length;q++){const i=Math.floor((rnd()+0.5)*X.length)%X.length,x=X[i],{h,p}=run(x),y=Y[i],gh=new Float64Array(H);for(let k=0;k<C.length;k++){const e=(p[k]-(k===y?1:0))*wt[y];const w=W2[k];for(let j=0;j<H;j++){gh[j]+=e*w[j];w[j]-=lr*e*h[j];}w[H]-=lr*e;}for(let j=0;j<H;j++){const e=gh[j]*(1-h[j]*h[j]),w=W1[j];for(let d=0;d<D;d++)w[d]-=lr*e*x[d];w[D]-=lr*e;}}}
const SH:any={rest:[26,0],M:[23,0],A:[29,1],N:[27,.4],E:[35,.42],O:[17,.72],U:[11,.34],F:[24,.16],L:[26,.4],S:[30,.2]};
const conf=C.map(()=>C.map(()=>0));let hit=0,n=0,near=0,wrong=0,base=0,eo=0,eb=0,loudE=0;
test.forEach((c:any,ti:number)=>{const other=test[(ti+7)%test.length],fake=align(c.f.map((f:number[])=>ll(g,f)),id(other)).o;c.f.forEach((f:number[],i:number)=>{const {p}=run(f.map((x,d)=>(x-mu[d])/sd[d])),k=p.indexOf(Math.max(...p)),y=c.lab[i];conf[y][k]++;n++;if(k===y)hit++;const o=p.reduce((a,v,j)=>a+v*SH[C[j]][1],0),w=p.reduce((a,v,j)=>a+v*SH[C[j]][0],0);eo+=Math.abs(o-SH[C[y]][1]);eb+=Math.abs(w-SH[C[y]][0]);loudE+=0;if([i-3,i-2,i-1,i,i+1,i+2,i+3].some((j)=>c.lab[j]===k))near++;if(k===fake[i])wrong++;});});
const top=Math.max(...C.map((_,k)=>conf[k].reduce((a,b)=>a+b)));
console.log(`held-out: exact ${(hit/n*100).toFixed(1)}%  within 50 ms ${(near/n*100).toFixed(1)}%  | against another line's words ${(wrong/n*100).toFixed(1)}%  always-one-shape ${(top/n*100).toFixed(1)}%  | opening off by ${(eo/n).toFixed(2)}, width by ${(eb/n).toFixed(1)}`);
console.log('      '+C.map((c)=>c.padStart(5)).join(''));conf.forEach((r,k)=>{const s=r.reduce((a,b)=>a+b)||1;console.log(C[k].padEnd(6)+r.map((x)=>String(Math.round(x/s*100)).padStart(5)).join('')+'   '+s);});
const r=(x:number)=>+x.toFixed(3);fs.writeFileSync(path.join(import.meta.dirname, '../src/lib/lips.json'),JSON.stringify({shapes:C,mean:mu.map(r),spread:sd.map(r),one:W1.map((w)=>[...w].map(r)),two:W2.map((w)=>[...w].map(r))}));
