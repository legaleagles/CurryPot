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
function clean(m){
  const s=m.shop||{},ids=new Set();
  const items=(Array.isArray(m.items)?m.items:[]).slice(0,80).map((d,i)=>{
    let id=txt(d.id,30).replace(/[^\w-]/g,'')||'x'+i;while(ids.has(id))id+='x';ids.add(id);
    return{id,name:txt(d.name,60)||'Dish',te:txt(d.te,60),price:Math.round(num(d.price,0,99999)),unit:txt(d.unit,30),
      kind:KIND[d.kind]?d.kind:'curry',veg:!!d.veg,spice:Math.round(num(d.spice,0,3)),rating:num(d.rating,0,5),eg:!!d.eg,feeds:num(d.feeds,1,20,1),
      level:Math.round(num(d.level,0,3,3)),on:d.on!==false,when:txt(d.when,3).replace(/[^mld]/g,''),look:Object.hasOwn(LOOKS,d.look)?d.look:'chicken',img:okImg(d.img)}});
  return{sample:!!m.sample,date:/^\d{4}-\d\d-\d\d$/.test(m.date)?m.date:'',special:txt(m.special,30),items,
    shop:{name:txt(s.name,40)||'Curry Pot',te:txt(s.te,40),tagline:txt(s.tagline,120),phone:txt(s.phone,20).replace(/\D/g,''),address:txt(s.address,200),fssai:txt(s.fssai,20).replace(/\D/g,'')},
    slots:Object.fromEntries('mld'.split('').map(k=>[k,txt(m.slots?.[k],300)]))};
}
/* What customers may see: example ratings are never passed off as real ones. */
const forCustomers=m=>{m=clone(m);m.sample=false;m.date=today();m.items.forEach(d=>{if(d.eg)d.rating=0;d.eg=false});return m};

/* ---------- share link: the whole menu travels inside the link, so no server or password is needed ---------- */
const diff=(a,b)=>{const o={};for(const k in a)if(k!=='img'&&k!=='id'&&JSON.stringify(a[k])!==JSON.stringify(b?.[k]))o[k]=a[k];return o};
const b64=u=>btoa(String.fromCharCode(...u)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const unb64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const pipe=async(u,t,max=1e6)=>{const r=new Blob([u]).stream().pipeThrough(t).getReader(),out=[];let n=0;
  for(;;){const{done,value}=await r.read();if(done)break;n+=value.length;if(n>max)throw Error('too big');out.push(value)}
  return new Uint8Array(await new Blob(out).arrayBuffer())};
async function toLink(m){
  const base=clean(SAMPLE);m=forCustomers(m);
  const by=Object.fromEntries(base.items.map(d=>[d.id,forCustomers({items:[d]}).items[0]]));
  const s=diff(m.shop,base.shop);delete s.phone;
  const p={d:m.date,p:m.special,s,t:diff(m.slots,base.slots),i:m.items.filter(d=>d.on).map(d=>{const x=diff(d,by[d.id]);return Object.keys(x).length?[d.id,x]:d.id})};
  const raw=new TextEncoder().encode(JSON.stringify(p));
  const home=/github\.io$/.test(location.hostname)?location.origin+location.pathname.replace(/[^/]*$/,''):SITE;
  if(!window.CompressionStream)return home+'#m-0'+b64(raw);
  return home+'#m-1'+b64(await pipe(raw,new CompressionStream('deflate-raw')));
}
async function fromLink(h,phone){
  let u=unb64(h.slice(4));if(h[3]==='1')u=await pipe(u,new DecompressionStream('deflate-raw'));
  const p=JSON.parse(new TextDecoder().decode(u)),by=Object.fromEntries(clean(SAMPLE).items.map(d=>[d.id,d]));
  const m=clean({date:p.d,special:p.p,shop:{...SAMPLE.shop,...p.s,phone},slots:{...SAMPLE.slots,...p.t},
    items:p.i.map(e=>{const[id,x]=Array.isArray(e)?e:[e,{}];return{...by[id],rating:0,...x,id,eg:false,img:''}})});
  if(!m.items.length)throw Error('empty');
  return m;
}

/* ---------- state ---------- */
let site=clean(SAMPLE), menu=site, from='site', meal='l', vegOnly=false, cart={}, form={};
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
  else if(menu.date&&menu.date!==today()&&from==='link')n.textContent=`This menu was for ${nice(menu.date)}. Ask the shop for today’s menu.`;
  else n.hidden=true;
  const sp=[item(menu.special),...menu.items].find(selling);
  $('#bigpot').innerHTML=sp?(sp.img?`<div class="pic">${pic(sp)}</div>`:pot(sp.look,sp.level))+'<svg class="steam" viewBox="0 0 100 120"><path d="M25 110Q5 80 25 55T25 5"/><path d="M52 110Q32 80 52 55T52 5"/><path d="M78 110Q58 80 78 55T78 5"/></svg>':'';
  $('#special').innerHTML=sp?`<p class="t">Today’s special</p><h2>${esc(sp.name)}</h2><p class="t">${esc(sp.te)}</p><button class="btn" data-inc="${sp.id}">Add for ₹${sp.price}</button>`:'';
  $('#tabs').setAttribute('role','tablist');
  $('#tabs').innerHTML=Object.entries(MEAL).filter(([k])=>menu.items.some(d=>d.on&&d.when.includes(k))).map(([k,v])=>`<button role="tab" data-meal="${k}" aria-selected="${k===meal}">${v}</button>`).join('');
  $('#fShop').innerHTML=`<b>${esc(s.name)}</b>${s.address?`\n<a target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.address)}">${esc(s.address)}</a>`:''}${s.phone?`\nWhatsApp <a target="_blank" rel="noopener" href="https://wa.me/${s.phone}">+${s.phone}</a>`:''}${s.fssai?`\nFSSAI ${s.fssai}`:''}`;
  drawCounter();
}
function drawCounter(){
  const list=menu.items.filter(d=>d.on&&d.when.includes(meal)&&(!vegOnly||d.veg));
  $('#counter').innerHTML=Object.entries(KIND).map(([k,v])=>{const l=list.filter(d=>d.kind===k).sort((a,b)=>!a.level-!b.level);
    return l.length?`<section class="shelf"><h2>${v}</h2><div class="grid">${l.map(card).join('')}</div></section>`:''}).join('')||'<p class="empty">Nothing on the counter for this meal. Try another meal above.</p>';
  drawDock();
}
function card(d){const q=cart[d.id]||0;
  return`<article class="dish ${d.level?'':'out'}"><div class="pic">${pic(d)}${d.level<3?`<span class="left ${d.level===2?'h':''}">${LEVEL[d.level]}</span>`:''}</div><h3>${esc(d.name)}</h3><p class="te" lang="te">${esc(d.te)}</p>
  <div class="meta">${vegDot(d)}<span>${esc(d.unit)}</span>${chillies(d.spice)}${d.rating?`<b aria-label="Rated ${d.rating} of 5">★ ${d.rating}</b>`:''}</div>
  <div class="buy"><span class="price">₹${d.price}</span>${!d.level?'<button class="add" disabled>Finished</button>':q?stepper(d.id,q):`<button class="add" data-inc="${d.id}" aria-label="Add ${esc(d.name)}">Add</button>`}</div></article>`}
function drawDock(){
  for(const id in cart)if(!selling(item(id)))delete cart[id];
  const n=qtyTotal(),b=$('#dock');b.hidden=!n;$('#again').hidden=!!n||!lastOrder();if(!n)return;
  b.innerHTML=`<span class="mini">${Object.keys(cart).slice(-5).map(id=>`<i style="--c:${colour(item(id))}"></i>`).join('')}</span><span><b>₹${sum()}</b>${n} ${n>1?'items':'item'} packed</span><span class="go">Open carrier</span>`;
}
const lastOrder=()=>{const l=store.get('cp.last');if(!l||typeof l!=='object')return null;const o=Object.entries(l).filter(([id,q])=>selling(item(id))&&q>0);return o.length?Object.fromEntries(o.map(([k,q])=>[k,num(Math.round(q),1,50,1)])):null};
function change(id,by){if(!selling(item(id)))return;cart[id]=Math.min(50,(cart[id]||0)+by);if(cart[id]<=0)delete cart[id];drawCounter();if(open==='carrier')qtyTotal()?carrier():close()}

/* ---------- dialogs ---------- */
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

let plan={n:4,food:'veg'};
function planner(){show('plan','Choose for my family',`<div class="f"><div><p class="fl">How many are eating?</p><div class="count"><button data-n="-1" aria-label="One less">−</button><span>${plan.n}</span><button data-n="1" aria-label="One more">+</button></div></div>
  <fieldset><legend>What do you eat?</legend>${options('food',[['veg','Only veg'],['any','Veg and non-veg']],plan.food)}</fieldset>
  <button class="btn" id="doPlan">Pack for ${plan.n}</button><p class="hint">Picks from what is still in the pots for ${MEAL[meal].toLowerCase()}. You can change anything after.</p></div>`)}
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
const levelOpts=d=>[3,2,1,0].map(n=>`<option value="${n}" ${d.on&&d.level===n?'selected':''}>${LEVEL[n]}</option>`).join('')+`<option value="x" ${d.on?'':'selected'}>Not cooking today</option>`;
function drawKitchen(){
  $('#klist').innerHTML=K.items.map(d=>`<div class="kd ${d.on?'':'off'}" data-id="${d.id}"><div class="pic">${pic(d)}</div><button class="nm" data-edit="${d.id}"><span>${esc(d.name)}</span><u>Edit</u></button>
  <select data-lv aria-label="How full, ${esc(d.name)}">${levelOpts(d)}</select><span class="rs"><input data-pr type="number" inputmode="numeric" min="0" value="${d.price}" aria-label="Price, ${esc(d.name)}"></span></div>`).join('');
  drawShopForm();
}
function drawShopForm(){
  const s=K.shop;
  $('#shopForm').innerHTML=select('Today’s special','kSpecial',K.items.map(d=>[d.id,d.name]),K.special)+
    field('Morning pickup times','kM',K.slots.m)+field('Lunch pickup times','kL',K.slots.l)+field('Night pickup times','kD',K.slots.d,'','Put a comma between times, like 7:00 PM, 7:30 PM')+
    field('Shop name','kName',s.name,'maxlength="40"')+field('Shop name in Telugu','kTe',s.te,'maxlength="40" lang="te"')+field('One line about the shop','kTag',s.tagline,'maxlength="120"')+
    field('Address','kAddr',s.address,'maxlength="200"')+field('FSSAI number','kFs',s.fssai,'inputmode="numeric" maxlength="20"')+
    field('WhatsApp number for orders','kPhone',s.phone,'inputmode="tel"','Start with 91. For safety, links always use the number on the website, so a new number needs the menu file below.');
}
$('#klist').addEventListener('change',e=>{const r=e.target.closest('.kd'),d=K.items.find(x=>x.id===r.dataset.id);
  if(e.target.matches('[data-pr]'))e.target.value=d.price=Math.round(num(e.target.value,0,99999,d.price));
  else{const v=e.target.value;d.on=v!=='x';if(d.on)d.level=+v;r.classList.toggle('off',!d.on);r.querySelector('.pic').innerHTML=pic(d)}
  save()});
$('#shopForm').addEventListener('change',()=>{const v=i=>$('#'+i).value.trim();K.special=v('kSpecial');K.slots={m:v('kM'),l:v('kL'),d:v('kD')};
  K.shop={name:v('kName'),te:v('kTe'),tagline:v('kTag'),address:v('kAddr'),fssai:v('kFs'),phone:v('kPhone')};K=clean(K);if(save())toast('Saved')});

let E=null;
function edit(id){
  const isNew=!id;E=isNew?{...clone(SAMPLE.items[4]),id:'n'+Date.now().toString(36),name:'',te:'',price:50,rating:0,eg:false,when:'l',look:'chicken',veg:true}:clone(K.items.find(d=>d.id===id));
  show('edit',isNew?'New dish':'Edit dish',`<form id="ef">
  <div class="photo"><div class="pic" id="ePic"></div><div><label class="btn line">Choose photo<input type="file" id="eFile" accept="image/*" hidden></label><button type="button" class="link" id="eNo">Use a drawing</button></div></div>
  <fieldset id="eLooks"><legend>Drawing</legend><div class="looks">${Object.entries(LOOKS).map(([k,o])=>`<label><input type="radio" name="look" value="${k}" ${k===E.look?'checked':''}><span>${pot(k,3)}${o.n}</span></label>`).join('')}</div></fieldset>
  ${field('Name','eName',E.name,'required maxlength="60"')}${field('Name in Telugu','eTe',E.te,'maxlength="60" lang="te"')}
  <div class="two">${field('Price in ₹','ePrice',E.price,'type="number" inputmode="numeric" min="0"')}${field('Portion','eUnit',E.unit,'maxlength="30"')}</div>
  <div class="two">${select('Type','eKind',Object.entries(KIND),E.kind)}${field('One portion feeds','eFeeds',E.feeds,'type="number" inputmode="numeric" min="1" max="20"')}</div>
  <fieldset><legend>Veg or non-veg</legend>${options('veg',[['1','Veg'],['0','Non-veg']],E.veg?'1':'0')}</fieldset>
  <fieldset><legend>Cooked for</legend><div class="opts">${Object.entries(MEAL).map(([k,v])=>`<label><input type="checkbox" name="when" value="${k}" ${E.when.includes(k)?'checked':''}><span>${v}</span></label>`).join('')}</div></fieldset>
  <fieldset><legend>Spice</legend>${options('spice',[['0','None'],['1','Mild'],['2','Medium'],['3','Hot']],String(E.spice))}</fieldset>
  ${field('Rating out of 5','eRate',E.rating||'','type="number" inputmode="decimal" step="0.1" min="0" max="5"',E.eg?'This is an example, and customers will not see it. Type the rating your customers gave you.':'Use the rating your customers gave you, or leave it empty to hide it.')}
  <p class="err" id="eErr" role="alert"></p><button class="btn">Save dish</button>${isNew?'':'<button type="button" class="link" id="eDel">Delete this dish</button>'}</form>`);
  const p=()=>{$('#ePic').innerHTML=pic(E);$('#eNo').hidden=!E.img;$('#eLooks').hidden=!!E.img};p();
  $('#eLooks').onchange=e=>{E.look=e.target.value;p()};$('#eNo').onclick=()=>{E.img='';p()};
  $('#eFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{E.img=await shrink(f);p()}catch{$('#eErr').textContent='That photo could not be opened. Choose a JPG or PNG photo.'}e.target.value=''};
  $('#eRate').oninput=()=>{E.eg=false};
  $('#ef').onsubmit=e=>{e.preventDefault();const v=i=>$('#'+i).value.trim(),r=n=>$(`[name=${n}]:checked`).value,when=$$('[name=when]:checked').map(x=>x.value).join('');
    if(!when)return $('#eErr').textContent='Choose at least one meal: morning, lunch or night.';
    const before=clone(K),d=clean({items:[{...E,name:v('eName'),te:v('eTe'),price:v('ePrice'),unit:v('eUnit'),kind:v('eKind'),feeds:v('eFeeds'),rating:v('eRate'),veg:r('veg')==='1',spice:r('spice'),when}]}).items[0];
    const i=K.items.findIndex(x=>x.id===d.id);i<0?K.items.push(d):K.items[i]=d;
    if(!save()){K=before;$('#eErr').textContent='Not saved: this phone is out of space for photos. Use a drawing, or remove another photo.';return}
    close();drawKitchen();toast('Dish saved')};
  if(!isNew)$('#eDel').onclick=e=>{if(!e.target.dataset.sure){e.target.dataset.sure=1;e.target.textContent='Tap again to delete';return}
    K.items=K.items.filter(d=>d.id!==E.id);save();close();drawKitchen();toast('Dish deleted')};
}
async function shrink(f){const u=URL.createObjectURL(f);try{const i=new Image;i.src=u;await i.decode();const c=document.createElement('canvas'),s=Math.min(i.width,i.height);c.width=c.height=480;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,480,480);x.drawImage(i,(i.width-s)/2,(i.height-s)/2,s,s,0,0,480,480);return c.toDataURL('image/jpeg',.78)}finally{URL.revokeObjectURL(u)}}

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
  $('#copyL').onclick=async()=>{try{await navigator.clipboard.writeText(shareLink);toast('Link copied')}catch{toast('Could not copy. Use the WhatsApp button.')}};
  $$('[name=pm]').forEach(r=>r.onchange=()=>{posterMeal=r.value;poster()});poster();
}
const load=s=>new Promise((y,n)=>{const i=new Image;i.onload=()=>y(i);i.onerror=n;i.src=s});
async function poster(){
  const which=posterMeal,m=K,all=m.items.filter(d=>selling(d)&&d.when.includes(which)),l=[...all].sort((a,b)=>(b.id===m.special)-(a.id===m.special)).slice(0,12);
  const F=(w,s)=>`${w} ${s}px Anek, AnekTe, sans-serif`;
  await Promise.all([700,800,500].map(w=>document.fonts.load(F(w,40),'Aa₹అ'))).catch(()=>{});
  const c=document.createElement('canvas');c.width=1080;c.height=1920;const x=c.getContext('2d');
  const fit=(t,w,s,y,cx,al='center',max=1000)=>{x.textAlign=al;do x.font=F(w,s);while(x.measureText(t).width>max&&(s-=2)>14);x.fillText(t,cx,y)};
  x.fillStyle='#0d4a35';x.fillRect(0,0,1080,1920);x.fillStyle='#fff';fit(m.shop.name,800,170,205,540);
  x.fillStyle='#f6b91b';fit(m.shop.te,700,64,290,540);x.fillStyle='#d7e8de';fit(`${nice(today())}, ${MEAL[which].toLowerCase()}`,500,44,362,540);
  x.fillStyle='#e3e9e8';x.fillRect(0,410,1080,1310);x.fillStyle='#aab6b8';x.fillRect(0,400,1080,14);
  const cols=l.length<=4?2:3,rows=Math.ceil(l.length/cols),w=1080/cols,h=1290/rows,P=Math.min(w*.98,h-120);
  await Promise.all(l.map(async(d,i)=>{const r=i/cols|0,inRow=r===rows-1?l.length-r*cols:cols,cx=540+(i%cols-(inRow-1)/2)*w,y=425+r*h+(h-P-105)/2;
    try{const im=await load(d.img||'data:image/svg+xml,'+encodeURIComponent(pot(d.look,3,400)));
      if(d.img){const R=P*.42;x.save();x.beginPath();x.arc(cx,y+P/2,R,0,7);x.fillStyle='#fff';x.fill();x.clip();x.drawImage(im,cx-R,y+P/2-R,R*2,R*2);x.restore();x.strokeStyle='#aab6b8';x.lineWidth=10;x.beginPath();x.arc(cx,y+P/2,R,0,7);x.stroke()}
      else x.drawImage(im,cx-P/2,y,P,P)}catch{}
    x.fillStyle='#10241c';fit(d.name,700,38,y+P+30,cx,'center',w-24);x.fillStyle='#c2301c';fit('₹'+d.price,800,52,y+P+86,cx)}));
  x.fillStyle='#f6b91b';x.fillRect(0,1720,1080,200);x.fillStyle='#10241c';fit(all.length>l.length?`And ${all.length-l.length} more. Order on WhatsApp`:'Order on WhatsApp',700,52,1798,540);fit('+'+m.shop.phone,800,78,1876,540);
  if(which!==posterMeal||!$('#poster'))return;
  $('#poster').src=c.toDataURL('image/jpeg',.9);
  c.toBlob(b=>{const f=new File([b],'todays-menu.jpg',{type:'image/jpeg'}),bt=$('#shareP');if(bt&&navigator.canShare?.({files:[f]})){bt.hidden=false;bt.onclick=()=>navigator.share({files:[f]}).catch(()=>{})}},'image/jpeg',.9);
}

/* ---------- moving between shop and kitchen ---------- */
async function route(){
  const h=location.hash;if(dlg.open)close();
  if(h==='#kitchen'){K=mine()||clone(site);$('#shop').hidden=true;$('#kitchen').hidden=false;document.title='Kitchen';drawKitchen();scrollTo(0,0);return}
  $('#kitchen').hidden=true;$('#shop').hidden=false;
  if(h.startsWith('#m-'))try{menu=await fromLink(h,site.shop.phone);from='link'}catch{menu=site;from='bad'}
  else{const d=mine();menu=d||site;from=d?'mine':'site'}
  meal=pickMeal();drawShop();scrollTo(0,0);
}
const go=h=>{if(location.hash.slice(1)===h)return route();location.hash=h};
addEventListener('hashchange',route);
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;const D=b.dataset;
  if(D.inc)change(D.inc,1);else if(D.dec)change(D.dec,-1);
  else if(D.meal){meal=D.meal;$$('#tabs button').forEach(t=>t.setAttribute('aria-selected',t===b));drawCounter()}
  else if('close' in D)close();else if(D.go)go(D.go);else if(D.edit)edit(D.edit);
  else if(D.n){plan.food=$('[name=food]:checked').value;plan.n=num(plan.n+ +D.n,1,20);planner()}
  else if(b.id==='doPlan'){plan.food=$('[name=food]:checked').value;doPlan()}
});
$('#veg').onclick=e=>{vegOnly=!vegOnly;e.currentTarget.setAttribute('aria-pressed',vegOnly);drawCounter()};
$('#openPlan').onclick=planner;$('#dock').onclick=carrier;$('#again').onclick=()=>{cart=lastOrder()||{};drawCounter();carrier()};
$('#toKitchen').onclick=()=>go('kitchen');$('#toShop').onclick=()=>go('shop');
$('#addDish').onclick=()=>edit();$('#share').onclick=share;
$('#reset').onclick=e=>{const b=e.target;if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Tap again to erase your changes on this phone';return}delete b.dataset.sure;b.textContent='Go back to the sample menu';store.del('cp.menu');K=clone(site);drawKitchen();toast('Sample menu is back')};
$('#saveFile').onclick=async()=>{const f=new File([JSON.stringify({...forCustomers(K),date:''},null,1)],'menu-today.json',{type:'application/json'});
  if(navigator.canShare?.({files:[f]}))try{return await navigator.share({files:[f]})}catch(e){if(e.name==='AbortError')return}
  const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5e3);toast('Look for menu-today.json in your downloads')};
$('#openFile').onchange=async e=>{try{const m=clean(JSON.parse(await e.target.files[0].text()));if(!m.items.length)throw 0;K=m;if(save()){drawKitchen();toast('Menu opened')}}catch{toast('That is not a menu file. Choose menu-today.json.')}e.target.value=''};

$('#defs').innerHTML=POT_DEFS;
fetch('menu-today.json',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(m=>{if(m?.items?.length)site=clean(m)}).catch(()=>{}).finally(route);
}
