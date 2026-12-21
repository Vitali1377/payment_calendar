'use strict';
const M=globalThis.PK;
const $=id=>document.getElementById(id);
const E=s=>String(s??'').replace(/[<>"'&]/g,c=>({'<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','&':'&amp;'}[c]));
const nf=new Intl.NumberFormat('ru-RU',{maximumFractionDigits:2});
const df=(opt)=>new Intl.DateTimeFormat('ru-RU',{...opt,timeZone:'UTC'});
const shortDf=df({day:'2-digit',month:'2-digit'}), fullDf=df({day:'2-digit',month:'2-digit',year:'numeric'}), dayDf=df({weekday:'short'}), longDf=df({day:'numeric',month:'long',weekday:'long'});
const isoDate=s=>new Date(s+'T00:00:00Z');
const short=s=>s?shortDf.format(isoDate(s)):'—';
const full=s=>s?fullDf.format(isoDate(s)):'—';
const unit=account=>account.currency==='RUB'?'₽':account.currency;
const digits=n=>n===null||n===undefined?'—':(n<0?'−':'')+nf.format(Math.abs(n));
const money=(n,account)=>digits(n)+(n===null||n===undefined?'':' '+unit(account));
const chip=(label,tone='')=>'<span class="chip '+tone+'">'+E(label)+'</span>';
const btn=(action,label,id='',cls='secondary small',extra='')=>'<button type="button" class="button '+cls+'" data-action="'+action+'"'+(id?' data-id="'+E(id)+'"':'')+extra+'>'+E(label)+'</button>';
const option=(value,label)=>'<option value="'+E(value)+'">'+E(label)+'</option>';
const empty=(title,desc)=>'<div class="empty"><strong>'+E(title)+'</strong><br>'+E(desc)+'</div>';
function persist(){try{sessionStorage.setItem(ruleKey,JSON.stringify(state));}catch{}}
let toastTimer;
function message(s){
  const n=$('toast');n.textContent=s;n.hidden=false;
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>{n.hidden=true;},3900);
}
function dropdowns(){
  const cur=account(), group=M.accounts.filter(a=>a.company===cur.company);
  $('org').innerHTML=[...new Set(M.accounts.map(a=>a.company))].map(x=>option(x,x)).join('');
  $('org').value=cur.company;
  $('account').innerHTML=group.map(x=>option(x.id,x.name)).join('');
  $('account').value=cur.id;
  $('currency').innerHTML=[...new Set(group.map(a=>a.currency))].map(x=>option(x,x)).join('');
  $('currency').value=cur.currency;
  $('start-date').value=ui.first;
  $('start-text').textContent=full(ui.first);
}
const thead=(head)=>'<thead><tr>'+head.map(h=>'<th scope="col">'+E(h)+'</th>').join('')+'</tr></thead>';
function renderIssues(issues,a){
  const list=[
    ['undated','Без даты','Нужна плановая дата.'],
    ['clarify','Данные на уточнение','Укажите недостающие данные в счёте.'],
    ['legacy','Старый долг','Назначьте дату по графику погашения.']
  ];
  $('issues-body').innerHTML=list.map(([k,name,help])=>{
    const items=issues[k];
    const head='<div class="issues-group"><h3>'+E(name)+' <span class="counter">'+items.length+'</span></h3><p>'+E(help)+'</p></div>';
    const body=items.map(o=>'<tr><td><strong>'+E(o.invoice?'Счёт '+o.invoice:o.id.toUpperCase())+'</strong><small>'+links(o)+'</small></td><td><strong>'+E(o.party)+'</strong><small>'+E(o.owner)+'</small></td><td class="value">'+E(money(o.remaining,a))+'</td><td class="note">'+E(o.issue||o.note)+'</td><td class="actions">'+btn('detail','Детали',o.id)+(k!=='clarify'?btn('move','Назначить дату',o.id):'')+'</td></tr>').join('');
    return head+(body?'<div class="table-scroll"><table class="detail-table">'+thead(['Счёт','Контрагент','Остаток','Причина','Действия'])+'<tbody>'+body+'</tbody></table></div>':empty('Нет позиций',''));
  }).join('');
}
function showModal(title,sub,body,wide=false){
  $('modal').classList.toggle('wide',wide);$('modal').scrollTop=0;
  $('modal-heading').textContent=title;$('modal-sub').textContent=sub;$('modal-content').innerHTML=body;
  if(!$('modal').open)$('modal').showModal();
}
const actions=(yes,caption='Сохранить')=>'<div class="dialog-actions">'+btn('close','Отмена','','secondary')+
  '<button class="button primary" type="'+(yes?'submit':'button')+'">'+E(caption)+'</button></div>';
const info=(label,value)=>'<div><small>'+E(label)+'</small><strong>'+E(value)+'</strong></div>';

const symbols={
  calendar:'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2M7 3v4m10-4v4M3 10h18M8 14h1m4 0h1m-6 3h1m4 0h1',
  clock:'M3 11a9 9 0 1 1 2 7M3 5v6h6m3-4v5l3 2',
  alert:'M12 3a9 9 0 1 0 .01 0M12 8v5m0 3v.2',
  left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',down:'M5 9l7 7 7-7',
  plus:'M12 5v14M5 12h14',download:'M12 3v12m-5-5 5 5 5-5M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4',
  in:'M18 6 6 18M6 7v11h11',out:'M6 18 18 6M7 6h11v11',bank:'M3 9h18L12 3 3 9ZM6 12v5m6-5v5m6-5v5M3 20h18',
  link:'M7 17 17 7M7 7h10v10',split:'M4 5h3c6 0 5 14 11 14h2l-3-3m3 3-3 3M4 19h3c1 0 2-1 3-3m4-8c1-2 2-3 4-3h2l-3 3m3-3-3-3',
  check:'M4 12l5 5L20 6',move:'M4 8h15l-4-4M20 16H5l4 4',close:'M6 6l12 12M6 18 18 6'
};
const icon=name=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${symbols[name]}"/></svg>`;
document.querySelectorAll('[data-icon]').forEach(i=>i.innerHTML=icon(i.dataset.icon));
const ruleKey='payment-calendar-v2-1812';
function readState(){
  try{
    const s=JSON.parse(sessionStorage.getItem(ruleKey)||'null');
    if(s&&M.valid(s.today)&&s.items?.length&&s.plans&&s.history)return s;
  }catch{}
  return M.fresh();
}
let state=readState();
const OVERVIEW=13*7;
const defaults=()=>({account:M.accounts[0].id,first:state.today,horizon:7,selected:state.today===M.START?'2026-12-09':state.today,tab:'calendar',direction:'all',expanded:new Set(),picker:null,
  back:null,weekScroll:0,calendarFollowsToday:true,highlight:''});
const ui=defaults();
const overview=()=>ui.horizon===OVERVIEW;
const account=()=>M.accounts.find(a=>a.id===ui.account);
const records=()=>M.scoped(account(),state);
const getRecord=id=>records().find(o=>o.id===id);
const visibleDays=()=>M.days(account(),state).slice(M.dayDiff(M.START,ui.first),M.dayDiff(M.START,ui.first)+ui.horizon);
const currentDay=()=>visibleDays().find(d=>d.date===ui.selected);
const moneyHere=v=>money(v,account());
const sign=o=>o.kind==='in'?'+':'−';
const typeName=o=>o.kind==='in'?'Поступление':'Выплата';
const pretty=d=>df({day:'numeric',month:'long'}).format(isoDate(d));
const periodName=(s,t)=>s===t?pretty(s)+' '+s.slice(0,4):(s.slice(0,7)===t.slice(0,7)?Number(s.slice(-2)):pretty(s))+' – '+pretty(t)+' '+t.slice(0,4);
const dayPlan=(date=ui.selected)=>M.dayKey(ui.account,date);
const inReview=o=>o.phase==='Фактический'&&!o.missing.length&&o.approval!=='approved';
const label=o=>(o.invoice?'Счёт ':'Расход ')+M.ref(o)+M.partName(o);
const dealNums=o=>o.links.map(l=>l.deal).join(', ');
const links=o=>o.links.map(l=>`<a class="deal-link" data-action="deal" data-id="${o.id}" data-deal="${E(l.deal)}" href="#deal-${encodeURIComponent(l.deal)}">${E(l.deal)}${icon('link')}</a>`).join(' ');
const invoiceLink=o=>`<button class="invoice" data-action="detail" data-id="${o.id}">${E(label(o))}</button>`;
const risk=v=>v<0?'negative':'';
const table=(heads,body,cls='')=>`<table class="detail-table ${cls}">${thead(heads)}<tbody>${body}</tbody></table>`;
function metrics(ds,a){
  const balance=a.opening===null?null:a.opening+M.fact.filter(f=>f.account===a.id).reduce((s,f)=>s+(f.kind==='in'?f.amount:-f.amount),0);
  const negative=ds.filter(d=>d.close<0),low=negative.reduce((m,d)=>Math.min(m,d.close),0);
  const riskDates=overview()?short(negative.find(d=>d.close===low)?.date):negative.map(d=>short(d.date)).join(' · ');
  const metric=(pic,name,num,detail='',type='')=>`<div class="metric ${type}"><div class="metric-icon">${icon(pic)}</div><div><h3>${name}</h3><strong>${num}</strong>${detail?`<small>${detail}</small>`:''}</div></div>`;
  $('metrics').innerHTML=metric('bank','На счёте · '+short(state.today),moneyHere(balance),'','balance')+
    metric('in','План поступлений',moneyHere(M.sum(ds,'planIn')),'','credit')+
    metric('out','План выплат',moneyHere(M.sum(ds,'planOut')))+
    (negative.length?metric('alert','Кассовый разрыв',moneyHere(low),riskDates,'risk'):
    metric(balance===null?'alert':'check','Остаток на конец',moneyHere(ds.at(-1).close),balance===null?'Нет выписки':'','balance'));
}
const rows=[
  ['opening','Остаток на начало'],['planIn','План поступлений','in'],['factIn','Факт поступлений','in'],
  ['available','Доступно для платежей'],['planOut','План выплат','out'],['factOut','Факт выплат','out'],
  ['net','Чистый поток'],['close','Остаток на конец']
];
function renderMatrix(ds){
  const period=periodName(ds[0].date,ds.at(-1).date);
  $('start-text').textContent=period;
  const picked=d=>d.date===ui.selected?'picked':'';
  const header=ds.map(d=>`<th scope="col" class="${picked(d)}"><button data-day="${d.date}" aria-pressed="${!!picked(d)}" title="${pretty(d.date)}">
    <span>${short(d.date)}</span> <small>${dayDf.format(isoDate(d.date))}</small>${d.close<0?'<i class="risk-mark" title="Кассовый разрыв"></i>':''}${d.draft?.confirmed?icon('check'):''}</button></th>`).join('');
  const lines=rows.slice();
  if(ds.some(d=>d.draft||d.preview!==d.close))lines.push(['preview','Остаток по выбору']);
  let html='';
  for(const [key,name,flow] of lines){
    const plan=key.startsWith('plan'),expanded=ui.expanded.has(key);
    const cls=(key==='close'?'total':key==='preview'?'preview':key==='available'||key==='net'?'subtotal':key.startsWith('fact')?'facts':'')+(key===ui.highlight?' from-week':'');
    html+=`<tr class="${cls}"><th scope="row">${plan?`<button class="expand" data-expand="${key}" aria-expanded="${expanded}">${icon(expanded?'down':'right')}${name}</button>`:name}</th>`;
    html+=ds.map(d=>`<td class="${picked(d)} ${risk(d[key])}"><button data-day="${d.date}" data-flow="${flow||'all'}" data-fact="${key.startsWith('fact')}" aria-label="${name}, ${short(d.date)}: ${moneyHere(d[key])}">${flow&&!d[key]?'—':digits(d[key])}</button></td>`).join('')+'</tr>';
    if(!plan||!expanded)continue;
    const entries=ds.flatMap(d=>d.plan.filter(o=>o.kind===flow));
    for(const o of entries){
      html+=`<tr class="subrow"><th><button data-action="detail" data-id="${o.id}" title="${E(label(o)+' · '+o.party)}">${E(M.ref(o)+(o.part?' / '+o.part:'')+' · '+o.party)}</button></th>`+
      ds.map(d=>`<td class="${picked(d)}">${o.planned===d.date?`<button data-action="detail" data-id="${o.id}">${digits(o.remaining)}</button>`:'·'}</td>`).join('')+'</tr>';
    }
    if(!entries.length)html+=`<tr class="subrow"><th>Нет операций</th><td colspan="${ds.length}"></td></tr>`;
  }
  $('matrix').innerHTML=`<table class="matrix ${ds.length===1?'single':''}"><colgroup><col>${ds.map(()=>'<col>').join('')}</colgroup><thead><tr><th>Показатель, ${unit(account())}</th>${header}</tr></thead><tbody>${html}</tbody></table>`;
}
const weekRows=[
  ['opening','Остаток на начало'],['planIn','План поступлений','planned'],['factIn','Факт поступлений','facts'],
  ['planOut','План выплат','planned'],['factOut','Факт выплат','facts'],['selected','Выбрано к выплате'],
  ['net','Чистый поток','subtotal'],['close','Остаток на конец','total'],['minimum','Минимум за неделю','minimum']
];
function renderWeeks(ds){
  const weeks=M.weeks(ds),active=M.monday(ui.selected);
  const interval=w=>short(w.from)+'–'+short(w.to);
  const picked=w=>active===w.from?'picked':'';
  $('start-text').textContent=full(ds[0].date)+' – '+full(ds.at(-1).date);
  const headers=weeks.map(w=>`<th scope="col" class="${picked(w)}"><button data-week="${w.from}" aria-pressed="${!!picked(w)}"
    title="Открыть неделю ${full(w.from)} – ${full(w.to)}">${interval(w)}</button></th>`).join('');
  const body=weekRows.map(([field,name,cls=''])=>{
    const cells=weeks.map(w=>{
      const value=w[field],low=field==='minimum'&&w.minimumDate;
      const amount=(!value&&['planIn','planOut','factIn','factOut','selected'].includes(field))?'—':digits(value);
      const label=low?name+', '+short(low):name+', '+interval(w);
      return `<td class="${picked(w)} ${risk(value)}"><button data-week="${w.from}" data-field="${field}"
        aria-label="${label}: ${moneyHere(value)}">${amount}${low?`<small>${short(low)}</small>`:''}</button></td>`;
    }).join('');
    return `<tr class="${cls}"><th scope="row">${name}</th>${cells}</tr>`;
  }).join('');
  $('matrix').innerHTML=`<table class="matrix weekly" aria-label="План и факт по неделям"><colgroup><col><col span="13"></colgroup>
    <thead><tr><th scope="col">Показатель, ${unit(account())}</th>${headers}</tr></thead><tbody>${body}</tbody></table>`;
  if(ui.tab!=='calendar')return;
  $('matrix').scrollLeft=ui.weekScroll;
  const cell=$('matrix').querySelector('thead .picked');
  if(cell&&ui.revealWeek){
    const box=$('matrix'),start=box.getBoundingClientRect().left;
    const bounds=cell.getBoundingClientRect(),labels=box.querySelector('th').offsetWidth;
    if(bounds.left<start+labels-1)box.scrollLeft+=bounds.left-start-labels;
    else if(bounds.right>start+box.clientWidth+1)box.scrollLeft+=bounds.right-start-box.clientWidth;
    ui.revealWeek=false;
  }
  updateWindow();
}
// Прокрутка внутри 13 недель не меняет диапазон и суммы над таблицей.
function updateWindow(){
  const box=$('matrix');
  if(!overview()||!box.clientWidth)return;
  const width=box.querySelector('thead th:nth-child(2)').getBoundingClientRect().width;
  const visible=(box.clientWidth-box.querySelector('th').offsetWidth)/width;
  const first=Math.round(box.scrollLeft/width)+1,last=Math.min(13,first+Math.max(1,Math.round(visible))-1);
  $('week-count').textContent=(first===last?'Неделя '+first:'Недели '+first+'–'+last)+' из 13';
  $('scroll-left').disabled=box.scrollLeft<1;
  $('scroll-right').disabled=box.scrollLeft+box.clientWidth>=box.scrollWidth-1;
  ui.weekScroll=box.scrollLeft;
}
$('matrix').addEventListener('scroll',updateWindow,{passive:true});
window.addEventListener('resize',updateWindow);
function statusFor(o){
  const chips=[chip(o.phase,o.phase==='Плановый'?'neutral':'blue')];
  if(o.kind==='out'){
    if(o.ready)chips.push(chip('Проверен'));
    else if(inReview(o))chips.push(chip('На проверке','warn'));
    else chips.push(chip('Не готов','warn'));
  }
  if(o.urgent)chips.push(chip('Срочно','warn'));
  if(o.settled)chips.push(chip('Частично','neutral'));
  if(o.auto)chips.push(chip('Автоперенос','warn'));
  if(o.overdueDays)chips.push(chip('Просрочен на '+o.overdueDays+' дн.','red'));
  return chips.join('');
}

function opRow(o,d){
  const out=o.kind==='out',canChoose=out&&o.ready&&d.date>=state.today;
  const checked=d.picked.some(x=>x.id===o.id);
  let control=out?`<input type="checkbox" data-choice="${o.id}" aria-label="Выбрать ${E(label(o))}" ${checked?'checked':''} ${canChoose?'':'disabled'} title="${canChoose?'Включить в план дня':'Счёт пока не готов к выбору'}">`:`<span class="flow-in">${icon('in')}</span>`;
  const action=out&&d.date>=state.today;
  const note=o.comment||o.note||'';
  return `<tr class="op-row ${checked?'chosen':''}" data-row="${o.id}">
    <td>${control}</td>
    <td>${invoiceLink(o)}<div class="deal-links">${links(o)}</div></td>
    <td><strong>${E(o.party)}</strong><small>${E(o.links.map(l=>l.owner).join(', '))}</small>${note?`<small class="note">${E(note)}</small>`:''}</td>
    <td><strong>${full(o.planned)}</strong><small>Срок: ${short(o.termDue)}</small></td>
    <td class="value ${o.kind}">${sign(o)}${moneyHere(o.remaining)}${o.settled?`<small>Из ${moneyHere(o.amount)}</small>`:''}</td>
    <td><div class="status-stack">${statusFor(o)}</div></td>
    <td class="actions">${action&&inReview(o)?btn('review','Проверить',o.id):''}${action?btn('move','Перенести',o.id):''}${action&&o.ready&&!o.part?btn('split','Разделить',o.id):''}${!action?btn('detail','Детали',o.id):''}</td></tr>`;
}
function renderDay(d,recs){
  const isPast=d.date<state.today;
  $('day-heading').textContent='План на '+pretty(d.date);
  $('plan-state').innerHTML=d.draft?.confirmed?chip('Подтверждён'):isPast?chip('Прошедшая дата','neutral'):chip('Черновик','neutral');
  $('add-plan').disabled=isPast;
  document.querySelectorAll('[data-direction]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.direction===ui.direction)));
  const total=d.picked.length,confirmed=d.draft?.confirmed;
  $('plan-strip').innerHTML=`<div class="strip-values">
    <span>Поступления <b class="incoming">${moneyHere(d.planIn)}</b></span>
    <span>Выбрано выплат: ${total} <b>${moneyHere(d.selected)}</b></span>
    <span>После выбора <b class="${risk(d.afterChoice)}">${moneyHere(d.afterChoice)}</b></span>
    </div><div class="strip-actions">${d.draft&&!isPast?btn('clear','Сбросить выбор','','text-only small'):''}
    ${isPast?'':btn('confirm',confirmed?'План подтверждён':'Подтвердить план','','primary small',!total||confirmed?' disabled':'')}</div>`;
  const list=d.plan.filter(o=>ui.direction==='all'||o.kind===ui.direction);
  const ready=d.out.filter(o=>o.ready);
  const check=ui.direction!=='in'&&ready.length&&!isPast?`<input type="checkbox" id="select-ready" aria-label="Выбрать все проверенные выплаты" title="Выбрать все проверенные выплаты" ${total===ready.length?'checked':''}>`:'';
  const columns=['Счёт / сделка','Контрагент / ответственный','Дата в плане','Остаток','Тип / проверка','Действия'];
  let content='';
  if(list.length)content=`<table class="detail-table daily"><thead><tr><th>${check}</th>${columns.map(x=>'<th>'+x+'</th>').join('')}</tr></thead><tbody>${list.map(o=>opRow(o,d)).join('')}</tbody></table>`;
  else content=empty('На эту дату нет запланированных операций',isPast?'Выберите текущий или будущий день.':'Измените фильтр или добавьте счёт в план.');
  const actual=d.actual.filter(f=>ui.direction==='all'||f.kind===ui.direction);
  if(actual.length)content+=`<details id="actuals" ${ui.facts?'open':''}><summary>Выписка за ${short(d.date)} · ${actual.length} ${actual.length===1?'операция':'операции'}</summary>`+
    table(['Время','Операция','Счёт','Контрагент','Сумма'],actual.map(f=>{
      const o=recs.find(r=>r.root===f.op);
      return `<tr><td>${f.time}</td><td>${f.kind==='in'?'Зачислено':'Списано'}</td><td>${o?`<button class="invoice" data-action="detail" data-id="${o.id}">${E(M.ref(o))}</button>`:'—'}</td><td>${E(o?.party)}</td><td class="value ${f.kind}">${sign(f)+moneyHere(f.amount)}</td></tr>`;
    }).join(''))+'</details>';
  $('day-table').innerHTML=content;
  if($('select-ready'))$('select-ready').indeterminate=total>0&&total<ready.length;
}
function render(){
  const a=account(),recs=records(),ds=visibleDays(),issues=M.issueGroups(recs),count=Object.values(issues).flat().length;
  if(!ds.some(x=>x.date===ui.selected))ui.selected=ds[0].date;
  dropdowns();
  $('demo-date').textContent='Демоданные · '+short(state.today);
  $('issue-count').textContent=count;
  $('prev').disabled=ui.first===M.START;
  $('next').disabled=ds.at(-1).date===M.MAX;
  $('start-date').max=overview()?M.add(M.MAX,7-OVERVIEW):M.add(M.MAX,1-ui.horizon);
  $('calendar-grid').setAttribute('aria-label',overview()?'Календарь по неделям':'Календарь по дням');
  $('back-weeks').hidden=!ui.back||overview();
  $('week-tools').hidden=!overview();
  $('operations').hidden=overview();
  document.querySelectorAll('nav [data-nav]').forEach(b=>b.dataset.nav===ui.tab?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
  document.querySelectorAll('[data-horizon]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.horizon===ui.horizon)));
  ['calendar','history','issues'].forEach(k=>$(k+'-view').hidden=ui.tab!==k);
  metrics(ds,a);
  if(overview())renderWeeks(ds);
  else{renderMatrix(ds);renderDay(ds.find(d=>d.date===ui.selected),recs);}
  $('coverage').innerHTML=(a.opening===null?'Нет начального остатка по выписке. ':'')+
    (count?`<button class="link" data-nav="issues">Вне расчёта: ${count}</button> · `:'')+
    (overview()?'В итогах учтены все 13 недель. Выбранные выплаты уже входят в план выплат.':
      'В прогнозе учтены все платежи по датам. Остаток по выбору учитывает отмеченные выплаты в редактируемых днях.');
  if(ui.tab==='issues')renderIssues(issues,a);
  if(ui.tab==='history')renderHistory();
}
function renderHistory(){
  const entries=state.history.filter(x=>x.account===ui.account);
  $('history-body').innerHTML=entries.length?'<div class="table-scroll">'+table(['День','Счёт','Действие','Было','Стало','Комментарий'],entries.map(x=>
    `<tr><td>${full(x.date)}</td><td>${E(x.invoice)}</td><td>${E(x.action)}</td><td>${full(x.from)}</td><td>${full(x.to)}</td><td class="note">${E(x.reason)}</td></tr>`).join(''))+'</div>':empty('История пока пуста','Здесь появятся добавления, переносы, разделения и подтверждения плана.');
}
function goDate(date){
  const lastStart=M.add(M.MAX,1-ui.horizon);
  const first=(overview()||ui.back&&ui.horizon===7)?M.monday(date):date;
  ui.first=first<M.START?M.START:first>lastStart?lastStart:first;
  ui.selected=date<M.START?M.START:date>M.MAX?M.MAX:date;
  if(overview()){ui.weekScroll=0;ui.revealWeek=true;}
  ui.highlight='';
  ui.facts=false;ui.direction='all';ui.tab='calendar';
}
function openWeek(from,field=''){
  const days=visibleDays().filter(d=>M.monday(d.date)===from);
  const selected=days.find(d=>d.date===ui.selected);
  let target=selected||days[0];
  if(field==='minimum')target=days.reduce((a,b)=>b.close<a.close?b:a);
  else if(field==='opening')target=days[0];
  else if(field==='close')target=days.at(-1);
  else if(field&&!selected?.[field])target=days.find(d=>d[field])||target;
  ui.back={first:ui.first,scroll:$('matrix').scrollLeft,follow:ui.calendarFollowsToday};
  ui.horizon=7;
  goDate(target.date);
  ui.highlight=field==='minimum'?'close':field;
  ui.direction=field.endsWith('In')?'in':field.endsWith('Out')||field==='selected'?'out':'all';
  ui.facts=field.startsWith('fact');
  if(field.startsWith('plan'))ui.expanded.add(field);
  $('matrix').scrollLeft=0;
  render();
  const current=$('matrix').querySelector('thead .picked button');
  if(current){
    current.focus({preventScroll:true});
    current.scrollIntoView({block:'nearest',inline:'nearest'});
  }
}
function returnToWeeks(){
  const back=ui.back;
  if(!back)return;
  const selected=ui.selected;
  ui.back=null;ui.horizon=OVERVIEW;
  goDate(back.first);
  if(selected>=back.first&&selected<M.add(back.first,OVERVIEW))ui.selected=selected;
  ui.weekScroll=back.scroll;
  ui.calendarFollowsToday=back.follow;
  render();
}
function focusToday(){
  ui.back=null;
  if(overview()){
    ui.calendarFollowsToday=true;
    goDate(state.today);
    return;
  }
  const keepWeek=state.today>=ui.first&&state.today<M.add(ui.first,ui.horizon);
  if(!keepWeek)goDate(state.today);
  else Object.assign(ui,{selected:state.today,direction:'all',tab:'calendar',facts:false});
}
function finish(msg){
  persist();$('modal').close();render();message(msg);
}
function pick(o,on){
  if(!o?.ready||o.kind!=='out'||o.planned!==ui.selected||o.planned<state.today)return;
  M.setChoice(state,o,on);
}


function openPicker(){
  if(ui.selected<state.today)return;
  ui.picker=new Set();
  showModal('Добавить в план на '+pretty(ui.selected),'Фактические счета · '+account().company+' · '+account().currency,
    `<form id="picker-form">
      <div class="picker-filters">
        <label class="form-label">Поиск<input autofocus id="search" type="search" placeholder="Номер счёта, сделка, контрагент"></label>
        <label class="form-label">Дата сделки<input type="date" lang="ru" id="search-date"></label>
        <label class="form-label">Направление<select id="search-kind"><option value="">Все</option><option value="out">Выплаты</option><option value="in">Поступления</option></select></label>
        <label class="form-label">Плановая дата<select id="search-plan"><option value="">Любая</option><option value="none">Без даты</option><option value="other">Другой день</option><option value="today">Выбранный день</option></select></label>
      </div>
      <div class="table-scroll picker-list" id="picker-list"></div>
      <div id="picker-info" aria-live="polite"></div>
      <div class="dialog-actions">${btn('close','Отмена')}<button id="submit-pick" class="button primary" disabled>Добавить в план</button></div>
    </form>`,true);
  if(ui.direction!=='all')$('search-kind').value=ui.direction;
  renderPicker();
}
function pool(){
  const rank=o=>o.issue?5:!o.planned?0:o.planned!==ui.selected?1:2;
  return records().filter(o=>o.phase==='Фактический'&&o.remaining!==0)
    .sort((a,b)=>rank(a)-rank(b)||String(a.planned).localeCompare(String(b.planned)));
}
function renderPicker(){
  const search=$('search').value.toLowerCase().trim(),date=$('search-date').value,kind=$('search-kind').value,mode=$('search-plan').value;
  const list=pool().filter(o=>(!kind||o.kind===kind)&&(!date||o.links.some(l=>l.date===date))&&
      (!mode||(mode==='none'?!o.planned:mode==='today'?o.planned===ui.selected:o.planned&&o.planned!==ui.selected))&&
      [M.ref(o),dealNums(o),o.party].join(' ').toLowerCase().includes(search));
  const body=list.map(o=>{
    const same=o.planned===ui.selected;
    const past=o.planned&&o.planned<state.today;
    const desc=o.issue||(same?'Уже в плане':past?'Прошедшая дата':o.planned?'Перенести':'Добавить');
    const blocked=!!o.issue||past||same||!o.remaining;
    return `<tr class="${blocked?'locked':''}"><td><input aria-label="${desc} ${E(label(o))}" type="checkbox" data-from-pool="${o.id}" ${blocked?'disabled':''} ${ui.picker.has(o.id)?'checked':''}></td>
      <td><strong>${E(label(o))}</strong>${o.links.map(l=>`<small>${E(l.deal)} от ${full(l.date)}</small>`).join('')}</td>
      <td>${E(o.party)}<small>${typeName(o)}${o.kind==='out'&&!o.ready?' · На проверке':''}</small></td>
      <td>${full(o.termDue)}</td><td>${o.planned?full(o.planned):'Без даты'}</td>
      <td class="value ${o.kind}">${sign(o)}${moneyHere(o.remaining)}</td>
      <td>${chip(desc,blocked?'neutral':o.planned?'warn':'')}</td></tr>`;
  }).join('');
  $('picker-list').innerHTML=body?table(['','Счёт и сделка','Контрагент','Срок оплаты','Сейчас в плане','Остаток','Действие'],body):empty('Счета не найдены','Измените номер, дату или направление.');
  pickerTotals();
}
function pickerTotals(){
  const chosen=pool().filter(o=>ui.picker.has(o.id));
  const changed=chosen.filter(o=>o.planned);
  const added=chosen.filter(o=>!o.planned);
  $('submit-pick').disabled=!chosen.length;
  $('submit-pick').textContent=changed.length&&!added.length?'Перенести на '+short(ui.selected):'Добавить в план';
  const after=structuredClone(state);
  chosen.forEach(o=>M.move(after,o.id,ui.selected,''));
  const close=M.days(account(),after).find(d=>d.date===ui.selected).close;
  $('picker-info').innerHTML=chosen.length?
    `<div class="pick-summary">Выбрано: <b>${chosen.length}</b> · Поступления: <b>${moneyHere(M.sum(chosen.filter(o=>o.kind==='in')))}</b> · Выплаты: <b>${moneyHere(M.sum(chosen.filter(o=>o.kind==='out')))}</b> · На конец дня: <b class="${risk(close)}">${moneyHere(close)}</b></div>`+
    (changed.length?`<div class="message warn">Изменится дата: ${E(changed.map(o=>label(o)+' ('+short(o.planned)+' → '+short(ui.selected)+')').join(', '))}. Повторных строк не появится.</div>`:''):
    '<p class="hint">Счета с другой датой можно перенести. Уже добавленные на этот день повторно выбрать нельзя.</p>';
}
function applyPicker(){
  const chosen=pool().filter(o=>ui.picker.has(o.id)&&!o.issue&&o.remaining>0&&o.planned!==ui.selected);
  if(!chosen.length||ui.selected<state.today)return;
  for(const o of chosen){
    M.move(state,o.id,ui.selected,'Добавлено финансистом на выбранный день');
    if(o.kind==='out'&&o.ready)M.setChoice(state,{...o,planned:ui.selected},true);
  }
  ui.direction='all';
  finish('В плане на '+short(ui.selected)+': '+chosen.map(o=>M.ref(o)).join(', '));
}
function detail(o){
  if(!o)return;
  const a=account(),h=state.history.filter(i=>i.root===o.root);
  const why=o.issue?'<div class="message warn">'+E(o.issue)+'</div>':'';
  const paid=M.sum(M.fact.filter(f=>f.op===o.root),'amount');
  const siblings=records().filter(r=>r.root===o.root);
  const splitRows=o.part?'<h3>Части счёта</h3>'+table(['Платёж','План','Сумма'],siblings.map(i=>`<tr><td>${invoiceLink(i)}</td><td>${full(i.planned)}</td><td>${moneyHere(i.amount)}</td></tr>`).join('')):'';
  const canEdit=(o.kind==='out'||!o.planned)&&o.remaining>0&&!o.issue&&(!o.planned||o.planned>=state.today);
  showModal(label(o),o.party+' · '+typeName(o),why+
    `<div class="deal-links detail-links">${links(o)}${o.links.length>1?' · Один счёт на несколько сделок':''}</div>
    <div class="info-grid">${info('Дата в плане',full(o.planned))}${info('Срок оплаты',full(o.termDue))}
    ${info('Сумма счёта',moneyHere(o.total))}${info('Проведено по счёту',moneyHere(paid))}
    ${info(o.part?'К оплате по части':'Остаток',moneyHere(o.remaining))}${info('Первоначальная дата',full(o.original))}
    ${info('Расчётный счёт',o.account?a.name:'Не выбран')}${info('Ответственный',o.links.map(l=>l.owner).join(', '))}</div>
    <div class="status-stack">${statusFor(o)}</div>
    ${o.comment||o.note?`<p class="note">${E(o.comment||o.note)}</p>`:''}${splitRows}
    ${o.kind==='out'?`<p class="hint">Автопроверка: ${o.missing.length?'не заполнено: '+E(o.missing.join(', ')):'все обязательные поля и файл на месте'}.<br>Проверка финансиста: ${o.ready?'выполнена':inReview(o)?'ожидается':'ещё не начата'}.</p>`:''}
    ${h.length?'<h3>Изменения</h3><ol class="dialog-history">'+h.map(x=>`<li>${E(x.action)} · ${short(x.from)}${x.to?' → '+short(x.to):''} · ${E(x.reason)}</li>`).join('')+'</ol>':''}
    <div class="dialog-actions">${btn('close','Закрыть')}
     ${canEdit&&inReview(o)?btn('review','Проверить',o.id):''}
     ${canEdit&&o.ready&&!o.part&&o.planned?btn('split','Разделить',o.id):''}
     ${canEdit?btn('move',o.planned?'Перенести':'Назначить дату',o.id,'primary'):''}</div>`);
}
function showDeal(o,deal){
  const row=o.links.find(l=>l.deal===deal);
  if(!row)return;
  const others=records().filter(i=>i.links.some(l=>l.deal===deal));
  showModal('Сделка '+deal,'Карточка сделки · демоданные',
   `<div class="info-grid">${info('Дата сделки',full(row.date))}${info('Ответственный',row.owner)}</div>
   <h3>Счета по сделке</h3>
   ${table(['Счёт','Контрагент','В плане','Остаток по счёту / части'],others.map(i=>`<tr><td>${invoiceLink(i)}</td><td>${E(i.party)}</td><td>${short(i.planned)}</td><td class="value">${sign(i)+moneyHere(i.remaining)}</td></tr>`).join(''))}
   ${o.links.length>1?`<p>Распределение счёта ${E(M.ref(o))} между сделками:</p>${o.links.map(l=>`<p>${E(l.deal)} · ${E(l.owner)} · <b>${moneyHere(l.amount)}</b></p>`).join('')}<p class="hint">Итого один счёт на ${moneyHere(o.total)}.</p>`:''}
   <div class="dialog-actions">${btn('close','К календарю')}</div>`);
}


function move(o){
  if(!o||o.issue||!o.remaining||o.planned&&(o.kind!=='out'||o.planned<state.today))return;
  showModal(o.kind==='in'?'Назначить дату поступления':o.planned?'Перенести выплату':'Назначить дату оплаты',label(o)+' · '+o.party,
    `<form id="move-form" data-id="${o.id}" class="dialog-fields">
      <div class="info-grid">${info('Дата в плане',full(o.planned))}${info('Неоплаченный остаток',moneyHere(o.remaining))}</div>
      <label class="form-label">Новая плановая дата<input id="move-date" name="date" type="date" min="${state.today}" max="${M.MAX}" value="${o.planned||(ui.selected<state.today?state.today:ui.selected)}" required></label>
      <div id="move-impact" class="message" aria-live="polite" hidden></div>
      <label class="form-label">${o.planned?'Причина переноса':'Комментарий'}<textarea id="move-reason" name="reason" placeholder="${o.kind==='in'?'Например, дату подтвердил клиент':'Например, согласовано с логистом'}" maxlength="180" ${o.planned?'required':''}></textarea></label>
      ${actions(true,o.planned?'Перенести':'Назначить дату')}</form>`);
  moveImpact();
}
function moveImpact(){
  const o=getRecord($('move-form').dataset.id),date=$('move-date').value,p=$('move-impact');
  if(!M.valid(date)||date<state.today||o.planned===date){p.hidden=true;return;}
  const altered=structuredClone(state);
  M.move(altered,o.id,date,'');
  const next=M.days(account(),altered), old=M.days(account(),state);
  const close=(seq,d)=>seq.find(x=>x.date===d)?.close;
  p.innerHTML=(account().opening===null?'':`<b>Остаток на конец дня</b>${[o.planned,date].filter(Boolean).map(d=>`<div>${short(d)}: ${moneyHere(close(old,d))} → <b class="${risk(close(next,d))}">${moneyHere(close(next,d))}</b></div>`).join('')}`)+
    (o.termDue&&date>o.termDue?'Новая дата позже срока оплаты '+short(o.termDue)+'.':'');
  p.classList.toggle('warn',close(next,date)<0||!!(o.termDue&&date>o.termDue));
  p.hidden=!p.innerHTML;
}
function split(o){
  if(o.part||!o.ready||!o.planned||o.planned<state.today)return;
  showModal('Разделить выплату',label(o)+' · '+o.party,
    `<form id="split-form" data-id="${o.id}">
      <div class="info-grid">${info('К распределению',moneyHere(o.remaining))}${info('Срок оплаты',full(o.termDue))}</div>
      <p class="hint">Разделите остаток, если частичная оплата предусмотрена документом или согласована с контрагентом.</p>
      <div id="parts"></div>
      <div class="parts-tools">${btn('more','+ Добавить часть')}<span id="part-total" aria-live="polite"></span></div>
      <label class="form-label">Комментарий об условиях оплаты *<textarea required name="comment" id="split-comment" maxlength="300" placeholder="Например, 30 % авансом и 70 % после выгрузки по договору-заявке"></textarea></label>
      <p id="split-help" class="hint"></p>${actions(true,'Разделить выплату')}
     </form>`);
  const first=M.cash(o.remaining*.3);
  addPart(o.planned,first,30);
  addPart(o.termDue&&o.termDue>o.planned?o.termDue:o.planned,M.cash(o.remaining-first),70);
  updateParts();
}
function addPart(date,amount,share){
  $('parts').insertAdjacentHTML('beforeend',`<div class="part-row">
    <strong></strong><label class="form-label">Доля, %<input class="share" type="number" step="any" min="0" max="100" value="${share}"></label>
    <label class="form-label">Сумма, ${unit(account())}<input required class="sum" type="number" min="0.01" step="0.01" value="${amount}"></label>
    <label class="form-label">Дата<input class="part-date" type="date" required min="${state.today}" max="${M.MAX}" value="${date}"></label>
    <button class="remove" type="button" aria-label="Удалить часть" data-action="remove-part">${icon('close')}</button></div>`);
}
const partRows=()=>Array.from($('parts').children);
const partsData=()=>partRows().map(r=>({date:r.querySelector('.part-date').value,amount:+r.querySelector('.sum').value}));
function updateParts(t){
  const o=getRecord($('split-form').dataset.id),rows=partRows();
  const base=o.remaining;
  let row=t?.closest('.part-row');
  if(row&&(t.matches('.share')||t.matches('.sum'))){
    const percent=t.matches('.share');
    if(percent)row.querySelector('.sum').value=t.value===''?'':M.cash(base*(+t.value)/100);
    else row.querySelector('.share').value=t.value===''?'':M.cash(+t.value*100/base);
    const last=rows.at(-1),other=rows.length===2&&last===row?rows[0]:last;
    if(other!==row){
      const rest=M.cash(base-rows.filter(r=>r!==other).reduce((s,r)=>s+Number(r.querySelector('.sum').value),0));
      other.querySelector('.sum').value=Math.max(0,rest);
      other.querySelector('.share').value=M.cash(Math.max(0,rest*100/base));
    }
  }
  rows.forEach((r,i)=>{
    r.querySelector('strong').textContent=(i+1)+'.';
    r.querySelector('.remove').disabled=rows.length<=2;
  });
  const parts=partsData(),diff=M.cash(base-M.sum(parts,'amount'));
  $('part-total').textContent=diff===0?'Распределено '+moneyHere(base):diff<0?'Превышение: '+moneyHere(-diff):'Осталось: '+moneyHere(diff);
  $('part-total').className=diff?'negative':'incoming';
  const comment=$('split-comment').value.trim();
  const invalid=parts.some(p=>p.amount<=0||!M.valid(p.date)||p.date<state.today);
  $('split-help').textContent=invalid?'Укажите положительную сумму и дату каждой части.':diff?'Сумма всех частей должна совпасть с остатком.':!comment?'Укажите основание для частичной оплаты.':parts.some(p=>p.date>o.termDue)&&o.termDue?'Одна из дат позже срока оплаты.':'Каждая часть появится в календаре отдельно.';
  $('split-form').querySelector('[type=submit]').disabled=!!diff||invalid||!comment;
}
function review(o){
  if(!inReview(o))return;
  showModal('Проверить счёт',label(o)+' · '+o.party,`<form id="review-form" data-id="${o.id}">
    <div class="message">Автопроверка пройдена: обязательные поля заполнены, файл приложен.</div>
    <div class="info-grid">${info('Сумма',moneyHere(o.total))}${info('Срок оплаты',full(o.termDue))}${info('Сделка',dealNums(o))}${info('Счёт списания',account().name)}</div>
    <p class="hint">Демонстрация ручной проверки. Достоверность сведений подтверждает финансист.</p>
    <label class="tick"><input id="reviewed" type="checkbox" required>Я сверил данные счёта с документами</label>
    ${actions(true,'Подтвердить проверку')}</form>`);
}
function confirmPlan(d){
  if(!d.picked.length||d.draft.confirmed)return;
  const left=d.out.length-d.picked.length;
  showModal('Подтвердить план на '+pretty(d.date),account().company+' · '+account().name,
    `<form id="confirm-form">
      <div class="info-grid">${info('Выбрано к выплате',moneyHere(d.selected))}${info('Остаток по выбору',moneyHere(d.afterChoice))}</div>
      ${table(['Счёт','Контрагент','Сумма'],d.picked.map(o=>`<tr><td>${E(label(o))}</td><td>${E(o.party)}</td><td class="value">${moneyHere(o.remaining)}</td></tr>`).join(''))}
      ${d.afterChoice<0?`<div class="message warn">По выбранным выплатам не хватает ${moneyHere(-d.afterChoice)}.</div>`:''}
      <p class="hint">${left?'Вне выбора: '+left+'. Эти выплаты останутся в прогнозе. ':''}Подтверждение сохраняет план дня. Деньги не списываются.</p>
      ${actions(true,'Подтвердить план')}</form>`);
}


function demo(){
  const n=M.accounts.reduce((s,a)=>s+M.scoped(a,state).filter(o=>o.kind==='out'&&o.bucket==='dated'&&o.remaining>0&&o.planned===state.today).length,0);
  showModal('Демоданные · '+pretty(state.today),'Изменения видны только в этой вкладке.',
    `<h3>Перейти к следующему дню</h3>
    <p>Платежи без подтверждённого списания автоматически перейдут на ${short(M.add(state.today,1))}. К переносу по всем счетам: <b>${n}</b>.</p>
    <p class="hint">Переносится только неоплаченный остаток. Договорный срок и факты по выписке сохраняются. Переключение дат в календаре само по себе ничего не переносит.</p>
    <div class="dialog-actions">${btn('reset','Сбросить пример','','secondary')}${btn('today','К текущему дню')}${btn('advance','Следующий день','','primary',state.today>=M.MAX?' disabled':'')}</div>`);
}
function tick(){
  const now=M.isoNow();
  if(!state.clock||now<=state.clock)return;
  for(let n=0;n<M.dayDiff(state.clock,now)&&state.today<M.MAX;n++)M.advance(state);
  state.clock=now;persist();
  if(overview()&&ui.calendarFollowsToday)goDate(state.today);
  else if(!overview()&&!ui.back)focusToday();
  $('modal').close();render();
}
function renderExport(){
  const a=account(),recs=records(),ds=visibleDays();
  const calendar=overview()?[
    ['Начало недели','Конец недели','Остаток на начало','План поступлений','Факт поступлений','План выплат','Факт выплат','Выбрано к выплате','Чистый поток','Остаток на конец','Минимум за неделю','Дата минимума','Валюта'],
    ...M.weeks(ds).map(w=>[full(w.from),full(w.to),w.opening,w.planIn,w.factIn,w.planOut,w.factOut,w.selected,w.net,w.close,w.minimum,full(w.minimumDate),a.currency])
  ]:[
    ['Дата','Остаток на начало','План поступлений','Факт поступлений','Доступно','План выплат','Факт выплат','Чистый поток','Остаток на конец','Выбрано','Остаток по выбору','План дня','Валюта'],
    ...ds.map(d=>[full(d.date),d.opening,d.planIn,d.factIn,d.available,d.planOut,d.factOut,d.net,d.close,d.draft?d.selected:null,d.preview,d.draft?.confirmed?'Подтверждён':'Черновик',a.currency])
  ];
  const columns=['Тип','Сделка','Счёт','Контрагент','Ответственный','Плановая дата','Срок оплаты','Тип счёта','Часть','Остаток по операции','Валюта','Выбор','Проверка','Комментарий'];
  const opRow=o=>[typeName(o),dealNums(o),M.ref(o),o.party,o.links.map(l=>l.owner).join(', '),full(o.planned),full(o.termDue),o.phase,o.part?o.part+' из '+o.count:'',o.remaining,a.currency,state.plans[dayPlan(o.planned)]?.ids.includes(o.id)?'Да':'',o.kind==='in'?'':o.ready?'Проверен':'Не проверен',o.issue||o.comment||o.note];
  const shown=ds.flatMap(d=>d.plan);
  globalThis.PKExcel.save('platezhnyy-kalendar-'+ui.first+(overview()?'-13-weeks':'')+'.xlsx',[
    {name:'Календарь',rows:calendar},
    {name:'Платежи',rows:[columns,...shown.map(opRow)]},
    {name:'На уточнение',rows:[columns,...recs.filter(o=>o.bucket!=='dated').map(opRow)]}
  ]);
  message('Календарь выгружен в Excel');
}
function openDay(b){
  ui.highlight='';
  ui.selected=b.dataset.day;ui.facts=b.dataset.fact==='true';ui.direction=b.dataset.flow||'all';
  render();
  if($('operations').getBoundingClientRect().top>window.innerHeight-135)$('operations').scrollIntoView({block:'start',behavior:'smooth'});
}
document.addEventListener('change',e=>{
  const t=e.target;
  if(t.id==='org'||t.id==='account'||t.id==='currency'){
    const a=M.accounts.find(a=>t.id==='org'?a.company===t.value:t.id==='account'?a.id===t.value:a.company===account().company&&a.currency===t.value);
    if(a){ui.account=a.id;ui.direction='all';render();}
  }
  if(t.id==='start-date'){
    if(M.valid(t.value)){ui.calendarFollowsToday=false;goDate(t.value);}
    render();
  }
  if(t.dataset.choice||t.id==='select-ready'){
    const d=currentDay(),all=t.id==='select-ready';
    if(all)d.out.forEach(o=>pick(o,t.checked));else pick(getRecord(t.dataset.choice),t.checked);
    persist();render();
    const target=all?$('select-ready'):document.querySelector('[data-choice="'+t.dataset.choice+'"]');
    target?.focus({preventScroll:true});
  }
  if(t.dataset.fromPool){
    if(t.checked)ui.picker.add(t.dataset.fromPool);else ui.picker.delete(t.dataset.fromPool);
    pickerTotals();
  }
  if(t.id==='search-kind'||t.id==='search-plan'||t.id==='search-date')renderPicker();
});
document.addEventListener('input',e=>{
  const t=e.target;
  if(t.id==='search'||t.id==='search-date')renderPicker();
  if(t.id==='move-date')moveImpact();
  if(t.closest('#split-form'))updateParts(t);
});
document.addEventListener('click',e=>{
  const b=e.target.closest('button,a[data-action]');
  if(!b){
    const row=e.target.closest('.picker-list tr');
    if(row&&!e.target.closest('input'))row.querySelector('input:not(:disabled)')?.click();
    return;
  }
  if(b.tagName==='A')e.preventDefault();
  const x=b.dataset,act=x.action,o=x.id&&getRecord(x.id);
  if(x.nav){ui.tab=x.nav;render();return;}
  if(b.id==='scroll-left'||b.id==='scroll-right'){
    const box=$('matrix'),label=box.querySelector('th').offsetWidth;
    const step=box.querySelector('thead th:nth-child(2)').getBoundingClientRect().width;
    box.scrollBy({left:(b.id==='scroll-left'?-1:1)*step*Math.max(1,Math.floor((box.clientWidth-label)/step)),behavior:'smooth'});
    return;
  }
  if(b.id==='back-weeks'){returnToWeeks();return;}
  if(x.week){openWeek(x.week,x.field);return;}
  if(x.horizon){
    if(+x.horizon===ui.horizon){ui.tab='calendar';render();return;}
    if(+x.horizon===OVERVIEW&&ui.back){returnToWeeks();return;}
    const selected=ui.selected;
    if(overview())ui.back={first:ui.first,scroll:$('matrix').scrollLeft,follow:ui.calendarFollowsToday};
    ui.horizon=+x.horizon;
    goDate(ui.horizon===7?M.monday(selected):selected);
    ui.selected=selected;$('matrix').scrollLeft=0;render();return;
  }
  if(b.id==='prev'||b.id==='next'){
    ui.calendarFollowsToday=false;
    goDate(M.add(ui.first,(overview()?7:ui.horizon)*(b.id==='prev'?-1:1)));render();return;
  }
  if(x.day){openDay(b);return;}
  if(x.expand){
    if(ui.expanded.has(x.expand))ui.expanded.delete(x.expand);else ui.expanded.add(x.expand);
    renderMatrix(visibleDays());return;
  }
  if(x.direction){ui.direction=x.direction;render();return;}
  if(b.id==='working-excel')renderExport();
  if(b.id==='add-plan')openPicker();
  if(act==='close'||b.id==='close-modal')$('modal').close();
  if(act==='move')move(o);
  if(act==='split')split(o);
  if(act==='detail')detail(o);
  if(act==='deal')showDeal(o,x.deal);
  if(act==='review')review(o);
  if(act==='more'){
    const row=partRows().at(-1),v=M.cash(+row.querySelector('.sum').value/2);
    const total=getRecord($('split-form').dataset.id).remaining;
    const old=+row.querySelector('.sum').value;
    row.querySelector('.sum').value=M.cash(old-v);
    row.querySelector('.share').value=M.cash((old-v)*100/total);
    addPart(row.querySelector('.part-date').value,v,M.cash(v*100/total));updateParts();
  }
  if(act==='remove-part'&&partRows().length>2){
    b.closest('.part-row').remove();updateParts(partRows()[0].querySelector('.sum'));
  }
  if(act==='clear'){delete state.plans[dayPlan()];persist();render();}
  if(act==='confirm')confirmPlan(currentDay());
  if(act==='demo')demo();
  if(act==='today'){focusToday();$('modal').close();render();}
  if(act==='advance'){
    const n=M.advance(state);
    if(!overview()||ui.calendarFollowsToday)focusToday();
    finish('Новый день: '+short(state.today)+'. Перенесено выплат: '+n+'.');
  }
  if(act==='reset'){
    state=M.fresh();Object.assign(ui,defaults());finish('Исходные данные восстановлены');
  }
});
document.addEventListener('submit',e=>{
  e.preventDefault();
  const f=e.target,o=f.dataset.id&&getRecord(f.dataset.id),data=new FormData(f);
  switch(f.id){
    case 'picker-form':applyPicker();break;
    case 'move-form':{
      const date=data.get('date'),reason=String(data.get('reason')||'').trim();
      if(date===o.planned||o.planned&&!reason){
        const field=$(date===o.planned?'move-date':'move-reason');
        field.setCustomValidity(date===o.planned?'Выберите другую дату':'Укажите причину');field.reportValidity();field.oninput=()=>field.setCustomValidity('');return;
      }
      if(!M.move(state,o.id,date,reason))return;
      if(ui.tab!=='calendar'||!visibleDays().some(d=>d.date===date)){goDate(date);}
      finish(typeName(o)+' '+M.ref(o)+' · дата в плане: '+short(date));break;
    }
    case 'split-form':{
      const parts=partsData();
      if(!M.split(state,o.id,parts,data.get('comment')))return;
      if(!parts.some(p=>p.date===ui.selected))goDate(parts[0].date);
      finish('Счёт '+M.ref(o)+' · создано платежей: '+parts.length);break;
    }
    case 'review-form':{
      if(!$('reviewed').checked||!inReview(o))return;
      state.items.filter(r=>r.root===o.root).forEach(r=>r.approval='approved');
      M.record(state,o,'Ручная проверка',o.planned,o.planned,'Финансист подтвердил данные');
      finish('Счёт проверен. Теперь его можно выбрать.');break;
    }
    case 'confirm-form':{
      const d=currentDay();
      if(!d.picked.length||d.draft.confirmed)return;
      d.draft.confirmed=true;
      state.history.unshift({date:state.today,invoice:'План на '+short(ui.selected),account:ui.account,action:'Подтверждение плана',reason:d.picked.map(o=>M.ref(o)+M.partName(o)).join(', ')+' · '+moneyHere(d.selected)});
      finish('План на '+short(ui.selected)+' подтверждён');break;
    }
  }
});
tick();render();
document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()});
setInterval(tick,60000);
