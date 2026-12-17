/* 发动态 —— 整页视图（覆盖 app.js 里的浮层版本） */
function readFileAsDataUrl(f){
  return new Promise(function(res, rej){
    const fr = new FileReader();
    fr.onload = function(){ res(fr.result); };
    fr.onerror = function(){ rej(new Error('读取图片失败')); };
    fr.readAsDataURL(f);
  });
}

function renderComposer(){
  app.innerHTML = '';
  app.appendChild(makeTabbar());

  const top = el('div','topbar');
  const back = el('button','btn','取消');
  back.onclick = function(){ renderFeed(); };
  top.appendChild(back);
  top.appendChild(el('div','title','发布动态'));
  const okBtn = el('button','btn','发表');
  top.appendChild(okBtn);
  app.appendChild(top);

  const wrap = el('div','composer');
  wrap.style.padding = '16px';
  wrap.style.background = 'var(--card)';
  wrap.style.paddingBottom = '40px';

  const lb1 = el('div','','说点什么…');
  lb1.style.cssText = 'font-size:13px;color:var(--sub);margin:4px 0 6px';
  wrap.appendChild(lb1);

  const text = document.createElement('textarea');
  text.placeholder = '这一刻的想法…';
  text.style.cssText = 'width:100%;min-height:120px;border:1px solid var(--border);border-radius:8px;padding:10px;font-size:15px;background:var(--soft);color:var(--text);resize:none;';
  wrap.appendChild(text);

  const lb2 = el('div','','图片');
  lb2.style.cssText = 'font-size:13px;color:var(--sub);margin:16px 0 6px';
  wrap.appendChild(lb2);

  const preview = el('div','preview');
  preview.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;';
  wrap.appendChild(preview);

  const picked = [];

  /* 用 label 包住原生 file input：点 label 由浏览器自己触发起选图，不靠脚本 .click() */
  const pickLab = document.createElement('label');
  pickLab.textContent = '从相册选择图片';
  pickLab.style.cssText = 'display:block;text-align:center;width:100%;margin-top:8px;padding:10px;background:var(--soft);color:var(--accent);border:1px dashed var(--border);border-radius:6px;font-size:14px;';
  const fileIn = document.createElement('input');
  fileIn.type = 'file';
  fileIn.accept = 'image/*';
  fileIn.style.cssText = 'position:absolute;left:-9999px;width:1px;height:1px;opacity:0;';
  fileIn.onchange = async function(){
    const f = fileIn.files && fileIn.files[0];
    if (!f) return;
    pickLab.textContent = '上传中…';
    try{
      const url = await uploadImage(await resizeImage(await readFileAsDataUrl(f), 512), 'posts');
      picked.push(url);
      const im = document.createElement('img');
      im.src = url;
      im.style.cssText = 'width:72px;height:72px;object-fit:cover;border-radius:6px;';
      preview.appendChild(im);
      pickLab.textContent = '再选一张';
    }catch(e){
      alert('上传失败: ' + e.message);
      pickLab.textContent = '从相册选择图片';
    }
    fileIn.value = '';
  };
  pickLab.appendChild(fileIn);
  wrap.appendChild(pickLab);

  const lb3 = el('div','','视频 URL（可选）');
  lb3.style.cssText = 'font-size:13px;color:var(--sub);margin:16px 0 6px';
  wrap.appendChild(lb3);

  const vidIn = document.createElement('input');
  vidIn.type = 'text';
  vidIn.placeholder = 'https://...mp4';
  vidIn.style.cssText = 'width:100%;padding:10px;border:1px solid var(--border);border-radius:6px;font-size:14px;background:var(--soft);color:var(--text);';
  wrap.appendChild(vidIn);

  app.appendChild(wrap);

  okBtn.onclick = async function(){
    const c = text.value.trim();
    const vids = (vidIn.value || '').split(/[,，\n]/).map(function(s){ return s.trim(); }).filter(Boolean);
    if (!c && !picked.length && !vids.length){ alert('内容不能为空'); return; }
    okBtn.textContent = '发表中…';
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
      await renderFeed();
    }catch(e){ okBtn.textContent = '发表'; alert('发布失败: ' + e.message); }
  };
}
