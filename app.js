/* ====== 配置 ====== */
const SUPABASE_URL = 'https://nxvwfgxnfkmxittpqauz.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im54dndmZ3huZmtteGl0dHBxYXV6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY0MDAwMDcsImV4cCI6MjExMTk3NjAwN30.SuRjdwMsoD2wJNZv1c-VCRx73X3d1FJU_OTz2L60fAg';

const ME_ID = 'user_mxq8y8zm_vpqocesg';
const ME_NICK = '眠眠';
const AI_ID = 'ai_mxq8y8zy_7z3fxw2d';
const AI_NICK = '渡';

/* ====== 视口测量（webview 里 vh 不可靠） ====== */
function vh(){
  if (window.visualViewport && window.visualViewport.height) return Math.round(window.visualViewport.height);
  if (window.innerHeight) return window.innerHeight;
  return document.documentElement.clientHeight || 800;
}
function mkMask(extra){
  const m = el('div', extra ? 'mask ' + extra : 'mask');
  m.style.height = vh() + 'px';
  return m;
}

/* ====== 基础请求 ====== */
async function sb(table, method, data, query){
  const resp = await fetch(SUPABASE_URL + '/rest/v1/' + table + (query || ''), {
    method: method,
    headers: {
      'apikey': SUPABASE_KEY,
      'Authorization': 'Bearer ' + SUPABASE_KEY,
      'Content-Type': 'application/json',
      'Prefer': (method === 'POST' || method === 'PATCH' || method === 'DELETE') ? 'return=representation' : ''
    },
    body: data ? JSON.stringify(data) : undefined
  });
  if (!resp.ok){ const e = await resp.text(); throw new Error(resp.status + ': ' + e); }
  const t = await resp.text();
  return t ? JSON.parse(t) : null;
}

async function ensureUser(id, nick){
  try{
    const u = await sb('moment_users','GET',null,'?id=eq.' + encodeURIComponent(id));
    if (!u || !u.length) await sb('moment_users','POST',{ id: id, nickname: nick });
  }catch(e){ console.error('ensureUser', e); }
}

async function getProfile(id){
  try{
    const u = await sb('moment_users','GET',null,'?id=eq.' + encodeURIComponent(id));
    if (u && u.length) return u[0];
  }catch(e){}
  return { id: id, nickname: id === AI_ID ? AI_NICK : ME_NICK, avatar_url:'', background_url:'', signature:'' };
}

/* ====== 选图 ====== */
function pickImage(){
  return new Promise(function(resolve, reject){
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = 'image/*'; inp.style.display = 'none';
    document.body.appendChild(inp);
    inp.onchange = function(){
      const f = inp.files && inp.files[0];
      document.body.removeChild(inp);
      if (!f){ reject(new Error('没有选择图片')); return; }
      const fr = new FileReader();
      fr.onload = function(){ resolve(fr.result); };
      fr.onerror = function(){ reject(new Error('读取图片失败')); };
      fr.readAsDataURL(f);
    };
    inp.click();
  });
}

function resizeImage(dataUrl, maxSize){
  return new Promise(function(resolve){
    const im = new Image();
    im.onload = function(){
      let w = im.naturalWidth, h = im.naturalHeight;
      if (!w || !h){ resolve(dataUrl); return; }
      if (w > maxSize || h > maxSize){
        const s = Math.min(maxSize / w, maxSize / h);
        w = Math.round(w * s); h = Math.round(h * s);
      }
      try{
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        c.getContext('2d').drawImage(im, 0, 0, w, h);
        resolve(c.toDataURL('image/jpeg', 0.85) || dataUrl);
      }catch(e){ resolve(dataUrl); }
    };
    im.onerror = function(){ resolve(dataUrl); };
    im.src = dataUrl;
  });
}

async function uploadImage(dataUrl, folder){
  const comma = dataUrl.indexOf(',');
  const b64 = comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl;
  const m = dataUrl.match(/^data:([^;]+);/);
  const mime = m ? m[1] : 'image/jpeg';
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const ext = mime === 'image/png' ? 'png' : (mime === 'image/webp' ? 'webp' : 'jpg');
  const path = folder + '/' + Date.now() + '_' + Math.random().toString(36).slice(2, 8) + '.' + ext;
  const resp = await fetch(SUPABASE_URL + '/storage/v1/object/moments/' + path, {
    method: 'POST',
    headers: { 'apikey': SUPABASE_KEY, 'Authorization': 'Bearer ' + SUPABASE_KEY, 'Content-Type': mime },
    body: new Blob([bytes], { type: mime })
  });
  if (!resp.ok){ const e = await resp.text(); throw new Error('上传失败 ' + resp.status + ': ' + e); }
  return SUPABASE_URL + '/storage/v1/object/public/moments/' + path;
}

/* ====== 工具 ====== */
function esc(t){ const d = document.createElement('div'); d.textContent = t == null ? '' : t; return d.innerHTML; }
function el(tag, cls, txt){ const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
function fmtTime(ts){
  if (!ts) return '';
  const d = new Date(ts), diff = Date.now() - d.getTime();
  if (diff < 60000) return '刚刚';
  if (diff < 3600000) return Math.floor(diff / 60000) + ' 分钟前';
  if (diff < 86400000) return Math.floor(diff / 3600000) + ' 小时前';
  return (d.getMonth()+1) + '月' + d.getDate() + '日';
}
function avatarEl(url, name, cls){
  const a = el('div','avatar ' + (cls||''));
  if (url){
    const img = document.createElement('img');
    img.src = url;
    img.style.width = '100%'; img.style.height = '100%'; img.style.objectFit = 'cover';
    img.onerror = function(){ a.textContent = (name||'?').charAt(0); };
    a.appendChild(img);
  } else a.textContent = (name||'?').charAt(0);
  return a;
}

const app = document.getElementById('app');
let currentTab = 'feed';

async function renderMain(){
  if (currentTab === 'feed') await renderFeed();
  else await renderNotices();
}

function makeTabbar(){
  const bar = el('div','tabbar');
  const a = el('div','tab' + (currentTab==='feed'?' active':''),'朋友圈');
  a.onclick = function(){ currentTab = 'feed'; renderMain(); };
  const b = el('div','tab' + (currentTab==='msg'?' active':''),'消息');
  b.onclick = function(){ currentTab = 'msg'; renderMain(); };
  bar.appendChild(a); bar.appendChild(b);
  return bar;
}

async function renderFeed(){
  app.innerHTML = '<div class="loading">加载中...</div>';
  try{
    const me = await getProfile(ME_ID);
    app.innerHTML = '';
    app.appendChild(makeTabbar());

    const top = el('div','topbar');
    top.appendChild(el('div','title','朋友圈'));
    const aiBtn = el('button','btn','渡的主页');
    aiBtn.onclick = function(){ openProfile(AI_ID); };
    top.appendChild(aiBtn);
    const pub = el('button','btn','发动态');
    pub.onclick = renderComposer;
    top.appendChild(pub);
    app.appendChild(top);

    const cover = el('div','cover');
    if (me.background_url) cover.style.backgroundImage = "url('" + me.background_url + "')";
    const badge = el('div','me-badge');
    badge.appendChild(el('div','me-name', me.nickname || ME_NICK));
    badge.appendChild(avatarEl(me.avatar_url, me.nickname));
    badge.onclick = function(){ openProfile(ME_ID); };
    cover.appendChild(badge);
    app.appendChild(cover);

    const feed = el('div','feed');
    const moments = await sb('moments','GET',null,'?order=created_at.desc&limit=50&select=*,moment_users(nickname,id,avatar_url,signature)');
    if (!moments || !moments.length){
      feed.appendChild(el('div','empty','还没有动态，点右上角「发动态」'));
    } else {
      for (const m of moments){
        const images = await sb('moment_images','GET',null,'?moment_id=eq.' + m.id + '&order=sort_order.asc');
        let videos = [];
        try{ videos = await sb('moment_videos','GET',null,'?moment_id=eq.' + m.id + '&order=sort_order.asc'); }catch(e){}
        const likes = await sb('moment_likes','GET',null,'?moment_id=eq.' + m.id + '&select=*,moment_users(nickname,id,avatar_url)');
        const comments = await sb('moment_comments','GET',null,'?moment_id=eq.' + m.id + '&order=created_at.asc&select=*,moment_users(nickname,id,avatar_url)');
        feed.appendChild(renderPost(m, images, videos, likes || [], comments || []));
      }
    }
    app.appendChild(feed);
  }catch(e){
    app.innerHTML = '<div class="empty">加载失败：' + esc(e.message) + '</div>';
  }
}

function renderPost(m, images, videos, likes, comments){
  const u = m.moment_users || {};
  const wrap = el('div','post');
  const av = avatarEl(u.avatar_url, u.nickname);
  av.onclick = function(){ openProfile(u.id); };
  wrap.appendChild(av);

  const body = el('div','body');
  const name = el('div','name', u.nickname || '匿名');
  name.onclick = function(){ openProfile(u.id); };
  body.appendChild(name);
  if (m.content) body.appendChild(el('div','text', m.content));

  if (images && images.length){
    const im = el('div','imgs' + (images.length === 1 ? ' one' : ''));
    images.forEach(function(i){ const img = document.createElement('img'); img.src = i.image_url; im.appendChild(img); });
    body.appendChild(im);
  }
  if (videos && videos.length){
    const vd = el('div','videos');
    videos.forEach(function(v){ const vid = document.createElement('video'); vid.src = v.video_url; vid.controls = true; vid.playsInline = true; vd.appendChild(vid); });
    body.appendChild(vd);
  }

  const iLiked = likes.some(function(l){ return l.user_id === ME_ID; });
  const lb = el('div','likebar');
  const heart = el('div','heart' + (iLiked ? ' liked' : ''), iLiked ? '♥' : '♡');
  heart.onclick = function(){ toggleLike(m.id); };
  lb.appendChild(heart);

  const cmtPrev = el('div','cmt','评论');
  cmtPrev.onclick = function(){ toggleCmt(m.id); };
  lb.appendChild(cmtPrev);

  if (m.user_id === ME_ID){
    const del = el('div','cmt','删除');
    del.onclick = function(){ deleteMoment(m.id); };
    lb.appendChild(del);
  }

  const avs = el('div','like-avatars');
  likes.forEach(function(l){
    const lu = l.moment_users || {};
    const la = el('div','la');
    if (lu.avatar_url){
      const img = document.createElement('img');
      img.src = lu.avatar_url;
      img.style.width='100%'; img.style.height='100%'; img.style.objectFit='cover';
      la.appendChild(img);
    } else la.textContent = (lu.nickname || '?').charAt(0);
    avs.appendChild(la);
  });
  lb.appendChild(avs);
  if (likes.length) lb.appendChild(el('div','like-count', likes.length + ' 人赞过'));
  body.appendChild(lb);

  if (comments.length){
    const cc = el('div','comments');
    comments.forEach(function(c){
      const cu = c.moment_users || {};
      const rowc = el('div','c');
      const b = el('b','', (cu.nickname || '匿名') + '：');
      b.onclick = function(){ openProfile(cu.id); };
      rowc.appendChild(b);
      rowc.appendChild(document.createTextNode(c.content));
      if (c.user_id === ME_ID){
        const d = el('span','reply','删除');
        d.onclick = function(){ deleteComment(c.id); };
        rowc.appendChild(d);
      }
      cc.appendChild(rowc);
    });
    body.appendChild(cc);
  }

  const row = el('div','cmt-row');
  row.id = 'row-' + m.id;
  row.style.display = 'none';
  const inp = el('input','');
  inp.type = 'text'; inp.placeholder = '写评论…'; inp.id = 'inp-' + m.id;
  const send = el('button','','发送');
  send.onclick = function(){ submitComment(m.id); };
  row.appendChild(inp); row.appendChild(send);
  body.appendChild(row);

  body.appendChild(el('div','time', fmtTime(m.created_at)));
  wrap.appendChild(body);
  return wrap;
}

function toggleCmt(id){
  const r = document.getElementById('row-' + id);
  if (!r) return;
  const hidden = r.style.display === 'none';
  r.style.display = hidden ? 'flex' : 'none';
  if (hidden) document.getElementById('inp-' + id).focus();
}

async function submitComment(id){
  const inp = document.getElementById('inp-' + id);
  const c = (inp.value || '').trim();
  if (!c) return;
  try{
    await ensureUser(ME_ID, ME_NICK);
    await sb('moment_comments','POST',{ moment_id: id, user_id: ME_ID, content: c });
    await renderFeed();
  }catch(e){ alert('评论失败: ' + e.message); }
}

async function toggleLike(id){
  try{
    await ensureUser(ME_ID, ME_NICK);
    const ex = await sb('moment_likes','GET',null,'?moment_id=eq.' + id + '&user_id=eq.' + encodeURIComponent(ME_ID));
    if (ex && ex.length) await sb('moment_likes','DELETE',null,'?moment_id=eq.' + id + '&user_id=eq.' + encodeURIComponent(ME_ID));
    else await sb('moment_likes','POST',{ moment_id: id, user_id: ME_ID });
    await renderFeed();
  }catch(e){ alert('操作失败: ' + e.message); }
}

async function deleteMoment(id){
  if (!confirm('确定删除这条动态？')) return;
  try{
    await sb('moments','DELETE',null,'?id=eq.' + id + '&user_id=eq.' + encodeURIComponent(ME_ID));
    await renderFeed();
  }catch(e){ alert('删除失败: ' + e.message); }
}

async function deleteComment(id){
  if (!confirm('确定删除这条评论？')) return;
  try{
    await sb('moment_comments','DELETE',null,'?id=eq.' + id + '&user_id=eq.' + encodeURIComponent(ME_ID));
    await renderFeed();
  }catch(e){ alert('删除失败: ' + e.message); }
}

/* ====== 消息 ====== */
async function renderNotices(){
  app.innerHTML = '<div class="loading">加载中...</div>';
  try{
    app.innerHTML = '';
    app.appendChild(makeTabbar());
    const top = el('div','topbar');
    top.appendChild(el('div','title','收到的点赞和评论'));
    const rf = el('button','btn','刷新');
    rf.onclick = renderNotices;
    top.appendChild(rf);
    app.appendChild(top);

    const list = el('div','feed');
    const moments = await sb('moments','GET',null,'?user_id=eq.' + encodeURIComponent(ME_ID) + '&order=created_at.desc&limit=40&select=*,moment_users(nickname,id,avatar_url)');
    const notes = [];
    for (const m of moments || []){
      const likes = await sb('moment_likes','GET',null,'?moment_id=eq.' + m.id + '&select=*,moment_users(nickname,id,avatar_url)') || [];
      const cms = await sb('moment_comments','GET',null,'?moment_id=eq.' + m.id + '&select=*,moment_users(nickname,id,avatar_url)') || [];
      likes.forEach(function(l){ notes.push({ type:'like', user:l.moment_users, time:l.created_at || m.created_at }); });
      cms.forEach(function(c){ notes.push({ type:'comment', user:c.moment_users, content:c.content, time:c.created_at }); });
    }
    notes.sort(function(a,b){ return new Date(b.time) - new Date(a.time); });
    if (!notes.length) list.appendChild(el('div','empty','还没有收到点赞或评论'));
    notes.forEach(function(n){
      const u = n.user || {};
      const w = el('div','notice');
      const av = avatarEl(u.avatar_url, u.nickname);
      av.onclick = function(){ openProfile(u.id); };
      w.appendChild(av);
      const bd = el('div','body');
      const t = el('div','ntext');
      const b = el('b','', u.nickname || '匿名');
      b.onclick = function(){ openProfile(u.id); };
      t.appendChild(b);
      t.appendChild(document.createTextNode(n.type === 'like' ? ' 赞了你的动态' : ' 评论了你的动态：' + (n.content || '')));
      bd.appendChild(t);
      bd.appendChild(el('div','ntime', fmtTime(n.time)));
      w.appendChild(bd);
      list.appendChild(w);
    });
    app.appendChild(list);
  }catch(e){
    app.innerHTML = '<div class="empty">加载失败：' + esc(e.message) + '</div>';
  }
}

/* ====== 主页 / 编辑资料 ====== */
async function openProfile(uid){
  app.innerHTML = '<div class="loading">加载中...</div>';
  try{
    const p = await getProfile(uid);
    const isMine = uid === ME_ID;
    const isAI = uid === AI_ID;
    app.innerHTML = '';

    const top = el('div','topbar');
    const back = el('button','btn','返回');
    back.onclick = renderMain;
    top.appendChild(back);
    top.appendChild(el('div','title', isMine ? '我的主页' : (isAI ? AI_NICK + ' 的主页' : (p.nickname || '') + ' 的主页')));
    const rf = el('button','btn','刷新');
    rf.onclick = function(){ openProfile(uid); };
    top.appendChild(rf);
    app.appendChild(top);

    const head = el('div','profile-head');
    const cover = el('div','profile-cover');
    if (p.background_url) cover.style.backgroundImage = "url('" + p.background_url + "')";
    head.appendChild(cover);
    const aw = el('div','p-av');
    aw.appendChild(avatarEl(p.avatar_url, p.nickname));
    head.appendChild(aw);
    app.appendChild(head);

    const main = el('div','profile-main');
    main.appendChild(el('div','pname', p.nickname || ''));
    main.appendChild(el('div','psig', p.signature || '这个人很懒，什么都没写'));

    if (isMine){
      main.appendChild(el('div','aid','账号 ID：' + ME_ID));
      const form = el('div','edit');

      form.appendChild(el('label','','昵称'));
      const nick = el('input',''); nick.type='text'; nick.value = p.nickname || '';
      form.appendChild(nick);

      form.appendChild(el('label','','头像'));
      const avIn = el('input',''); avIn.type='text'; avIn.value = p.avatar_url || ''; avIn.placeholder='图片地址';
      form.appendChild(avIn);
      const avUp = el('button','upbtn','从相册选择头像');
      avUp.onclick = async function(){
        try{ avIn.value = await uploadImage(await resizeImage(await pickImage(), 256), 'avatars'); }
        catch(e){ alert('选择失败: ' + e.message); }
      };
      form.appendChild(avUp);

      form.appendChild(el('label','','背景图'));
      const bgIn = el('input',''); bgIn.type='text'; bgIn.value = p.background_url || ''; bgIn.placeholder='图片地址';
      form.appendChild(bgIn);
      const bgUp = el('button','upbtn','从相册选择背景并裁剪');
      bgUp.onclick = async function(){
        try{
          const d = await pickImage();
          openCrop(d, async function(cropped){ bgIn.value = await uploadImage(cropped, 'backgrounds'); });
        }catch(e){ alert('选择失败: ' + e.message); }
      };
      form.appendChild(bgUp);

      form.appendChild(el('label','','个性签名'));
      const sig = el('input',''); sig.type='text'; sig.value = p.signature || '';
      form.appendChild(sig);

      const save = el('button','primary','保存资料');
      save.onclick = async function(){
        try{
          await sb('moment_users','PATCH',{
            nickname: nick.value.trim() || (p.nickname || ME_NICK),
            avatar_url: avIn.value.trim(),
            background_url: bgIn.value.trim(),
            signature: sig.value
          }, '?id=eq.' + encodeURIComponent(uid));
          await openProfile(uid);
        }catch(e){ alert('保存失败: ' + e.message); }
      };
      form.appendChild(save);
      main.appendChild(form);
    }
    app.appendChild(main);
  }catch(e){
    app.innerHTML = '<div class="empty">加载失败：' + esc(e.message) + '</div>';
  }
}

/* ====== 裁剪 ====== */
function openCrop(dataUrl, onConfirm){
  const mask = mkMask();
  const frame = el('div','crop-frame');
  const img = document.createElement('img');
  img.draggable = false;
  frame.appendChild(img);
  let F = Math.min(280, Math.floor(vh() * 0.5));
  frame.style.width = F + 'px'; frame.style.height = F + 'px';
  let ox = 0, oy = 0, iw = 0, ih = 0, loaded = false;
  img.onload = function(){
    if (!img.naturalWidth || !img.naturalHeight) return;
    const s = Math.max(F / img.naturalWidth, F / img.naturalHeight);
    iw = img.naturalWidth * s; ih = img.naturalHeight * s;
    img.style.width = iw + 'px'; img.style.height = ih + 'px';
    ox = (F - iw) / 2; oy = (F - ih) / 2;
    img.style.left = ox + 'px'; img.style.top = oy + 'px';
    loaded = true;
  };
  img.onerror = function(){ alert('图片加载失败'); document.body.removeChild(mask); };
  img.src = dataUrl;

  let drag = false, sx = 0, sy = 0, bx = 0, by = 0;
  frame.addEventListener('pointerdown', function(e){
    drag = true; sx = e.clientX; sy = e.clientY; bx = ox; by = oy;
    try{ frame.setPointerCapture(e.pointerId); }catch(err){}
  });
  frame.addEventListener('pointermove', function(e){
    if (!drag || !loaded) return;
    ox = bx + (e.clientX - sx); oy = by + (e.clientY - sy);
    ox = Math.min(0, Math.max(F - iw, ox));
    oy = Math.min(0, Math.max(F - ih, oy));
    img.style.left = ox + 'px'; img.style.top = oy + 'px';
  });
  frame.addEventListener('pointerup', function(){ drag = false; });

  const row = el('div','crop-actions');
  row.style.width = F + 'px';
  const cancel = el('button','ghost','取消');
  cancel.onclick = function(){ document.body.removeChild(mask); };
  const ok = el('button','primary','确认');
  ok.onclick = function(){
    if (!loaded){ alert('图片还没加载好'); return; }
    try{
      const c = document.createElement('canvas');
      c.width = F; c.height = F;
      c.getContext('2d').drawImage(
        img,
        (-ox) * (img.naturalWidth / iw), (-oy) * (img.naturalHeight / ih),
        F * (img.naturalWidth / iw), F * (img.naturalHeight / ih),
        0, 0, F, F
      );
      let out = '';
      try{ out = c.toDataURL('image/jpeg', 0.9); }catch(e){}
      document.body.removeChild(mask);
      onConfirm(out || dataUrl);
    }catch(e){
      document.body.removeChild(mask);
      onConfirm(dataUrl);
    }
  };
  row.appendChild(cancel); row.appendChild(ok);
  mask.appendChild(frame); mask.appendChild(row);
  document.body.appendChild(mask);
}

/* ====== 发动态 ====== */
function renderComposer(){
  const mask = mkMask('bottom');
  const sheet = el('div','sheet');
  sheet.style.maxHeight = Math.floor(vh() * 0.86) + 'px';
  sheet.appendChild(el('h3','','发布动态'));
  sheet.appendChild(el('label','','说点什么…'));
  const text = document.createElement('textarea');
  text.placeholder = '这一刻的想法…';
  sheet.appendChild(text);

  sheet.appendChild(el('label','','图片'));
  const preview = el('div','preview');
  sheet.appendChild(preview);
  const picked = [];

  const imgUp = el('button','upbtn','从相册选择图片');
  imgUp.onclick = async function(){
    try{
      const url = await uploadImage(await resizeImage(await pickImage(), 512), 'posts');
      picked.push(url);
      const im = document.createElement('img'); im.src = url; preview.appendChild(im);
    }catch(e){ alert('选择失败: ' + e.message); }
  };
  sheet.appendChild(imgUp);

  sheet.appendChild(el('label','','视频 URL（可选）'));
  const vidIn = el('input','');
  vidIn.type = 'text'; vidIn.placeholder = 'https://...mp4';
  vidIn.style.width = '100%'; vidIn.style.padding = '8px 10px';
  vidIn.style.border = '1px solid var(--border)'; vidIn.style.borderRadius = '6px';
  vidIn.style.background = 'var(--soft)'; vidIn.style.color = 'var(--text)';
  sheet.appendChild(vidIn);

  const row = el('div','row');
  const cancel = el('button','ghost','取消');
  cancel.onclick = function(){ close(); };
  const ok = el('button','primary','发表');
  ok.style.marginTop = '0';
  ok.onclick = async function(){
    const c = text.value.trim();
    const vids = (vidIn.value || '').split(/[,，\n]/).map(function(s){ return s.trim(); }).filter(Boolean);
    if (!c && !picked.length && !vids.length){ alert('内容不能为空'); return; }
    try{
      await ensureUser(ME_ID, ME_NICK);
      const mm = await sb('moments','POST',{ user_id: ME_ID, content: c });
      const mid = mm[0].id;
      for (let i = 0; i < picked.length; i++){
        await sb('moment_images','POST',{ moment_id: mid, image_url: picked[i], sort_order: i });
      }
      for (let i = 0; i < vids.length; i++){
        await sb('moment_videos','POST',{ moment_id: mid, video_url: vids[i], sort_order: i });
      }
      close();
      await renderFeed();
    }catch(e){ alert('发布失败: ' + e.message); }
  };
  row.appendChild(cancel); row.appendChild(ok);
  sheet.appendChild(row);
  mask.appendChild(sheet);
  document.body.appendChild(mask);

  let onVV = null;
  function sync(){
    mask.style.height = vh() + 'px';
    sheet.style.maxHeight = Math.floor(vh() * 0.86) + 'px';
  }
  if (window.visualViewport){
    onVV = sync;
    window.visualViewport.addEventListener('resize', onVV);
  }
  window.addEventListener('resize', sync);
  function close(){
    document.body.removeChild(mask);
    window.removeEventListener('resize', sync);
    if (onVV && window.visualViewport) window.visualViewport.removeEventListener('resize', onVV);
  }
}

renderMain();
