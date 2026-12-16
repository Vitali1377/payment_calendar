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
const span=(from,to)=>from===to?short(from):short(from)+'–'+short(to);
const unit=account=>account.currency==='RUB'?'₽':account.currency;
const digits=n=>n===null||n===undefined?'—':(n<0?'−':'')+nf.format(Math.abs(n));
const money=(n,account)=>digits(n)+(n===null||n===undefined?'':' '+unit(account));
const ruleKey='payment-calendar-draft-v1';
const fmtstamp=()=>new Intl.DateTimeFormat('ru-RU',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Moscow'}).format(new Date());
const validDate=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&d>=M.START&&d<=M.MAX;
function readState(){
  try{
    const s=JSON.parse(sessionStorage.getItem(ruleKey)||'null');
    if(s&&s.moves&&Array.isArray(s.history)&&Array.isArray(s.registers)&&s.holds)return s;
  }catch{}
  return M.fresh();
}
let state=readState();
const ui={account:M.accounts[0].id,first:M.START,horizon:'week',selected:'2026-12-09',tab:'calendar',direction:'all',pick:new Set()};
const account=()=>M.accounts.find(a=>a.id===ui.account);
const records=()=>M.scoped(account(),state);
const getRecord=id=>records().find(o=>o.id===id);
const countDays=()=>ui.horizon==='quarter'?91:7;
const visibleDays=()=>M.horizon(account(),state,ui.first,countDays());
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
function metrics(ds,a){
  const min=ds.filter(d=>d.close!==null).reduce((p,d)=>p===null||d.close<p.close?d:p,null);
  const close=ds.at(-1),negative=ds.filter(d=>d.close!==null&&d.close<0);
  const metric=(label,value,detail,risky=false)=>'<div class="metric'+(risky?' risk':'')+'"><h3>'+E(label)+'</h3><strong>'+E(value)+'</strong><small>'+E(detail)+'</small></div>';
  $('metrics').innerHTML=
    metric('Остаток на начало',money(ds[0]?.opening,a),'На '+short(ds[0]?.date))+
    metric('Минимальный остаток',money(min?.close,a),min?'На '+short(min.date):'Нет подтверждённого остатка',Boolean(min&&min.close<0))+
    metric('Остаток на конец',money(close?.close,a),'На '+short(close?.date),Boolean(close&&close.close<0))+
    metric('Дни с кассовым разрывом',min?String(negative.length):'—',negative.length?'Первый: '+short(negative[0].date):min?'За выбранный период':'Без расчёта',negative.length>0);
}
const rows=[
  ['opening','Остаток на начало'],['planIn','План поступлений','in'],['factIn','Факт поступлений','in'],
  ['available','Доступно для платежей'],['planOut','План выплат','out'],['factOut','Факт выплат','out'],
  ['net','Чистый поток'],['close','Остаток на конец']
];
function renderMatrix(ds,a){
  const weekly=ui.horizon==='quarter', groups=M.group(ds,weekly?7:1);
  $('matrix-heading').textContent=weekly?'Прогноз по неделям':'Прогноз по дням';
  $('matrix-caption').textContent=span(ds[0]?.date,ds.at(-1)?.date)+' · '+unit(a)+(weekly?' · внутри недели отмечены дни с разрывом':' · нажмите на дату или сумму, чтобы открыть расшифровку');
  const current=g=>ui.selected>=g.from&&ui.selected<=g.to;
  const header=groups.map(g=>'<th scope="col" class="'+(current(g)?'picked':'')+'"><button type="button" data-day="'+g.from+'" aria-pressed="'+current(g)+'">'+E(weekly?span(g.from,g.to):short(g.from))+
    (g.risks.length?'<i class="risk-mark" aria-label="Есть кассовый разрыв"></i>':'')+
    '<small>'+E(weekly?g.risks.length?'Разрыв '+short(g.risks[0]):'Неделя':dayDf.format(isoDate(g.from)))+'</small></button></th>').join('');
  const body=rows.map(([k,label,flow])=>{
    const css=k==='close'?'total':k==='available'||k==='net'?'subtotal':'';
    return '<tr class="'+css+'"><th scope="row">'+E(label)+'</th>'+groups.map(g=>{
      const v=g[k],m=(k==='factIn'||k==='factOut')&&v===0;
      const style=(current(g)?'picked ':'')+(v!==null&&v<0?'negative ':'')+(m?'muted-value':'');
      return '<td class="'+style.trim()+'"><button type="button" data-day="'+g.from+'" data-flow="'+(flow||'all')+
        '" aria-label="'+E(label+', '+span(g.from,g.to)+': '+money(v,a))+'">'+(m?'—':digits(v))+'</button></td>';
    }).join('')+'</tr>';
  }).join('');
  $('matrix').innerHTML='<table class="matrix'+(weekly?' quarter':'')+'"><colgroup><col>'+groups.map(()=>'<col>').join('')+'</colgroup><thead><tr><th scope="col">Показатель</th>'+header+'</tr></thead><tbody>'+body+'</tbody></table>';
}
const tabhead=['Операция','Контрагент / ответственный','Остаток / факт','Готовность и оплата','Примечание','Действия'];
const thead=(head)=>'<thead><tr>'+head.map(h=>'<th scope="col">'+E(h)+'</th>').join('')+'</tr></thead>';
const statusFor=o=>{
  const out=[];
  if(o.kind==='out'){
    out.push(chip(o.phase,'neutral'));
    out.push(o.approval==='approved'?chip('Допущен'):chip('Нет допуска','warn'));
    const r=M.registerState(o,state);
    if(r)out.push(chip(r,r==='Остановлена'?'red':'blue'));
  }
  if(o.settled)out.push(chip(o.remaining===0?'Оплачен':'Частичная оплата','blue'));
  if(o.overdue)out.push(chip('Просрочка '+o.overdueDays+' дн.','red'));
  if(o.urgent)out.push(chip('Срочно','warn'));
  return out.join('');
};
function renderDay(ds,a,recs){
  const day=ds.find(x=>x.date===ui.selected)||ds[0];
  if(!day)return;
  ui.selected=day.date;
  $('day-heading').textContent='Операции дня · '+longDf.format(isoDate(day.date));
  $('day-caption').textContent='Из прогноза можно открыть счёт или перенести его неоплаченный остаток';
  $('day-balance').innerHTML=day.close===null?'':chip('На конец дня '+money(day.close,a),day.close<0?'red':'neutral');
  $('directions').querySelectorAll('button').forEach(b=>{b.classList.toggle('selected',b.dataset.direction===ui.direction);b.setAttribute('aria-pressed',String(b.dataset.direction===ui.direction));});
  const week=M.group(ds,7).find(g=>day.date>=g.from&&day.date<=g.to);
  $('date-in-week').hidden=ui.horizon!=='quarter';
  if(ui.horizon==='quarter'&&week){
    $('date-in-week').innerHTML='<select id="focus-day" aria-label="День выбранной недели">'+week.days.map(x=>option(x.date,short(x.date)+' · '+dayDf.format(isoDate(x.date)))).join('')+'</select>';
    $('focus-day').value=day.date;
  }
  const plan=day.plan.filter(o=>ui.direction==='all'||o.kind===ui.direction);
  const actual=day.actual.filter(o=>ui.direction==='all'||o.kind===ui.direction);
  const sign=o=>o.kind==='in'?'+':'−';
  const planHtml=plan.map(o=>{
    const phase=o.kind==='in'?'Поступление':'Выплата';
    const item=o.invoice?'Счёт '+o.invoice:o.id.toUpperCase();
    const doc=o.kind==='out'?'<small>'+E(o.document?'Файл приложен':'Файла нет')+'</small>':'';
    const action=o.kind==='out'&&!M.registerState(o,state)?btn('move','Перенести',o.id):'';
    return '<tr><td><strong>'+phase+'</strong><div class="id">'+E(item+' · '+o.deal)+'</div>'+doc+'</td>'+
      '<td><strong>'+E(o.party)+'</strong><small>'+E(o.owner)+'</small></td>'+
      '<td class="value '+o.kind+'">'+sign(o)+E(money(o.remaining,a))+'<small>Осталось по плану</small></td>'+
      '<td><div class="status-stack">'+(statusFor(o)||chip('Ожидается','neutral'))+'</div></td>'+
      '<td class="note">'+E(o.note||'—')+'</td>'+
      '<td class="actions">'+btn('detail','Детали',o.id)+action+'</td></tr>';
  }).join('');
  const actualHtml=actual.map(f=>{
    const o=recs.find(r=>r.id===f.op);
    return '<tr><td><strong>Факт · '+(f.kind==='in'?'поступление':'списание')+'</strong><small>Выписка, '+E(f.time)+'</small></td>'+
      '<td><strong>'+E(o?.party||'Связь уточняется')+'</strong><small>'+E(o?.deal||'')+'</small></td>'+
      '<td class="value '+f.kind+'">'+sign(f)+E(money(f.amount,a))+'</td><td>'+chip('По выписке','blue')+'</td>'+
      '<td class="note">'+E(o?.invoice?'Счёт '+o.invoice:'Подтверждённое движение')+'</td>'+
      '<td class="actions">'+(o?btn('detail','Детали',o.id):'')+'</td></tr>';
  }).join('');
  $('day-table').innerHTML=planHtml||actualHtml?'<table class="detail-table">'+thead(tabhead)+'<tbody>'+planHtml+actualHtml+'</tbody></table>':empty('Операций нет','Выберите другую дату или измените фильтр.');
}
function renderIssues(issues,a){
  const list=[
    ['undated','Без даты','Нужна плановая дата.'],
    ['clarify','Данные на уточнение','Укажите недостающие данные в счёте.'],
    ['legacy','Старый долг','Назначьте дату по графику погашения.']
  ];
  $('issues-body').innerHTML=list.map(([k,name,help])=>{
    const items=issues[k];
    const head='<div class="issues-group"><h3>'+E(name)+' <span class="counter">'+items.length+'</span></h3><p>'+E(help)+'</p></div>';
    const body=items.map(o=>'<tr><td><strong>'+E(o.invoice?'Счёт '+o.invoice:o.id.toUpperCase())+'</strong><small>'+E(o.deal)+'</small></td><td><strong>'+E(o.party)+'</strong><small>'+E(o.owner)+'</small></td><td class="value">'+E(money(o.remaining,a))+'</td><td class="note">'+E(o.issue||o.note)+'</td><td class="actions">'+btn('detail','Детали',o.id)+(k!=='clarify'?btn('move','Назначить дату',o.id):'')+'</td></tr>').join('');
    return head+(body?'<div class="table-scroll"><table class="detail-table">'+thead(['Счёт','Контрагент','Остаток','Причина','Действия'])+'<tbody>'+body+'</tbody></table></div>':empty('Нет позиций',''));
  }).join('');
}
function chosen(recs){
  return M.candidates(recs,state).filter(o=>ui.pick.has(o.id)&&!o.blocked);
}
function registerControls(recs,a){
  const valid=chosen(recs), amount=valid.reduce((sum,o)=>sum+o.remaining,0);
  $('picked-total').textContent='Выбрано: '+valid.length+(valid.length?' · '+money(amount,a):'');
  $('download-register').disabled=$('send-register').disabled=valid.length===0;
}
function renderRegister(recs,a){
  const list=M.candidates(recs,state);
  for(const id of ui.pick)if(!list.some(o=>o.id===id&&!o.blocked))ui.pick.delete(id);
  const items=list.map(o=>
    '<tr><td><input type="checkbox" data-pick="'+E(o.id)+'" aria-label="'+E('Выбрать счёт '+(o.invoice||o.id.toUpperCase()))+'"'+(ui.pick.has(o.id)?' checked':'')+(o.blocked?' disabled':'')+'></td>'+
    '<td><strong>'+E(o.invoice?'Счёт '+o.invoice:o.id.toUpperCase())+'</strong><small>'+E(o.deal+' · '+(o.document?'Файл приложен':'Файла нет'))+'</small></td>'+
    '<td><strong>'+E(o.party)+'</strong><small>'+E(o.owner)+'</small></td>'+
    '<td>'+E(full(o.planned))+(o.overdue?'<small>'+chip('Просрочка '+o.overdueDays+' дн.','red')+'</small>':'')+'</td>'+
    '<td class="value">'+E(money(o.remaining,a))+'</td><td>'+ (o.blocked?chip(o.blocked,'warn'):chip('Допущен'))+'</td>'+
    '<td class="actions">'+btn('detail','Детали',o.id)+'</td></tr>'
  ).join('');
  $('register-table').innerHTML=items?'<table class="detail-table">'+thead(['Выбор','Расход','Контрагент','Плановая дата','К оплате','Допуск','Действия'])+'<tbody>'+items+'</tbody></table>':empty('Нет счетов для отбора','Проверьте расчётный счёт.');
  registerControls(recs,a);
  $('register-history').innerHTML=state.registers.filter(g=>g.account===a.id).map(g=>{
    const body=g.items.map(i=>{
      const o=recs.find(x=>x.id===i.id);
      if(!o)return '';
      const stopped=state.holds[i.id];
      return '<tr><td><strong>'+E(o.invoice?'Счёт '+o.invoice:o.id.toUpperCase())+'</strong><small>'+E(o.party)+'</small></td><td>'+E(full(i.planned))+'</td><td class="value">'+E(money(i.amount,a))+'</td>'+
        '<td>'+ (stopped?chip('Остановлена','red')+'<small>'+E(stopped)+'</small>':chip('Передана','blue'))+'</td>'+
        '<td class="actions">'+(stopped?'':btn('hold','Остановить',o.id))+'</td></tr>';
    }).join('');
    return '<div class="history-header"><h3>'+E(g.name)+'</h3><p>Передача отмечена '+E(g.at)+' · демонстрационный реестр</p></div><div class="table-scroll"><table class="detail-table">'+thead(['Счёт','Плановая дата','Сумма','Статус','Действия'])+'<tbody>'+body+'</tbody></table></div>';
  }).join('');
}
function render(){
  const a=account(), recs=records(), ds=visibleDays(), issues=M.issueGroups(recs), issueCount=Object.values(issues).flat().length;
  if(!ds.some(x=>x.date===ui.selected))ui.selected=ds[0]?.date||ui.first;
  $('issue-count').textContent=String(issueCount);
  $('coverage').hidden=a.opening!==null&&issueCount===0;
  $('coverage').innerHTML=a.opening===null?'Нужен подтверждённый банковский остаток. Плановые операции видны, остатки пока не рассчитаны.':
    'Прогноз неполный: '+issueCount+' позиции вне расчёта. <button type="button" class="link" data-tab="issues">Посмотреть причины</button>';
  document.querySelectorAll('.tabs [data-tab]').forEach(b=>b.dataset.tab===ui.tab?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
  document.querySelectorAll('[data-horizon]').forEach(b=>{b.classList.toggle('selected',b.dataset.horizon===ui.horizon);b.setAttribute('aria-pressed',String(b.dataset.horizon===ui.horizon));});
  ['calendar','register','issues'].forEach(k=>{$(k+'-view').hidden=ui.tab!==k;});
  $('start-text').textContent=full(ui.first);
  if(ui.tab==='calendar'){metrics(ds,a);renderMatrix(ds,a);renderDay(ds,a,recs);}
  if(ui.tab==='issues')renderIssues(issues,a);
  if(ui.tab==='register')renderRegister(recs,a);
}
function showModal(title,sub,body){
  $('modal-heading').textContent=title;$('modal-sub').textContent=sub;$('modal-content').innerHTML=body;
  if(!$('modal').open)$('modal').showModal();
}
const actions=(yes,caption='Сохранить')=>'<div class="dialog-actions">'+btn('close','Отмена','','secondary')+
  '<button class="button primary" type="'+(yes?'submit':'button')+'">'+E(caption)+'</button></div>';
const info=(label,value)=>'<div><small>'+E(label)+'</small><strong>'+E(value)+'</strong></div>';
function detail(o){
  if(!o)return;
  const a=account(), h=state.history.filter(i=>i.id===o.id);
  const why=o.issue?'<div class="message warn">'+E(o.issue)+'</div>':'';
  showModal(o.invoice?'Счёт '+o.invoice:'Операция '+o.id.toUpperCase(),o.deal+' · '+o.party,
    why+'<div class="info-grid">'+info('Тип',o.kind==='in'?'Поступление':o.phase)+info('Плановая дата',full(o.planned))+
    info('Исходная дата',full(o.original))+info('Срок по договору',full(o.termDue))+
    info('Сумма',money(o.amount,a))+info('Оплачено',money(o.settled,a))+info('Остаток',money(o.remaining,a))+
    info('Расчётный счёт',o.account?a.name:'Не выбран')+info('Ответственный',o.owner)+
    info('Файл счёта',o.kind==='in'?'—':o.document?'Приложен':'Файла нет')+'</div><div class="status-stack">'+statusFor(o)+'</div>'+
    (o.note?'<p>'+E(o.note)+'</p>':'')+
    (h.length?'<h3>История дат</h3><ol class="dialog-history">'+h.map(x=>'<li>'+E(full(x.from)+' → '+full(x.to)+' · '+x.at+' · '+x.author+': '+x.reason)+'</li>').join('')+'</ol>':'')+
    '<div class="dialog-actions">'+(o.kind==='out'&&!o.issue&&!M.registerState(o,state)&&o.remaining>0?btn('move',o.planned?'Перенести выплату':'Назначить дату',o.id,'primary'):'')+btn('close','Закрыть','','secondary')+'</div>');
}
function move(o){
  if(!o||o.issue||M.registerState(o,state))return;
  showModal(o.planned?'Перенести выплату':'Назначить дату оплаты',(o.invoice?'Счёт '+o.invoice:o.id.toUpperCase())+' · '+money(o.remaining,account()),
    '<form id="move-form" data-id="'+E(o.id)+'" class="dialog-fields">'+
    '<div class="info-grid">'+info('Текущая плановая дата',full(o.planned))+info('Неоплаченный остаток',money(o.remaining,account()))+'</div>'+
    '<label class="form-label">Новая плановая дата<input id="move-date" name="date" type="date" min="'+M.START+'" max="'+M.MAX+'" required></label>'+
    '<div id="move-impact" class="message" aria-live="polite" hidden></div>'+
    '<label class="form-label">Причина переноса<textarea id="move-reason" name="reason" placeholder="Например, согласовано с логистом" maxlength="160" required></textarea></label>'+
    actions(true,o.planned?'Перенести':'Назначить дату')+'</form>');
  if(o.planned)$('move-date').value=o.planned;
  moveImpact();
}
function moveImpact(){
  const f=$('move-form');
  if(!f)return;
  const o=getRecord(f.dataset.id), newDate=$('move-date').value,a=account(), p=$('move-impact');
  if(!o||!validDate(newDate)||newDate===o.planned||a.opening===null){p.hidden=true;return;}
  const altered={...state,moves:{...state.moves,[o.id]:newDate}};
  const next=M.days(a,altered), old=M.days(a,state);
  const value=(seq,d)=>seq.find(x=>x.date===d)?.close;
  const first=o.planned&&value(next,o.planned)!==undefined?short(o.planned)+': '+money(value(old,o.planned),a)+' → '+money(value(next,o.planned),a)+'; ':'';
  p.textContent='Остаток на конец дня после переноса. '+first+short(newDate)+': '+money(value(old,newDate),a)+' → '+money(value(next,newDate),a)+'.';
  p.classList.toggle('warn',value(next,newDate)<0);
  p.hidden=false;
}
function send(){
  const items=chosen(records());
  if(!items.length)return;
  const sum=items.reduce((s,o)=>s+o.remaining,0);
  showModal('Отметить передачу реестра','Демонстрационное действие',
    '<form id="send-form"><p>Позиций: <strong>'+items.length+'</strong>. К оплате: <strong>'+E(money(sum,account()))+'</strong>.</p>'+
    '<p class="message">После отметки позиции останутся в истории и будут недоступны для повторного отбора.</p>'+actions(true,'Отметить передачу')+'</form>');
}
function hold(o){
  if(!o||M.registerState(o,state)!=='Передана')return;
  showModal('Остановить оплату','Счёт '+(o.invoice||o.id.toUpperCase()),
    '<form id="hold-form" data-id="'+E(o.id)+'"><label class="form-label">Причина остановки<textarea name="reason" maxlength="160" required></textarea></label>'+actions(true,'Остановить оплату')+'</form>');
}
function exportWorking(){
  const a=account(), recs=records(), ds=visibleDays();
  const data=ds.map(d=>[full(d.date),d.opening,d.planIn,d.factIn,d.available,d.planOut,d.factOut,d.net,d.close,d.close!==null&&d.close<0?'Кассовый разрыв':'',a.currency]);
  const columns=['Тип','Сделка','ID','Номер счёта','Контрагент','Ответственный','Плановая дата','Первичная дата','Сумма','Проведено','Остаток','Валюта','Расчётный счёт','Файл','Допуск','Реестр','Примечание / причина'];
  const opRow=o=>[o.kind==='in'?'Поступление':'Выплата',o.deal,o.id.toUpperCase(),o.invoice,o.party,o.owner,full(o.planned),full(o.original),o.amount,o.settled,o.remaining,a.currency,o.account?a.name:'',o.kind==='out'?(o.document?'Есть':'Нет'):'',o.kind==='out'?(o.approval==='approved'?'Пройден':'Нет'):'',M.registerState(o,state),o.issue||o.note];
  const shown=recs.filter(o=>o.bucket==='dated'&&o.planned>=ds[0].date&&o.planned<=ds.at(-1).date);
  globalThis.PKExcel.save('platezhnyy-kalendar-'+ui.first+'.xlsx',[
    {name:'Календарь',rows:[['Дата','Остаток на начало','План поступлений','Факт поступлений','Доступно','План выплат','Факт выплат','Чистый поток','Остаток на конец','Отметка','Валюта'],...data]},
    {name:'Операции',rows:[columns,...shown.map(opRow)]},
    {name:'На уточнение',rows:[columns,...recs.filter(o=>o.bucket!=='dated').map(opRow)]}
  ]);
  message('Рабочий Excel сформирован');
}
function exportRegister(){
  const a=account(), list=chosen(records());
  if(!list.length)return;
  globalThis.PKExcel.save('reestr-na-oplatu-demo.xlsx',[{name:'Реестр на оплату',rows:[
    ['Логист','Сделка','Номер расхода','Номер счёта поставщика','Контрагент','Плановая дата','Остаток к оплате','Валюта','Расчётный счёт','Примечание'],
    ...list.map(o=>[o.owner,o.deal,o.id.toUpperCase(),o.invoice,o.party,full(o.planned),o.remaining,a.currency,a.name,o.note])
  ]}]);
  message('Реестр сформирован');
}
function changeAccount(id){
  if(!M.accounts.some(a=>a.id===id))return;
  ui.account=id;ui.pick.clear();dropdowns();render();
}
function toTab(id){
  if(!['calendar','register','issues'].includes(id))return;
  ui.tab=id;render();
}
document.addEventListener('change',e=>{
  const t=e.target;
  if(t.id==='org'){const a=M.accounts.find(a=>a.company===t.value);if(a)changeAccount(a.id);}
  if(t.id==='account')changeAccount(t.value);
  if(t.id==='currency'){const a=M.accounts.find(a=>a.company===account().company&&a.currency===t.value);if(a)changeAccount(a.id);}
  if(t.id==='start-date'){
    if(validDate(t.value)&&t.value<='2027-03-01'){ui.first=t.value;render();}
    else{t.value=ui.first;message('Выберите дату в пределах примера');}
  }
  if(t.id==='focus-day'){ui.selected=t.value;render();}
  if(t.id==='move-date')moveImpact();
  if(t.dataset.pick){
    if(t.checked)ui.pick.add(t.dataset.pick);else ui.pick.delete(t.dataset.pick);
    registerControls(records(),account());
  }
});
document.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(!b)return;
  if(b.dataset.tab){toTab(b.dataset.tab);return;}
  if(b.dataset.horizon){ui.horizon=b.dataset.horizon;render();return;}
  if(b.dataset.direction){ui.direction=b.dataset.direction;render();return;}
  if(b.dataset.day){
    const from=b.dataset.day,group=M.group(visibleDays(),ui.horizon==='quarter'?7:1).find(g=>g.from===from);
    ui.selected=group?.risks[0]||from;
    ui.direction=b.dataset.flow||'all';
    render();return;
  }
  const action=b.dataset.action, o=getRecord(b.dataset.id);
  if(action==='detail')detail(o);
  if(action==='move')move(o);
  if(action==='hold')hold(o);
  if(action==='close'||b.id==='close-modal')$('modal').close();
  if(b.id==='working-excel')exportWorking();
  if(b.id==='download-register')exportRegister();
  if(b.id==='send-register')send();
  if(b.id==='reset'){
    state=M.fresh();Object.assign(ui,{account:M.accounts[0].id,first:M.START,horizon:'week',selected:'2026-12-09',tab:'calendar',direction:'all'});ui.pick.clear();
    persist();dropdowns();render();message('Демоданные восстановлены');
  }
});
document.addEventListener('submit',e=>{
  const f=e.target;e.preventDefault();
  if(f.id==='move-form'){
    const d=new FormData(f), o=getRecord(f.dataset.id), value=d.get('date'), reason=String(d.get('reason')||'').trim();
    if(!o||!validDate(value)||!reason){message('Проверьте дату и причину');return;}
    if(o.planned===value){message('Выберите другую дату');return;}
    state.moves[o.id]=value;
    state.history.push({id:o.id,from:o.planned,to:value,at:fmtstamp(),author:'Финансист',reason});
    persist();$('modal').close();render();message('Выплата перенесена на '+short(value)+'. Прогноз пересчитан.');
  }
  if(f.id==='send-form'){
    const list=chosen(records());
    if(!list.length)return;
    const seq=state.registers.length+1;
    state.registers.push({name:'Демо-реестр № '+seq,account:account().id,at:fmtstamp(),items:list.map(o=>({id:o.id,amount:o.remaining,planned:o.planned}))});
    persist();ui.pick.clear();$('modal').close();render();message('Передача отмечена в прототипе');
  }
  if(f.id==='hold-form'){
    const o=getRecord(f.dataset.id), reason=String(new FormData(f).get('reason')||'').trim();
    if(!o||!reason||M.registerState(o,state)!=='Передана')return;
    state.holds[o.id]=reason;persist();$('modal').close();render();message('Позиция остановлена до сверки');
  }
});
dropdowns();render();
