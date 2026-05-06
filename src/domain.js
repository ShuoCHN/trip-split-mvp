export const palette=['#DDF3EF','#FFF4D6','#FEEBE6','#E7F0FF','#F3E8FF','#ECFDF5','#FFEFD5','#E0F2FE'];
export const uid=(p='id')=>`${p}_${Math.random().toString(36).slice(2,9)}_${Date.now().toString(36)}`;
export function centsFromYuan(value){
  const raw=String(value ?? '').trim().replace(/[¥￥,\s]/g,'');
  if(!raw || raw==='.') return 0;
  const sign=raw.startsWith('-')?-1:1;
  const normalized=raw.replace(/^[+-]/,'');
  const match=normalized.match(/^(\d*)(?:\.(\d*))?/);
  if(!match) return 0;
  const yuanPart=match[1] || '0';
  const decimalPart=(match[2] || '').padEnd(2,'0').slice(0,2);
  return sign * (Number(yuanPart) * 100 + Number(decimalPart || '0'));
}
export const yuan=(c=0)=>`¥${(Math.abs(c)/100).toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2})}`;
export const signedYuan=(c=0)=>`${c<0?'-':''}${yuan(c)}`;
export const cleanAmount=(v)=>String(v||'').replace(/[^0-9.]/g,'').replace(/(\..*)\./g,'$1').replace(/^(\d+\.\d{0,2}).*$/,'$1');
export function equalSplit(amountCents, ids){const base=Math.floor(amountCents/ids.length); const rem=amountCents-base*ids.length; return ids.map((id,i)=>({memberId:id,shareAmountCents:base+(i<rem?1:0)}));}
export function memberName(trip,id){return trip.members.find(m=>m.id===id)?.displayName||'未知成员'}
export function activeMembers(trip){return trip.members.filter(m=>m.isActive!==false)}
export function calculate(trip){
  const balances=Object.fromEntries(trip.members.map(m=>[m.id,{memberId:m.id,paid:0,share:0,transferIn:0,transferOut:0,net:0,expenseCount:0}]));
  let totalExpense=0,totalTransfers=0;
  for(const e of trip.expenses.filter(e=>!e.deletedAt)){
    if(e.type==='transfer'){
      totalTransfers+=e.amountCents; balances[e.fromMemberId].transferOut+=e.amountCents; balances[e.toMemberId].transferIn+=e.amountCents; continue;
    }
    totalExpense+=e.amountCents; balances[e.payerMemberId].paid+=e.amountCents;
    for(const s of e.splits){balances[s.memberId].share+=s.shareAmountCents; balances[s.memberId].expenseCount+=1;}
  }
  for(const b of Object.values(balances)) b.net=b.paid-b.share-b.transferIn+b.transferOut;
  const settlements=settle(Object.values(balances));
  const unsettled=Math.max(0, settlements.reduce((sum,s)=>sum+s.amountCents,0));
  return {balances:Object.values(balances),settlements,totalExpense,totalTransfers,unsettled};
}
export function settle(balances){
  const debtors=balances.filter(b=>b.net<0).map(b=>({id:b.memberId,amount:-b.net})).sort((a,b)=>b.amount-a.amount);
  const creditors=balances.filter(b=>b.net>0).map(b=>({id:b.memberId,amount:b.net})).sort((a,b)=>b.amount-a.amount);
  const out=[]; let i=0,j=0;
  while(i<debtors.length&&j<creditors.length){const amount=Math.min(debtors[i].amount,creditors[j].amount); if(amount>0)out.push({id:uid('set'),fromMemberId:debtors[i].id,toMemberId:creditors[j].id,amountCents:amount}); debtors[i].amount-=amount; creditors[j].amount-=amount; if(debtors[i].amount===0)i++; if(creditors[j].amount===0)j++;}
  return out;
}
export function generateShareText(trip, origin='https://demo.local'){
 const c=calculate(trip); const lines=[`【${trip.name}】分账结果`,`总支出：${yuan(c.totalExpense)}，共 ${trip.members.length} 人`,'','结算建议：'];
 if(c.settlements.length===0) lines.push('所有成员已结清'); else c.settlements.forEach((s,i)=>lines.push(`${i+1}. ${memberName(trip,s.fromMemberId)} 转给 ${memberName(trip,s.toMemberId)} ${yuan(s.amountCents)}`));
 lines.push('',`查看明细/核对账单：${origin}/#/share/${trip.shareToken}`,'如有遗漏请在群里说明，我来补记。'); return lines.join('\n');
}
export function createTrip({name='我的旅行账本',members=['张三','李四'],currentUserDisplayName}){const tripId=uid('trip'); const now=new Date().toISOString(); const uniq=[...new Set(members.map(m=>m.trim()).filter(Boolean))]; const ms=uniq.map((n,i)=>({id:uid('m'),displayName:n,isOwner:i===0,isCurrentUser:n===(currentUserDisplayName||uniq[0]),isActive:true,avatarColor:palette[i%palette.length]})); return {id:tripId,name:name.trim()||'我的旅行账本',defaultCurrency:'CNY',ownerMemberId:ms[0].id,shareToken:uid('share'),members:ms,expenses:[],createdAt:now,updatedAt:now,status:'active'};}
export function seedTrip(){const trip=createTrip({name:'杭州五一 4 人游',members:['张三','李四','王五','赵六'],currentUserDisplayName:'张三'}); const [zs,ls,ww,zl]=trip.members; const now=Date.now(); trip.expenses=[
 {id:uid('exp'),type:'expense',amountCents:32000,note:'第一晚民宿',category:'住宿',payerMemberId:ls.id,splitMode:'equal',splits:equalSplit(32000,trip.members.map(m=>m.id)),occurredAt:new Date(now-864e5*2).toISOString(),createdAt:new Date().toISOString()},
 {id:uid('exp'),type:'expense',amountCents:26800,note:'烧烤晚餐',category:'餐饮',payerMemberId:ww.id,splitMode:'equal',splits:equalSplit(26800,[zs.id,ls.id,ww.id,zl.id]),occurredAt:new Date(now-864e5).toISOString(),createdAt:new Date().toISOString()},
 {id:uid('exp'),type:'expense',amountCents:14200,note:'机场打车',category:'交通',payerMemberId:zs.id,splitMode:'equal',splits:equalSplit(14200,[zs.id,ls.id,zl.id]),occurredAt:new Date(now-3600e3*3).toISOString(),createdAt:new Date().toISOString()},
 {id:uid('exp'),type:'transfer',amountCents:5000,fromMemberId:zl.id,toMemberId:ls.id,note:'赵六先转了一部分',category:'转账',occurredAt:new Date(now-1800e3).toISOString(),createdAt:new Date().toISOString()}
 ]; return trip;}
