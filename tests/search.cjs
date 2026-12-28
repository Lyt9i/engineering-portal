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
    const rod=page.locator("#demo-fields input").nth(1);
    await rod.fill("95");
    assert(await page.locator("#cutaway").isHidden());
    assert(await page.locator("#demo-open").isDisabled());
    await rod.fill("50");
    await page.click("#demo-open");
    const modelRod=page.locator("#model-form input[type=number]").nth(1);
    await modelRod.fill("95");
    assert.equal(await page.innerText("#result"),"Проверьте ввод");
    assert(await page.locator("#check-current").isDisabled());
    await modelRod.fill("50");
    await page.click('[data-tab="verify"]');
    await page.click("#check-current");
    assert.match(await page.innerText("#verdict"),/Формат корректен/);
    await page.fill("#filename","абв");
    assert.equal(await page.innerText("#verdict"),"");
    await nav("Расчёты");
    const calcButton=name=>page.locator("#calculators").getByRole("button",{name,exact:true}).click();
    await calcButton("Масса листа");
    const length=page.locator("#calculators input").first();
    await length.fill("3000");
    await calcButton("Перевод единиц");
    await page.getByLabel("Поменять единицы местами").click();
    assert.match(await page.innerText(".calc-answer"),/0,1 МПа/);
    await calcButton("Масса листа");
    assert.equal(await length.inputValue(),"3000");
    assert.match(await page.innerText(".calc-answer"),/117,75 кг/);
    await nav("Главная");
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
    await nav("Главная");
    await page.locator("#quick").getByRole("button",{name:/Гидравлика/}).click();
    const launch=page.getByRole("link",{name:"Запустить редактор"});
    assert.equal(await launch.getAttribute("href"),"https://lyt9i.github.io/cuberpress-hydro/");
    assert.equal(await launch.getAttribute("target"),"_blank");
    for(const term of ["Куберпресс Гидро","Cuberpress Hydro","гидросхемы"]){
      await nav("Главная");
      await q.click();
      await q.fill(term);
      await q.press("Enter");
      await checkClosed();
      assert(await launch.isVisible());
    }
    await page.setViewportSize({width:375,height:780});
    await page.click("#menu");
    await nav("Гидравлика");
    assert(await launch.isVisible());
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.click("#menu");
    assert(await page.locator("#navigation button:focus").count());
    await page.keyboard.press("Escape");
    assert(await page.locator("#menu:focus").count());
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
    await picker.getByLabel("Вид комплектующих",{exact:true}).selectOption({label:"Наружные стопорные кольца"});
    assert.equal(await picker.locator("#diam").inputValue(),"50");
    await picker.getByLabel("Вид комплектующих",{exact:true}).selectOption({label:"Внутренние стопорные кольца"});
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
    await q.click();
    await page.keyboard.insertText("10549");
    await page.keyboard.press("Enter");
    await part("family").waitFor();
    assert.match(await part("dims").textContent(),/2,8 \/ 1,6 \/ 1,0/);
    for(const bad of ["0","-12","12а","2,2","12.5.1"]){
      await part("diam").fill(bad);
      assert(await part("copy").isDisabled());
    }
    await part("diam").fill("");
    assert.match(await part("calc").textContent(),/укажите/);
    await part("diam").fill("12");
    assert.match(await part("calc").textContent(),/9,8 мм/);
    await part("side").selectOption("inner");
    assert.match(await part("calc").textContent(),/12,7 мм/);
    await part("size").selectOption({label:"0,5"});
    await part("diam").fill("5,99");
    assert(await part("copy").isDisabled());
    assert.match(await part("groove").textContent(),/f = —/);
    await part("diam").fill("6");
    assert.match(await part("groove").textContent(),/f = 2,0/);
    await part("variants").locator('[value=narrow]').click();
    assert.match(await part("groove").textContent(),/f = 1,0/);
    await part("verify").click();
    await part("mark").waitFor();
    assert.equal(await part("pages").inputValue(),"3");
    await page.keyboard.press("Escape");
    await part("family").selectOption("3");
    await part("size").selectOption({label:"5"});
    await part("side").selectOption("outer");
    assert.equal(await part("size").inputValue(),"");
    assert(await part("verify").isDisabled());
    await part("all").click();
    await part("list").locator("button").last().click();
    assert(await part("copy").isDisabled());
    assert.match(await part("hint").textContent(),/две строки/);
    await part("family").selectOption("7");
    await part("starts").fill("2");
    assert.match(await part("groove").textContent(),/f = 12/);
    assert.match(await part("dims").textContent(),/d − 5,2/);
    await part("leadScan").click();
    await part("mark").waitFor();
    assert.match(await part("scanTitle").textContent(),/Шаг 8 мм/);
    await page.keyboard.press("Escape");
    for(const bad of ["","0","2,5","13"]){
      await part("starts").fill(bad);
      assert(await part("copy").isDisabled());
      assert.match(await part("groove").textContent(),/f = —/);
    }
    assert.deepEqual(errors,[]);
    console.log("OK — смена раздела, фоновый ввод, номер чертежа, /, стрелки, Esc, Enter и мобильный поиск");
  }finally{await browser.close();}
}
test().catch(error=>{console.error(error);process.exitCode=1;});
