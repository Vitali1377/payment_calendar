(function(root){
  'use strict';
  const START='2026-12-07', TODAY=START, MAX='2027-05-30';
  const DAY=86400000;
  const accounts=[
    {id:'alfa-rub',company:'ЛТГФ',name:'Альфа-Банк · 0941',currency:'RUB',opening:1500000},
    {id:'vtb-cny',company:'ЛТГФ',name:'ВТБ · 0283',currency:'CNY',opening:145000},
    {id:'ops-rub',company:'ЛТГФ Экспедиция',name:'Расчётный счёт · 1037',currency:'RUB',opening:null}
  ];
  const add=(date,step)=>new Date(Date.parse(date+'T00:00:00Z')+step*DAY).toISOString().slice(0,10);
  const dayDiff=(first,last)=>Math.round((Date.parse(last)-Date.parse(first))/DAY);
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
    operation('d5','in',200000,'2026-12-10','Клиент Г'),
    operation('d6','in',900000,'2026-12-11','Клиент Д',{note:'Крупное плановое поступление.'}),
    operation('r1','out',100000,'2026-12-07','Перевозчик «Вектор»',{note:'Проведена частичная оплата счёта: 30 000 ₽.',termDue:'2026-12-07'}),
    operation('r3','out',150000,'2026-12-07','Склад «Терминал»',{original:'2026-12-04',owner:'Алексей Н.',note:'Срок перенесён с 4 декабря по согласованию.'}),
    operation('r12','out',350000,'2026-12-07','Перевозчик уточняется',{invoice:'',document:false,approval:'pending',phase:'Плановый',note:'Расход плановый. Счёт поставщика пока не получен.'}),
    operation('r5','out',800000,'2026-12-08','Перевозчик «Магистраль»'),
    operation('r6','out',500000,'2026-12-08','Транспортная компания «Орион»',{owner:'Михаил К.'}),
    operation('r7','out',200000,'2026-12-08','Склад «Терминал»'),
    operation('r2','out',500000,'2026-12-09','Перевозчик «Орион»',{owner:'Михаил К.',note:'Перенос возможен после согласования с логистом.',termDue:'2026-12-11'}),
    operation('r4','out',200000,'2026-12-09','Склад «Терминал»',{owner:'Алексей Н.',urgent:true,note:'Если не оплатить сегодня, груз не отправят завтра.',termDue:'2026-12-09'}),
    operation('r8','out',100000,'2026-12-10','Перевозчик «Магистраль»'),
    operation('r9','out',300000,'2026-12-11','Перевозчик «Вектор»'),
    operation('r13','out',55000,null,'Перевозчик «Вектор»',{owner:'Алексей Н.',note:'Уточнить плановую дату оплаты.'}),
    operation('r14','out',null,'2026-12-10','Склад «Терминал»',{invoice:'',document:false,approval:'pending',note:'Поставщик ещё не подтвердил сумму.'}),
    operation('r15','out',84000,null,'Перевозчик «Орион»',{original:'2026-11-25',legacy:true,owner:'Михаил К.',note:'Старый долг. Нужна дата по графику погашения.'}),
    operation('r16','out',42000,'2026-12-07','Перевозчик «Магистраль»',{invoice:'R16',approval:'pending',account:'',note:'Расчётный счёт пока не выбран.'}),
    operation('c1','in',78000,'2026-12-08','Клиент К',{account:'vtb-cny',currency:'CNY'}),
    operation('c2','out',223000,'2026-12-09','Перевозчик «Восток»',{account:'vtb-cny',currency:'CNY'}),
    operation('c3','out',15000,'2026-12-11','Перевозчик «Восток»',{account:'vtb-cny',currency:'CNY'}),
    operation('c4','in',48000,'2026-12-11','Клиент К',{account:'vtb-cny',currency:'CNY'}),
    operation('ex1','out',120000,'2026-12-09','Поставщик А',{account:'ops-rub',company:'ЛТГФ Экспедиция'})
  ];
  // Later periods are synthetic operations for the 13-week view.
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
  const fresh=()=>({moves:{},history:[],registers:[],holds:{}});
  function inScope(record,account) {
    return record.account===account.id || !record.account&&record.company===account.company&&record.currency===account.currency;
  }
  function scoped(account,state){
    return ops.filter(o=>inScope(o,account)).map(o=>{
      const planned=Object.prototype.hasOwnProperty.call(state.moves,o.id)?state.moves[o.id]:o.planned;
      const settled=fact.filter(f=>f.op===o.id).reduce((s,f)=>s+f.amount,0);
      const remaining=o.amount===null?null:Math.max(0,o.amount-settled);
      const issue=o.amount===null?'Не указана сумма':!o.account?'Не выбран расчётный счёт':!o.currency?'Не указана валюта':'';
      const bucket=issue?'clarify':!planned?(o.legacy?'legacy':'undated'):'dated';
      return {...o,planned,settled,remaining,issue,bucket,overdue:Boolean(o.original&&o.original<TODAY&&remaining>0),
        overdueDays:o.original&&o.original<TODAY&&remaining>0?dayDiff(o.original,TODAY):0};
    });
  }
  function days(account,state){
    const records=scoped(account,state);
    let opening=account.opening;
    const items=[];
    for(let i=0;i<=dayDiff(START,MAX);i++){
      const date=add(START,i);
      const plan=records.filter(o=>o.bucket==='dated'&&o.planned===date&&o.remaining>0);
      const actual=fact.filter(f=>f.account===account.id&&f.date===date&&!f.inOpening);
      const sum=(arr,key,kind)=>arr.filter(o=>o.kind===kind).reduce((s,o)=>s+o[key],0);
      const planIn=sum(plan,'remaining','in'), planOut=sum(plan,'remaining','out');
      const factIn=sum(actual,'amount','in'), factOut=sum(actual,'amount','out');
      const available=opening===null?null:opening+planIn+factIn;
      const net=planIn+factIn-planOut-factOut;
      const close=opening===null?null:opening+net;
      items.push({date,opening,planIn,planOut,factIn,factOut,available,net,close,plan,actual});
      opening=close;
    }
    return items;
  }
  function horizon(account,state,start,count){
    const left=Math.max(0,dayDiff(START,start));
    return days(account,state).slice(left,left+count);
  }
  function group(items,size){
    const groups=[];
    for(let i=0;i<items.length;i+=size){
      const section=items.slice(i,i+size),a=section[0],z=section[section.length-1];
      if(size===1){groups.push({...a,from:a.date,to:a.date,risks:a.close!==null&&a.close<0?[a.date]:[],days:section});continue;}
      const total=(key)=>section.reduce((s,d)=>s+d[key],0);
      groups.push({from:a.date,to:z.date,days:section,opening:a.opening,close:z.close,
        planIn:total('planIn'),planOut:total('planOut'),factIn:total('factIn'),factOut:total('factOut'),
        available:a.opening===null?null:a.opening+total('planIn')+total('factIn'),net:total('net'),
        risks:section.filter(d=>d.close!==null&&d.close<0).map(d=>d.date)});
    }
    return groups;
  }
  function issueGroups(records){
    return Object.fromEntries(['undated','clarify','legacy'].map(k=>[k,records.filter(o=>o.bucket===k&&o.remaining!==0)]));
  }
  function registerState(op,state){
    if(state.holds[op.id]) return 'Остановлена';
    if(state.registers.some(r=>r.items.some(i=>i.id===op.id))) return 'Передана';
    return '';
  }
  function candidateReason(op,state){
    const reg=registerState(op,state);
    if(reg) return reg==='Передана'?'Уже в реестре':'Остановлена до сверки';
    if(op.issue||!op.planned) return op.issue||'Без плановой даты';
    if(op.approval!=='approved') return 'Нет допуска';
    if(!op.document) return 'Нет файла счёта';
    if(!(op.remaining>0)) return 'Оплачено';
    return '';
  }
  function candidates(records,state){
    return records.filter(o=>o.kind==='out'&&o.remaining>0&&o.planned&&o.planned<=TODAY)
      .sort((a,b)=>a.planned.localeCompare(b.planned)||a.id.localeCompare(b.id))
      .map(o=>({...o,blocked:candidateReason(o,state)}));
  }
  const api={START,TODAY,MAX,accounts,ops,fact,add,dayDiff,fresh,scoped,days,horizon,group,issueGroups,registerState,candidateReason,candidates};
  if(typeof module==='object')module.exports=api;else root.PK=api;
})(globalThis);
