"use strict";

async function readScreenshot(file) {
  if (!["image/png","image/jpeg","image/webp"].includes(file.type)) throw Error();
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1, 1800 / img.naturalWidth, 1800 / img.naturalHeight);
    const canvas = node("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/webp", 0.92);
  } finally {
    URL.revokeObjectURL(url);
  }
}
function pictures(s) {
  return s.images.map((image,i)=>({src:image,label:s.captions?.[i]||s.title}));
}
function gallery(images,index) {
  const d=el("gallery");
  function show(i) {
    index=(i+images.length)%images.length;
    el("photo").src=photoURL(images[index].src);
    el("photo").alt=el("caption").textContent=images[index].label;
    el("position").textContent=(index+1)+" / "+images.length;
    for(const name of ["previous","next"]) el(name).disabled=images.length===1;
  }
  el("previous").onclick=()=>show(index-1);
  el("next").onclick=()=>show(index+1);
  el("close-photo").onclick=()=>d.close();
  d.onkeydown=e=>{
    if(e.key==="ArrowLeft") show(index-1);
    if(e.key==="ArrowRight") show(index+1);
  };
  show(index);d.showModal();
}
async function addPhotos(s,files) {
  if (!files.length || loadingSteps.has(s)) return;
  if (!editing) return;
  loadingSteps.add(s);
  const failed=[];
  try {
    for(const file of files) {
      try {s.images.push(await readScreenshot(file));}
      catch {failed.push(file.name);}
    }
    if (failed.length<files.length && data.topics.some(t=>t.steps.includes(s))) save();
  } finally {loadingSteps.delete(s);editTopic();readTopic();}
  if(failed.length) alert("Не удалось открыть файлы "+failed.join(", "));
}
