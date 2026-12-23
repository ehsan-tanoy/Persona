const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// ---------- Icons ----------
const PATHS = {
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/>',
  camera:'<path d="M3 8a2 2 0 0 1 2-2h2l2-2h6l2 2h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><circle cx="12" cy="13" r="3.5"/>',
  image:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="1.6"/><path d="m21 15-5-5L5 21"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  pen:'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  heart:'<path d="M12 20s-8-4.8-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 9c0 6.2-8 11-8 11z"/>',
  comment:'<path d="M21 11.5a8.4 8.4 0 0 1-12.3 7.4L3 21l2.1-5.2A8.4 8.4 0 1 1 21 11.5z"/>',
  more:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  pin:'<path d="M9 3h6l-1 6 4 4H6l4-4zM12 13v8"/>',
  globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/>',
  close:'<path d="M6 6l12 12M18 6 6 18"/>',
  back:'<path d="m15 5-7 7 7 7"/>',
  save:'<path d="M12 4v11m-5-4 5 5 5-5M5 20h14"/>',
  send:'<path d="M21 3 10 14M21 3l-7 18-4-7-7-4z"/>',
  work:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V4h8v3M3 13h18"/>',
  school:'<path d="m2 9 10-5 10 5-10 5z"/><path d="M6 11v5c3 3 9 3 12 0v-5"/>',
  home:'<path d="m3 11 9-8 9 8M5 10v11h14V10"/>',
  place:'<path d="M12 21s-7-6-7-12a7 7 0 0 1 14 0c0 6-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>',
  cake:'<path d="M4 21V12h16v9zM4 16c3 2 5-2 8 0s5 2 8 0M12 12V8M12 4v1"/>',
  link:'<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>',
  play:'<path d="M8 5v14l11-7z"/>',
  logout:'<path d="M9 4H5v16h4M15 8l4 4-4 4M19 12H9"/>'
};
const icon = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${PATHS[n]}</svg>`;
const FIELDS = {work:['work','Works at'],education:['school','Studied at'],city:['home','Lives in'],hometown:['place','From'],relationship:['heart','Relationship'],birthday:['cake','Birthday'],website:['link','Website']};

let db, me = null, isOwner = false, P = {name:'',bio:'',details:{}}, tab = 'posts', limit = 10;
let sheet = null, sheetId = null, replyTo = null, viewer = null, shots = [], shot = 0, gallery = [];
const posts = new Map(), layers = [];
const SEL = '*, comments(*), reactions(*)';

// ---------- Helpers ----------
function toast(m){
  const t=$('#toast'); t.textContent=m;
  if(t.showPopover){ if(t.matches(':popover-open')) t.hidePopover(); t.showPopover(); }
  clearTimeout(t.h); t.h=setTimeout(()=>t.hidePopover?.(),3000);
}
async function q(promise){const {data,error}=await promise;if(error){toast(error.message);throw error}return data}
const store = (k,v) => {try{if(v!==undefined)localStorage.setItem(k,v);return localStorage.getItem(k)||''}catch{return ''}};
const fullDate = d => new Date(d).toLocaleString('en-GB',{day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit',hour12:true});
function ago(d){
  const s=(Date.now()-new Date(d))/1000;
  if(s>-120 && s<60) return 'Just now';
  if(s>=60 && s<3600) return Math.floor(s/60)+'m';
  if(s>=3600 && s<86400) return Math.floor(s/3600)+'h';
  if(s>=86400 && s<604800) return Math.floor(s/86400)+'d';
  return new Date(d).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
}
const toLocal = d => new Date(d - d.getTimezoneOffset()*60000).toISOString().slice(0,16);
const avatar = (url,name,sm) => url ? `<img class="av ${sm?'sm':''}" src="${esc(url)}" alt="">` : `<div class="av ${sm?'sm':''}">${esc([...(name||'?')][0].toUpperCase())}</div>`;

// ---------- Video helpers ----------
const MAX_VIDEO_MB = 40;
const isVideo = u => u.includes('res.cloudinary.com') && u.includes('/video/upload/');
const poster = u => u.replace('/video/upload/','/video/upload/so_0/').replace(/\.\w+$/,'.jpg');
const thumb = (u,alt) => `<img loading="lazy" src="${esc(isVideo(u)?poster(u):u)}" alt="${alt}">${isVideo(u)?`<span class="play">${icon('play')}</span>`:''}`;

// ---------- Layers (phone er back button diye bondho hoy) ----------
function openLayer(cls, html, onClose){
  const d=document.createElement('dialog');
  d.className=cls; d.innerHTML=html; d.onClosed=onClose;
  d.addEventListener('cancel',e=>{e.preventDefault();history.back()});
  document.body.append(d); d.showModal(); layers.push(d); history.pushState({layer:layers.length},'');
  return d;
}
function dropLayer(){const d=layers.pop(); if(!d) return; d.close(); d.remove(); d.onClosed?.()}
const closeLayer = () => new Promise(done=>{addEventListener('popstate',()=>done(),{once:true});history.back()});
addEventListener('popstate',dropLayer);

// ---------- Photo upload ----------
async function upload(file){
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 1600/Math.max(bmp.width,bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width*k); c.height = Math.round(bmp.height*k);
  const x = c.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,c.width,c.height); x.drawImage(bmp,0,0,c.width,c.height);
  const blob = await new Promise(r=>c.toBlob(r,'image/jpeg',.85));
  const path = Date.now()+'-'+Math.random().toString(36).slice(2,10)+'.jpg';   // HTTP teo kaaj kore
  await q(db.storage.from('media').upload(path, blob, {contentType:'image/jpeg'}));
  return db.storage.from('media').getPublicUrl(path).data.publicUrl;
}
// ---------- Video upload (Cloudinary, preset e compress hoy) ----------
function uploadVideo(file, onProgress){
  if(CLOUD_NAME.startsWith('YOUR-')) return Promise.reject(new Error('config.js e Cloudinary er tottho boshan'));
  return new Promise((done,fail)=>{
    const data=new FormData(); data.append('file',file); data.append('upload_preset',UPLOAD_PRESET);
    const x=new XMLHttpRequest();
    x.open('POST',`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/video/upload`);
    x.upload.onprogress = e => {if(e.lengthComputable) onProgress(Math.round(e.loaded/e.total*100))};
    x.onload = () => {
      let r={}; try{r=JSON.parse(x.responseText)}catch{}
      if(x.status===200 && r.secure_url) done(r.secure_url);
      else fail(new Error(r.error?.message || 'Video upload failed'));
    };
    x.onerror = () => fail(new Error('Network error, abar try korun'));
    x.send(data);
  });
}
function pickFile(){return new Promise(res=>{const i=$('#pick');i.value='';i.onchange=()=>res(i.files[0]);i.click()})}
async function removeUnused(urls){
  const rows = await q(db.from('posts').select('images'));
  const used = new Set([P.avatar_url,P.cover_url,...rows.flatMap(r=>r.images)]);
  // Cloudinary video ekhan theke delete hoy na
  const paths = urls.filter(u=>!used.has(u) && !isVideo(u)).map(u=>u.split('/media/')[1]).filter(Boolean);
  if(paths.length) await db.storage.from('media').remove(paths);
}

// ---------- Auth ----------
async function refreshUser(){
  const {data:{session}} = await db.auth.getSession();
  me = session?.user || null;
  isOwner = me && !me.is_anonymous ? !!(await q(db.rpc('is_owner'))) : false;
}
async function ensureVisitor(){
  if(me) return;
  await q(db.auth.signInAnonymously());
  await refreshUser();
}
function showGate(){$('#app').hidden=true;$('#gate').hidden=false}
async function enter(){
  $('#gate').hidden=true; $('#app').hidden=false;
  await loadProfile(); await show();
}

// ---------- Header ----------
async function loadProfile(){
  P = await q(db.from('profile').select('*').eq('id',1).single());
  document.title = P.name;
}
function renderHead(){
  const loggedIn = me && !me.is_anonymous;
  $('#head').innerHTML = `
  <div class="cover">
    ${P.cover_url?`<img src="${esc(P.cover_url)}" data-a="single" data-src="${esc(P.cover_url)}" alt="Cover photo">`:''}
    <details class="menu more">
      <summary class="round" aria-label="Menu">${icon('more')}</summary>
      <div class="drop" style="text-align:left"><button data-a="auth">${icon(loggedIn?'logout':'user')} ${loggedIn?'Log out':'Log in'}</button></div>
    </details>
    ${isOwner?`<button class="round edit" data-a="cover" aria-label="Change cover">${icon('camera')}</button>`:''}
  </div>
  <div class="avwrap">
    ${P.avatar_url?`<img class="big" src="${esc(P.avatar_url)}" data-a="single" data-src="${esc(P.avatar_url)}" alt="Profile photo">`:`<div class="big">${icon('user')}</div>`}
    ${isOwner?`<button class="round" data-a="avatar" aria-label="Change profile photo">${icon('camera')}</button>`:''}
  </div>
  <h1>${esc(P.name)}</h1>
  ${P.bio?`<p class="bio">${esc(P.bio)}</p>`:''}
  ${isOwner?`<div class="cta">
    <button class="btn pri" data-a="addphotos">${icon('plus')} Add photos</button>
    <button class="btn" data-a="editprofile">${icon('pen')} Edit profile</button></div>`:''}
  <nav class="tabs">${['posts','about','photos'].map(t=>`<button data-a="tab" data-t="${t}" class="${tab===t?'on':''}">${t[0].toUpperCase()+t.slice(1)}</button>`).join('')}</nav>`;
}
function detailsHtml(){
  const rows = Object.entries(FIELDS).filter(([k])=>P.details?.[k]).map(([k,[ic,label]])=>{
    const v = P.details[k];
    const val = k==='website' && /^https?:\/\//i.test(v) ? `<a href="${esc(v)}" target="_blank" rel="noopener">${esc(v)}</a>` : `<b>${esc(v)}</b>`;
    return `<div class="detail"><span class="round tint">${icon(ic)}</span><span>${label} ${val}</span></div>`}).join('');
  return `<div class="card sec"><h2>Personal details</h2>${rows||'<p class="mu" style="margin-top:8px">No details yet.</p>'}
    ${isOwner?`<button class="btn wide" style="margin-top:12px" data-a="editdetails">${icon('pen')} Edit details</button>`:''}</div>`;
}

// ---------- Views ----------
async function show(){
  renderHead();
  const v = $('#view');
  if(tab==='about'){v.innerHTML=detailsHtml();return}
  if(tab==='photos'){
    const rows = await q(db.from('posts').select('images').order('created_at',{ascending:false}));
    if(tab!=='photos') return;
    gallery = [...new Set(rows.flatMap(r=>r.images))];
    v.innerHTML = `<div class="card sec"><h2>Photos</h2><div class="grid">${gallery.map((u,i)=>`<button data-a="gallery" data-i="${i}">${thumb(u,'Photo')}</button>`).join('')}</div>${gallery.length?'':'<p class="mu">No photos yet.</p>'}</div>`;
    return;
  }
  v.innerHTML = detailsHtml() + (isOwner?`
    <div class="card sec"><div class="row">${avatar(P.avatar_url,P.name)}
      <button class="btn grow" style="justify-content:flex-start;font-weight:400;border-radius:22px" data-a="compose">What's on your mind?</button>
      <button class="round tint" data-a="addphotos" aria-label="Add photos">${icon('image')}</button></div></div>`:'') + '<div id="feed"></div>';
  await loadFeed();
}
async function loadFeed(){
  const [pinned, rest] = await Promise.all([
    q(db.from('posts').select(SEL).eq('pinned',true).order('created_at',{ascending:false})),
    q(db.from('posts').select(SEL).eq('pinned',false).order('created_at',{ascending:false}).range(0,limit))
  ]);
  const feed = $('#feed'); if(!feed) return;
  const more = rest.length>limit, list = rest.slice(0,limit);
  posts.clear(); [...pinned,...list].forEach(p=>posts.set(p.id,p));
  const title = (t,ic) => `<div class="card sec row">${ic?`<span class="round sm tint">${icon(ic)}</span>`:''}<h2>${t}</h2></div>`;
  feed.innerHTML =
    (pinned.length ? title('Pinned','pin')+pinned.map(p=>postHtml(p)).join('') : '') +
    title('Posts') +
    (list.map(p=>postHtml(p)).join('') || '<div class="card sec mu">No posts yet.</div>') +
    (more?'<button class="btn wide" data-a="more">See more posts</button>':'');
}

// ---------- Post ----------
function postHtml(p, inSheet){
  const loved = p.reactions.some(r=>r.user_id===me?.id);
  const n = p.images.length, visible = inSheet ? p.images : p.images.slice(0,4);
  return `<article class="card post" data-id="${p.id}">
    <div class="row">${avatar(P.avatar_url,P.name)}
      <div class="grow"><b>${esc(P.name)}</b>
        <div class="mu meta" title="${esc(fullDate(p.created_at))}">${p.pinned?icon('pin'):''}<span>${ago(p.created_at)}</span>·${icon(p.visibility==='public'?'globe':'lock')}${p.edited_at?'<span>· Edited</span>':''}</div></div>
      ${isOwner && !inSheet?`<details class="menu"><summary class="round" aria-label="Post options">${icon('more')}</summary><div class="drop">
        <button data-a="pin">${icon('pin')} ${p.pinned?'Unpin post':'Pin post'}</button>
        <button data-a="edit">${icon('pen')} Edit post / date</button>
        <button data-a="vis">${icon(p.visibility==='public'?'lock':'globe')} ${p.visibility==='public'?'Make only me':'Make public'}</button>
        <button data-a="del">${icon('trash')} Delete post</button></div></details>`:''}
    </div>
    ${p.body?`<div class="body">${esc(p.body)}</div>`:''}
    ${n?`<div class="imgs">${visible.map((u,i)=>`<button data-a="photo" data-i="${i}">${thumb(u,'Post media')}${!inSheet&&i===3&&n>4?`<b>+${n-4}</b>`:''}</button>`).join('')}</div>`:''}
    <div class="counts mu">
      <span>${p.reactions.length?`<i class="heartdot">${icon('heart')}</i>${p.reactions.length}`:''}</span>
      <span ${inSheet?'':'data-a="comments"'}>${p.comments.length?p.comments.length+' comments':''}</span>
    </div>
    <div class="acts">
      <button data-a="love" class="${loved?'on':''}" aria-pressed="${loved}">${icon('heart')} Love</button>
      <button data-a="${inSheet?'focus':'comments'}">${icon('comment')} Comment</button>
    </div>
  </article>`;
}
function paint(p){
  const el = document.querySelector(`#feed article[data-id="${p.id}"]`);
  if(el) el.outerHTML = postHtml(p);
  if(sheet && sheetId===p.id) renderSheet();
}
async function refreshPost(id){
  const p = await q(db.from('posts').select(SEL).eq('id',id).single());
  posts.set(id,p); paint(p);
}

// ---------- Comment screen ----------
function openSheet(id){
  sheetId=id; replyTo=null;
  sheet = openLayer('sheet', `
    <div class="bar"><button class="round" data-a="close" aria-label="Back">${icon('back')}</button><b class="grow">${esc(P.name)}'s post</b></div>
    <div class="scroll"></div>
    <form class="composebar">
      <div class="replying mu" hidden><span></span><button type="button" class="round sm" data-a="cancelreply" aria-label="Cancel reply">${icon('close')}</button></div>
      ${isOwner?'':`<input name="who" placeholder="Your name" maxlength="60" required value="${esc(store('who'))}">`}
      <div class="row"><input name="text" class="grow" placeholder="Write a comment…" maxlength="2000" autocomplete="off" required>
        <button class="round pri" aria-label="Send">${icon('send')}</button></div>
    </form>`, ()=>{sheet=null;sheetId=null});
  sheet.querySelector('form').onsubmit = sendComment;
  renderSheet();
}
function renderSheet(){
  const p = posts.get(sheetId); if(!p) return;
  const box = sheet.querySelector('.scroll'), top = box.scrollTop;
  const all = [...p.comments].sort((a,b)=>a.created_at.localeCompare(b.created_at));
  const one = (c,reply) => {
    const name = c.by_owner ? P.name : c.author_name;
    return `<div class="cm ${reply?'re':''}">${avatar(c.by_owner?P.avatar_url:null,name,true)}
      <div class="grow"><div class="bubble"><b>${esc(name)}</b>${c.by_owner?' <span class="mu">· Author</span>':''}<br>${esc(c.body)}</div>
        <div class="cmacts"><span>${ago(c.created_at)}</span>
          <button data-a="reply" data-c="${reply?c.parent_id:c.id}" data-n="${esc(name)}">Reply</button>
          ${c.user_id===me?.id?`<button data-a="cedit" data-c="${c.id}">Edit</button>`:''}
          ${c.user_id===me?.id||isOwner?`<button data-a="cdel" data-c="${c.id}">Delete</button>`:''}
        </div></div></div>`;
  };
  const list = all.filter(c=>!c.parent_id).map(c=>one(c)+all.filter(r=>r.parent_id===c.id).map(r=>one(r,true)).join('')).join('');
  box.innerHTML = postHtml(p,true) + `<div class="list" data-id="${p.id}">${list||'<p class="mu" style="text-align:center;padding:24px">No comments yet.</p>'}</div>`;
  box.scrollTop = top;
}
function setReply(id,name){
  replyTo=id;
  const r=sheet.querySelector('.replying');
  r.hidden=!id; r.querySelector('span').textContent=id?'Replying to '+name:'';
}
async function sendComment(e){
  e.preventDefault();
  const f=e.target, btn=f.querySelector('.pri'), id=sheetId, parent=replyTo;
  const body=f.text.value.trim(); if(!body || btn.disabled) return;
  btn.disabled=true;
  try{
    await ensureVisitor();
    const name = isOwner ? P.name.slice(0,60) : f.who.value.trim(); if(!name) return;
    if(!isOwner) store('who',name);
    await q(db.from('comments').insert({post_id:id,parent_id:parent,author_name:name,body}));
    f.text.value=''; if(sheet) setReply(null);
    await refreshPost(id);
    if(sheet && !parent){const s=sheet.querySelector('.scroll');s.scrollTop=s.scrollHeight}
  }catch(err){toast(err.message)}finally{btn.disabled=false}
}

// ---------- Photo viewer ----------
function openViewer(list,i){
  shots=list; shot=i;
  viewer = openLayer('viewer', `<img alt="Photo"><video controls playsinline hidden></video>
    <div class="vbar"><button class="round" data-a="close" aria-label="Close">${icon('close')}</button><span></span>
      <button class="round" data-a="save" aria-label="Save">${icon('save')}</button></div>
    ${list.length>1?`<button class="round nav prev" data-a="step" data-d="-1" aria-label="Previous">${icon('back')}</button>
    <button class="round nav next" data-a="step" data-d="1" aria-label="Next">${icon('back')}</button>`:''}`, ()=>viewer=null);
  let x=null;
  viewer.ontouchstart = e => x = e.touches.length===1 && e.target.tagName!=='VIDEO' ? e.touches[0].clientX : null;
  viewer.ontouchend = e => {if(x===null||shots.length<2)return;const dx=e.changedTouches[0].clientX-x;if(Math.abs(dx)>60)step(dx<0?1:-1)};
  step(0);
}
function step(d){
  shot=(shot+d+shots.length)%shots.length;
  const u=shots[shot], img=viewer.querySelector('img'), vid=viewer.querySelector('video');
  img.hidden=isVideo(u); vid.hidden=!isVideo(u);
  if(isVideo(u)){img.removeAttribute('src'); vid.poster=poster(u); vid.src=u; vid.play().catch(()=>{})}
  else{vid.pause(); vid.removeAttribute('src'); img.src=u}
  viewer.querySelector('.vbar span').textContent = shots.length>1 ? `${shot+1} / ${shots.length}` : '';
}
async function savePhoto(url){
  try{
    const res=await fetch(url); if(!res.ok) throw 0;
    const a=document.createElement('a');
    a.href=URL.createObjectURL(await res.blob()); a.download=(isVideo(url)?'video-':'photo-')+Date.now()+'.'+(url.split('.').pop()||'jpg');
    viewer.append(a); a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),5000);
    toast('Saving…');
  }catch{window.open(url,'_blank','noopener')}
}

// ---------- Forms ----------
function formDialog(title, fields, onSave){
  const d = openLayer('form', `<form><h2>${title}</h2>${fields}<div class="formacts">
    <button type="button" class="btn" data-a="close">Cancel</button><button class="btn pri">Save</button></div></form>`);
  const f=d.querySelector('form');
  f.onsubmit = async e => {
    e.preventDefault(); const b=f.querySelector('.pri'); b.disabled=true;
    try{const after=await onSave(Object.fromEntries(new FormData(f)));await closeLayer();await after?.()}
    catch(err){toast(err.message);b.disabled=false}
  };
}
function composer(post, withPicker){
  let kept = post ? [...post.images] : [], added = [];
  const start = toLocal(post ? new Date(post.created_at) : new Date());
  const d = openLayer('form', `<form><h2>${post?'Edit post':'Create post'}</h2>
    <label>Audience<select name="visibility" style="margin-top:4px"><option value="public">Public</option><option value="private">Only me</option></select></label>
    <label>Post date and time<input type="datetime-local" name="date" value="${start}" required></label>
    <textarea name="body" rows="5" maxlength="20000" placeholder="What's on your mind?" style="margin-top:12px">${esc(post?.body)}</textarea>
    <label class="btn wide" style="color:var(--tx);font-size:15px">${icon('image')} Choose photos / videos<input type="file" accept="image/*,video/*" multiple hidden></label>
    <div class="thumbs"></div>
    <div class="formacts"><button type="button" class="btn" data-a="close">Cancel</button><button class="btn pri">${post?'Save':'Post'}</button></div></form>`);
  const f=d.querySelector('form'), file=f.querySelector('[type=file]'), box=f.querySelector('.thumbs');
  f.visibility.value = post?.visibility || 'public';
  const draw = () => box.innerHTML = [...kept.map(u=>({url:u,old:true})),...added].map((m,i)=>`<div>${m.video?`<video src="${esc(m.url)}" muted playsinline preload="metadata"></video>`:`<img src="${esc(m.old&&isVideo(m.url)?poster(m.url):m.url)}" alt="">`}<button type="button" data-i="${i}" aria-label="Remove">${icon('close')}</button></div>`).join('');
  box.onclick = e => {
    const b=e.target.closest('[data-i]'); if(!b) return;
    const i=+b.dataset.i; if(i<kept.length) kept.splice(i,1); else added.splice(i-kept.length,1); draw();
  };
  file.onchange = () => {
    for(const x of file.files){
      const video=x.type.startsWith('video/');
      if(video && x.size>MAX_VIDEO_MB*1024*1024){toast(`Video ${MAX_VIDEO_MB} MB er beshi, choto video din`);continue}
      added.push({file:x,video,url:URL.createObjectURL(x)});
    }
    file.value=''; draw();
  };
  draw(); if(withPicker) file.click();
  f.onsubmit = async e => {
    e.preventDefault(); const btn=f.querySelector('.pri'), body=f.body.value.trim();
    if(!body && !kept.length && !added.length) return toast('Write something or add a photo/video');
    btn.disabled=true; btn.textContent='Saving…';
    try{
      const images=[...kept];
      for(const a of added){
        // abar try korle age upload howa file dobara jabe na
        a.done ||= a.video
          ? await uploadVideo(a.file, n=>btn.textContent = n<100 ? `Uploading ${n}%` : 'Compressing…')
          : await upload(a.file);
        images.push(a.done);
      }
      const row={body,images,visibility:f.visibility.value};
      // date bodlale tobei custom date jabe
      if(f.date.value!==start) row.created_at=new Date(f.date.value).toISOString();
      if(post){
        const changed = body!==post.body || images.join()!==post.images.join();
        if(changed) row.edited_at=new Date().toISOString();
        await q(db.from('posts').update(row).eq('id',post.id));
        await removeUnused(post.images.filter(u=>!images.includes(u)));
      } else await q(db.from('posts').insert(row));
      await closeLayer(); tab='posts'; await show();
    }catch(err){toast(err.message);btn.disabled=false;btn.textContent='Try again'}
  };
}
async function changePhoto(column, label){
  const file = await pickFile(); if(!file) return;
  toast('Uploading…');
  const url = await upload(file);
  await q(db.from('profile').update({[column]:url}).eq('id',1));
  await q(db.from('posts').insert({body:label,images:[url]}));
  await loadProfile(); await show(); toast('Updated');
}

// ---------- Actions ----------
const actions = {
  async guest(){try{sessionStorage.setItem('guest','1')}catch{} await enter()},
  async auth(){
    if(me && !me.is_anonymous){await q(db.auth.signOut());try{sessionStorage.removeItem('guest')}catch{} await refreshUser()}
    showGate();
  },
  close(){history.back()},
  tab(el){tab=el.dataset.t;return show()},
  more(){limit+=10;return loadFeed()},
  cover(){return changePhoto('cover_url','Updated cover photo')},
  avatar(){return changePhoto('avatar_url','Updated profile photo')},
  compose(){composer()},
  addphotos(){composer(null,true)},
  single(el){openViewer([el.dataset.src],0)},
  gallery(el){openViewer(gallery,+el.dataset.i)},
  photo(el,p){openViewer(p.images,+el.dataset.i)},
  step(el){step(+el.dataset.d)},
  save(){return savePhoto(shots[shot])},
  editprofile(){
    formDialog('Edit profile',`<label>Name<input name="name" required maxlength="80" value="${esc(P.name)}"></label>
      <label>Bio<textarea name="bio" maxlength="300">${esc(P.bio)}</textarea></label>`,
      async v=>{await q(db.from('profile').update(v).eq('id',1));return async()=>{await loadProfile();await show()}});
  },
  editdetails(){
    formDialog('Personal details',Object.entries(FIELDS).map(([k,[,l]])=>`<label>${l}<input name="${k}" maxlength="200" value="${esc(P.details?.[k])}"></label>`).join(''),
      async v=>{await q(db.from('profile').update({details:v}).eq('id',1));return async()=>{await loadProfile();await show()}});
  },
  async pin(el,p){await q(db.from('posts').update({pinned:!p.pinned}).eq('id',p.id));await loadFeed()},
  async vis(el,p){await q(db.from('posts').update({visibility:p.visibility==='public'?'private':'public'}).eq('id',p.id));await refreshPost(p.id)},
  edit(el,p){composer(p)},
  async del(el,p){
    if(!confirm('Delete this post?'))return;
    await q(db.from('posts').delete().eq('id',p.id));await removeUnused(p.images);await loadFeed();
  },
  async love(el,p){
    el.disabled=true;
    try{
      await ensureVisitor();
      if(p.reactions.some(r=>r.user_id===me.id)) await q(db.from('reactions').delete().eq('post_id',p.id).eq('user_id',me.id));
      else await q(db.from('reactions').upsert({post_id:p.id,user_id:me.id,emoji:'❤️'}));
      await refreshPost(p.id);
    }finally{el.disabled=false}
  },
  comments(el,p){openSheet(p.id)},
  focus(){sheet.querySelector('[name=text]').focus()},
  reply(el){setReply(el.dataset.c,el.dataset.n);sheet.querySelector('[name=text]').focus()},
  cancelreply(){setReply(null)},
  cedit(el,p){
    const c=p.comments.find(x=>x.id===el.dataset.c);
    formDialog('Edit comment',`<textarea name="body" required maxlength="2000" rows="4" style="margin-top:10px">${esc(c.body)}</textarea>`,
      async v=>{await q(db.from('comments').update(v).eq('id',c.id));return ()=>refreshPost(p.id)});
  },
  async cdel(el,p){
    if(!confirm('Delete this comment?'))return;
    await q(db.from('comments').delete().eq('id',el.dataset.c));await refreshPost(p.id);
  }
};
document.addEventListener('click', async e => {
  document.querySelectorAll('details.menu[open]').forEach(m=>{if(!m.contains(e.target))m.open=false});
  const el = e.target.closest('[data-a]'); if(!el || !db) return;
  const post = posts.get(el.closest('[data-id]')?.dataset.id);
  const menu = el.closest('details.menu'); if(menu) menu.open=false;
  try{await actions[el.dataset.a](el,post)}catch(err){toast(err.message)}
});

// ---------- Start ----------
$('#loginForm').onsubmit = async e => {
  e.preventDefault(); if(!db) return toast('app.js e Supabase URL ar key boshan');
  const f=e.target, b=f.querySelector('.pri'); b.disabled=true;
  try{
    await q(db.auth.signInWithPassword({email:f.email.value,password:f.password.value}));
    f.reset(); await refreshUser(); await enter();
  }catch(err){toast(err.message)}finally{b.disabled=false}
};
(async()=>{
  document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
  if(SUPABASE_URL.includes('YOUR-PROJECT')){showGate();toast('app.js e Supabase URL ar key boshan');return}
  try{
    db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
    await refreshUser();
    let guest=false; try{guest=!!sessionStorage.getItem('guest')}catch{}
    if(me || guest) await enter(); else showGate();
  }catch(err){showGate();toast('Load failed: '+err.message)}
})();
