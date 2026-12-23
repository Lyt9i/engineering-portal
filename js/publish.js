"use strict";

// Снимок читается по одному коммиту. При смене ветки между запросами
// файлы по-прежнему принадлежат одной версии.
async function currentPage(key,ref="main"){
  const commit=await github(key,"/commits/"+encodeURIComponent(ref));
  const sha=commit.sha,tree=commit.commit.tree.sha;
  const listing=await github(key,"/git/trees/"+tree+"?recursive=1");
  if(listing.truncated)throw Error("GitHub вернул неполное дерево файлов. Обновление остановлено.");
  const blobs=new Map(listing.tree.filter(t=>t.type==="blob").map(t=>[t.path,t.sha]));
  async function text(path){
    if(!blobs.has(path))throw Error("В этой версии нет "+path);
    return github(key,"/git/blobs/"+blobs.get(path),{raw:true});
  }
  let guide;
  if(blobs.has("data/settings.json")){
    guide=await GuideStore.read(text);
    for(const path of GuideStore.photos(guide)){
      GuideStore.safePhoto(path);
      if(!blobs.has(path))throw Error("В версии отсутствует снимок "+path);
      if(photoCache.has(path))continue;
      const blob=await github(key,"/git/blobs/"+blobs.get(path));
      if(blob.encoding!=="base64"||!blob.content)throw Error("Не удалось прочитать снимок.");
      const ext=path.split(".").pop();
      photoCache.set(path,"data:image/"+(ext==="jpg"?"jpeg":ext)+";base64,"+blob.content.replace(/\s/g,""));
    }
  }else{
    // Старые версии хранили весь справочник в одном блоке HTML.
    if(ref==="main")throw Error("В main нет файлов версии 3. Обновите страницу после публикации.");
    const oldHTML=await text("index.html");
    const block=oldHTML.match(/<script\b[^>]*\bid=["']guide-data["'][^>]*>([\s\S]*?)<\/script>/i);
    guide=JSON.parse(block?.[1]||"null");
    if(!guide?.edition||!guide.equipment?.length||!Array.isArray(guide.topics))throw Error("В этой версии нет данных памятки.");
  }
  return {sha,tree,guide};
}

async function extractPhotos(next){
  const files=new Map();
  for(const topic of next.topics){
    for(const step of topic.steps){
      for(const [i,src] of step.images.entries()){
        if(!src.startsWith("data:")){GuideStore.safePhoto(src);continue;}
        const match=/^data:image\/(webp|jpeg|png);base64,([A-Za-z0-9+/=]+)$/.exec(src);
        if(!match)throw Error("Неподдерживаемый формат снимка.");
        const bytes=Uint8Array.from(atob(match[2]),x=>x.charCodeAt(0));
        const digest=new Uint8Array(await crypto.subtle.digest("SHA-256",bytes));
        const id=Array.from(digest.slice(0,10),b=>b.toString(16).padStart(2,"0")).join("");
        const ext=match[1]==="jpeg"?"jpg":match[1];
        const path=GuideStore.safePhoto("Файлы/Инструкции/"+topic.id+"/"+id+"."+ext);
        files.set(path,match[2]);
        photoCache.set(path,src);
        step.images[i]=path;
      }
    }
  }
  return files;
}

async function publishFiles(editor,draft){
  const {key,sha,tree}=editor;
  const head=await github(key,"/git/ref/heads/main");
  if(head.object.sha!==sha)throw Error("Версия на GitHub изменилась. Скачайте HTML с правками и войдите снова для сверки.");
  const guide=structuredClone(draft);
  const photos=await extractPhotos(guide);
  const original=GuideStore.split(editor.guide);
  const files=Object.entries(GuideStore.split(guide)).filter(([path,text])=>original[path]!==text);
  const mirror=GuideStore.mirrorSource(guide,await collectPhotos(guide));
  files.push([GuideStore.mirror,mirror]);
  const post=(path,payload,method="POST")=>github(key,path,{method,body:JSON.stringify(payload)});
  const changes=[];
  async function add(path,content,encoding){
    const object=await post("/git/blobs",{content,encoding});
    changes.push({path,mode:"100644",type:"blob",sha:object.sha});
  }
  for(const [path,content] of photos)await add(path,content,"base64");
  for(const [path,content] of files)await add(path,content,"utf-8");
  const next=await post("/git/trees",{base_tree:tree,tree:changes});
  const commit=await post("/git/commits",{tree:next.sha,parents:[sha],message:"Обновить инженерную памятку"});
  // Только fast-forward. При гонке с другим редактором ветка не перезаписывается.
  await post("/git/refs/heads/main",{sha:commit.sha,force:false},"PATCH");
  return {sha:commit.sha,tree:next.sha,guide};
}
