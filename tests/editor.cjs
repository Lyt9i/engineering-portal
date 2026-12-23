// Изолированный браузерный тест. Все запросы перехватываются до обращения к сети.
const {chromium}=require("playwright");
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const store=require("../js/data.js");
const root=path.join(__dirname,"..");
const read=name=>fs.readFileSync(path.join(root,name));
const url="https://lyt9i.github.io/engineering-portal/";
const mockKey="github_pat_"+"simulation";
async function test(){
  const initial=await store.read(p=>read(p).toString());
  const photo=store.photos(initial)[0];
  const old=structuredClone(initial);
  old.topics[0].name="Старая инструкция";
  const objects=new Map();
  function blob(contents){
    const sha=String(objects.size+1).padStart(40,"0");
    objects.set(sha,Buffer.from(contents));return sha;
  }
  const oldHTML='<script type="application/json" id="guide-data">'+JSON.stringify(old)+'</script>';
  const mainFiles=new Map([...store.paths,...store.photos(initial)].map(p=>[p,blob(read(p))]));
  const trees=new Map([["tree1",mainFiles],["oldTree",new Map([["index.html",blob(oldHTML)]])]]);
  const commits=new Map([["old","oldTree"],["start","tree1"]]);
  let head="start",writes=0,race=false;
  const errors=[];
  const browser=await chromium.launch(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{});
  try{
    const p=await browser.newPage({serviceWorkers:"block"});
    p.setDefaultTimeout(7500);
    p.on("pageerror",err=>errors.push(err.message));
    p.on("dialog",d=>d.accept());
    await p.route("**/*",async route=>{
      const req=route.request(),u=new URL(req.url());
      const reply=(body,status=200,raw=false)=>route.fulfill({status,headers:{
        "access-control-allow-origin":"*","content-type":raw?"text/plain":"application/json"
      },body:raw?body:JSON.stringify(body)});
      try{
        if(req.url().startsWith(url)){
          assert(!req.headers().authorization);
          const file=decodeURIComponent(u.pathname.slice(new URL(url).pathname.length))||"index.html";
          assert(!file.includes(".."));
          return route.fulfill({path:path.join(root,file)});
        }
        assert.equal(u.host,"api.github.com");
        if(u.pathname==="/user")return reply({login:"DemoEditor"});
        const endpoint=u.pathname.replace(/^\/repos\/Lyt9i\/engineering-portal/,"");
        if(endpoint==="/commits")return reply([...commits.keys()].reverse().map(sha=>({
          sha,commit:{author:{date:"2026-12-23",name:"Test"},message:"Версия "+sha}
        })));
        assert.equal(req.headers().authorization,"Bearer "+mockKey);
        if(!endpoint)return reply({permissions:{push:true}});
        const id=endpoint.split("/").pop();
        if(endpoint.startsWith("/commits/")){
          const sha=id==="main"?head:id;
          return reply({sha,commit:{tree:{sha:commits.get(sha)}}});
        }
        if(endpoint.startsWith("/git/trees/"))return reply({tree:[...trees.get(id)].map(([path,sha])=>({path,sha,type:"blob"}))});
        if(endpoint.startsWith("/git/blobs/")){
          const buf=objects.get(id);
          if(req.headers().accept.includes("raw"))return reply(buf.toString(),200,true);
          return reply({encoding:"base64",content:buf.toString("base64")});
        }
        if(endpoint==="/git/ref/heads/main")return reply({object:{sha:head}});
        const b=req.postDataJSON();
        assert(!JSON.stringify(b).includes(mockKey));
        if(endpoint==="/git/blobs"){
          const content=Buffer.from(b.content,b.encoding);
          assert(!content.includes(mockKey));
          return reply({sha:blob(content)},201);
        }
        if(endpoint==="/git/trees"){
          assert.equal(b.base_tree,commits.get(head));
          const t=new Map(trees.get(b.base_tree));
          for(const change of b.tree){
            assert(!change.path.endsWith("index.html"));
            t.set(change.path,change.sha);
          }
          const sha="tree-"+trees.size;trees.set(sha,t);return reply({sha},201);
        }
        if(endpoint==="/git/commits"){
          assert.deepEqual(b.parents,[head]);
          const sha="revision-"+trees.size;
          commits.set(sha,b.tree);return reply({sha},201);
        }
        if(endpoint==="/git/refs/heads/main"){
          assert.equal(req.method(),"PATCH");assert.equal(b.force,false);
          if(race)return reply({},422);
          head=b.sha;writes++;return reply({object:{sha:head}});
        }
        throw Error(endpoint);
      }catch(e){errors.push(e.message);return reply({},500);}
    });
    const login=async()=>{
      await p.click("#edit-mode");await p.fill("#github-key",mockKey);
      await p.click("#confirm-login");await p.locator("#publish").waitFor();
    };
    const nav=n=>p.locator("#navigation").getByRole("button",{name:n,exact:true}).click();
    await p.goto(url);await login();
    await nav("История изменений");await p.getByText("Восстановить содержимое").first().click();
    await p.waitForFunction(()=>document.querySelector("#save-state").textContent.includes("восстановлены"));
    await nav("EasyPDM");assert.equal(await p.getByLabel("Название инструкции").inputValue(),old.topics[0].name);
    await p.click("#undo");
    assert.equal(await p.getByLabel("Название инструкции").inputValue(),initial.topics[0].name);
    const title="Тест <проверка> — 1";
    await p.getByLabel("Название инструкции").fill(title);
    const count=await p.locator(".thumb").count();
    await p.locator('#topic-editor input[type=file]').first().setInputFiles({name:"shot.webp",mimeType:"image/webp",buffer:read(photo)});
    await p.locator(".thumb").nth(count).waitFor();
    await p.click("#edit-mode");await p.click("#publish");
    await p.waitForFunction(()=>document.querySelector("#save-state").textContent.includes("записаны"));
    const result=trees.get(commits.get(head));
    const guide=await store.read(path=>objects.get(result.get(path)).toString());
    assert.equal(guide.topics[0].name,title);
    assert.equal(guide.author,"DemoEditor");
    assert.equal(result.get("data/equipment.json"),mainFiles.get("data/equipment.json"));
    assert.equal(result.get("data/macros.json"),mainFiles.get("data/macros.json"));
    const newPath=guide.topics[0].steps[0].images.at(-1);
    assert(result.has(newPath));assert(result.has(store.mirror));
    assert(!JSON.stringify(guide).includes("data:image/"));
    const photos=Object.fromEntries(store.photos(guide).map(p=>[p,"data:image/webp;base64,"+objects.get(result.get(p)).toString("base64")]));
    assert.equal(objects.get(result.get(store.mirror)).toString(),store.mirrorSource(guide,photos));
    await p.click("#sign-out");await p.reload();await login();await nav("EasyPDM");
    assert.equal(await p.getByLabel("Название инструкции").inputValue(),title);
    await p.getByLabel("Название инструкции").fill("Черновик");
    race=true;
    await p.click("#publish");await p.waitForFunction(()=>document.querySelector("#save-state").textContent.includes("защищена"));
    assert.equal(writes,1);
    await p.reload();await login();await nav("EasyPDM");
    assert.equal(await p.getByLabel("Название инструкции").inputValue(),"Черновик");
    assert(!await p.evaluate(k=>JSON.stringify(localStorage).includes(k),mockKey));
    await p.getByLabel("Название инструкции").fill("Другой черновик");
    head="start";
    await p.click("#publish");await p.waitForFunction(()=>document.querySelector("#save-state").textContent.includes("изменилась"));
    assert.equal(writes,1);
    assert.deepEqual(errors,[]);
    console.log("OK — вход, история старой версии, отмена, публикация со снимком, повторный вход, конфликты и черновик.");
  }finally{await browser.close();}
}
test().catch(error=>{console.error(error);process.exitCode=1;});
