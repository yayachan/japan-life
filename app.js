let luggageQuery='', luggageFilter='全部'; const modes=['託運','主要手提','個人物品','國際寄送','抵日購買','待決定'];
function initLuggage(){s.equipment??=[];s.flight??={airline:'星宇航空',fare:'待確認',checked:23,cabin:7,personal:'40×30×10',checkedCount:2,cabinSize:'56×36×23',checkedSize:158};s.bags.forEach(x=>{x.parent??='';x.status??=x.done?'已準備':'未準備';x.purchase??='待確認';x.intent??='考慮中';x.mode??=x.where==='日本買'?'抵日購買':x.where==='後援寄送'?'國際寄送':'待決定';});}
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,9);const kg=v=>Math.max(0,num(v));const mass=v=>kg(v).toFixed(2);const equipment=id=>s.equipment.find(x=>x.id===id);function chain(id){let a=[],seen=new Set();while(id&&!seen.has(id)){seen.add(id);let x=equipment(id);if(!x)break;a.unshift(x.name);id=x.parent}return a.join(' ＞ ')}function root(id){let seen=new Set(),x=equipment(id);while(x?.parent&&!seen.has(x.id)){seen.add(x.id);x=equipment(x.parent)}return x}function descendants(id){let out=new Set([id]);let changed=true;while(changed){changed=false;s.equipment.forEach(x=>{if(out.has(x.parent)&&!out.has(x.id)){out.add(x.id);changed=true}})}return out}function totals(id){let d=descendants(id),items=s.bags.filter(x=>d.has(x.parent)&&x.intent!=='不攜帶');return {weight:s.equipment.filter(x=>d.has(x.id)).reduce((a,x)=>a+kg(x.empty),0)+items.reduce((a,x)=>a+kg(x.kg)*kg(x.qty),0),count:items.length,packed:items.filter(x=>x.status==='已裝箱').length,unknown:items.filter(x=>!kg(x.kg)).length+s.equipment.filter(x=>d.has(x.id)&&!kg(x.empty)).length}}
function opts(path,value,choices){return `<select onchange="set('${path}',this.value,true)">${choices.map(([v,n])=>`<option value="${esc(v)}" ${v===value?'selected':''}>${esc(n)}</option>`).join('')}</select>`}function parentOpts(path,value,exclude=new Set()){return opts(path,value,[['','未分配／最外層'],...s.equipment.filter(x=>!exclude.has(x.id)).map(x=>[x.id,chain(x.id)])])}function addEquip(parent=''){let name=prompt('請輸入裝備／收納包名稱',parent?'新收納包':'新行李裝備');if(!name?.trim())return;s.equipment.push({id:uid(),parent,name:name.trim(),kind:parent?'收納包':'行李箱',empty:'',l:'',w:'',h:'',capacity:'',brand:'',laptop:'待確認',strap:'待確認',intent:parent?'確定攜帶':'考慮中',mode:'待決定',limit:'',note:'',photo:''});save();render()}function addItem(parent=''){let name=prompt('請輸入物品名稱');if(!name?.trim())return;s.bags.push({n:name.trim(),qty:1,kg:'',where:'待決定',box:'',done:false,parent,status:'未準備',purchase:'待確認',intent:'考慮中',mode:'待決定',voltage:'',battery:'',note:''});save();render()}function removeEquip(i){let x=s.equipment[i];if(!confirm('刪除此裝備？內部物品及收納包會移至上一層，不會刪除。'))return;s.equipment.forEach(y=>{if(y.parent===x.id)y.parent=x.parent});s.bags.forEach(y=>{if(y.parent===x.id)y.parent=x.parent});s.equipment.splice(i,1);save();render()}
async function photo(key,i,f){if(!f)return;try{let im=await createImageBitmap(f),c=document.createElement('canvas'),scale=Math.min(1,640/Math.max(im.width,im.height));c.width=Math.max(1,Math.round(im.width*scale));c.height=Math.max(1,Math.round(im.height*scale));c.getContext('2d').drawImage(im,0,0,c.width,c.height);let old=s[key][i].photo;s[key][i].photo=c.toDataURL('image/jpeg',.7);try{localStorage.setItem('japan-life-v1',JSON.stringify(s))}catch(e){s[key][i].photo=old;throw e}render()}catch{alert('照片無法儲存，可能空間不足，請先備份。')}}
function pic(key,i,x){return `${x.photo&&/^data:image\/(jpeg|png|webp);base64,/.test(x.photo)?`<img class="bagphoto" src="${esc(x.photo)}"><button onclick="set('${key}.${i}.photo','',true)">移除照片</button>`:''}<label>照片（自動壓縮）<input type="file" accept="image/*" onchange="photo('${key}',${i},this.files[0])"></label>`}function itemCard(x,i){let p=`bags.${i}.`;return `<details class="item" ${luggageQuery?'open':''}><summary>${esc(x.n)} × ${esc(x.qty)} · ${mass(kg(x.kg)*kg(x.qty))} kg · ${esc(x.status)}</summary><div class="tools"><button onclick="renameItem(${i})">✏️ 改名</button><button onclick="del('bags',${i})">刪除</button></div>${field('物品',p+'n',x.n)}<div class="grid">${field('數量',p+'qty',x.qty,'number')}${field('單件重量 kg',p+'kg',x.kg,'number')}</div><label>收納位置${parentOpts(p+'parent',x.parent)}</label><label>運送方式（有收納位置時依最外層）${select(p+'mode',x.mode,modes)}</label><label>攜帶意願${select(p+'intent',x.intent,['考慮中','確定攜帶','不攜帶'])}</label><label>購買狀態${select(p+'purchase',x.purchase,['待確認','已擁有','待購買','抵日購買'])}</label><label>打包進度${select(p+'status',x.status,['未準備','已準備','已裝箱'])}</label>${field('電壓／頻率',p+'voltage',x.voltage)}${field('鋰電池 Wh／限制',p+'battery',x.battery)}${field('原箱號／備註',p+'box',x.box)}${field('其他備註',p+'note',x.note)}${pic('bags',i,x)}<button onclick="del('bags',${i})">刪除物品</button></details>`}let openBags=new Set();function equipCard(x,seen=new Set()){if(seen.has(x.id))return '';seen=new Set([...seen,x.id]);let i=s.equipment.indexOf(x),p=`equipment.${i}.`,t=totals(x.id),limit=kg(x.limit)||(!x.parent?(x.mode==='託運'?kg(s.flight.checked):x.mode==='主要手提'?kg(s.flight.cabin):0):0),dims=[kg(x.l),kg(x.w),kg(x.h)].sort((a,b)=>b-a),max=(x.mode==='個人物品'?s.flight.personal:s.flight.cabinSize).split(/[×xX*]/).map(Number).sort((a,b)=>b-a),oversize=!x.parent&&dims.every(Boolean)&&(x.mode==='託運'?dims.reduce((a,b)=>a+b,0)>kg(s.flight.checkedSize):['個人物品','主要手提'].includes(x.mode)&&max.length===3&&dims.some((v,i)=>v>max[i]));return `<details class="equip" ${openBags.has(x.id)?'open':''} ontoggle="if(this.open)openBags.add('${x.id}');else openBags.delete('${x.id}')"><summary> ${x.parent?'📦':'🧳'} ${esc(x.name)} · ${mass(t.weight)} kg · ${t.packed}/${t.count} 已裝箱</summary><div class="tools"><button onclick="renameEquip(${i})">✏️ 改名</button><button onclick="removeEquip(${i})">刪除</button></div>${limit?`<progress max="${limit}" value="${t.weight}"></progress><p class="${t.weight>limit?'danger':''}">${t.weight>limit?'超重':'剩餘'} ${mass(Math.abs(limit-t.weight))} kg</p>`:''}${oversize?'<p class="danger">尺寸超出設定限制</p>':''}${t.unknown?`<p class="muted">${t.unknown} 筆重量未填或為零，總重僅為暫估</p>`:''}<details><summary>裝備設定</summary>${field('名稱',p+'name',x.name)}${field('品牌',p+'brand',x.brand)}${select(p+'kind',x.kind,['行李箱','後背包','斜背包','電腦包','收納包','夾層','其他'])}<label>上層位置${parentOpts(p+'parent',x.parent,descendants(x.id))}</label><label>運送方式${select(p+'mode',x.mode,modes)}</label><label>攜帶意願${select(p+'intent',x.intent,['考慮中','確定攜帶','不攜帶'])}</label><div class="grid">${field('空包 kg',p+'empty',x.empty,'number')}${field('自訂重量上限 kg',p+'limit',x.limit,'number')}${field('長 cm',p+'l',x.l,'number')}${field('寬 cm',p+'w',x.w,'number')}${field('高 cm',p+'h',x.h,'number')}${field('容量 L',p+'capacity',x.capacity,'number')}</div><label>筆電夾層${select(p+'laptop',x.laptop,['待確認','有','無'])}</label><label>拉桿固定帶${select(p+'strap',x.strap,['待確認','有','無'])}</label>${field('備註',p+'note',x.note)}${pic('equipment',i,x)}<button onclick="removeEquip(${i})">刪除裝備</button></details>${s.equipment.filter(y=>y.parent===x.id).map(y=>equipCard(y,seen)).join('')}${s.bags.map((y,j)=>y.parent===x.id?itemCard(y,j):'').join('')}<div class="line"><button onclick="addEquip('${x.id}')">＋子收納包</button><button onclick="addItem('${x.id}')">＋物品</button></div></details>`}
function luggage(){initLuggage();let roots=s.equipment.filter(x=>!x.parent||!equipment(x.parent)),active=roots.filter(x=>x.intent!=='不攜帶'),checked=active.filter(x=>x.mode==='託運'),cabin=active.filter(x=>x.mode==='主要手提'),personal=active.filter(x=>x.mode==='個人物品'),f=s.flight;let filtered=s.bags.map((x,i)=>({x,i})).filter(({x})=>`${x.n} ${chain(x.parent)} ${x.box}`.toLowerCase().includes(luggageQuery.toLowerCase())&&(luggageFilter==='全部'||(luggageFilter==='未分配'?!x.parent:luggageFilter==='尚未打包'?x.status!=='已裝箱':luggageFilter==='待購買'?x.purchase==='待購買':(root(x.parent)?.mode||x.mode)===luggageFilter)));return `<section><b>行李總覽</b><p>託運 ${checked.length}/${f.checkedCount} 件 · ${mass(checked.reduce((a,x)=>a+totals(x.id).weight,0))} kg</p><p>主要手提 ${cabin.length}/1 件 · ${mass(cabin.reduce((a,x)=>a+totals(x.id).weight,0))} kg</p><p>個人物品 ${personal.length}/1 件</p>${checked.length>num(f.checkedCount)||cabin.length>1||personal.length>1?'<p class="danger">件數超出設定</p>':''}<p class="muted">含考慮中裝備；重量未填不代表零重量。規定須依實際機票及航空公司確認。</p><details><summary>航空公司與票種設定</summary>${field('航空公司','flight.airline',f.airline)}${field('票種','flight.fare',f.fare)}<div class="grid">${field('託運件數','flight.checkedCount',f.checkedCount,'number')}${field('每件託運 kg','flight.checked',f.checked,'number')}${field('主要手提 kg','flight.cabin',f.cabin,'number')}${field('託運三邊合計 cm','flight.checkedSize',f.checkedSize,'number')}</div>${field('主要手提尺寸 cm（長×寬×高）','flight.cabinSize',f.cabinSize)}${field('個人物品尺寸 cm','flight.personal',f.personal)}</details></section><section><b>搜尋與篩選</b><input placeholder="搜尋物品或收納位置" value="${esc(luggageQuery)}" onchange="luggageQuery=this.value;render()"><select onchange="luggageFilter=this.value;render()">${['全部','未分配','尚未打包','待購買',...modes].map(v=>`<option ${v===luggageFilter?'selected':''}>${v}</option>`).join('')}</select>${luggageQuery||luggageFilter!=='全部'?filtered.map(({x,i})=>`<p class="muted">${esc(chain(x.parent)||'未分配')}</p>${itemCard(x,i)}`).join('')||'沒有符合物品':''}</section><section><b>行李裝備庫／收納樹</b><p class="muted">展開裝備即可新增任意層級收納包，修改上層位置可整包移動。</p><button onclick="addEquip()">＋新增行李裝備</button>${roots.map(x=>equipCard(x)).join('')}</section><section><b>尚未分配物品</b><p class="muted">舊版物品與原箱號備註保留在這裡，可自行分配。</p><button onclick="addItem()">＋新增物品</button>${s.bags.map((x,i)=>!x.parent||!equipment(x.parent)?itemCard(x,i):'').join('')}</section>`}

const names=['首頁','簽證文件','赴日倒數','任務清單','工作比較','住宿比較','初期資金','每月收支','行李管理','採買清單','行政手續','銀行與門號','搬家寄送','健康與醫療','生活避雷手冊','設定與備份','資金分配'];
const groups={1:['確認官方領證公告及休所日','準備申請時護照正本','準備受理・領證憑單','領證後核對姓名、護照號碼、有效期限','備份護照與簽證','確認最晚入境日（以簽證為準）'],3:['12/18 山崎面試：確認薪資、宿舍、合約','詢問其他代辦及獨立衛浴職缺','確認工作、住宿、入職及發薪日期','確認簽證有效期後訂機票','安排牙齒檢查','確認台灣帳務、手機及保險','出發前14天：試裝行李、換匯、備份文件','入境：確認在留卡、海關及入住','工作後：核對薪資單與扣款','轉職：確認離職、保險與住宿銜接','搬家：辦理住址變更','暫時回台：確認再入國手續','回台前：退租、解約、稅務、寄行李','回台後：確認年金及稅務後續資格'],9:['日本買：吹風機','日本買：寢具（先確認宿舍）','日本買：清潔用品、浴室拖鞋、洗澡提籃','待確認：咖波電煮鍋 ¥/NT$999（台幣）','秋冬：電熱毯'],10:['確定住址後14天內辦理住址登記','確認 My Number 通知及申請方式','確認公司社保或國保、年金適用方式','確認所得稅身分及扣繳','確認住民稅及搬家申報','離境前確認轉出及稅務代理需求'],11:['確認日本門號所需證件及付款方式','比較語音 SIM、eSIM、解約條件','確認銀行開戶資格及雇主協助','確認薪資指定銀行與海外匯款費'],12:['準備台灣後援箱','確認台日郵寄禁限寄品及費率','比較 EMS、航空及海運','跨城市搬家：確認宅急便及收件日期','回台前寄送非必要收藏'],13:['確認既有保單海外工作保障','確認海外醫療、意外與緊急救援','確認公司健保與年金加入日期','準備常備藥並查入境限制','記錄附近醫院及緊急聯絡人'],14:['宿舍：確認門禁、外宿、獨立淋浴、電器規定','租屋：確認初期費、短期解約、保證公司','食品：確認肉製品及植物檢疫','電器：確認100V、50/60Hz及原廠規格','職場：保存合約、工時及薪資單','緊急電話：警察110、消防救護119']};
const defaults={date:'2027-06-01',pay:'',fund:150000,reserve:30000,rate:.21,selected:0,lists:Object.fromEntries(Object.entries(groups).map(([k,v])=>[k,v.map(n=>({n,done:false,note:''}))])),jobs:[{name:'山崎安城廠',place:'愛知縣安城市',interview:'2026-12-18',salary:'',hours:'',contract:'聽說8個月，待確認',housing:'據網友分享雅房、大浴池、共用廚房；強制入住待確認',note:'同事評價正面（網友分享）；確認首次發薪、提前離職、門禁及電煮鍋'}],plans:[{name:'山崎員工宿舍',rent:5000,setup:10000,net:0,life:50000,months:8,note:'假設，非正式報價'},{name:'獨立衛浴公司宿舍',rent:20000,setup:30000,net:0,life:50000,months:6,note:'假設'},{name:'自租1K',rent:45000,setup:185000,net:0,life:50000,months:6,note:'初期費不含另列月租；假設'}],budget:['機票','加購行李','代辦費','住宿初期費','前兩月房租','前兩月食費','水電瓦斯','手機網路','交通','健保年金','家具家電寢具','生活用品','其他'].map((n,i)=>({n,p:[30000,10000,0,30000,10000,70000,10000,6000,20000,46000,20000,15000,10000][i],a:'',currency:'JPY',stage:'赴日初期',note:'暫估',paid:false})),ledger:[],bags:['護照文件','新筆電','常背包包','夏季衣物','3M牙線棒','蔓越莓錠（確認入境）','台灣茶包','泡麵（確認成分）','IKEA鯊魚大、小','咖波娃娃','小白熊','咖波電煮鍋（待確認）','冬衣'].map(n=>({n,qty:1,kg:0,where:'待決定',box:'',done:false}))};
let s;try{s=JSON.parse(localStorage.getItem('japan-life-v1'))||structuredClone(defaults)}catch{s=structuredClone(defaults)}let page=0;const $=id=>document.getElementById(id),esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),num=x=>Number(x)||0,fmt=x=>Math.round(x).toLocaleString('zh-TW');function save(){try{localStorage.setItem('japan-life-v1',JSON.stringify(s))}catch{alert('儲存失敗，請立即匯出備份')}}function set(path,v,refresh=false){let a=path.split('.'),o=s;while(a.length>1)o=o[a.shift()];o[a[0]]=v;save();if(refresh)render()}function field(label,path,value,type='text'){return type==='text'?`<label>${label}<textarea rows="1" class="autogrow" onchange="set('${path}',this.value,true)">${esc(value)}</textarea></label>`:`<label>${label}<input type="${type}" value="${esc(value)}" onchange="set('${path}',this.value,true)"></label>`}function select(path,value,opts){return `<select onchange="set('${path}',this.value,true)">${opts.map(x=>`<option ${x===value?'selected':''}>${esc(x)}</option>`).join('')}</select>`}function add(key,obj){(key.includes('.')?s.lists[key.split('.')[1]]:s[key]).push(obj);save();render()}function del(key,i){if(confirm('刪除這筆？')){(key.includes('.')?s.lists[key.split('.')[1]]:s[key]).splice(i,1);save();render()}}function go(i){if(page!==i){taskManage=false;taskSelected.clear()}page=i;render();window.scrollTo(0,0)}function days(a,b){return Math.max(0,Math.ceil((new Date(b+'T00:00:00')-new Date(a+'T00:00:00'))/86400000))}function today(){let d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}function list(k){return taskList(k)}function tw(v,c){return num(v)*(c==='JPY'?num(s.rate):1)}const uiOpen=new Map();let renderedPage=-1;
function namedAdd(key,obj,prop='n'){let n=prompt('請輸入名稱',obj[prop]||'');if(n===null||!n.trim())return;obj[prop]=n.trim();add(key,obj)}
function renameEquip(i){let n=prompt('修改裝備名稱',s.equipment[i].name);if(n?.trim())set(`equipment.${i}.name`,n.trim(),true)}
function renameItem(i){let n=prompt('修改物品名稱',s.bags[i].n);if(n?.trim())set(`bags.${i}.n`,n.trim(),true)}
function allDetails(open){document.querySelectorAll('#main details').forEach(d=>d.open=open);}
function compactPage(){let main=$('main');let cards=[...main.querySelectorAll(':scope > section')];let groupMap=new Map();function wrap(el,title,key){let d=document.createElement('details');d.className='compact';d.dataset.key=key;let sm=document.createElement('summary');sm.textContent=title;d.append(sm);el.before(d);d.append(el);return d}function group(title){if(groupMap.has(title))return groupMap.get(title);let d=document.createElement('details');d.className='category';d.dataset.key='group:'+title;let sm=document.createElement('summary');sm.textContent=title;d.append(sm);main.append(d);groupMap.set(title,d);return d}
if([4,5,6,7].includes(page)){let arr=page===4?s.jobs:page===5?s.plans:page===6?s.budget:s.ledger;let offset=page===6?2:page===7?1:0;cards.slice(offset).forEach((el,i)=>{let x=arr[i];if(!x)return;let title=page===4?x.name+' · '+(x.place||''):page===5?x.name:page===6?x.n+' · '+x.currency+' '+fmt(num(x.p)):x.date+' · '+x.n+' · '+x.currency+' '+fmt(num(x.amount));let d=wrap(el,title,'record:'+i);if(page===6||page===7)group(page===6?(x.stage||'未分類'):(x.date||'未填日期').slice(0,7)).append(d)});}
if(page===6||page===7){let btn=[...main.children].find(e=>e.tagName==='BUTTON');if(btn)main.append(btn)}
if(!groups[page]&&page!==0&&page!==2&&page!==15){let bar=document.createElement('div');bar.className='tools';bar.innerHTML='<button onclick="allDetails(true)">全部展開</button><button onclick="allDetails(false)">全部收合</button>';main.querySelector('h2').after(bar)}
main.querySelectorAll('details').forEach((d,i)=>{let key=page+':'+(d.dataset.key||'detail:'+i);if(uiOpen.has(key))d.open=uiOpen.get(key);d.addEventListener('toggle',()=>{if(d.isConnected)uiOpen.set(key,d.open)});});}
const homeGroups=[{label:'待辦任務',icon:'📋',pages:[1,3]},{label:'工作與住宿',icon:'💼',pages:[4,5]},{label:'資金管理',icon:'💰',pages:[6,7,16]},{label:'行李與採買',icon:'🧳',pages:[8,9,12]},{label:'行政與生活',icon:'🏛️',pages:[10,11]},{label:'生活手冊',icon:'📖',pages:[14]},{label:'健康與醫療',icon:'🩺',pages:[13]}];
function nav13(){let groups=[[0,1,2,3,4,5],[6,7,16],[8,9,12],[10,11,13,14],[15]],labels=['首頁','財務','行李','生活','設定'],icons=['<path d="M3 10l9-7 9 7v11h-6v-7H9v7H3z"/>','<rect x="3" y="5" width="18" height="15" rx="3"/><path d="M21 10h-6v5h6"/>','<rect x="5" y="6" width="14" height="15" rx="2"/><path d="M9 6V3h6v3M9 10v7m6-7v7"/>','<path d="M12 5v16M12 5Q6 2 2 5v14q5-3 10 2 5-5 10-2V5q-4-3-10 0"/>','<circle cx="12" cy="12" r="4"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4M5 5l3 3m8 8 3 3M5 19l3-3m8-8 3-3"/>'];let g=groups.findIndex(a=>a.includes(page));let sub=homeGroups.find(a=>a.pages.includes(page));let pages=[10,11,13,14].includes(page)?[10,11,13,14]:sub?sub.pages:page===2?[2]:page===15?[15]:[];let nav=$('nav');nav.hidden=page===0;nav.innerHTML=page===0?'':`<button onclick="go(0)">‹ 首頁</button>`+pages.map(i=>`<button class="${i===page?'active':''}" onclick="go(${i})">${names[i]}</button>`).join('');$('bottom').innerHTML=groups.map((a,i)=>`<button class="${g===i?'active':''}" onclick="go(${a[0]})"><span class="bottomIcon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icons[i]}</svg></span><span>${labels[i]}</span></button>`).join('')}
function home14(){let a=Object.values(s.lists).flat();return `<button class="countdown14" onclick="go(2)"><span>距離日本打工度假</span><strong>✈️ ${s.date?days(today(),s.date)+' 天':'赴日倒數'}</strong><span>${s.date?'預計 '+esc(s.date):'設定預計出發日'}</span><small>我的日本生活準備計畫</small></button><div class="homegrid14">${homeGroups.map(x=>`<button class="homecard14" onclick="go(${x.pages[0]})"><span aria-hidden="true">${x.icon}</span><strong>${x.label}</strong></button>`).join('')}</div><p class="homeprogress14">任務完成 ${a.filter(x=>x.done).length} / ${a.length}</p>`}
function render(){ nav13();let h=`<h2>${names[page]}</h2>`;if(page===0){h=home14()}else if(page===13){h+=healthPage()}else if(page===16){h+=allocPage()}else if(groups[page]){h+=list(page);if(page===1)h+='<section>2026後期已通過；領證期間、時間及入境期限請以官方公告與實際簽證核對。<p><a href="https://www.koryu.or.jp/tw/" target="_blank">日本台灣交流協會</a></p></section>';if(page===10||page===14)h+='<section>官方查核入口：<p><a href="https://www.moj.go.jp/isa/">出入國在留管理廳</a> · <a href="https://www.nenkin.go.jp/">日本年金機構</a> · <a href="https://www.nta.go.jp/">國稅廳</a> · <a href="https://www.customs.go.jp/">海關</a></p>規則及費率須依2027年最新公告確認。</section>'}else if(page===2){h+=`<section>${field('預計出發日','date',s.date,'date')}${field('首次發薪日（確認後填）','pay',s.pay,'date')}<p class="big">${days(today(),s.date)} 天</p>首次發薪前：${s.pay?days(s.date,s.pay)+' 天':'待確認'}</section>`}else if(page===4){h+=s.jobs.map((j,i)=>`<section>${Object.entries(j).map(([k,v])=>field(({name:'工作名稱',place:'地點',interview:'面試日期',salary:'薪資／津貼',hours:'工時',contract:'合約／離職',housing:'住宿',note:'備註／來源'})[k],`jobs.${i}.${k}`,v)).join('')}<button onclick="del('jobs',${i})">刪除</button></section>`).join('')+`<button onclick="namedAdd('jobs',{name:'新工作',place:'',interview:'',salary:'',hours:'',contract:'',housing:'',note:''},'name')">＋工作</button>`}else if(page===5){let m=s.pay?Math.max(0,days(s.date,s.pay)/30):2;h+=`<p class="muted">首次領薪前按 ${m.toFixed(1)} 個月估算；初期費不含月租。未填發薪日預設2個月。</p>`+s.plans.map((p,i)=>`<section>${field('方案','plans.'+i+'.name',p.name)}<div class="grid">${['rent','setup','net','life','months'].map(k=>field(({rent:'月租 ¥',setup:'初期費 ¥',net:'月實領 ¥',life:'每月其他開銷 ¥',months:'工作月數'})[k],`plans.${i}.${k}`,p[k],'number')).join('')}</div>${field('備註','plans.'+i+'.note',p.note)}<p>首次領薪前 ¥${fmt(num(p.setup)+m*(num(p.rent)+num(p.life)))} ／ NT$${fmt((num(p.setup)+m*(num(p.rent)+num(p.life)))*s.rate)}</p><p>月可存 ${num(p.net)?'¥'+fmt(num(p.net)-num(p.rent)-num(p.life)):'待填薪資'}；期間淨存款 ${num(p.net)?'¥'+fmt((num(p.net)-num(p.rent)-num(p.life))*num(p.months)-num(p.setup)):'待確認'}</p></section>`).join('')}else if(page===6){let p=s.budget.reduce((a,x)=>a+tw(x.p,x.currency),0),a=s.budget.reduce((a,x)=>a+tw(x.a,x.currency),0),paid=s.budget.reduce((a,x)=>a+(x.paid?tw(x.a,x.currency):0),0);h+=`<section class="grid">${field('可用資金 NT$','fund',s.fund,'number')}${field('緊急預備金 NT$','reserve',s.reserve,'number')}${field('匯率 NT$/¥','rate',s.rate,'number')}</section><section>預估總額<div class="big">NT$${fmt(p)}</div>實際 NT$${fmt(a)}｜已付 NT$${fmt(paid)}<p>預估扣除預備金後：<b class="${s.fund-p-s.reserve<0?'danger':''}">NT$${fmt(s.fund-p-s.reserve)}</b></p>實際支出差額 NT$${fmt(p-a)}<p>目前現金扣已付款及預備金 NT$${fmt(s.fund-paid-s.reserve)}</p></section>`+s.budget.map((x,i)=>`<section>${field('項目',`budget.${i}.n`,x.n)}${select(`budget.${i}.currency`,x.currency,['JPY','TWD'])}<div class="grid">${field('預估',`budget.${i}.p`,x.p,'number')}${field('實際',`budget.${i}.a`,x.a,'number')}</div>${select(`budget.${i}.stage`,x.stage,['赴日初期','赴日前','首月','第二月','每月固定'])}${field('來源／備註',`budget.${i}.note`,x.note)}<label><input type="checkbox" ${x.paid?'checked':''} onchange="set('budget.${i}.paid',this.checked,true)"> 已付款</label><button onclick="del('budget',${i})">刪除</button></section>`).join('')+`<button onclick="namedAdd('budget',{n:'新支出',p:0,a:'',currency:'JPY',stage:'赴日初期',note:'',paid:false})">＋支出</button>`}else if(page===7){let total=s.ledger.reduce((a,x)=>a+(x.type==='收入'?1:-1)*tw(x.amount,x.currency),0);h+=`<section>全部收支淨額 NT$${fmt(total)}</section>`+s.ledger.map((x,i)=>`<section>${field('日期',`ledger.${i}.date`,x.date,'date')}${field('項目',`ledger.${i}.n`,x.n)}${select(`ledger.${i}.type`,x.type,['收入','支出'])}${select(`ledger.${i}.currency`,x.currency,['JPY','TWD'])}${field('金額',`ledger.${i}.amount`,x.amount,'number')}<button onclick="del('ledger',${i})">刪除</button></section>`).join('')+`<button onclick="namedAdd('ledger',{date:today(),n:'新紀錄',type:'支出',currency:'JPY',amount:0})">＋收支</button>`}else if(page===8){h+=luggage()}else{h+=`<section><button onclick="backup()">匯出 JSON 備份</button><label>匯入備份（覆蓋目前資料）<input type="file" accept=".json" onchange="restore(this.files[0])"></label><p>本機儲存不跨裝置同步。清除瀏覽器資料可能遺失紀錄。</p></section>`} $('main').classList.toggle('home14',page===0);$('main').innerHTML=h;compactPage();resizeAll()}function backup(){initLuggage();taskProject();let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(s,null,2)],{type:'application/json'}));a.download='japan-life-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}async function restore(f){if(!f)return;try{let x=JSON.parse(await f.text());if(!x||!Object.keys(defaults).every(k=>k in x)||!['jobs','plans','budget','ledger','bags'].every(k=>Array.isArray(x[k]))||!Object.keys(groups).every(k=>Array.isArray(x.lists?.[k])))throw Error();taskMigrate(x);allocMigrate(x);taskProject(x);if(confirm('覆蓋目前資料？建議先匯出現有備份。')){let old=s;s=x;initLuggage();try{localStorage.setItem('japan-life-v1',JSON.stringify(s))}catch(e){s=old;throw e}taskUndo=null;taskSelected.clear();taskManage=false;uiOpen.clear();render()}}catch{alert('備份格式不符')}}function resizeText(el){el.style.height='auto';el.style.height=(el.scrollHeight+el.offsetHeight-el.clientHeight)+'px'}function resizeAll(){document.querySelectorAll('textarea.autogrow').forEach(resizeText)}document.addEventListener('input',e=>{if(e.target.matches('textarea.autogrow'))resizeText(e.target)});window.addEventListener('resize',resizeAll);// V1.5: tree-based task management. Keep the V1 localStorage key and a legacy
// flat-list projection so old JSON backups remain readable.
const taskPages=Object.keys(groups).map(Number);
let taskManage=false, taskSelected=new Set(), taskUndo=null, taskDrag=null;
function taskNew(kind,n,extra={}){return {kind,id:'t'+uid(),n,subtitle:'',date:'',note:'',done:false,children:[],...extra}}
function taskWalk(arr,fn,parent=null,trail=[]){for(let i=0;i<arr.length;i++){const x=arr[i];fn(x,arr,i,parent,trail);taskWalk(x.children,fn,x,[...trail,x])}}
function taskMigrate(state){
  if(!state.taskTrees){
    state.taskTrees={};
    for(const k of taskPages){
      const tree=[];state.taskTrees[k]=tree;
      for(const old of state.lists[k]||[]){
        let branch=tree;
        const cats=String(old.category||'一般事項').split(/／|\s+\/\s+/).map(x=>x.trim()).filter(Boolean);
        for(const name of cats.length?cats:['一般事項']){
          let group=branch.find(x=>x.kind==='group'&&x.n===name);
          if(!group){group=taskNew('group',name);branch.push(group)}
          branch=group.children
        }
        const x=taskNew('task',String(old.n??'未命名任務'),{...old,id:'t'+uid(),kind:'task',children:[]});
        x.subtitle=String(old.subtitle??'');x.date=String(old.date??'');x.note=String(old.note??'');x.done=!!old.done;
        branch.push(x)
      }
    }
  }
  const seen=new Set();
  for(const k of taskPages){
    if(!Array.isArray(state.taskTrees[k]))throw Error('任務結構不完整');
    taskWalk(state.taskTrees[k],x=>{
      if(!x||!['group','task'].includes(x.kind)||!Array.isArray(x.children)||typeof x.n!=='string')throw Error('任務格式錯誤');
      if(typeof x.id!=='string'||!/^t[a-zA-Z0-9_-]+$/.test(x.id)||seen.has(x.id))x.id='t'+uid();
      seen.add(x.id);x.subtitle=String(x.subtitle??'');x.date=String(x.date??'');x.note=String(x.note??'');x.done=!!x.done
    })
  }
  healthMigrate(state);
  return state
}
function taskProject(state=s){
  for(const k of taskPages){let flat=[];
    taskWalk(state.taskTrees[k],(x,a,i,p,trail)=>{
      if(x.kind==='task'){let {children,kind,id,...data}=x;flat.push({...data,category:trail.map(y=>y.n).join('／')||'一般事項'})}
    });state.lists[k]=flat
  }
}
function taskFind(id){for(const k of taskPages){let result;taskWalk(s.taskTrees[k],(x,arr,i,parent,trail)=>{if(x.id===id)result={x,arr,i,parent,trail,k}});if(result)return result}return null}
function taskCounts(nodes){let done=0,total=0;taskWalk(nodes,x=>{if(x.kind==='task'){total++;if(x.done)done++}});return {done,total}}
function taskCommit(fn){
  const before=JSON.stringify(s.taskTrees);
  try{
    fn();taskProject();
    localStorage.setItem('japan-life-v1',JSON.stringify(s));
    taskUndo=before;return true
  }catch(e){
    s.taskTrees=JSON.parse(before);taskProject();
    alert('儲存失敗，這次變更已取消。請先匯出備份並確認可用空間。');return false
  }
}
function taskUndoLast(){
  if(!taskUndo)return;const snapshot=taskUndo, now=JSON.stringify(s.taskTrees);
  try{s.taskTrees=JSON.parse(snapshot);taskProject();localStorage.setItem('japan-life-v1',JSON.stringify(s));taskUndo=null;taskSelected.clear();render()}
  catch(e){s.taskTrees=JSON.parse(now);taskProject();alert('撤銷失敗，請先備份。')}
}
function taskOpen(k,id){uiOpen.set(k+':tree:'+id,true)}
function taskCheck(id,done){const f=taskFind(id);if(!f||f.x.kind!=='task')return;taskCommit(()=>f.x.done=done);render()}
function taskSetManage(){taskManage=!taskManage;taskSelected.clear();render()}
function taskSelect(id,v){if(v)taskSelected.add(id);else taskSelected.delete(id);const bar=$('taskBatchCount');if(bar)bar.textContent=taskSelected.size+' 筆已選取';document.querySelectorAll('[data-batch]').forEach(b=>b.disabled=!taskSelected.size)}
function taskReorder(id,delta){const f=taskFind(id);if(!f||f.i+delta<0||f.i+delta>=f.arr.length)return;taskCommit(()=>{[f.arr[f.i],f.arr[f.i+delta]]=[f.arr[f.i+delta],f.arr[f.i]]});render()}
function taskDrop(id,target,before){const a=taskFind(id),b=taskFind(target);if(!a||!b||a.x===b.x||a.arr!==b.arr)return;taskCommit(()=>{a.arr.splice(a.arr.indexOf(a.x),1);a.arr.splice(a.arr.indexOf(b.x)+(before?0:1),0,a.x)});render()}
function taskDragStart(e,id){
  if(e.button!==0)return;e.preventDefault();const handle=e.currentTarget;
  handle.setPointerCapture(e.pointerId);
  const drag={id,source:handle,pointer:e.pointerId,startX:e.clientX,startY:e.clientY,target:null,before:true,active:e.pointerType==='mouse',page};
  taskDrag=drag;handle.classList.add('drag-held');
  let timer=setTimeout(()=>{if(taskDrag===drag){drag.active=true;handle.classList.add('drag-active')}},300);
  function clearTargets(){document.querySelectorAll('.drop-before,.drop-after').forEach(el=>el.classList.remove('drop-before','drop-after'))}
  function move(ev){
    if(ev.pointerId!==drag.pointer||!drag.active)return;clearTargets();
    let at=document.elementFromPoint(ev.clientX,ev.clientY)?.closest('[data-task-summary]');
    const src=taskFind(id),dst=at&&taskFind(at.dataset.taskSummary);drag.target=null;
    if(!at||!src||!dst||src.arr!==dst.arr||src.x===dst.x)return;
    const rect=at.getBoundingClientRect();drag.before=ev.clientY<rect.top+rect.height/2;drag.target=dst.x.id;at.classList.add(drag.before?'drop-before':'drop-after')
  }
  function stop(ev){
    if(ev.pointerId!==drag.pointer)return;clearTimeout(timer);clearTargets();handle.classList.remove('drag-held','drag-active');handle.removeEventListener('pointermove',move);handle.removeEventListener('pointerup',stop);handle.removeEventListener('pointercancel',stop);
    const target=drag.target;taskDrag=null;if(ev.type==='pointerup'&&target)taskDrop(id,target,drag.before)
  }
  handle.addEventListener('pointermove',move);handle.addEventListener('pointerup',stop);handle.addEventListener('pointercancel',stop)
}
function taskNode(x,index,arr,depth=0){
  const sub=taskCounts(x.children),isGroup=x.kind==='group',k=page, id=x.id;
  const count=isGroup?sub:sub, hasSub=sub.total>0;
  const label=esc(x.n), titleClass=isGroup?'tree-group-title':'tree-task-title';
  const edit=taskManage?`<div class="tree-order" onclick="event.stopPropagation()"><label class="tree-pick"><input type="checkbox" aria-label="選取 ${label}" ${taskSelected.has(id)?'checked':''} onchange="taskSelect('${id}',this.checked)"></label><button class="tree-handle" title="長按拖曳排序" aria-label="長按拖曳排序" onpointerdown="taskDragStart(event,'${id}')" onclick="event.preventDefault();event.stopPropagation()">⠿</button><button aria-label="上移" onclick="event.preventDefault();taskReorder('${id}',-1)" ${index===0?'disabled':''}>↑</button><button aria-label="下移" onclick="event.preventDefault();taskReorder('${id}',1)" ${index===arr.length-1?'disabled':''}>↓</button><button onclick="event.preventDefault();taskTransfer('move',['${id}'])">搬移</button></div>`:'';
  return `<details class="tree-node ${isGroup?'tree-group':'tree-task'}" data-key="tree:${id}" ${uiOpen.get(k+':tree:'+id)?'open':''}>
    <summary class="tree-summary" data-task-summary="${id}">
      <span class="tree-chevron" aria-hidden="true"></span>
      ${isGroup?'<span class="tree-folder" aria-hidden="true">▰</span>':`<input type="checkbox" class="tree-check" aria-label="完成 ${label}" ${x.done?'checked':''} onclick="event.stopPropagation()" onchange="taskCheck('${id}',this.checked)">`}
      <span class="tree-heading"><span class="${titleClass} ${!isGroup&&x.done?'tree-complete':''}">${label}</span>${x.subtitle?`<span class="tree-subtitle">${esc(x.subtitle)}</span>`:''}${x.date?`<span class="tree-date">${esc(x.date)}</span>`:''}</span>
      ${(isGroup||hasSub)?`<span class="tree-count">${count.done}/${count.total}</span>`:''}
      ${edit}
    </summary>
    <div class="tree-body">
      ${(isGroup||hasSub)&&count.total?`<progress class="tree-progress" max="${count.total}" value="${count.done}"></progress>`:''}
      ${!isGroup&&hasSub&&sub.done===sub.total&&!x.done?`<div class="tree-hint">子任務已全部完成 <button onclick="taskCheck('${id}',true)">標記主任務完成</button></div>`:''}
      ${x.children.map((child,i)=>taskNode(child,i,x.children,depth+1)).join('')}
      ${x.note?`<details class="tree-note" data-key="note:${id}"><summary>詳細備註／來源／期限</summary><div class="tree-note-content">${esc(x.note)}</div></details>`:''}
      <div class="tree-actions"><button onclick="taskEdit('${id}')">編輯</button><button onclick="taskEdit('', '${id}', 'task')">＋${isGroup?'任務':'子任務'}</button><button onclick="taskEdit('', '${id}', 'group')">＋小分類</button>${!taskManage?`<button onclick="taskTransfer('move',['${id}'])">移動</button>`:''}<button class="tree-more" onclick="taskMenu('${id}')">更多</button></div>
    </div></details>`
}
function taskList(k){
  let a=s.taskTrees[k],{done,total}=taskCounts(a);
  return `<div class="task-overview"><div class="tree-overview-row"><strong>完成 ${done} / ${total}</strong><span>${total?Math.round(done/total*100):0}%</span></div><progress max="${total||1}" value="${done}"></progress>
  <div class="tree-actions tree-toolbar"><button onclick="taskEdit('','','group')">＋大分類</button><button onclick="taskEdit('','','task')">＋任務</button><button onclick="taskImport()">批次匯入</button><button class="${taskManage?'active':''}" onclick="taskSetManage()">${taskManage?'完成整理':'整理排序'}</button><button onclick="allDetails(true)">全部展開</button><button onclick="allDetails(false)">全部收合</button><button onclick="taskUndoLast()" ${taskUndo?'':'disabled'}>↶ 撤銷</button></div>
  ${taskManage?`<div class="tree-batch"><div><strong id="taskBatchCount">${taskSelected.size} 筆已選取</strong><p class="muted">展開分類後，長按 ⠿ 拖曳同層排序，也可用 ↑ ↓。</p></div><div class="tree-actions"><button onclick="taskSelectAll()">全選</button><button onclick="taskSelected.clear();render()">取消選取</button><button onclick="taskSortDates()">依日期排序</button><button data-batch onclick="taskTransfer('move',[...taskSelected])" ${taskSelected.size?'':'disabled'}>批次移動</button><button data-batch onclick="taskTransfer('copy',[...taskSelected])" ${taskSelected.size?'':'disabled'}>批次複製</button><button data-batch onclick="taskRemove([...taskSelected])" ${taskSelected.size?'':'disabled'}>批次刪除</button></div></div>`:''}</div>
  <div class="tree-root">${a.map((x,i)=>taskNode(x,i,a)).join('')||'<div class="tree-empty">還沒有任務，新增分類或直接貼上清單。</div>'}</div>`
}
function taskSortDates(){if(!confirm('依日期重新排列目前分頁每一層的同層項目？未填日期項目保留相對順序，可撤銷。'))return;function sort(a){a.sort((x,y)=>(x.date||'9999-99-99').localeCompare(y.date||'9999-99-99'));a.forEach(x=>sort(x.children))}if(taskCommit(()=>sort(s.taskTrees[page])))render()}
function taskSelectAll(){taskSelected=new Set();taskWalk(s.taskTrees[page],x=>taskSelected.add(x.id));render()}
function taskModal(title,html){const d=$('taskDialog');if(d.open)d.close();d.innerHTML=`<div class="tree-modal-header"><h3>${esc(title)}</h3><button aria-label="關閉" onclick="taskClose()">✕</button></div><div class="tree-modal-body">${html}</div>`;d.showModal()}
function taskClose(){const d=$('taskDialog');if(d.open)d.close()}
function taskEdit(id='',parentId='',kind='task'){
  const f=id?taskFind(id):null,p=parentId?taskFind(parentId):null,x=f?.x||taskNew(kind,'');
  taskModal(f?'編輯'+(x.kind==='group'?'分類':'任務'):'新增'+(kind==='group'?'分類':'任務'),`<form onsubmit="event.preventDefault();taskSaveEdit('${id}','${parentId}','${kind}')">
  <label>大標題（必填）<textarea id="teTitle" rows="2" required placeholder="輸入主要任務名稱">${esc(x.n)}</textarea></label>
  <label>小標題（選填）<textarea id="teSubtitle" rows="2" placeholder="例如：預計 12/28 領取、3月購買">${esc(x.subtitle)}</textarea></label>
  <label>預計日期（選填）<input id="teDate" type="date" value="${esc(x.date)}"></label>
  <label>詳細備註／來源／期限<textarea id="teNote" rows="5" placeholder="輸入詳細內容">${esc(x.note)}</textarea></label>
  ${x.kind==='task'?'<p class="muted">新增後可展開任務，建立小分類或可勾選的子任務。</p>':''}
  <div class="tree-modal-buttons"><button type="button" onclick="taskClose()">取消</button><button type="submit" class="active">儲存</button></div></form>`)
}
function taskSaveEdit(id,parentId,kind){
  const n=$('teTitle').value.trim();if(!n){$('teTitle').focus();return}
  const values={n,subtitle:$('teSubtitle').value.trim(),date:$('teDate').value,note:$('teNote').value};
  const f=id?taskFind(id):null,p=parentId?taskFind(parentId):null;
  if(taskCommit(()=>{if(f)Object.assign(f.x,values);else{const x=taskNew(kind,n,values);(p?p.x.children:s.taskTrees[page]).push(x);if(p)taskOpen(p.k,p.x.id)}})){taskClose();render()}
}
function taskMenu(id){const f=taskFind(id);if(!f)return;taskModal(f.x.n,`<div class="tree-menu"><button onclick="taskTransfer('copy',['${id}'])">複製（含所有子項目）</button><button onclick="taskTransfer('move',['${id}'])">移動（含所有子項目）</button><button onclick="taskChangeKind('${id}')">轉換為${f.x.kind==='group'?'可勾選任務':'分類'}</button><button class="danger" onclick="taskRemove(['${id}'])">刪除（含所有子項目）</button></div>`)}
function taskChangeKind(id){const f=taskFind(id);if(!f)return;if(taskCommit(()=>{f.x.kind=f.x.kind==='group'?'task':'group'})){taskClose();render()}}
function taskRoots(ids){let selected=new Set(ids),out=[];for(const k of taskPages)taskWalk(s.taskTrees[k],(x,arr,i,parent,trail)=>{if(selected.has(x.id)&&!trail.some(a=>selected.has(a.id)))out.push({x,arr,i,parent,trail,k})});return out}
function taskRemove(ids){let roots=taskRoots(ids);if(!roots.length)return;let total=0;roots.forEach(f=>{total++;taskWalk(f.x.children,()=>total++)});if(!confirm('確定刪除 '+total+' 筆分類／任務（含子項目）？可以使用撤銷復原。'))return;if(taskCommit(()=>{for(const f of roots){f.arr.splice(f.arr.indexOf(f.x),1)}})){taskSelected.clear();taskClose();render()}}
function taskDestOpts(dest,ids,mode){
  const exclude=new Set();
  if(mode==='move')taskRoots(ids).forEach(f=>{exclude.add(f.x.id);taskWalk(f.x.children,x=>exclude.add(x.id))});
  let a=[['','最外層（獨立大分類／任務）']];
  taskWalk(s.taskTrees[dest],(x,arr,i,p,trail)=>{if(!exclude.has(x.id))a.push([x.id,[...trail.map(y=>y.n),x.n].join(' › ')])});
  return a.map(([v,n])=>`<option value="${v}">${esc(n)}</option>`).join('')
}
let taskTransferState=null;
function taskTransfer(mode,ids){
  const chosen=taskRoots(ids);if(!chosen.length)return;
  taskTransferState={mode,ids:chosen.map(f=>f.x.id)};
  taskModal(mode==='copy'?'複製到其他位置':'移動到其他位置',`<p class="tree-transfer-label">${esc(chosen.map(f=>f.x.n).join('、'))}</p>
  <label>目的地分頁<select id="ttPage" onchange="taskUpdateDest()">${taskPages.map(k=>`<option value="${k}" ${k===page?'selected':''}>${names[k]}</option>`).join('')}</select></label>
  <label>放入位置<select id="ttParent">${taskDestOpts(page,taskTransferState.ids,mode)}</select></label>
  <label>排列位置<select id="ttOrder"><option value="end">放在最後</option><option value="start">放在最前</option></select></label>
  <p class="muted">所有子分類、子任務、小標題、日期、備註及完成狀態都會一起${mode==='copy'?'複製':'移動'}。</p>
  <div class="tree-modal-buttons"><button onclick="taskClose()">取消</button><button class="active" onclick="taskApplyTransfer()">確認${mode==='copy'?'複製':'移動'}</button></div>`)
}
function taskUpdateDest(){const m=taskTransferState;$('ttParent').innerHTML=taskDestOpts(Number($('ttPage').value),m.ids,m.mode)}
function taskClone(x){return {...structuredClone(x),id:'t'+uid(),children:x.children.map(taskClone)}}
function taskApplyTransfer(){
  const m=taskTransferState, dest=Number($('ttPage').value), parentId=$('ttParent').value, first=$('ttOrder').value==='start', roots=taskRoots(m.ids), p=parentId?taskFind(parentId):null;
  if(!roots.length||!taskPages.includes(dest)||(parentId&&(!p||p.k!==dest)))return;
  if(m.mode==='move'&&p&&roots.some(f=>f.x.id===p.x.id||p.trail.some(a=>a.id===f.x.id))){alert('不可移入自己的子項目');return}
  if(taskCommit(()=>{const moving=roots.map(f=>m.mode==='copy'?taskClone(f.x):f.x);if(m.mode==='move')for(const f of roots)f.arr.splice(f.arr.indexOf(f.x),1);const target=p?p.x.children:s.taskTrees[dest];target.splice(first?0:target.length,0,...moving);if(p){taskOpen(dest,p.x.id);p.trail.forEach(x=>taskOpen(dest,x.id))}})){
    taskSelected.clear();taskClose();taskManage=false;go(dest)
  }
}
// Paste plain lists or indented trees. The preview is non-destructive.
function taskParse(text){
  const out=[];let stack=[],section=null;
  for(let raw of text.replace(/\r/g,'').split('\n')){
    if(!raw.trim())continue;
    const indent=(raw.match(/^[\t ]*/)[0].replace(/\t/g,'  ').length), line=raw.trim();
    const header=line.match(/^【(.+)】$/)||line.match(/^#{1,3}\s+(.+)$/);
    if(header&&indent===0){section=taskNew('group',header[1].trim());out.push(section);stack=[];continue}
    const flag=line.match(/^(?:[☑✅✓]|\[[xX]\]|[-*]\s*\[[xX]\])\s*/);
    const n=line.replace(/^(?:[☑✅✓□☐]|\[[ xX]\]|[-*]\s*\[[ xX]\]|[-*•]\s+|\d+[.)、]\s*)\s*/,'').trim();if(!n)continue;
    let base=section?section.children:out;
    while(stack.length&&indent<=stack[stack.length-1].indent)stack.pop();
    if(stack.length)base=stack[stack.length-1].x.children;
    const groupMark=n.match(/^【(.+)】$/)||n.match(/^#{1,3}\s+(.+)$/);
    const x=taskNew(groupMark?'group':'task',groupMark?groupMark[1].trim():n,{done:!!flag});
    base.push(x);stack.push({indent,x})
  }
  return out
}
let taskImportDraft=[];
function taskImport(){taskModal('批次匯入任務',`<label>貼上任務文字<textarea id="tiText" rows="10" placeholder="【簽證與重要證件】&#10;□ 領取打工度假簽證&#10;  □ 護照正本&#10;  □ 領證憑單&#10;☑ 簽證審查通過"></textarea></label><p class="muted">【分類】或 # 標題建立分類；□、☑ 可保留完成狀態；縮排建立子任務。匯入會新增資料，不會覆蓋現有紀錄。</p><label>匯入至<select id="tiParent">${taskDestOpts(page,[],'copy')}</select></label><div id="tiPreview"></div><div class="tree-modal-buttons"><button onclick="taskPreviewImport()">預覽</button><button class="active" id="tiConfirm" disabled onclick="taskApplyImport()">確認匯入</button></div>`);$('tiText').addEventListener('input',()=>{$('tiConfirm').disabled=true;$('tiPreview').textContent=''})}
function taskPreviewImport(){taskImportDraft=taskParse($('tiText').value);const c=taskCounts(taskImportDraft);let groups=0;taskWalk(taskImportDraft,x=>{if(x.kind==='group')groups++});let preview='';taskWalk(taskImportDraft,(x,a,i,p,trail)=>{preview+=`<div style="padding-left:${Math.min(trail.length,6)*12}px">${x.kind==='group'?'▰':x.done?'☑':'□'} ${esc(x.n)}</div>`});$('tiPreview').innerHTML=`<strong>將新增 ${groups} 個分類、${c.total} 個任務（${c.done} 已完成）</strong><div class="tree-preview">${preview||'沒有可匯入的內容'}</div>`;$('tiConfirm').disabled=!taskImportDraft.length}
function taskApplyImport(){if($('tiConfirm').disabled||!taskImportDraft.length)return;let pid=$('tiParent').value,p=pid?taskFind(pid):null;if(pid&&!p)return;if(taskCommit(()=>{(p?p.x.children:s.taskTrees[page]).push(...taskImportDraft);if(p){taskOpen(page,p.x.id);p.trail.forEach(x=>taskOpen(page,x.id))}})){taskImportDraft=[];taskClose();render()}}

// V1.6: health records are additive; existing medical/insurance tasks stay in
// taskTrees[13]. Never assume a vaccine or dental procedure is required.
let healthTab='tasks';
const healthSchema={
 vaccines:{label:'疫苗紀錄',add:'新增疫苗',status:['待確認紀錄','待醫師評估','已安排接種','已接種','醫師評估不需／暫緩'],fields:[['n','疫苗名稱','text'],['status','目前狀態','select'],['date','最近接種日期','date'],['dose','劑次／紀錄','text'],['next','下次評估／預約日期','date'],['place','院所','text'],['note','備註／醫師建議','textarea']]},
 dental:{label:'牙科與健康檢查',add:'新增檢查／回診',status:['待預約','已預約','已檢查・待評估','依醫師建議處理中','已完成／觀察'],fields:[['n','項目／牙齒位置','text'],['status','目前狀態','select'],['date','預約／檢查日期','date'],['next','回診日期','date'],['place','院所','text'],['note','檢查結果／醫師建議','textarea']]},
 meds:{label:'家庭常備藥與用品',add:'新增藥品／用品',status:['待藥師確認','待購買','已備妥','需補充','不需準備'],fields:[['n','藥品／用品名稱','text'],['jp','日文名稱／成分','text'],['status','目前狀態','select'],['qty','目前數量','text'],['expiry','效期（依包裝）','date'],['where','購買地點／攜帶方式','text'],['note','使用說明／注意事項','textarea']]},
 contacts:{label:'就醫與緊急聯絡',add:'新增聯絡資訊',fields:[['n','名稱／類別','text'],['phone','電話','tel'],['address','地址／營業時間','textarea'],['note','備註／就醫方式','textarea']]},
 insurance:{label:'醫療保險紀錄',add:'新增保險紀錄',status:['待確認','確認中','已啟用','已結束'],fields:[['n','保險／保障名稱','text'],['status','目前狀態','select'],['date','生效日期','date'],['expiry','到期日期','date'],['phone','客服／救援電話','tel'],['note','保障範圍／理賠方式（請勿填完整身分證件號）','textarea']]}
};
function healthBlank(key,name=''){
 let o={};for(const [k,,type] of healthSchema[key].fields)o[k]=k==='n'?name:type==='select'?healthSchema[key].status[0]:'';
 return o
}
function healthSeed(){
 const entries=(key,names)=>names.map(n=>healthBlank(key,n));
 const vaccines=entries('vaccines',['流感','日本腦炎','麻疹／腮腺炎／德國麻疹（MMR）','破傷風／白喉／百日咳','COVID-19','A型肝炎','B型肝炎']);
 const dental=entries('dental',['洗牙及口腔檢查','智齒檢查・X光（由牙醫評估）','智齒處置（如牙醫建議）','術後回診（如有處置）']);
 dental[1].note='先檢查，不需當天拔牙。可告知牙醫怕痛、詢問麻醉與分次處置。';
 dental[2].note='若需要處置，與牙醫討論適合時程並保留返診及恢復時間。';
 const meds=[
 ['體溫計','体温計','待購買'],['口罩','マスク','待購買'],['OK繃／紗布','絆創膏／ガーゼ','待購買'],
 ['退燒止痛藥','解熱鎮痛薬','待藥師確認'],['喉糖／喉嚨照護','のど飴','待購買'],
 ['生理食鹽水鼻噴劑','生理食塩水スプレー','待藥師確認'],
 ['整腸藥','整腸剤','待藥師確認'],['胃腸藥','胃腸薬','待藥師確認'],
 ['口服補水液','経口補水液','待購買'],['止瀉藥','下痢止め','待藥師確認'],
 ['經痛止痛藥','生理痛の薬','待藥師確認'],['過敏藥','抗ヒスタミン薬','待藥師確認'],
 ['蚊蟲叮咬止癢藥','虫刺され薬','待藥師確認'],['防蚊用品','虫よけ','待購買']
 ].map(([n,jp,status])=>({...healthBlank('meds',n),jp,status}));
 return {vaccines,dental,meds,contacts:entries('contacts',['宿舍附近內科','附近牙科','附近藥局','公司／代辦緊急聯絡','台灣家人']),insurance:entries('insurance',['台灣海外工作保障／旅遊保險','日本公司健康保險／國民健康保險'])}
}
function healthMigrate(state){
 if(state.health===undefined){
   state.health=healthSeed();
   const item=(n,subtitle='',note='')=>taskNew('task',n,{subtitle,note});
   const group=(n,children)=>taskNew('group',n,{children});
   state.taskTrees[13].push(
    group('赴日前・疫苗與檢查',[
     item('查詢兒時及歷年疫苗接種紀錄','詢問媽媽／健康存摺'),
     item('預約旅遊醫學或家醫科','2027年1～2月可安排','請醫師依接種史、健康及赴日生活方式評估，並非清單所有疫苗都需要接種。'),
     item('確認本季流感疫苗是否接種','依醫師評估'),
     item('牙齒檢查及洗牙','先預約檢查'),
     item('智齒評估（必要時才拔除）','預留治療與回診時間','先告知牙醫很怕拔牙，詢問是否有拔牙適應症、麻醉、術後止痛及恢復時間。'),
     item('視力／其他個人需要的檢查','視需要安排')
    ]),
    group('赴日前・用藥與醫療文件',[
     item('確認個人用藥入境日本規定','核對成分、數量及所需文件'),
     item('備份處方及重要醫療資訊','保存原包裝與處方；不必準備全部藥品'),
     item('了解海外保單的醫療及工作保障')
    ]),
    group('抵達日本後・宿舍健康準備',[
     item('確認健保加入與生效日期','向JHSU／公司確認'),
     item('建立常備藥箱','先請藥師確認適用成分、避免重複'),
     item('儲存宿舍附近內科、牙醫及藥局'),
     item('確認公司、代辦與家人的緊急聯絡方式'),
     item('每季檢查常備藥效期及庫存')
    ])
   )
 }else{
   if(!state.health||typeof state.health!=='object'||Array.isArray(state.health))throw Error('健康資料格式錯誤');
   for(const key of Object.keys(healthSchema)){
    if(!Array.isArray(state.health[key])||state.health[key].some(x=>!x||typeof x!=='object'||Array.isArray(x)))throw Error('健康紀錄格式錯誤');
    for(const x of state.health[key])for(const [k,,type] of healthSchema[key].fields){
      if(x[k]==null)x[k]=type==='select'?healthSchema[key].status[0]:'';
      else x[k]=String(x[k])
    }
   }
 }
}
function healthSwitch(tab){healthTab=tab;taskManage=false;taskSelected.clear();render();window.scrollTo(0,0)}
function healthExpiry(date){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date||''))return '';
 const diff=Math.round((new Date(date+'T00:00:00')-new Date(today()+'T00:00:00'))/86400000);
 return diff<0?'已過期':diff===0?'今日到期':diff<=30?diff+' 天內到期':''
}
function healthRecord(key,x,i){
 const schema=healthSchema[key], expiry=healthExpiry(x.expiry);
 let rows=schema.fields.filter(([k])=>!['n','status','note'].includes(k)&&x[k]).map(([k,label])=>`<div class="health-data"><span>${esc(label)}</span><span>${esc(x[k])}</span></div>`).join('');
 return `<details class="health-record" data-key="health:${key}:${i}"><summary><span class="tree-chevron"></span><span class="health-title"><strong>${esc(x.n||'未命名')}</strong>${x.status?`<small>${esc(x.status)}</small>`:''}</span>${expiry?`<span class="health-expiry">${esc(expiry)}</span>`:''}</summary><div class="health-record-body">${rows||'<p class="muted">尚未填寫詳細資料。</p>'}${x.note?`<div class="tree-note-content">${esc(x.note)}</div>`:''}<div class="tools"><button onclick="healthEdit('${key}',${i})">編輯</button><button class="danger" onclick="healthRemove('${key}',${i})">刪除</button></div></div></details>`
}
function healthGroup(key){
 const sc=healthSchema[key],a=s.health[key];
 return `<section class="health-section"><div class="health-section-head"><h3>${sc.label}</h3><button onclick="healthEdit('${key}',-1)">＋${sc.add.replace('新增','')}</button></div>${a.map((x,i)=>healthRecord(key,x,i)).join('')||'<p class="muted">尚無紀錄，可新增。</p>'}</section>`
}
function healthPage(){
 const opts=[['tasks','準備清單'],['visits','疫苗／牙科'],['meds','常備藥箱'],['care','就醫／保險']];
 const a=s.health.meds, stocked=a.filter(x=>x.status==='已備妥').length, expiring=a.filter(x=>healthExpiry(x.expiry)).length;
 let h=`<div class="health-tabs" aria-label="健康管理分頁">${opts.map(([k,n])=>`<button class="${healthTab===k?'active':''}" aria-pressed="${healthTab===k}" onclick="healthSwitch('${k}')">${n}</button>`).join('')}</div>`;
 if(healthTab==='tasks')return h+taskList(13);
 if(healthTab==='visits')return h+`<section class="health-intro"><b>先確認紀錄，再由醫師評估</b><p class="muted">不用每種疫苗都打，也不用預設一定要拔智齒。日期是自行記錄，不會自動安排或提醒。</p><a href="https://www.cdc.gov.tw/Category/Page/ucmuQnzcJPue77qHt0IXeg" target="_blank" rel="noopener">台灣疾管署・旅遊醫學門診</a></section>`+healthGroup('vaccines')+healthGroup('dental');
 if(healthTab==='meds')return h+`<section class="health-intro"><div class="health-section-head"><b>宿舍藥箱</b><span class="muted">${stocked}/${a.length} 已備妥</span></div><progress max="${a.length||1}" value="${stocked}"></progress>${expiring?`<p class="danger">${expiring} 筆用品已到期或30天內到期，請核對包裝。</p>`:''}<p class="muted">清單是備藥評估用，不是用藥指示。請藥師確認成分、交互作用與嗜睡風險，特別是工廠機械操作前。效期依原包裝填寫。</p><a href="https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/kenkou_iryou/iyakuhin/kojinyunyu/topics/tp010401-1_00001.html" target="_blank" rel="noopener">日本厚生勞動省・藥品入境規定</a></section>`+healthGroup('meds');
 return h+`<section class="health-intro"><div class="health-emergency"><div><b>119</b><small>消防／救護</small></div><div><b>110</b><small>警察</small></div></div><p class="muted">呼吸困難、胸痛、意識異常等緊急情況請立即求助。</p><p class="muted">資料存於本機與匯出的 JSON；請避免填寫完整證件、保單或帳戶號碼，備份請妥善保管。</p></section>`+healthGroup('contacts')+healthGroup('insurance')+`<section><b>就醫常用日文</b><div class="health-data"><span>発熱があります。</span><span>我發燒了。</span></div><div class="health-data"><span>喉が痛いです。</span><span>我喉嚨痛。</span></div><div class="health-data"><span>歯が痛いです。</span><span>我牙痛。</span></div><div class="health-data"><span>保険は使えますか？</span><span>可以使用健保嗎？</span></div><div class="health-data"><span>眠くならない薬はありますか？</span><span>有不會嗜睡的藥嗎？</span></div></section>`
}
function healthEdit(key,i){
 if(!healthSchema[key])return;
 const sc=healthSchema[key],x=i<0?healthBlank(key):s.health[key][i];if(!x)return;
 const fields=sc.fields.map(([k,label,type])=>{
  const id='he_'+k,v=x[k]||'';
  let input=type==='select'?`<select id="${id}">${[...new Set([...sc.status,v].filter(Boolean))].map(a=>`<option ${a===v?'selected':''}>${esc(a)}</option>`).join('')}</select>`:type==='textarea'?`<textarea id="${id}" rows="4">${esc(v)}</textarea>`:`<input id="${id}" type="${type}" value="${esc(v)}" ${k==='n'?'required':''}>`;
  return `<label>${esc(label)}${input}</label>`
 }).join('');
 taskModal(i<0?sc.add:'編輯紀錄',`<form onsubmit="event.preventDefault();healthSave('${key}',${i})">${fields}<div class="tree-modal-buttons"><button type="button" onclick="taskClose()">取消</button><button type="submit" class="active">儲存</button></div></form>`)
}
function healthCommit(fn){
 const before=structuredClone(s.health);
 try{fn();localStorage.setItem('japan-life-v1',JSON.stringify(s));return true}
 catch(e){s.health=before;alert('儲存失敗，這次變更已取消。請先匯出備份。');return false}
}
function healthSave(key,i){
 if(!healthSchema[key])return;
 const o=Object.fromEntries(healthSchema[key].fields.map(([k])=>[k,$('he_'+k).value.trim()]));if(!o.n){$('he_n').focus();return}
 if(healthCommit(()=>{if(i<0)s.health[key].push(o);else Object.assign(s.health[key][i],o)})){
 uiOpen.set('13:health:'+key+':'+(i<0?s.health[key].length-1:i),true);taskClose();render()
 }
}
function healthRemove(key,i){
 if(!healthSchema[key]||!s.health[key][i]||!confirm('確定刪除這筆健康紀錄？'))return;
 if(healthCommit(()=>s.health[key].splice(i,1))){for(const k of uiOpen.keys())if(k.startsWith('13:health:'+key+':'))uiOpen.delete(k);render()}
}

// V1.7: allocation plans are independent of actual expenses and the old budget.
const allocCurrencies=['TWD','JPY'];
const allocLabel=c=>c==='TWD'?'台幣':'日幣';
const allocSymbol=c=>c==='TWD'?'NT$':'¥';
const allocScale=c=>c==='TWD'?100:1;
const allocLimit=1000000000000;
function allocValidAmount(v,c){return typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=allocLimit&&Math.abs(v*allocScale(c)-Math.round(v*allocScale(c)))<0.001}
function allocMigrate(state){
 if(!Object.prototype.hasOwnProperty.call(state,'allocation')){
  state.allocation={available:{TWD:null,JPY:null},groups:[]};return;
 }
 const a=state.allocation,seen=new Set();
 if(!a||typeof a!=='object'||!a.available||!Array.isArray(a.groups))throw Error('資金分配格式不符');
 for(const c of allocCurrencies)if(a.available[c]!==null&&!allocValidAmount(a.available[c],c))throw Error('可分配金額格式不符');
 for(const g of a.groups){
  if(!g||typeof g.id!=='string'||!/^a[a-z0-9]+$/.test(g.id)||seen.has(g.id)||typeof g.n!=='string'||!g.n.trim()||!allocCurrencies.includes(g.currency)||!Array.isArray(g.items))throw Error('大項目格式不符');
  seen.add(g.id);
  for(const i of g.items)if(!i||typeof i.n!=='string'||!i.n.trim()||!allocValidAmount(i.amount,g.currency)||typeof i.note!=='string')throw Error('細項格式不符');
 }
}
function allocTotal(g){return g.items.reduce((a,i)=>a+Math.round(i.amount*allocScale(g.currency)),0)/allocScale(g.currency)}
function allocCurrencyTotal(c){return s.allocation.groups.filter(g=>g.currency===c).reduce((a,g)=>a+Math.round(allocTotal(g)*allocScale(c)),0)/allocScale(c)}
function allocMoney(v,c){return allocSymbol(c)+Number(v).toLocaleString('zh-TW',{maximumFractionDigits:c==='TWD'?2:0})}
function allocGroup(id){return s.allocation.groups.find(g=>g.id===id)}
function allocCommit(fn){
 const before=structuredClone(s.allocation);
 try{fn();localStorage.setItem('japan-life-v1',JSON.stringify(s));return true}
 catch(e){s.allocation=before;alert('儲存失敗，這次變更未儲存。請先匯出備份。');return false}
}
function allocOpen(g){uiOpen.set('16:allocation:'+g.id,true)}
function allocBalance(c){
 const available=s.allocation.available[c],total=allocCurrencyTotal(c);
 const rest=available===null?null:Math.round((available-total)*allocScale(c))/allocScale(c);
 return `<div class="allocation-balance ${c==='JPY'?'allocation-yen':''}">
  <div class="allocation-balance-head"><h3>${c==='TWD'?'🇹🇼':'🇯🇵'} ${allocLabel(c)} ${c}</h3><button onclick="allocEditBalance('${c}')">設定金額</button></div>
  <span class="muted">已分配合計</span><strong class="allocation-total">${allocMoney(total,c)}</strong>
  <div class="allocation-balance-row"><span>可分配金額</span><b>${available===null?'未設定':allocMoney(available,c)}</b></div>
  <div class="allocation-balance-row"><span>${rest!==null&&rest<0?'超出分配':'尚未分配'}</span><b class="${rest!==null&&rest<0?'danger':'allocation-remaining'}">${rest===null?'—':allocMoney(Math.abs(rest),c)}</b></div>
  ${available!==null&&available>0?`<progress max="${available}" value="${Math.min(total,available)}" aria-label="${allocLabel(c)}分配進度"></progress>`:''}
 </div>`
}
function allocCard(g){
 let total=allocTotal(g),c=g.currency;
 return `<details class="allocation-group" data-key="allocation:${g.id}" open>
  <summary><span class="tree-chevron" aria-hidden="true"></span><span class="allocation-group-name">${esc(g.n)}<small>${g.items.length} 個細項</small></span><strong class="allocation-group-sum">${allocMoney(total,c)}</strong></summary>
  <div class="allocation-group-body">
  ${g.items.map((x,i)=>`<div class="allocation-item"><button class="allocation-item-edit" onclick="allocEditItem('${g.id}',${i})" aria-label="編輯 ${esc(x.n)}"><span class="allocation-item-name">${esc(x.n)}${x.note?`<small>${esc(x.note)}</small>`:''}</span><b>${allocMoney(x.amount,c)}</b><span class="allocation-pencil" aria-hidden="true">✎</span></button></div>`).join('')||'<p class="muted allocation-empty">尚無細項，新增後會自動計入大項目合計。</p>'}
  <div class="allocation-actions"><button class="active" onclick="allocEditItem('${g.id}',-1)">＋新增細項</button><button onclick="allocEditGroup('${c}','${g.id}')">編輯大項目</button></div>
  </div></details>`
}
function allocPage(){
 return `<p class="muted allocation-explain">規劃要預留的資金，不會列為實際支出，也不會從初期資金重複扣款。</p>
 <div class="allocation-overview">${allocCurrencies.map(allocBalance).join('')}</div>
 ${allocCurrencies.map(c=>{
 const list=s.allocation.groups.filter(g=>g.currency===c);
 return `<section class="allocation-section"><div class="allocation-section-head"><h3>${c==='TWD'?'🇹🇼':'🇯🇵'} ${allocLabel(c)}資金分配</h3><button onclick="allocEditGroup('${c}')">＋新增大項目</button></div>
 ${list.map(allocCard).join('')||`<p class="allocation-empty muted">尚無大項目，例如${c==='TWD'?'台灣留守基金、新手機基金':'日本生活費、旅行基金'}。</p>`}
 </section>`
 }).join('')}`
}
function allocAmountField(c,v,required=true){
 return `<label>金額（${allocLabel(c)}）<input id="allocAmount" type="number" inputmode="${c==='TWD'?'decimal':'numeric'}" min="0" max="${allocLimit}" step="${c==='TWD'?'0.01':'1'}" value="${v===null?'':esc(v)}" placeholder="0" ${required?'required':''}></label>`
}
function allocReadAmount(c,optional=false){
 const el=$('allocAmount'),raw=el.value.trim();
 if(optional&&raw===''&&!el.validity.badInput)return null;
 const v=Number(raw);
 if(!raw||!allocValidAmount(v,c)||!el.checkValidity()){el.reportValidity();if(el.validity.valid)alert('請輸入有效的非負金額，日幣以整數計。');return undefined}
 return v
}
function allocEditBalance(c){
 if(!allocCurrencies.includes(c))return;
 taskModal('設定'+allocLabel(c)+'可分配金額',`<form onsubmit="event.preventDefault();allocSaveBalance('${c}')">${allocAmountField(c,s.allocation.available[c],false)}<p class="muted">可留空，不設定上限。此金額僅供資金分配計算，不影響原初期資金。</p><div class="tree-modal-buttons"><button type="button" onclick="taskClose()">取消</button><button type="submit" class="active">儲存</button></div></form>`)
}
function allocSaveBalance(c){
 const v=allocReadAmount(c,true);if(v===undefined)return;
 if(allocCommit(()=>s.allocation.available[c]=v)){taskClose();render()}
}
function allocEditGroup(c,id=''){
 if(!allocCurrencies.includes(c))return;
 const g=id?allocGroup(id):null;if(id&&!g)return;
 taskModal(g?'編輯大項目':'新增'+allocLabel(c)+'大項目',`<form onsubmit="event.preventDefault();allocSaveGroup('${c}','${id}')">
 <label>大項目名稱<input id="allocName" required value="${esc(g?.n||'')}" placeholder="${c==='TWD'?'例如：台灣留守基金':'例如：日本旅行基金'}"></label>
 <label>幣別<select id="allocCurrency" ${g?.items.length?'disabled':''}>${allocCurrencies.map(cur=>`<option value="${cur}" ${cur===(g?.currency||c)?'selected':''}>${allocLabel(cur)}（${cur}）</option>`).join('')}</select></label>
 <p class="muted">大項目金額＝細項合計。${g?.items.length?'已有細項時固定幣別，以免混淆金額。':'細項使用相同幣別。'}</p>
 <div class="tree-modal-buttons">${g?`<button type="button" class="danger" onclick="allocRemoveGroup('${id}')">刪除</button>`:''}<button type="button" onclick="taskClose()">取消</button><button class="active" type="submit">儲存</button></div></form>`)
}
function allocSaveGroup(c,id){
 const n=$('allocName').value.trim(),cur=$('allocCurrency').value,g=id?allocGroup(id):null;
 if(!n){$('allocName').focus();return}if(!allocCurrencies.includes(cur)||(id&&!g))return;
 const group=g||{id:'a'+uid(),n,currency:cur,items:[]};
 if(allocCommit(()=>{group.n=n;if(!group.items.length)group.currency=cur;if(!g)s.allocation.groups.push(group)})){allocOpen(group);taskClose();render()}
}
function allocEditItem(id,i){
 const g=allocGroup(id);if(!g||i>=g.items.length)return;
 const x=i<0?null:g.items[i],c=g.currency;
 taskModal(x?'編輯細項':'新增細項',`<form onsubmit="event.preventDefault();allocSaveItem('${id}',${i})">
 <p class="muted">${esc(g.n)} · ${allocLabel(c)}</p>
 <label>細項名稱<input id="allocName" required value="${esc(x?.n||'')}" placeholder="例如：保險費"></label>
 ${allocAmountField(c,x?.amount??null)}
 <label>備註（選填）<textarea id="allocNote" rows="2" placeholder="例如：一年預算">${esc(x?.note||'')}</textarea></label>
 <div class="tree-modal-buttons">${x?`<button type="button" class="danger" onclick="allocRemoveItem('${id}',${i})">刪除</button>`:''}<button type="button" onclick="taskClose()">取消</button><button class="active" type="submit">儲存</button></div></form>`)
}
function allocSaveItem(id,i){
 const g=allocGroup(id);if(!g||i>=g.items.length)return;
 const n=$('allocName').value.trim(),amount=allocReadAmount(g.currency),note=$('allocNote').value.trim();
 if(!n){$('allocName').focus();return}if(amount===undefined)return;
 if(allocCommit(()=>{const obj={n,amount,note};if(i<0)g.items.push(obj);else g.items[i]=obj})){allocOpen(g);taskClose();render()}
}
function allocRemoveItem(id,i){
 const g=allocGroup(id);if(!g?.items[i]||!confirm('確定刪除「'+g.items[i].n+'」？'))return;
 if(allocCommit(()=>g.items.splice(i,1))){allocOpen(g);taskClose();render()}
}
function allocRemoveGroup(id){
 const g=allocGroup(id);if(!g||!confirm('確定刪除「'+g.n+'」及其中 '+g.items.length+' 個細項？'))return;
 if(allocCommit(()=>s.allocation.groups.splice(s.allocation.groups.indexOf(g),1))){uiOpen.delete('16:allocation:'+id);taskClose();render()}
}

taskMigrate(s);allocMigrate(s);taskProject();initLuggage();render();if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
