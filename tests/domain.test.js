import {createTrip,equalSplit,calculate,centsFromYuan,seedTrip,generateShareText,activeMembers} from '../src/domain.js';
const assert=(ok,msg)=>{if(!ok){throw new Error(msg)}};

assert(centsFromYuan('120.50')===12050,'standard cents parse');
assert(centsFromYuan('¥1,234.56')===123456,'currency/comma cents parse');
assert(centsFromYuan('0.1')===10,'single decimal parse');
assert(centsFromYuan('12.345')===1234,'truncate extra decimal instead of float rounding');
assert(centsFromYuan('')===0,'empty amount parse');

const trip=createTrip({name:'测试',members:['A','B','C'],currentUserDisplayName:'A'});
trip.expenses.push({id:'e1',type:'expense',amountCents:10000,note:'饭',category:'餐饮',payerMemberId:trip.members[0].id,splitMode:'equal',splits:equalSplit(10000,trip.members.map(m=>m.id)),occurredAt:new Date().toISOString()});
const c=calculate(trip);
assert(c.totalExpense===10000,'total');
assert(c.balances.reduce((s,b)=>s+b.net,0)===0,'balanced');
assert(c.settlements.length===2,'settlement count');

trip.expenses.push({id:'t1',type:'transfer',amountCents:3333,fromMemberId:trip.members[1].id,toMemberId:trip.members[0].id,note:'B paid A back',category:'转账',occurredAt:new Date().toISOString()});
const afterTransfer=calculate(trip);
const a=afterTransfer.balances.find(b=>b.memberId===trip.members[0].id);
const b=afterTransfer.balances.find(b=>b.memberId===trip.members[1].id);
assert(a.transferIn===3333 && b.transferOut===3333,'transfer accounting fields');
assert(afterTransfer.balances.reduce((s,row)=>s+row.net,0)===0,'balanced after transfer');

trip.members[2].isActive=false;
const afterDeactivate=calculate(trip);
assert(activeMembers(trip).length===2,'inactive member excluded from future participant pool');
assert(afterDeactivate.balances.some(row=>row.memberId===trip.members[2].id),'inactive member kept in balances/history');
assert(afterDeactivate.balances.reduce((s,row)=>s+row.net,0)===0,'balanced after member deactivation');

const text=generateShareText(seedTrip(),'https://x.test');
assert(text.includes('分账结果')&&text.includes('查看明细')&&text.includes('/#/share/'),'share text');
console.log('Frontend domain tests passed.');
