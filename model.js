(function(root){
  'use strict';
  const START='2026-12-07', MAX='2027-05-30';
  const DAY=86400000;
  const accounts=[
    {id:'alfa-rub',company:'ЛТГФ',name:'Альфа-Банк · 0941',currency:'RUB',opening:1500000},
    {id:'vtb-cny',company:'ЛТГФ',name:'ВТБ · 0283',currency:'CNY',opening:145000},
    {id:'ops-rub',company:'ЛТГФ Экспедиция',name:'Расчётный счёт · 1037',currency:'RUB',opening:null}
  ];
  const add=(date,step)=>new Date(Date.parse(date+'T00:00:00Z')+step*DAY).toISOString().slice(0,10);
  const dayDiff=(first,last)=>Math.round((Date.parse(last)-Date.parse(first))/DAY);
  const monday=date=>add(date,-((new Date(date+'T00:00:00Z').getUTCDay()+6)%7));
  const operation=(id,kind,amount,planned,party,opts={})=>({
    id,kind,amount,planned,original:planned,party,
    account:'alfa-rub',company:'ЛТГФ',currency:'RUB',deal:'ЛТ-'+id.replace(/[^0-9]/g,'').padStart(4,'0'),
    invoice:kind==='out'?id.toUpperCase():'',document:kind==='out',approval:'approved',
    owner:kind==='out'?'Анна С.':'Ирина М.',phase:'Фактический',
    urgent:false,note:'',...opts
  });
  const ops=[
    operation('d1','in',300000,'2026-12-07','Клиент А',{note:'День поступления подтверждён клиентом.'}),
    operation('d2','in',50000,'2026-12-07','Клиент Б'),
    operation('d3','in',450000,'2026-12-08','Клиент В'),
    operation('d4','in',150000,'2026-12-09','Клиент А'),
    operation('d5','in',200000,'2026-12-10','Клиент Г',{phase:'Плановый'}),
    operation('d6','in',900000,'2026-12-11','Клиент Д',{note:'Крупное плановое поступление.'}),
    operation('r1','out',100000,'2026-12-07','Перевозчик «Вектор»',{note:'Проведена частичная оплата счёта: 30 000 ₽.',termDue:'2026-12-07'}),
    operation('r3','out',150000,'2026-12-07','Склад «Терминал»',{original:'2026-12-04',owner:'Алексей Н.',note:'Срок перенесён с 4 декабря по согласованию.'}),
    operation('r12','out',350000,'2026-12-07','Перевозчик уточняется',{invoice:'',document:false,approval:'pending',phase:'Плановый',note:'Расход плановый. Счёт поставщика пока не получен.'}),
    operation('r5','out',800000,'2026-12-08','Перевозчик «Магистраль»',{allocation:460000}),
    operation('r5b','out',800000,'2026-12-08','Перевозчик «Магистраль»',{invoice:'R5',deal:'ЛТ-0041',allocation:340000,owner:'Михаил К.'}),
    operation('r6','out',500000,'2026-12-08','Транспортная компания «Орион»',{owner:'Михаил К.'}),
    operation('r7','out',200000,'2026-12-08','Склад «Терминал»'),
    operation('r2','out',500000,'2026-12-09','Перевозчик «Орион»',{owner:'Михаил К.',note:'Перенос возможен после согласования с логистом.',termDue:'2026-12-11'}),
    operation('r4','out',200000,'2026-12-09','Склад «Терминал»',{owner:'Алексей Н.',urgent:true,note:'Если не оплатить сегодня, груз не отправят завтра.',termDue:'2026-12-09'}),
    operation('r8','out',100000,'2026-12-10','Перевозчик «Магистраль»',{approval:'pending',note:'Документы приложены. Нужно сверить данные счёта.'}),
    operation('r9','out',300000,'2026-12-11','Перевозчик «Вектор»'),
    operation('r13','out',55000,null,'Перевозчик «Вектор»',{owner:'Алексей Н.',termDue:'2026-12-10',note:'Дата в плане пока не назначена.'}),
    operation('r17','out',120000,null,'ООО «Дельта»',{owner:'Алексей Н.',termDue:'2026-12-11',note:'По заявке согласованы 30 % аванса и 70 % после выгрузки.'}),
    operation('d18','in',95000,null,'Клиент Е',{termDue:'2026-12-11',note:'Ожидается уточнение даты поступления.'}),
    operation('r14','out',null,'2026-12-10','Склад «Терминал»',{invoice:'',document:false,approval:'pending',note:'Поставщик ещё не подтвердил сумму.'}),
    operation('r15','out',84000,null,'Перевозчик «Орион»',{original:'2026-11-25',legacy:true,owner:'Михаил К.',note:'Старый долг. Нужна дата по графику погашения.'}),
    operation('r16','out',42000,'2026-12-07','Перевозчик «Магистраль»',{invoice:'R16',approval:'pending',account:'',note:'Расчётный счёт пока не выбран.'}),
    operation('c1','in',78000,'2026-12-08','Клиент К',{account:'vtb-cny',currency:'CNY'}),
    operation('c2','out',223000,'2026-12-09','Перевозчик «Восток»',{account:'vtb-cny',currency:'CNY'}),
    operation('c3','out',15000,'2026-12-11','Перевозчик «Восток»',{account:'vtb-cny',currency:'CNY'}),
    operation('c4','in',48000,'2026-12-11','Клиент К',{account:'vtb-cny',currency:'CNY'}),
    operation('ex1','out',120000,'2026-12-09','Поставщик А',{account:'ops-rub',company:'ЛТГФ Экспедиция'})
  ];
  // Данные для следующих недель демонстрационного календаря.
  [
    [1160,990],[1020,1240],[780,1080],[730,510],[1390,970],[810,1120],
    [1070,920],[990,850],[1210,1340],[880,700],[940,890],[1080,970]
  ].forEach(([inc,out],i)=>{
    const from=add(START,(i+1)*7);
    ops.push(operation('d'+(20+i),'in',inc*1000,add(from,3),'Поступления по сделкам'));
    ops.push(operation('r'+(20+i),'out',out*1000,add(from,2),'Выплаты перевозчикам',{
      phase:'Плановый',approval:'pending',invoice:'',document:false,note:'План на будущую неделю.'
    }));
  });
  const fact=[
    {id:'b1',op:'d1',kind:'in',amount:70000,date:START,account:'alfa-rub',time:'10:15'},
    {id:'b2',op:'r1',kind:'out',amount:30000,date:START,account:'alfa-rub',time:'10:42'}
  ];
  const cash = n=>Math.round(n*100)/100;
  const sum = (arr,key='remaining')=>cash(arr.reduce((s,o)=>s+o[key],0));
  const valid = d=>typeof d==='string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && d>=START && d<=MAX && Number.isFinite(Date.parse(d)) && add(d,0)===d;
  const ref = o=>o.invoice || o.id.toUpperCase();
  const dayKey = (account,date)=>account+'|'+date;
  const partName = o=>o.part ? ' · часть '+o.part+' из '+o.count:'';
  const isoNow = ()=>new Date().toLocaleDateString('sv-SE');
  function sourceInvoices(){
    const items=new Map();
    for(const [i,raw] of ops.entries()){
      const o={...raw};
      if(o.kind==='in')o.invoice=o.id.toUpperCase();
      o.root=o.id;
      o.dealDate=add(START,-(i%6+1));
      o.termDue=o.termDue||o.original||o.planned;
      o.links=[{deal:o.deal,owner:o.owner,amount:o.allocation??o.amount,date:o.dealDate}];
      // Один счёт может быть распределён по нескольким сделкам.
      const key=o.invoice&&o.amount!=null?JSON.stringify([o.kind,o.company,o.currency,o.invoice.trim().toUpperCase(),o.party.toLowerCase(),o.amount]):o.id;
      if(items.has(key)){
        const first=items.get(key);
        if(!first.links.some(x=>x.deal===o.deal)) first.links.push(...o.links);
        continue;
      }
      o.total=o.amount;
      items.set(key,o);
    }
    return [...items.values()];
  }
  const fresh=()=>({today:START,clock:isoNow(),items:sourceInvoices(),plans:{},history:[],sequence:0});
  function scoped(account,state){
    return state.items.filter(o=>o.account===account.id || !o.account&&o.company===account.company&&o.currency===account.currency).map(o=>{
      const settled=sum(fact.filter(f=>f.op===o.id),'amount');
      const remaining=o.amount===null?null:Math.max(0,cash(o.amount-settled));
      const issue=o.amount===null?'Не указана сумма':!o.account?'Не выбран расчётный счёт':!o.currency?'Не указана валюта':'';
      const bucket=issue?'clarify':!o.planned?(o.legacy?'legacy':'undated'):'dated';
      const missing=[!o.invoice&&'номер счёта',!o.document&&o.kind==='out'&&'файл счёта',!o.amount&&'сумма',!o.account&&'расчётный счёт',!o.party&&'контрагент'].filter(Boolean);
      return {...o,settled,remaining,issue,bucket,missing,ready:o.phase==='Фактический'&&!missing.length&&o.approval==='approved',
        overdueDays:o.termDue&&o.termDue<state.today&&remaining>0?dayDiff(o.termDue,state.today):0};
    });
  }
  function days(account,state){
    const records=scoped(account,state);
    let opening=account.opening, previewOpen=opening;
    const items=[];
    for(let i=0;i<=dayDiff(START,MAX);i++){
      const date=add(START,i);
      const plan=records.filter(o=>o.bucket==='dated'&&o.planned===date&&o.remaining>0);
      const actual=fact.filter(f=>f.account===account.id&&f.date===date&&!f.inOpening);
      const out=plan.filter(o=>o.kind==='out'), incoming=plan.filter(o=>o.kind==='in');
      const planIn=sum(incoming),planOut=sum(out);
      const factIn=sum(actual.filter(f=>f.kind==='in'),'amount'),factOut=sum(actual.filter(f=>f.kind==='out'),'amount');
      const available=opening===null?null:cash(opening+planIn+factIn);
      const net=cash(planIn+factIn-planOut-factOut);
      const close=opening===null?null:cash(opening+net);
      const draft=state.plans[dayKey(account.id,date)];
      const picked=out.filter(o=>draft?.ids.includes(o.id)&&o.ready);
      const selected=sum(picked);
      // Пример расчёта. Выбор финансиста не удаляет остальные обязательства.
      const beforeChoice=previewOpen===null?null:cash(previewOpen+planIn+factIn-factOut);
      const afterChoice=beforeChoice===null?null:cash(beforeChoice-selected);
      const preview=draft?afterChoice:previewOpen===null?null:cash(previewOpen+net);
      items.push({date,opening,planIn,planOut,factIn,factOut,available,net,close,plan,actual,out,incoming,
        draft,picked,selected,beforeChoice,afterChoice,preview,previewOpen});
      opening=close;previewOpen=preview;
    }
    return items;
  }
  // Группируем только готовые дни: одна операция в плане и в обзоре имеет одну дату.
  function weeks(ds){
    const result=[];
    for(let i=0;i<ds.length;i+=7){
      const week=ds.slice(i,i+7);
      const low=week.reduce((a,b)=>b.close<a.close?b:a);
      const row={from:week[0].date,to:week.at(-1).date,opening:week[0].opening,
        close:week.at(-1).close,minimum:low.close,minimumDate:low.close===null?null:low.date};
      for(const field of ['planIn','factIn','planOut','factOut','selected','net']){
        row[field]=sum(week,field);
      }
      result.push(row);
    }
    return result;
  }
  function issueGroups(records){
    return Object.fromEntries(['undated','clarify','legacy'].map(k=>[k,records.filter(o=>o.bucket===k&&o.remaining!==0)]));
  }
  function record(s,o,action,from,to,reason=''){
    s.history.unshift({root:o.root,invoice:ref(o)+partName(o),account:o.account,action,from,to,reason,date:s.today});
  }
  function removeChoice(s,o){
    const key=dayKey(o.account,o.planned),p=s.plans[key];
    if(!p)return;
    if(p.ids.includes(o.id)){
      p.ids=p.ids.filter(i=>i!==o.id);p.confirmed=false;
      if(!p.ids.length)delete s.plans[key];
    }
  }
  function setChoice(s,o,include){
    const k=dayKey(o.account,o.planned),ids=new Set(s.plans[k]?.ids);
    if(include)ids.add(o.id);else ids.delete(o.id);
    s.plans[k]={ids:[...ids],confirmed:false};
  }
  function move(s,id,date,reason,auto=false){
    const o=s.items.find(r=>r.id===id);
    if(!o||date===o.planned||!valid(date)||date<s.today||(!auto&&o.planned&&o.planned<s.today))return false;
    removeChoice(s,o);
    record(s,o,auto?'Автоперенос':o.planned?'Перенос':'Добавление в план',o.planned,date,reason);
    o.auto=auto?o.planned:null;o.planned=date;
    return true;
  }
  function split(s,id,parts,note){
    const idx=s.items.findIndex(r=>r.id===id),o=s.items[idx];
    if(!o||o.kind!=='out'||o.part||!note.trim()||!o.planned||parts.length<2)return false;
    const paid=sum(fact.filter(f=>f.op===id),'amount');
    if(parts.some(p=>!valid(p.date)||p.date<s.today||!Number.isFinite(p.amount)||p.amount<=0)||
       sum(parts,'amount')!==cash(o.amount-paid))return false;
    removeChoice(s,o);
    const rows=parts.map((p,i)=>({...o,id:o.id+'-p'+(++s.sequence),planned:p.date,amount:p.amount,
      part:i+1,count:parts.length,comment:note.trim(),auto:null}));
    s.items.splice(idx,1,...rows);
    record(s,o,'Разделение платежа · частей: '+parts.length,o.planned,null,note.trim());
    return true;
  }
  function advance(s){
    if(s.today>=MAX)return 0;
    const next=add(s.today,1);
    let moved=0;
    for(const a of accounts){
      for(const o of scoped(a,s)){
        if(o.bucket==='dated'&&o.kind==='out'&&o.remaining>0&&o.planned<=s.today){
          if(move(s,o.id,next,'Оплата не поступила до конца дня',true))moved++;
        }
      }
    }
    s.today=next;
    return moved;
  }
  const api={START,MAX,accounts,fact,add,dayDiff,monday,fresh,scoped,days,weeks,issueGroups,advance,move,split,record,setChoice,dayKey,ref,partName,cash,sum,valid,isoNow};
  if(typeof module==='object')module.exports=api;else root.PK=api;
})(globalThis);
