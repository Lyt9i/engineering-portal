// Запуск из корня портала с Playwright и необязательной переменной BROWSER_PATH.
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const path=require("node:path");
const {pathToFileURL}=require("node:url");
const {rows,extraFaces,threads,cone}=require("../modules/components/seals/gost-9833-73/data.json");

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH});
  try{
    const p=await browser.newPage({offline:true,viewport:{width:1440,height:940}});
    p.setDefaultTimeout(8000);
    const errors=[];
    p.on("pageerror",e=>errors.push(e.message));
    p.on("console",m=>{if(m.type()==="error")errors.push(m.text())});
    const get=s=>p.locator("#components "+s);
    const tab=(id,n)=>get("#"+id+" button").nth(n).click();
    const size=get("#size"),code=get("#code");
    await p.goto(pathToFileURL(path.resolve("index.html")).href);
    const query=p.locator("#query");
    await query.click();
    await query.fill("9833");
    await p.locator("#matches").waitFor();
    await query.press("ArrowDown");
    await query.press("Enter");
    assert.equal(await code.innerText(),"050-056-36");
    assert.equal(await get("#section option").count(),7);
    await get("#joint").selectOption("1");
    assert.match(await get("#dims").innerText(),/55,6 H9/);
    await get("#verify").click();
    await get("#printed").evaluate(img=>img.decode());
    await get("#mark").waitFor();
    await p.keyboard.press("Escape");
    for(const bad of ["","abc","51,37","-1"]){
      await size.fill(bad);
      assert(await get("#work").isHidden());
      assert(await get("#copy").isDisabled());
    }
    await size.fill("3.5");
    assert.equal(await code.innerText(),"003,5-006,5-19");
    await size.press("ArrowDown");
    assert.equal(await size.inputValue(),"3");
    await tab("modes",1);
    await size.fill("49");
    await get("#section").selectOption("3.6");
    assert.equal(await code.innerText(),"050-056-36");
    await get("#all").click();
    assert.equal(await get("#catalog tbody tr").count(),560);
    await get("#sort").selectOption("8,5");
    assert.equal(await get("#catalog tbody tr").count(),47);
    await get("#filter").fill("500-515-85");
    await get("#catalog tbody button").click();
    assert.equal(await code.innerText(),"500-515-85");
    await tab("modes",2);
    await size.fill("070-080-58");
    await tab("views",2);
    assert(await get("#expand").isDisabled());
    assert.match(await get("#verify").innerText(),/16/);
    await tab("views",0);
    await p.locator("#theme").click();
    await p.setViewportSize({width:390,height:844});
    // На узком экране проверяем все обозначения и оба типа соединений.
    async function checkCodes(list){
      const bad=await size.evaluate((input,codes)=>{
        const root=input.getRootNode();
        return codes.filter(code=>{
          input.value=code;
          input.dispatchEvent(new Event("input"));
          const detail=root.getElementById("work");
          return root.getElementById("code").textContent!==code||detail.hidden||
            /NaN|undefined|Infinity|null/.test(detail.innerHTML);
        });
      },list.map(r=>r.code));
      assert.deepEqual(bad,[]);
    }
    for(const kind of [0,1]){
      await tab("kinds",kind);
      for(const joint of ["0","1"]){
        await get("#joint").selectOption(joint);
        await checkCodes(rows);
      }
    }
    await tab("kinds",2);
    await checkCodes([...rows,...extraFaces]);
    await size.fill("030-034-19");
    await get("#verify").click();
    await get("#printed").evaluate(img=>img.decode());
    await get("#mark").waitFor();
    assert.equal(await get("#mark").evaluate(e=>e.style.left),"50%");
    await p.keyboard.press("Escape");
    await tab("kinds",3);
    for(const r of cone){
      await size.selectOption(String(r.section));
      assert.match(await get("#dims").innerText(),/45°/);
    }
    await tab("kinds",4);
    for(const r of threads){
      await size.selectOption(r.m);
      assert.equal(await code.innerText(),r.code);
    }
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    assert.deepEqual(errors,[]);
    console.log("ГОСТ 9833-73 — проверены поиск, 560 колец, посадки, сканы, обе темы и мобильный вид.");
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});

