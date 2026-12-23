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
    assert.deepEqual(errors,[]);
    console.log("OK — смена раздела, фоновый ввод, номер чертежа, /, стрелки, Esc, Enter и мобильный поиск");
  }finally{await browser.close();}
}
test().catch(error=>{console.error(error);process.exitCode=1;});
