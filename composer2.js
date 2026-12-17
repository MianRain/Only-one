/* 发动态 —— 整页视图（覆盖 app.js 里的浮层版本） */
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
  wrap.style.minHeight = '60vh';

  const lb1 = el('div','', '说点什么…');
  lb1.style.fontSize = '13px'; lb1.style.color = 'var(--sub)'; lb1.style.margin = '4px 0 6px';
  wrap.appendChild(lb1);

  const text = document.createElement('textarea');
  text.placeholder = '这一刻的想法…';
  text.style.width = '100%';
  text.style.minHeight = '120px';
  text.style.border = '1px solid var(--border)';
  text.style.borderRadius = '8px';
  text.style.padding = '10px';
  text.style.fontSize = '15px';
  text.style.background = 'var(--soft)';
  text.style.color = 'var(--text)';
  text.style.resize = 'none';
  wrap.appendChild(text);

  const lb2 = el('div','', '图片');
  lb2.style.fontSize = '13px'; lb2.style.color = 'var(--sub)'; lb2.style.margin = '16px 0 6px';
  wrap.appendChild(lb2);

  const preview = el('div','preview');
  preview.style.display = 'flex'; preview.style.flexWrap = 'wrap'; preview.style.gap = '6px';
  wrap.appendChild(preview);

  const picked = [];
  const imgUp = el('button','upbtn','从相册选择图片');
  imgUp.style.cssText = 'width:100%;margin-top:8px;padding:10px;background:var(--soft);color:var(--accent);border:1px dashed var(--border);border-radius:6px;font-size:14px;';
  imgUp.onclick = async function(){
    try{
      const url = await uploadImage(await resizeImage(await pickImage(), 512), 'posts');
      picked.push(url);
      const im = document.createElement('img');
      im.src = url;
      im.style.cssText = 'width:72px;height:72px;object-fit:cover;border-radius:6px;';
      preview.appendChild(im);
    }catch(e){ alert('选择失败: ' + e.message); }
  };
  wrap.appendChild(imgUp);

  const lb3 = el('div','', '视频 URL（可选）');
  lb3.style.fontSize = '13px'; lb3.style.color = 'var(--sub)'; lb3.style.margin = '16px 0 6px';
  wrap.appendChild(lb3);

  const vidIn = document.createElement('input');
  vidIn.type = 'text';
  vidIn.placeholder = 'https://...mp4';
  vidIn.style.cssText = 'width:100%;padding:10px;border:1px solid var(--border);border-radius:6px;font-size:14px;background:var(--soft);color:var(--text);';
  wrap.appendChild(vidIn);

  const row = el('div',''};
  wrap.appendChild(row);

  app.appendChild(wrap);
}
