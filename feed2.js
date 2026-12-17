/* 覆盖 app.js 的 renderFeed：不用 PostgREST embed（没有外键会 400），手动填用户资料 */
const _uCache = {};
async function _u(id){
  if (!id) return { id:'', nickname:'匿名', avatar_url:'' };
  if (_uCache[id]) return _uCache[id];
  const p = await getProfile(id);
  _uCache[id] = p;
  return p;
}

async function renderFeed(){
  app.innerHTML = '<div class="loading">加载中...</div>';
  try{
    const me = await getProfile(ME_ID);
    const moments = await sb('moments','GET',null,'?order=created_at.desc&limit=30') || [];

    const data = await Promise.all(moments.map(async function(m){
      const o = { m: m, images: [], videos: [], likes: [], comments: [] };
      m.moment_users = await _u(m.user_id);
      try{ o.images = await sb('moment_images','GET',null,'?moment_id=eq.' + m.id + '&order=sort_order.asc') || []; }catch(e){}
      try{ o.videos = await sb('moment_videos','GET',null,'?moment_id=eq.' + m.id + '&order=sort_order.asc') || []; }catch(e){}
      try{ o.likes = await sb('moment_likes','GET',null,'?moment_id=eq.' + m.id) || []; }catch(e){}
      try{ o.comments = await sb('moment_comments','GET',null,'?moment_id=eq.' + m.id + '&order=created_at.asc') || []; }catch(e){}
      await Promise.all(o.likes.map(async function(l){ l.moment_users = await _u(l.user_id); }));
      await Promise.all(o.comments.map(async function(c){ c.moment_users = await _u(c.user_id); }));
      return o;
    }));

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
    if (!data.length){
      feed.appendChild(el('div','empty','还没有动态，点右上角「发动态」'));
    } else {
      data.forEach(function(o){
        feed.appendChild(renderPost(o.m, o.images, o.videos, o.likes, o.comments));
      });
    }
    app.appendChild(feed);
  }catch(e){
    app.innerHTML = '<div class="empty">加载失败：' + esc(e.message) + '</div>';
  }
}
