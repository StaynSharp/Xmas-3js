// A card travels entirely in the fragment. Never send the fragment to an API.
import {makeLink,readLink,cleanPlace} from './greeting.js';
export const shapes=['star','heart','infinity','initial','tree','snowflake','none'];
export async function createLink(input,base='https://xmas.staynsharp.com/'){
  if(!input || !['zh','en',undefined].includes(input.lang) || !shapes.includes(input.shape??'star')) throw Error('Invalid options');
  if(input.destination!=null && cleanPlace(input.destination)?.lat==null)throw Error('Select a city with coordinates');
  const url=new URL('/',base);
  url.searchParams.set('lang',input.lang||'en');
  const card={...input,v:1,shape:input.shape??'star'};
  const full=makeLink(card,url.href);
  // Keep the established reader as a fallback on older browsers.
  if(typeof CompressionStream==='undefined'||typeof DecompressionStream==='undefined')return full;
  const data=readLink(new URL(full).hash);
  if(!data.ink.length)delete data.ink;
  if(!data.route)delete data.route;
  if(!data.personalOrigin&&(data.from.label==="Santa's Lapland"||data.from.label==='Rovaniemi, Finnish Lapland')&&data.from.lat===66.5039&&data.from.lon===25.7294)delete data.from;
  if(!data.destination)delete data.destination;
  if(data.bank==='smooth')delete data.bank;
  const stream=new Blob([JSON.stringify({...data,id:crypto.randomUUID?.()})]).stream().pipeThrough(new CompressionStream('deflate'));
  const bytes=new Uint8Array(await new Response(stream).arrayBuffer());
  url.hash='w='+btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
  return url.href;
}
export async function openLink(hash){
  if(!hash.startsWith('#w='))return readLink(hash);
  const raw=hash.slice(3);
  if(raw.length>16000||!/^[a-zA-Z0-9_-]+$/.test(raw)) throw Error('Invalid link');
  const bytes=Uint8Array.from(atob(raw.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
  const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate')).getReader();
  let binary='';
  while(true){
    const {value,done}=await reader.read();
    if(done)break;
    if(binary.length+value.length>12000){await reader.cancel();throw Error('Card too large')}
    binary+=String.fromCharCode(...value);
  }
  return readLink('#gift64='+btoa(binary).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,''));
}
