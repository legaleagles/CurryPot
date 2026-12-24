{
const SITE='https://legaleagles.github.io/CurryPot/';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const clone=o=>JSON.parse(JSON.stringify(o));
const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}},
  set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}},
  del(k){try{localStorage.removeItem(k)}catch{}}};
const MEAL={m:'Morning',l:'Lunch',d:'Night'}, KIND={tiffin:'Tiffins',curry:'Curries and fries',dal:'Dals, sambar and rasam',rice:'Rice and biryani',sweet:'Sweets'};
const LEVEL=['Finished','Last few','Half pot','Full pot'];
const today=()=>new Date().toLocaleDateString('en-CA');
const nice=d=>new Date(d+'T00:00').toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long'});

/* ---------- menu data: always cleaned before use, because links and files can come from anyone ---------- */
const num=(v,a,b,d=0)=>{v=Number(v);return Number.isFinite(v)?Math.min(b,Math.max(a,v)):d};
const txt=(v,n)=>String(v??'').slice(0,n);
const okImg=v=>typeof v==='string'&&(/^data:image\/(jpeg|png|webp);base64,[\w+/=]+$/.test(v)||/^images\/[\w.-]+$/.test(v))?v:'';
const day=v=>/^\d{4}-\d\d-\d\d$/.test(v)?v:'';
/* one customer's feedback: stars per dish, words, name */
function cleanRev(r){
  const id=txt(r?.id,20).replace(/[^\w-]/g,''),stars=Object.fromEntries(Object.entries(r?.stars||{}).slice(0,12).map(([k,v])=>[txt(k,30).replace(/[^\w-]/g,''),Math.round(num(v,0,5))]).filter(([k,v])=>k&&v));
  return id&&Object.keys(stars).length?{id,stars,name:txt(r.name,40),text:txt(r.text,300),date:day(r.date),reply:txt(r.reply,200)}:null;
}
function clean(m){
  const s=m.shop||{},ids=new Set();
  const items=(Array.isArray(m.items)?m.items:[]).slice(0,80).map((d,i)=>{
    let id=txt(d.id,30).replace(/[^\w-]/g,'')||'x'+i;while(ids.has(id))id+='x';ids.add(id);
    return{id,name:txt(d.name,60)||'Dish',te:txt(d.te,60),price:Math.round(num(d.price,0,99999)),unit:txt(d.unit,30),
      kind:KIND[d.kind]?d.kind:'curry',veg:!!d.veg,spice:Math.round(num(d.spice,0,3)),rating:num(d.rating,0,5),count:Math.round(num(d.count,0,99999)),eg:!!d.eg,feeds:num(d.feeds,1,20,1),
      level:Math.round(num(d.level,0,3,3)),on:d.on!==false,when:txt(d.when,3).replace(/[^mld]/g,''),look:Object.hasOwn(LOOKS,d.look)?d.look:'chicken',img:okImg(d.img)}});
  return{sample:!!m.sample,date:day(m.date),score:{avg:num(m.score?.avg,0,5),count:Math.round(num(m.score?.count,0,99999))},reviews:(Array.isArray(m.reviews)?m.reviews:[]).slice(0,100).map(cleanRev).filter(Boolean),special:txt(m.special,30),items,
    shop:{name:txt(s.name,40)||'Curry Pot',te:txt(s.te,40),tagline:txt(s.tagline,120),phone:txt(s.phone,20).replace(/\D/g,''),address:txt(s.address,200),fssai:txt(s.fssai,20).replace(/\D/g,'')},
    slots:Object.fromEntries('mld'.split('').map(k=>[k,txt(m.slots?.[k],300)]))};
}
/* What customers may see: example ratings are never passed off as real ones. */
const forCustomers=m=>{m=clone(m);m.sample=false;m.date=today();m.items.forEach(d=>{if(d.eg)d.rating=0;d.eg=false});return m};

/* ---------- feedback kept on the owner's phone. state: new, post (shown), hide (words hidden, stars still count), gone ---------- */
const reviews=()=>{const l=(store.get('cp.rev')||[]).map(r=>({...cleanRev(r),state:['new','post','hide','gone'].includes(r.state)?r.state:'new'})).filter(r=>r.id);
  site.reviews.forEach(r=>{if(!l.some(x=>x.id===r.id))l.push({...r,state:'post'})});return l.sort((a,b)=>b.date.localeCompare(a.date))};
const mean=l=>Math.round(l.reduce((a,b)=>a+b,0)/l.length*10)/10;
/* Averages use everything the owner has checked, posted or private, so hiding a low rating cannot raise the score. */
function withReviews(m){
  m=clone(m);const all=reviews(),l=all.filter(r=>r.state==='post'||r.state==='hide');
  m.reviews=all.filter(r=>r.state==='post').map(({state,...r})=>r);
  m.score=l.length?{avg:mean(l.map(r=>mean(Object.values(r.stars)))),count:l.length}:{avg:0,count:0};
  m.items.forEach(d=>{const s=l.map(r=>r.stars[d.id]).filter(Boolean);d.count=s.length;if(s.length){d.rating=mean(s);d.eg=false}});
  return m;
}

/* ---------- share link: the whole menu travels inside the link, so no server or password is needed ---------- */
const diff=(a,b)=>{const o={};for(const k in a)if(k!=='img'&&k!=='id'&&JSON.stringify(a[k])!==JSON.stringify(b?.[k]))o[k]=a[k];return o};
const b64=u=>btoa(String.fromCharCode(...u)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const unb64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const pipe=async(u,t,max=1e6)=>{const r=new Blob([u]).stream().pipeThrough(t).getReader(),out=[];let n=0;
  for(;;){const{done,value}=await r.read();if(done)break;n+=value.length;if(n>max)throw Error('too big');out.push(value)}
  return new Uint8Array(await new Blob(out).arrayBuffer())};
const homeURL=()=>/github\.io$/.test(location.hostname)?location.origin+location.pathname.replace(/[^/]*$/,''):SITE;
async function toLink(m,tag='m'){
  const base=clean(SAMPLE);m=forCustomers(withReviews(m));
  const by=Object.fromEntries(base.items.map(d=>[d.id,forCustomers({items:[d]}).items[0]]));
  const s=diff(m.shop,base.shop);delete s.phone;
  const p={d:m.date,p:m.special,s,t:diff(m.slots,base.slots),i:m.items.filter(d=>d.on).map(d=>{const x=diff(d,by[d.id]);return Object.keys(x).length?[d.id,x]:d.id})};
  let room=900;const few=m.reviews.filter(r=>(room-=JSON.stringify(r).length)>0);if(few.length)p.r=few;if(m.score.count)p.c=m.score;
  const raw=new TextEncoder().encode(JSON.stringify(p));
  const home=homeURL();
  if(!window.CompressionStream)return home+`#${tag}-0`+b64(raw);
  return home+`#${tag}-1`+b64(await pipe(raw,new CompressionStream('deflate-raw')));
}
async function fromLink(h,phone){
  let u=unb64(h.slice(4));if(h[3]==='1')u=await pipe(u,new DecompressionStream('deflate-raw'));
  const p=JSON.parse(new TextDecoder().decode(u)),by=Object.fromEntries(clean(SAMPLE).items.map(d=>[d.id,d]));
  const m=clean({date:p.d,reviews:p.r,score:p.c,special:p.p,shop:{...SAMPLE.shop,...p.s,phone},slots:{...SAMPLE.slots,...p.t},
    items:p.i.map(e=>{const[id,x]=Array.isArray(e)?e:[e,{}];return{...by[id],rating:0,...x,id,eg:false,img:''}})});
  if(!m.items.length)throw Error('empty');
  return m;
}

const revLink=r=>homeURL()+'#r-0'+b64(new TextEncoder().encode(JSON.stringify(r)));
const revFrom=h=>cleanRev(JSON.parse(new TextDecoder().decode(unb64(h.slice(4)))));

/* ---------- state ---------- */
let site=clean(SAMPLE), menu=site, from='site', meal='l', mood='all', cart={}, form={};
const mine=()=>{const d=store.get('cp.menu');return d?clean(d):null};
const item=id=>menu.items.find(d=>d.id===id);
const selling=d=>d&&d.on&&d.level>0;
const qtyTotal=()=>Object.values(cart).reduce((a,b)=>a+b,0);
const sum=()=>Object.entries(cart).reduce((a,[id,q])=>a+q*(item(id)?.price||0),0);
const colour=d=>LOOKS[d.look].b||{idly:'#f3f1e6',karam:'#d3541c',vada:'#c97a26',dosa:'#e8ab4a'}[d.look];
const pic=d=>d.img?`<img src="${esc(d.img)}" alt="">`:pot(d.look,d.level);
const vegDot=d=>`<i class="v ${d.veg?'':'n'}" role="img" aria-label="${d.veg?'Veg':'Non-veg'}"></i>`;
const chillies=n=>n?`<span class="hot" role="img" aria-label="Spice ${n} of 3">${'<svg viewBox="0 0 9 16"><path d="M4 4Q9 3 8 8Q7 14 1 16Q5 11 3 6Z" fill="#c2301c"/><path d="M5 5Q5 2 8 0" stroke="#2f6a24" stroke-width="1.8" fill="none"/></svg>'.repeat(n)}</span>`:'';
const stepper=(id,q)=>`<span class="qty"><button data-dec="${id}" aria-label="One less ${esc(item(id).name)}">−</button><span>${q}</span><button data-inc="${id}" aria-label="One more ${esc(item(id).name)}">+</button></span>`;
let tt;const toast=s=>{const t=$('#toast');t.textContent=s;try{t.hidePopover();t.showPopover()}catch{}$('#toast').classList.add('on');clearTimeout(tt);tt=setTimeout(()=>$('#toast').classList.remove('on'),2800)};

const mins=s=>{const m=/^(\d{1,2})(?:[:.](\d\d))?\s*([ap])m?$/i.exec(s);return m?(m[1]%12+(/p/i.test(m[3])?12:0))*60+ +(m[2]||0):null};
const slotList=k=>menu.slots[k].split(',').map(s=>s.trim()).filter(Boolean);
const now=()=>{const d=new Date();return d.getHours()*60+d.getMinutes()};
function slotsFor(k){const all=slotList(k),l=all.filter(s=>{const t=mins(s);return t===null||t>now()+10});return l.length?{day:'today',l}:{day:'tomorrow',l:all}}
function pickMeal(){const has=k=>menu.items.some(d=>d.on&&d.when.includes(k));
  return'mld'.split('').find(k=>has(k)&&slotList(k).some(s=>{const t=mins(s);return t!==null&&t>now()+10}))||'mld'.split('').find(has)||'l'}

/* ---------- shop ---------- */
function drawShop(){
  const s=menu.shop;document.title=s.name;
  $('#sName').textContent=s.name;$('#sTe').textContent=s.te;$('#sTag').textContent=s.tagline;
  const n=$('#notice');n.hidden=false;
  if(from==='mine')n.innerHTML='This is your own menu, saved on this phone only. <button data-go="kitchen">Back to kitchen</button>';
  else if(from==='bad')n.textContent='That menu link is incomplete. Ask the shop to send it again. This is the menu from the website.';
  else if(menu.sample)n.textContent='Sample menu. Dishes, prices and ratings are examples.';
  else if(menu.date&&menu.date!==today()&&from==='link'&&!location.hash.startsWith('#f-'))n.textContent=`This menu was for ${nice(menu.date)}. Ask the shop for today’s menu.`;
  else n.hidden=true;
  drawHero();
  $('#fShop').innerHTML=`<b>${esc(s.name)}</b>${s.address?`\n<a target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.address)}">${esc(s.address)}</a>`:''}${s.phone?`\nWhatsApp <a target="_blank" rel="noopener" href="https://wa.me/${s.phone}">+${s.phone}</a>`:''}${s.fssai?`\nFSSAI ${s.fssai}`:''}${menu.items.some(d=>d.on&&d.img)?'\nPictures are for illustration. The food you get may look different.':''}`;
  drawSays();drawPlan();drawCounter();
}
const MOOD={all:['All','#f4f1e6',d=>true],veg:['Veg','#6f8f2f',d=>d.veg],non:['Non-veg','#b3261a',d=>!d.veg],mild:['Mild','#eeb01c',d=>d.spice<2],hot:['Spicy','#d2451e',d=>d.spice>1],low:['Under ₹60','#8a5a2b',d=>d.price<60],sweet:['Sweets','#5b3420',d=>d.kind==='sweet']};
const WHEN={m:'On the stove this morning',l:'On the stove for lunch',d:'On the stove tonight'};
/* blue gas flames seen from above, all round the pot */
const FLAMES='<svg class="fire" viewBox="-150 -150 300 300" aria-hidden="true"><g stroke="#1b1f20" stroke-width="13" stroke-linecap="round">'+[45,135,225,315].map(a=>`<path d="M60 0H139" transform="rotate(${a})"/>`).join('')+'</g>'+[0,1].map(k=>`<g class="f${k}">`+Array.from({length:18},(_,i)=>`<g transform="rotate(${i*20+k*10})"><path d="M92-9Q112-11 134 0Q112 11 92 9Z" fill="#2f7df0"/><path d="M92-5Q104-6 117 0Q104 6 92 5Z" fill="#bfe6ff"/></g>`).join('')+'</g>').join('')+'</svg>';
function drawHero(only){
  const here=menu.items.filter(d=>selling(d)&&d.when.includes(meal)),own=here.find(d=>d.id===menu.special);
  /* the special sits on the stove for the coming meal; other knobs light up another dish */
  const sp=own&&meal===pickMeal()?own:here.find(d=>d!==own&&d.img)||here.find(d=>d!==own)||own;
  $('#bigpot').innerHTML=sp?(sp.img?'':FLAMES)+(sp.img?`<button class="see" data-view="${sp.id}" aria-label="See the ${esc(sp.name)} picture">${pic(sp)}</button>`:`<div class="potin">${pot(sp.look,sp.level)}</div>`+'<svg class="steam" viewBox="0 0 100 120"><path d="M25 110Q5 80 25 55T25 5"/><path d="M52 110Q32 80 52 55T52 5"/><path d="M78 110Q58 80 78 55T78 5"/></svg>'):'';
  $('#bigpot').classList.toggle('photo1',!!sp?.img);
  $('#special').innerHTML=sp?`<div><p class="t">${sp.id===menu.special?'Today’s special':WHEN[meal]}</p><h2>${esc(sp.name)}</h2><p class="t">${esc(sp.te)}</p></div><button class="btn" data-inc="${sp.id}">Add for ₹${sp.price}</button>`:'';
  if(!only)$('#tabs').innerHTML=Object.entries(MEAL).filter(([k])=>menu.items.some(d=>d.on&&d.when.includes(k))).map(([k,v])=>`<button role="tab" data-meal="${k}" aria-selected="${k===meal}"><svg class="jet" viewBox="0 0 24 20" aria-hidden="true"><path d="M4 20Q0 11 5 5Q6 10 9 11Q8 5 12 0Q16 5 15 11Q18 10 19 5Q24 11 20 20Z" fill="#2f7df0"/><path d="M9 20Q8 14 12 10Q16 14 15 20Z" fill="#d5efff"/></svg><i class="knob"></i>${v}</button>`).join('');
}
function drawCounter(){
  const list=menu.items.filter(d=>d.on&&d.when.includes(meal)&&MOOD[mood][2](d));
  const total=menu.items.filter(d=>d.on&&d.when.includes(meal)).length;
  $('#dabba').innerHTML=Object.entries(MOOD).map(([k,[n,c]],i)=>`<button data-mood="${k}" aria-pressed="${k===mood}" class="b${i}" style="--p:${c}"><span>${n}</span></button>`).join('');
  $('#found').textContent=mood==='all'?`${total} dishes for ${MEAL[meal].toLowerCase()}`:`${list.length} of ${total} dishes for ${MEAL[meal].toLowerCase()}`;
  $('#counter').innerHTML=Object.entries(KIND).map(([k,v])=>{const l=list.filter(d=>d.kind===k).sort((a,b)=>!a.level-!b.level);
    return l.length?`<section class="shelf"><h2>${v}</h2><div class="grid">${l.map(card).join('')}</div></section>`:''}).join('')||'<p class="empty">Nothing like that for this meal. Tap All in the masala box, or turn another knob.</p>';
  drawDock();
}
function card(d){const q=cart[d.id]||0;
  return`<article class="dish ${d.level?'':'out'}"><div class="pic">${d.img?`<button class="see" data-view="${d.id}" aria-label="See the ${esc(d.name)} picture">${pic(d)}</button>`:pic(d)}${d.level<3?`<span class="left ${d.level===2?'h':''}">${LEVEL[d.level]}</span>`:''}</div><h3>${esc(d.name)}</h3><p class="te" lang="te">${esc(d.te)}</p>
  <div class="meta">${vegDot(d)}<span>${esc(d.unit)}</span>${chillies(d.spice)}${d.rating?`<b aria-label="Rated ${d.rating} of 5">★ ${d.rating}${d.count?` (${d.count})`:''}</b>`:''}</div>
  <div class="buy"><span class="price">₹${d.price}</span>${!d.level?'<button class="add" disabled>Finished</button>':q?stepper(d.id,q):`<button class="add" data-inc="${d.id}" aria-label="Add ${esc(d.name)}">Add</button>`}</div></article>`}
function drawDock(){
  for(const id in cart)if(!selling(item(id)))delete cart[id];
  const n=qtyTotal(),b=$('#dock');b.hidden=!n;$('#again').hidden=!!n||!lastOrder();$('#rateLast').hidden=!lastOrder(true);if(!n)return;
  b.innerHTML=`<span class="mini">${Object.keys(cart).slice(-5).map(id=>`<i style="--c:${colour(item(id))}"></i>`).join('')}</span><span><b>₹${sum()}</b>${n} ${n>1?'items':'item'} packed</span><span class="go">Open carrier</span>`;
}
const lastOrder=any=>{const l=store.get('cp.last');if(!l||typeof l!=='object')return null;const o=Object.entries(l).filter(([id,q])=>(any?item(id):selling(item(id)))&&q>0);return o.length?Object.fromEntries(o.map(([k,q])=>[k,num(Math.round(q),1,50,1)])):null};
function change(id,by){if(!selling(item(id)))return;cart[id]=Math.min(50,(cart[id]||0)+by);if(cart[id]<=0)delete cart[id];drawCounter();if(open==='carrier')qtyTotal()?carrier():close()}

/* ---------- dialogs ---------- */
function view(id){const d=item(id);if(!d?.img)return;show('view',esc(d.name),`<img class="full" src="${esc(d.img)}" alt="${esc(d.name)}"><div class="tot"><span>₹${d.price}</span><span class="te">${esc(d.te)}</span></div>${d.level?`<button class="btn wide" data-inc="${d.id}">Add to carrier</button>`:'<p>Finished for today.</p>'}`)}
/* text to paste into an AI picture maker, filled in with this dish */
const prompt4=d=>`Square 1:1 food advertisement poster for the South Indian dish "${d.name}"${d.te?` (${d.te})`:''}. ${({tiffin:'Freshly made and served on a steel plate lined with banana leaf, with chutney and sambar in small steel bowls.',curry:'Thick, glossy home-style curry in an open steel vessel, with the main ingredient clearly visible.',dal:'Served hot in a steel vessel with a fresh tempering of curry leaves, mustard seeds and red chilli on top.',rice:'Heaped on a banana leaf, every grain separate, with a little steam rising.',sweet:'In a small steel bowl, topped with cashews and raisins fried in ghee.'})[d.kind]} ${d.veg?'Pure vegetarian: show no meat, fish or egg.':'Show the real pieces of meat, fish or egg used in this dish.'} Keep it true to how the dish is really cooked at home in Telangana and Andhra. The main raw ingredients float above the dish, each with a short English label and a thin line. Warm morning light, deep green and brass colours, softly blurred traditional kitchen behind. Realistic photograph, natural portion size. Headline at the top: "${d.name}". Small line at the bottom: "${K.shop.name}". Spell all text exactly as given. No prices, no phone numbers, no other logos.`;
let open='';const dlg=$('#dlg');
const close=()=>dlg.close();dlg.addEventListener('close',()=>{open=''});dlg.addEventListener('click',e=>{if(e.target===dlg)close()});
function show(name,title,html){const fresh=open!==name;open=name;$('#dlgB').innerHTML=`<div class="dh"><h2 id="dlgT">${title}</h2><button class="x" data-close>Close</button></div>${html}`;if(!dlg.open)dlg.showModal();if(fresh)dlg.scrollTop=0}
const options=(name,list,sel)=>`<div class="opts">${list.map(([v,l])=>`<label><input type="radio" name="${name}" value="${esc(v)}" ${v===sel?'checked':''}><span>${esc(l)}</span></label>`).join('')}</div>`;

function carrier(){
  const ids=Object.keys(cart);
  /* one carrier can hold dishes of different meals, so pick a meal that every dish is cooked for */
  const meals='mld'.split('').filter(k=>ids.every(id=>item(id).when.includes(k)));
  const k=meals.includes(meal)?meal:meals[0], sl=k?slotsFor(k):null;
  if(sl&&!sl.l.includes(form.slot))form.slot=sl.l[0]||'';
  show('carrier','Your carrier',`<div class="carrier"><div class="lid"></div>${[...ids].reverse().map(id=>{const d=item(id);return`<div class="tier" style="--c:${colour(d)}">${d.img?`<img src="${esc(d.img)}" alt="">`:pot(d.look,3)}<span><strong>${esc(d.name)}</strong><small>₹${d.price*cart[id]}</small></span>${stepper(id,cart[id])}</div>`}).join('')}</div>
  <div class="tot"><span>Total</span><span>₹${sum()}</span></div>
  ${sl?`<form id="order"><fieldset><legend>Pick up ${sl.day}, ${MEAL[k].toLowerCase()}</legend>${options('slot',sl.l.map(s=>[s,s]),form.slot)}</fieldset>
  <label class="fl">Your name<input id="oName" autocomplete="name" maxlength="50" value="${esc(form.name)}"></label>
  <label class="fl">Note for the kitchen<input id="oNote" maxlength="140" placeholder="Less spicy, extra rasam" value="${esc(form.note)}"></label>
  <a class="btn" id="send" target="_blank" rel="noopener">Order on WhatsApp</a><p class="hint">WhatsApp opens with your order typed in. Press send there, and pay when you pick up.</p></form>`
  :'<p class="err">These dishes are cooked for different meals, so they cannot be picked up together. Remove some, or order them one meal at a time.</p>'}`);
  if(!sl)return;
  const upd=()=>{form={slot:$('[name=slot]:checked')?.value||'',name:$('#oName').value.trim(),note:$('#oNote').value.trim()};
    $('#send').href=`https://wa.me/${menu.shop.phone}?text=`+encodeURIComponent(`Namaste ${menu.shop.name}! Please pack this order:\n\n${ids.map(id=>`${cart[id]} x ${item(id).name} (${item(id).unit}) - ₹${item(id).price*cart[id]}`).join('\n')}\n\nTotal: ₹${sum()}\nPickup: ${sl.day}${form.slot?', '+form.slot:''}${form.name?'\nName: '+form.name:''}${form.note?'\nNote: '+form.note:''}`)};
  upd();$('#order').oninput=upd;$('#order').onsubmit=e=>e.preventDefault();$('#send').onclick=()=>store.set('cp.last',cart);
}

/* ---------- customer feedback ---------- */
const starRow=n=>`<span class="stars" role="img" aria-label="${n} of 5 stars">${'★'.repeat(Math.round(n))}<i>${'★'.repeat(5-Math.round(n))}</i></span>`;
const dishStars=(r,find)=>Object.entries(r.stars).map(([id,n])=>`<li>${starRow(n)} ${esc(find(id)?.name||'A dish')}</li>`).join('');
function drawSays(){
  const {score:c,reviews:l}=menu;
  $('#says').innerHTML=`<div class="wrap"><div class="score">${c.count?`<b>${c.avg.toFixed(1)}</b><p>${starRow(c.avg)}<br>from ${c.count} ${c.count>1?'customers':'customer'}</p>`:'<h2>How was the food?</h2><p>No reviews yet. Yours can be the first.</p>'}<button class="btn" data-rate>Rate your food</button></div>
  ${l.length?`<div class="quotes">${l.map(r=>`<article><ul>${dishStars(r,item)}</ul>${r.text?`<p>${esc(r.text)}</p>`:''}<footer>${esc(r.name||'A customer')}${r.date?`, ${nice(r.date).replace(/^\S+\s/,'')}`:''}</footer>${r.reply?`<p class="reply"><b>${esc(menu.shop.name)}</b> ${esc(r.reply)}</p>`:''}</article>`).join('')}</div>`:''}</div>`;
}
let R=null;
function rate(){
  R={id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),stars:{},pick:Object.keys(lastOrder(true)||{}).slice(0,8),name:form.name||'',text:'',date:today()};drawRate();
}
function drawRate(){
  const rest=menu.items.filter(d=>d.on&&!R.pick.includes(d.id));
  show('rate','Rate your food',`<form id="rf">${R.pick.map(id=>{const d=item(id);return`<fieldset class="rd"><legend>${esc(d.name)}</legend>${d.img?`<img src="${esc(d.img)}" alt="">`:pot(d.look,3)}<div class="pickstars">${[1,2,3,4,5].map(n=>`<label><input type="radio" name="s-${id}" value="${n}" ${R.stars[id]===n?'checked':''} aria-label="${n} of 5 stars"><span>★</span></label>`).join('')}</div></fieldset>`}).join('')}
  ${rest.length&&R.pick.length<12?`<label class="fl">${R.pick.length?'Add another dish':'What did you eat?'}<select id="rAdd"><option value="">Choose a dish</option>${rest.map(d=>`<option value="${d.id}">${esc(d.name)}</option>`).join('')}</select></label>`:''}
  <label class="fl">Tell the cook more<textarea id="rText" rows="3" maxlength="300" placeholder="What did you like? What should change?">${esc(R.text)}</textarea></label>
  <label class="fl">Your name<input id="rName" maxlength="40" autocomplete="name" value="${esc(R.name)}"></label>
  <a class="btn" id="rSend" target="_blank" rel="noopener">Send on WhatsApp</a><p class="err" id="rErr" role="alert"></p>
  <p class="hint">WhatsApp opens with your feedback typed in. Press send there. The shop may show your name, stars and words on this page.</p></form>`);
  const upd=()=>{R.pick.forEach(id=>{const c=$(`[name="s-${id}"]:checked`);if(c)R.stars[id]=+c.value});R.text=$('#rText').value;R.name=$('#rName').value;
    const{pick,...r}=R,k=Object.keys(r.stars);r.text=r.text.trim();r.name=r.name.trim();
    if(k.length){$('#rErr').textContent='';$('#rSend').href=`https://wa.me/${menu.shop.phone}?text=`+encodeURIComponent(`Feedback for ${menu.shop.name}\n\n${k.map(id=>`${item(id).name}: ${'★'.repeat(r.stars[id])}${'☆'.repeat(5-r.stars[id])}`).join('\n')}${r.text?'\n\n'+r.text:''}${r.name?'\n- '+r.name:''}\n\nShop owner, tap to check and post this:\n${revLink(r)}`)}};
  upd();$('#rf').oninput=upd;$('#rf').onsubmit=e=>e.preventDefault();
  if($('#rAdd'))$('#rAdd').onchange=e=>{if(!e.target.value)return;upd();R.pick.push(e.target.value);drawRate()};
  $('#rSend').onclick=e=>{if(!e.currentTarget.getAttribute('href')){e.preventDefault();$('#rErr').textContent=R.pick.length?'Tap the stars for at least one dish first.':'Choose a dish and tap its stars first.'}};
}

let plan={n:4,food:'veg'};
function drawPlan(){$('#planBox').innerHTML=`<h2>One whistle per person</h2><p>Tap the cooker’s whistle for each person eating. We pack a full meal for everyone.</p><div class="f"><div><p class="fl">How many are eating?</p><div class="count"><button data-n="-1" aria-label="One less">−</button><span>${plan.n}</span><button data-n="1" aria-label="One more">+</button></div></div>
  <fieldset><legend>What do you eat?</legend>${options('food',[['veg','Only veg'],['any','Veg and non-veg']],plan.food)}</fieldset>
  <button class="btn" id="doPlan">Pack for ${plan.n}</button><p class="hint">Picks from what is still in the pots for ${MEAL[meal].toLowerCase()}. You can change anything after.</p></div>`}
const planner=()=>$('#cook').scrollIntoView();
function doPlan(){
  const l=menu.items.filter(d=>selling(d)&&d.when.includes(meal)&&(plan.food==='any'||d.veg)),n=plan.n,out={};
  const kind=(...k)=>l.filter(d=>k.includes(d.kind)).sort(()=>Math.random()-.5);
  const put=(d,people)=>{if(d)out[d.id]=(out[d.id]||0)+Math.ceil(people/d.feeds)};
  if(meal==='m'){const t=kind('tiffin').slice(0,Math.min(3,n));t.forEach((d,i)=>put(d,Math.floor(n/t.length)+(i<n%t.length)))}
  else{
    const rice=l.filter(d=>d.kind==='rice').sort((a,b)=>a.price-b.price)[0];put(rice,n);
    put(kind('dal')[0],n);
    let c=kind('curry');if(plan.food==='any')c.sort((a,b)=>a.veg-b.veg);
    c=n>2&&plan.food==='any'?[c[0],c.find((d,i)=>i&&d.veg)||c[1]].filter(Boolean):c.slice(0,n>2?2:1);
    c.forEach((d,i)=>put(d,c.length>1?(i?Math.floor(n/2):Math.ceil(n/2)):n));
  }
  if(!Object.keys(out).length)return toast('Nothing left for this meal. Try another meal.');
  cart=out;drawCounter();carrier();
}

/* ---------- kitchen ---------- */
let K=null;
const save=()=>{K.sample=false;const ok=store.set('cp.menu',K);if(!ok)toast('This phone could not save that. Remove a photo or turn off private browsing.');return ok};
const field=(l,id,v,x='',h='')=>`<label class="fl">${l}<input id="${id}" value="${esc(v)}" ${x}>${h?`<small>${h}</small>`:''}</label>`;
const select=(l,id,o,v)=>`<label class="fl">${l}<select id="${id}">${o.map(([a,b])=>`<option value="${esc(a)}" ${a===String(v)?'selected':''}>${esc(b)}</option>`).join('')}</select></label>`;
const SHORT=['Over','Few','Half','Full'];
const kRow=d=>`<div class="kd ${d.on?'':'off'}" data-id="${d.id}"><div class="burner"><div class="pic">${pic(d)}</div><button class="gas" data-gas aria-pressed="${d.on}" aria-label="Cooking ${esc(d.name)} today"><i class="knob"></i>${d.on?'On':'Off'}</button></div><button class="nm" data-edit="${d.id}"><span>${esc(d.name)}</span><u>Edit</u></button>
  ${d.on?`<div class="gauge" role="group" aria-label="How full, ${esc(d.name)}">${[0,1,2,3].map(n=>`<button data-lvl="${n}" aria-pressed="${d.level===n}" aria-label="${LEVEL[n]}" class="${n&&n<=d.level?'fill':''}" style="--c:${colour(d)}"><i></i>${SHORT[n]}</button>`).join('')}</div>`:'<p class="hint nogas">Not cooking today. Customers don’t see it.</p>'}<span class="rs"><input data-pr type="number" inputmode="numeric" min="0" value="${d.price}" aria-label="Price, ${esc(d.name)}"></span></div>`;
function drawKitchen(){
  $('#klist').innerHTML=K.items.map(kRow).join('');
  drawShopForm();drawFb();
}
const saveRevs=l=>store.set('cp.rev',l)||(toast('This phone could not save that.'),false);
function drawFb(){
  const l=reviews().filter(r=>r.state!=='gone').sort((a,b)=>(b.state==='new')-(a.state==='new')),n=l.filter(r=>r.state==='new').length,find=id=>K.items.find(d=>d.id===id);
  $('#newFb').hidden=!n;$('#newFb').textContent=`${n} new feedback to check`;
  const act={post:'Post',hide:'Keep private',gone:'Delete'},says={new:'Waiting for you',post:'Posted',hide:'Private. The stars still count in your rating.'};
  $('#fbList').innerHTML=l.length?l.map(r=>`<article class="fbk ${r.state}" data-rev="${r.id}"><p class="st">${says[r.state]}</p><ul>${dishStars(r,find)}</ul>${r.text?`<p>${esc(r.text)}</p>`:''}<p class="hint">${esc(r.name||'No name given')}${r.date?', '+nice(r.date):''}</p>
  ${r.state==='post'?`<label class="fl">Your reply, shown under the review<input data-reply maxlength="200" value="${esc(r.reply)}"></label>`:''}<div class="rowb">${Object.entries(act).filter(([k])=>k!==r.state).map(([k,v])=>`<button class="btn ${k==='post'?'':'line'}" data-state="${k}">${v}</button>`).join('')}</div></article>`).join('')
    :'<p class="empty">No feedback yet. To see how it works, open your shop, tap Rate your food and send one to yourself.</p>';
}
$('#fbList').addEventListener('click',e=>{const b=e.target.closest('[data-state]');if(!b)return;const s=b.dataset.state,id=b.closest('[data-rev]').dataset.rev;
  if(s==='gone'&&!b.dataset.sure){b.dataset.sure=1;b.textContent='Tap again to delete';return}
  const l=reviews(),r=l.find(x=>x.id===id);r.state=s;if(s==='gone'){r.text=r.name=r.reply=''}
  if(saveRevs(l)){drawFb();toast({post:'Posted. It goes out with the next menu you send.',hide:'Kept private',gone:'Feedback deleted'}[s])}});
$('#fbList').addEventListener('change',e=>{if(!e.target.matches('[data-reply]'))return;const l=reviews();l.find(x=>x.id===e.target.closest('[data-rev]').dataset.rev).reply=e.target.value.trim();if(saveRevs(l))toast('Reply saved')});
$('#newFb').onclick=()=>$('#fb').scrollIntoView();
$('#askFb').onclick=async()=>{const u=await toLink(K,'f');show('ask','Ask for feedback',`<p>Send this to customers after they eat. It opens the rating form with your dishes in it.</p><div class="stack"><a class="btn" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(`How was the food from ${K.shop.name}? Tap to give your stars:\n${u}`)}">Send on WhatsApp</a><button class="btn line" id="copyF">Copy link</button></div>`);
  $('#copyF').onclick=()=>copy(u)};
const copy=async(t,ok='Link copied')=>{try{await navigator.clipboard.writeText(t);toast(ok)}catch{toast('This phone did not allow copying.')}};
function drawShopForm(){
  const s=K.shop;
  $('#shopForm').innerHTML=select('Today’s special','kSpecial',K.items.map(d=>[d.id,d.name]),K.special)+
    field('Morning pickup times','kM',K.slots.m)+field('Lunch pickup times','kL',K.slots.l)+field('Night pickup times','kD',K.slots.d,'','Put a comma between times, like 7:00 PM, 7:30 PM')+
    field('Shop name','kName',s.name,'maxlength="40"')+field('Shop name in Telugu','kTe',s.te,'maxlength="40" lang="te"')+field('One line about the shop','kTag',s.tagline,'maxlength="120"')+
    field('Address','kAddr',s.address,'maxlength="200"')+field('FSSAI number','kFs',s.fssai,'inputmode="numeric" maxlength="20"')+
    field('WhatsApp number for orders','kPhone',s.phone,'inputmode="tel"','Start with 91. For safety, links always use the number on the website, so a new number needs the menu file below.');
}
$('#klist').addEventListener('change',e=>{if(!e.target.matches('[data-pr]'))return;const d=K.items.find(x=>x.id===e.target.closest('.kd').dataset.id);
  e.target.value=d.price=Math.round(num(e.target.value,0,99999,d.price));save()});
$('#klist').addEventListener('click',e=>{const b=e.target.closest('[data-gas],[data-lvl]');if(!b)return;const r=b.closest('.kd'),d=K.items.find(x=>x.id===r.dataset.id),g='gas' in b.dataset;
  if(g){d.on=!d.on;if(d.on&&!d.level)d.level=3}else d.level=+b.dataset.lvl;
  r.outerHTML=kRow(d);save();$(`.kd[data-id="${d.id}"] ${g?'[data-gas]':`[data-lvl="${d.level}"]`}`).focus({preventScroll:true})});
$('#shopForm').addEventListener('change',()=>{const v=i=>$('#'+i).value.trim();K.special=v('kSpecial');K.slots={m:v('kM'),l:v('kL'),d:v('kD')};
  K.shop={name:v('kName'),te:v('kTe'),tagline:v('kTag'),address:v('kAddr'),fssai:v('kFs'),phone:v('kPhone')};K=clean(K);if(save())toast('Saved')});

let E=null;
function edit(id){
  const isNew=!id;E=isNew?{...clone(SAMPLE.items[4]),id:'n'+Date.now().toString(36),name:'',te:'',price:50,rating:0,eg:false,when:'l',look:'chicken',veg:true}:clone(K.items.find(d=>d.id===id));
  show('edit',isNew?'New dish':'Edit dish',`<form id="ef">
  <div class="photo"><div class="pic" id="ePic"></div><div><label class="btn line">Choose photo<input type="file" id="eFile" accept="image/*" hidden></label><button type="button" class="link" id="eNo">Use a drawing</button></div></div>
  <div><button type="button" class="btn line wide" id="eAsk">Copy AI picture prompt</button><p class="hint">Paste it in MeiGen or any AI picture maker, save the picture, then tap Choose photo.</p></div>
  <fieldset id="eLooks"><legend>Drawing</legend><div class="looks">${Object.entries(LOOKS).map(([k,o])=>`<label><input type="radio" name="look" value="${k}" ${k===E.look?'checked':''}><span>${pot(k,3)}${o.n}</span></label>`).join('')}</div></fieldset>
  ${field('Name','eName',E.name,'required maxlength="60"')}${field('Name in Telugu','eTe',E.te,'maxlength="60" lang="te"')}
  <div class="two">${field('Price in ₹','ePrice',E.price,'type="number" inputmode="numeric" min="0"')}${field('Portion','eUnit',E.unit,'maxlength="30"')}</div>
  <div class="two">${select('Type','eKind',Object.entries(KIND),E.kind)}${field('One portion feeds','eFeeds',E.feeds,'type="number" inputmode="numeric" min="1" max="20"')}</div>
  <fieldset><legend>Veg or non-veg</legend>${options('veg',[['1','Veg'],['0','Non-veg']],E.veg?'1':'0')}</fieldset>
  <fieldset><legend>Cooked for</legend><div class="opts">${Object.entries(MEAL).map(([k,v])=>`<label><input type="checkbox" name="when" value="${k}" ${E.when.includes(k)?'checked':''}><span>${v}</span></label>`).join('')}</div></fieldset>
  <fieldset><legend>Spice</legend>${options('spice',[['0','None'],['1','Mild'],['2','Medium'],['3','Hot']],String(E.spice))}</fieldset>
  ${field('Rating out of 5','eRate',E.rating||'','type="number" inputmode="decimal" step="0.1" min="0" max="5"',E.eg?'This is an example, and customers will not see it. Type the rating your customers gave you.':'Use the rating your customers gave you, or leave it empty to hide it.')}
  <p class="err" id="eErr" role="alert"></p><button class="btn">Save dish</button>${isNew?'':'<button type="button" class="link" id="eDel">Delete this dish</button>'}</form>`);
  const got=withReviews(K).items.find(d=>d.id===E.id);
  if(got?.count){const i=$('#eRate');i.value=got.rating;i.disabled=true;i.nextElementSibling.textContent=`Worked out from ${got.count} customer ${got.count>1?'ratings':'rating'}.`}
  const p=()=>{$('#ePic').innerHTML=pic(E);$('#eNo').hidden=!E.img;$('#eLooks').hidden=!!E.img};p();
  $('#eLooks').onchange=e=>{E.look=e.target.value;p()};$('#eNo').onclick=()=>{E.img='';p()};
  $('#eFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{E.img=await shrink(f);p()}catch{$('#eErr').textContent='That photo could not be opened. Choose a JPG or PNG photo.'}e.target.value=''};
  $('#eAsk').onclick=()=>{const name=$('#eName').value.trim();if(!name)return $('#eErr').textContent='Type the dish name first, then copy the prompt.',$('#eName').focus();$('#eErr').textContent='';copy(prompt4({name,te:$('#eTe').value.trim(),kind:$('#eKind').value,veg:$('[name=veg]:checked').value==='1'}),'Prompt copied. Paste it in MeiGen.')};
  $('#eRate').oninput=()=>{E.eg=false};
  $('#ef').onsubmit=e=>{e.preventDefault();const v=i=>$('#'+i).value.trim(),r=n=>$(`[name=${n}]:checked`).value,when=$$('[name=when]:checked').map(x=>x.value).join('');
    if(!when)return $('#eErr').textContent='Choose at least one meal: morning, lunch or night.';
    const before=clone(K),d=clean({items:[{...E,name:v('eName'),te:v('eTe'),price:v('ePrice'),unit:v('eUnit'),kind:v('eKind'),feeds:v('eFeeds'),rating:$('#eRate').disabled?E.rating:v('eRate'),veg:r('veg')==='1',spice:r('spice'),when}]}).items[0];
    const i=K.items.findIndex(x=>x.id===d.id);i<0?K.items.push(d):K.items[i]=d;
    if(!save()){K=before;$('#eErr').textContent='Not saved: this phone is out of space for photos. Use a drawing, or remove another photo.';return}
    close();drawKitchen();toast('Dish saved')};
  if(!isNew)$('#eDel').onclick=e=>{if(!e.target.dataset.sure){e.target.dataset.sure=1;e.target.textContent='Tap again to delete';return}
    K.items=K.items.filter(d=>d.id!==E.id);save();close();drawKitchen();toast('Dish deleted')};
}
async function shrink(f){const u=URL.createObjectURL(f);try{const i=new Image;i.src=u;await i.decode();const c=document.createElement('canvas'),s=Math.min(1,800/Math.max(i.width,i.height));c.width=Math.round(i.width*s);c.height=Math.round(i.height*s);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(i,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.76)}finally{URL.revokeObjectURL(u)}}

/* ---------- send today's menu ---------- */
let shareLink='',posterMeal='l';
async function share(){
  if(!K.items.some(selling))return toast('Every pot is finished. Fill at least one pot first.');
  shareLink=await toLink(K);const msg=`${K.shop.name}: today’s menu is ready. See the pots and order here:\n${shareLink}`;
  const eg=K.items.some(d=>d.on&&d.eg&&d.rating),img=K.items.some(d=>d.on&&d.img);
  menu=K;posterMeal=pickMeal();menu=K;
  show('share','Send today’s menu',`<p>Customers who open this link see your pots and prices, and order on WhatsApp.</p>
  ${eg?'<p class="hint">Example ratings are left out. Edit a dish to add its real rating.</p>':''}${img?'<p class="hint">Your own photos show in the picture below. In the link, customers see the drawings.</p>':''}
  <div class="stack"><a class="btn" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(msg)}">Send link on WhatsApp</a><button class="btn line" id="copyL">Copy link</button></div>
  <div class="stack"><h3>Picture for WhatsApp status</h3>${options('pm',Object.entries(MEAL).filter(([k])=>K.items.some(d=>selling(d)&&d.when.includes(k))),posterMeal)}<img id="poster" alt="Today’s menu as a picture"><button class="btn line" id="shareP" hidden>Share picture</button><p class="hint">Or press and hold the picture to save it.</p></div>`);
  $('#copyL').onclick=()=>copy(shareLink);
  $$('[name=pm]').forEach(r=>r.onchange=()=>{posterMeal=r.value;poster()});poster();
}
const load=s=>new Promise((y,n)=>{const i=new Image;i.onload=()=>y(i);i.onerror=n;i.src=s});
async function poster(){
  const which=posterMeal,m=K,all=m.items.filter(d=>selling(d)&&d.when.includes(which)),sorted=[...all].sort((a,b)=>(b.id===m.special)-(a.id===m.special)||!!b.img-!!a.img),big=sorted[0]?.img?sorted[0]:null,l=big?sorted.slice(1,7):sorted.slice(0,12),shown=l.length+(big?1:0);
  const F=(w,s)=>`${w} ${s}px Anek, AnekTe, sans-serif`;
  await Promise.all([700,800,500].map(w=>document.fonts.load(F(w,40),'Aa₹అ'))).catch(()=>{});
  const c=document.createElement('canvas');c.width=1080;c.height=1920;const x=c.getContext('2d');
  const fit=(t,w,s,y,cx,al='center',max=1000)=>{x.textAlign=al;do x.font=F(w,s);while(x.measureText(t).width>max&&(s-=2)>14);x.fillText(t,cx,y)};
  x.fillStyle='#0d4a35';x.fillRect(0,0,1080,1920);x.fillStyle='#fff';fit(m.shop.name,800,170,205,540);
  x.fillStyle='#f6b91b';fit(m.shop.te,700,64,290,540);x.fillStyle='#d7e8de';fit(`${nice(today())}, ${MEAL[which].toLowerCase()}`,500,44,362,540);
  x.fillStyle='#e3e9e8';x.fillRect(0,410,1080,1310);x.fillStyle='#aab6b8';x.fillRect(0,400,1080,14);
  /* a poster made for the special gets the top half, uncropped */
  let top=425;
  if(big)try{const im=await load(big.img),H=l.length?610:1120,k=Math.min(1040/im.width,H/im.height),W=im.width*k;x.drawImage(im,540-W/2,435,W,im.height*k);const y=435+im.height*k;
    x.fillStyle='#10241c';fit(big.name,800,54,y+58,300,'center',560);x.fillStyle='#c2301c';fit('₹'+big.price,800,66,y+60,820,'center',400);top=y+85}catch{}
  const cols=l.length<=4&&!big?2:3,rows=Math.max(1,Math.ceil(l.length/cols)),w=1080/cols,h=(1715-top)/rows,P=Math.min(w*.98,h-120);
  await Promise.all(l.map(async(d,i)=>{const r=i/cols|0,inRow=r===rows-1?l.length-r*cols:cols,cx=540+(i%cols-(inRow-1)/2)*w,y=top+r*h+(h-P-105)/2;
    try{const im=await load(d.img||'data:image/svg+xml,'+encodeURIComponent(pot(d.look,3,400)));
      if(d.img){const k=P*.94/Math.max(im.width,im.height);x.drawImage(im,cx-im.width*k/2,y+P/2-im.height*k/2,im.width*k,im.height*k)}
      else x.drawImage(im,cx-P/2,y,P,P)}catch{}
    x.fillStyle='#10241c';fit(d.name,700,38,y+P+30,cx,'center',w-24);x.fillStyle='#c2301c';fit('₹'+d.price,800,52,y+P+86,cx)}));
  x.fillStyle='#f6b91b';x.fillRect(0,1720,1080,200);x.fillStyle='#10241c';fit(all.length>shown?`And ${all.length-shown} more. Order on WhatsApp`:'Order on WhatsApp',700,52,1798,540);fit('+'+m.shop.phone,800,78,1876,540);
  if(which!==posterMeal||!$('#poster'))return;
  $('#poster').src=c.toDataURL('image/jpeg',.9);
  c.toBlob(b=>{const f=new File([b],'todays-menu.jpg',{type:'image/jpeg'}),bt=$('#shareP');if(bt&&navigator.canShare?.({files:[f]})){bt.hidden=false;bt.onclick=()=>navigator.share({files:[f]}).catch(()=>{})}},'image/jpeg',.9);
}

/* ---------- moving between shop and kitchen ---------- */
async function route(){
  let h=location.hash,got='';if(dlg.open)close();
  if(h.startsWith('#r-')){
    try{const r=revFrom(h);if(!r)throw 0;const l=reviews();if(l.some(x=>x.id===r.id))got='You already have this feedback';else{l.push({...r,reply:'',state:'new'});got=saveRevs(l)?'New feedback added':''}}catch{got='That feedback link is incomplete. Ask the customer to send it again.'}
    history.replaceState(null,'','#kitchen');h='#kitchen';
  }
  if(h==='#kitchen'){K=mine()||clone(site);$('#shop').hidden=true;$('#kitchen').hidden=false;document.title='Kitchen';drawKitchen();if(got){toast(got);$('#fb').scrollIntoView()}else scrollTo(0,0);return}
  $('#kitchen').hidden=true;$('#shop').hidden=false;
  const ask=h.startsWith('#f-');if(ask||h.startsWith('#m-'))try{menu=await fromLink(h,site.shop.phone);from='link'}catch{menu=site;from='bad'}
  else{const d=mine();menu=d?withReviews(d):site;from=d?'mine':'site'}
  meal=pickMeal();drawShop();scrollTo(0,0);if(ask&&from==='link')rate();
}
const go=h=>{if(location.hash.slice(1)===h)return route();location.hash=h};
addEventListener('hashchange',route);
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;const D=b.dataset;
  if(D.view)view(D.view);else if(D.inc){change(D.inc,1);if(open==='view'){close();toast('Added to your carrier')}}else if(D.dec)change(D.dec,-1);
  else if(D.meal){meal=D.meal;$$('#tabs button').forEach(t=>t.setAttribute('aria-selected',t===b));drawHero(true);drawPlan();drawCounter()}
  else if(D.mood){mood=D.mood;drawCounter();$(`[data-mood=${mood}]`).focus({preventScroll:true})}
  else if('close' in D)close();else if('rate' in D)rate();else if(D.go)go(D.go);else if(D.edit)edit(D.edit);
  else if(D.n){plan.food=$('[name=food]:checked').value;const up=+D.n>0;plan.n=num(plan.n+ +D.n,1,20);drawPlan();if(up)whistle()}
  else if(b.id==='doPlan'){plan.food=$('[name=food]:checked').value;doPlan()}
});
$('#cooker').innerHTML='<svg viewBox="0 0 300 250" aria-hidden="true"><g class="puff"><path d="M128 40Q108 22 126 4"/><path d="M150 36Q136 16 152 -4"/><path d="M172 40Q192 22 174 4"/></g><path d="M206 118H292Q299 118 299 126V136Q299 144 291 144H206Z" fill="#1b1f20"/><path d="M30 120H226V210Q226 238 198 238H58Q30 238 30 210Z" fill="url(#ck)"/><path d="M30 170H226V182H30Z" fill="#fff" opacity=".25"/><path d="M22 106H234Q240 106 240 113V120Q240 127 234 127H22Q16 127 16 120V113Q16 106 22 106Z" fill="#dfe6e6" stroke="#7d898c"/><path d="M40 106Q52 76 128 74Q204 76 216 106Z" fill="url(#ck)"/><path d="M206 88H284Q292 88 292 96V104Q292 111 284 111H206Z" fill="#1b1f20"/><g class="wt"><path d="M141 74V58H159V74Z" fill="#7d898c"/><path d="M130 62Q130 42 150 42Q170 42 170 62Z" fill="#f6b91b"/><circle cx="150" cy="42" r="6" fill="#1b1f20"/></g><defs><linearGradient id="ck"><stop offset="0" stop-color="#8f9c9f"/><stop offset=".2" stop-color="#f7fafa"/><stop offset=".55" stop-color="#b9c4c6"/><stop offset=".8" stop-color="#eef3f3"/><stop offset="1" stop-color="#8a979a"/></linearGradient></defs></svg><button data-n="1" class="wbtn" aria-label="Whistle, one more person"></button>';
function whistle(){const c=$('#cooker');c.classList.remove('go');void c.offsetWidth;c.classList.add('go')}
$('#pull').onclick=()=>{const s=$('#shutter');$('#shName').textContent=menu.shop.name;s.hidden=false;void s.offsetWidth;s.classList.add('down');s.focus()};
$('#shutter').onclick=()=>{const s=$('#shutter');s.classList.remove('down');scrollTo(0,0);setTimeout(()=>{s.hidden=true},matchMedia('(prefers-reduced-motion:reduce)').matches?0:700)};
$('#openPlan').onclick=planner;$('#dock').onclick=carrier;$('#again').onclick=()=>{cart=lastOrder()||{};drawCounter();carrier()};
$('#toKitchen').onclick=()=>go('kitchen');$('#toShop').onclick=()=>go('shop');
$('#addDish').onclick=()=>edit();$('#share').onclick=share;
$('#reset').onclick=e=>{const b=e.target;if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Tap again to erase your changes on this phone';return}delete b.dataset.sure;b.textContent='Go back to the sample menu';store.del('cp.menu');K=clone(site);drawKitchen();toast('Sample menu is back')};
$('#saveFile').onclick=async()=>{const f=new File([JSON.stringify({...forCustomers(withReviews(K)),date:''},null,1)],'menu-today.json',{type:'application/json'});
  if(navigator.canShare?.({files:[f]}))try{return await navigator.share({files:[f]})}catch(e){if(e.name==='AbortError')return}
  const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5e3);toast('Look for menu-today.json in your downloads')};
$('#openFile').onchange=async e=>{try{const m=clean(JSON.parse(await e.target.files[0].text()));if(!m.items.length)throw 0;K=m;if(save()){drawKitchen();toast('Menu opened')}}catch{toast('That is not a menu file. Choose menu-today.json.')}e.target.value=''};

$('#defs').innerHTML=POT_DEFS;
fetch('menu-today.json',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(m=>{if(m?.items?.length)site=clean(m)}).catch(()=>{}).finally(route);
}
