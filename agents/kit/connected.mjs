// MIT. In-memory adapter for a host's authenticated, private send tool.
// A connector must verify the account and target, and preserve URL fragments.
import {DELIVERY_CHANNELS} from './delivery.mjs';
export async function deliver(rows,{resolve,review,send}){
  if(!Array.isArray(rows)||!rows.length||rows.length>20)throw Error('Expected 1–20 cards');
  const pending=[], seen=new Set(), results=rows.map(()=>({status:'manual'}));
  for(const [index,row] of rows.entries()){
    if(!DELIVERY_CHANNELS.includes(row.channel)||!row.handle||!row.account)continue;
    const url=new URL(row.link);
    if(url.origin!=='https://xmas.staynsharp.com'||url.pathname!=='/'||url.username||url.password||
      !/^\?lang=(zh|en)$/.test(url.search)||!/^#w=[A-Za-z0-9_-]+$/.test(url.hash))throw Error('Expected a private Christmas link');
    let match;
    try{match=await resolve(row.channel,row.account,row.handle)}catch{continue}
    if(!match?.authorized||match.authorized!==true||match.private!==true||match.unique!==true||
      match.account!==row.account||match.channel!==row.channel||typeof match.id!=='string'||!match.id.trim()||
      match.preservesFragment!==true)continue;
    const key=JSON.stringify([row.channel,row.account,match.id]);
    if(seen.has(key)||seen.has(url.href))throw Error('Review duplicate targets or links');
    seen.add(key);seen.add(url.href);
    pending.push(Object.freeze({index,channel:row.channel,account:row.account,target:match.id,
      text:[row.intro,url.href].filter(Boolean).join('\n\n')}));
  }
  // Host presents exactly these immutable entries in the user's private session.
  if(!pending.length||await review(Object.freeze(pending))!==true)return results;
  for(const item of pending){
    let status='unknown';
    try{
      const response=await send(item);
      if(['submitted','delivered','failed'].includes(response?.status))status=response.status;
    }catch{/* The provider might have accepted it. Never automatically retry. */}
    results[item.index]={status};
  }
  return results;
}
