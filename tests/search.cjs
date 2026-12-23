// Проверка фоновой подстановки, ручного поиска и переходов в локальной копии.
const assert=require("node:assert/strict");
const path=require("node:path");
const {pathToFileURL}=require("node:url");
const {chromium}=require("playwright");

async function test(){
  const browser=await chromium.launch(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{});
  try{
    const page=await browser.newPage({offline:true});
    const errors=[];
    page.on("pageerror",error=>errors.push(error.message));
    page.setDefaultTimeout(5000);
    await page.goto(pathToFileURL(path.resolve(__dirname,"../index.html")).href);
    const q=page.locator("#query"),results=page.locator("#matches");
    const nav=name=>page.locator("#navigation").getByRole("button",{name,exact:true}).click();
    async function checkClosed(){
      assert.equal(await q.inputValue(),"");
      assert(await results.isHidden());
    }
    for(const name of ["Обозначения","EasyPDM","SOLIDWORKS","Главная"]){
      await nav(name);
      await checkClosed();
      await q.evaluate(input=>{
        for(const type of ["input","change"]){
          input.value="0000.0000";
          input.dispatchEvent(new Event(type,{bubbles:true}));
        }
      });
      await checkClosed();
    }
    await page.keyboard.press("/");
    assert(await q.isEditable());
    await page.keyboard.type("0000.0000");
    assert(await results.isVisible());
    await page.keyboard.press("ArrowDown");
    assert(await results.locator("button:focus").count());
    await page.keyboard.press("ArrowUp");
    assert(await q.isEditable());
    await page.keyboard.press("Escape");
    await checkClosed();
    await q.fill("EasyPDM");
    await page.keyboard.press("Enter");
    await checkClosed();
    assert(await page.locator("#pdm").isVisible());
    await page.setViewportSize({width:375,height:780});
    await q.click();
    await page.keyboard.insertText("13942");
    await results.locator("button").first().click();
    await page.locator("#components #diam").waitFor();
    await checkClosed();
    const picker=page.locator("#components");
    assert.match(await picker.locator("#info").innerText(),/46,75…47,00/);
    await q.click();
    await page.keyboard.insertText("13943");
    await page.keyboard.press("Enter");
    await picker.getByRole("heading",{name:"Внутренние стопорные кольца"}).waitFor();
    await checkClosed();
    assert.match(await picker.locator("#info").innerText(),/53,00…53,30/);
    await picker.locator("#diam").fill("51");
    assert(await picker.locator("#board").isHidden());
    assert(await picker.locator("#copy").isDisabled());
    assert.deepEqual(await picker.locator("#empty button").allTextContents(),["⌀ 50 мм","⌀ 52 мм"]);
    await picker.locator("#diam").fill("30");
    assert.equal(await picker.locator("#name").textContent(),"Кольцо А30 ГОСТ 13943-86");
    await picker.locator("#steel").selectOption({index:1});
    assert.equal(await picker.locator("#name").textContent(),"Кольцо В30.60С2А.Кд6.хр ГОСТ 13943-86");
    await picker.locator("#verify").click();
    await picker.locator("#mark").waitFor();
    assert.equal(await picker.locator("#pages").inputValue(),"4");
    await page.keyboard.press("Escape");
    await picker.locator("summary").click();
    await picker.locator("#notes").click();
    assert.equal(await picker.locator("#pages").inputValue(),"8");
    await page.keyboard.press("Escape");
    await picker.locator("nav").getByText(/13942/).click();
    assert.equal(await picker.locator("#diam").inputValue(),"50");
    await picker.locator("nav").getByText(/13943/).click();
    assert.equal(await picker.locator("#diam").inputValue(),"30");
    await q.click();
    await page.keyboard.insertText("23360");
    await page.keyboard.press("Enter");
    await picker.getByRole("heading",{name:"Призматические шпонки"}).waitFor();
    await checkClosed();
    const part=id=>picker.locator("#"+id);
    for(const s of ["","-2","5,99","500.1","12а"]){
      await part("diam").fill(s);
      assert(await part("board").isHidden());
      assert(await part("copy").isDisabled());
    }
    for(const [d,b] of [["6","2"],["8","2"],["8,01","3"],["50","14"],["50.1","16"],["95","25"],["500","100"],["30","8"]]){
      await part("diam").fill(d);
      assert.equal(await part("section").inputValue(),b);
      assert(await part("copy").isDisabled());
    }
    await part("section").selectOption("7");
    assert(await part("restricted").isVisible());
    await part("diam").fill("60");
    assert(await part("restricted").isHidden());
    await part("length").selectOption("100");
    assert.equal(await part("name").textContent(),"Шпонка 18×11×100 ГОСТ 23360-78");
    await part("form").selectOption("2");
    assert.equal(await part("name").textContent(),"Шпонка 2–18×11×100 ГОСТ 23360-78");
    assert.equal(await part("hubValue").textContent(),"64,4");
    for(const [d,shaft,hub,tol] of [
      ["6","4,8","7,0","0,1"],["52","46,0","56,3","0,2"],
      ["52,25","46,25","56,55","0,2"],["500","469,0","519,5","0,3"]
    ]){
      await part("diam").fill(d);
      assert.doesNotMatch(await part("longitudinal").textContent(),/d\s*=|⌀/);
      assert.equal(await part("sectionDiameter").textContent(),"⌀ "+d);
      assert.equal(await part("shaftValue").textContent(),shaft);
      assert.equal(await part("hubValue").textContent(),hub);
      assert.equal(await part("shaftDeviation").textContent(),"−"+tol);
      assert.equal(await part("hubDeviation").textContent(),"+"+tol);
    }
    await picker.locator('[data-page="8"]').click();
    await part("printed").waitFor();
    assert.equal(await part("pages").inputValue(),"8");
    await page.keyboard.press("Escape");
    await part("diam").fill("60");
    for(const [fit,field] of [["normal","0 / −0,043"],["free","+0,120 / +0,050"],["tight","−0,018 / −0,061"]]){
      await part("fit").selectOption(fit);
      assert((await part("dims").textContent()).includes(field));
    }
    await part("all").click();
    assert.equal(await picker.locator("#list tr").count(),28);
    await picker.locator("#list button").last().click();
    assert.equal(await part("diam").inputValue(),"500");
    await part("verify").click();
    await part("mark").waitFor();
    assert.equal(await part("pages").inputValue(),"7");
    await page.keyboard.press("Escape");
    assert.deepEqual(errors,[]);
    console.log("OK — смена раздела, фоновый ввод, номер чертежа, /, стрелки, Esc, Enter и мобильный поиск");
  }finally{await browser.close();}
}
test().catch(error=>{console.error(error);process.exitCode=1;});
