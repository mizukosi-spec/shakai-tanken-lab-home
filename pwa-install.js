"use strict";
const button=document.querySelector('#install'), prepare=document.querySelector('#prepare'), result=document.querySelector('#result');
let promptEvent=null;
const inApp=matchMedia('(display-mode: standalone)').matches || navigator.standalone===true;
const entry=new URL(document.body.dataset.entry,location.href);
const scope=new URL('./',location.href);
const cacheName='nanzan-home-pwa-v1:'+scope.pathname;
const waitRegistration=async()=>{if(!('serviceWorker' in navigator))throw new Error('この端末ではオフライン保存に対応していません。');await navigator.serviceWorker.register(new URL('./pwa-worker.js',location.href),{scope:scope.pathname});return navigator.serviceWorker.ready;};
let registration=waitRegistration();registration.catch(()=>{prepare.disabled=true;result.textContent='オフライン機能を利用できません。オンラインでお使いください。';});
if(inApp){button.hidden=true;document.querySelector('#installHelp').textContent='アプリとして開いています。';}
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();promptEvent=event;button.hidden=false;});
button.addEventListener('click',async()=>{if(!promptEvent)return;const e=promptEvent;promptEvent=null;button.hidden=true;try{await e.prompt();const answer=await e.userChoice;result.textContent=answer.outcome==='accepted'?'インストールの操作が完了しました。アプリ一覧から起動してください。':'キャンセルしました。Chromeのメニューからもインストールできます。';}catch{result.textContent='Chromeのメニューからインストールしてください。';}});
window.addEventListener('appinstalled',()=>{button.hidden=true;result.textContent='アプリをインストールしました。';});
const inside=u=>u.origin===scope.origin&&u.pathname.startsWith(scope.pathname)&&!u.search&&!u.hash;
const assetType=/\.(?:html|js|css|png|webp|jpg|jpeg|gif|svg|woff2?|mp3|ogg|wav|webmanifest)$/i;
prepare.addEventListener('click',async()=>{
 prepare.disabled=true;result.textContent='オフライン用ファイルを確認しています…';
 try{
 await registration;
 const cache=await caches.open(cacheName), queue=[entry,new URL('./pwa-install.html',location.href),new URL('./pwa-offline.html',location.href)],seen=new Set();
 for(const path of document.body.dataset.extra.split('|').filter(Boolean))queue.push(new URL(path,location.href));
 while(queue.length){
  const u=queue.shift();if(!inside(u)||seen.has(u.href))continue;seen.add(u.href);
  result.textContent='保存中… '+seen.size+' ファイル';
  const resp=await fetch(u,{cache:'reload'});
  if(!resp.ok)throw new Error('ファイルを取得できません: '+u.pathname.split('/').pop());
  if(/\.html$/i.test(u.pathname)){
   const doc=new DOMParser().parseFromString(await resp.clone().text(),'text/html');
   for(const tag of doc.querySelectorAll('script[src],link[rel~="stylesheet"][href],link[rel="manifest"][href],img[src]')){
    const raw=tag.getAttribute('src')||tag.getAttribute('href');
    try{const a=new URL(raw,u);if(inside(a)&&assetType.test(a.pathname)){queue.push(a);const match=a.pathname.match(/\/school-v(\d+(?:-\d+)+)\.js$/);if(match)queue.push(new URL('./app-v'+match[1]+'.js',location.href));}}catch{}
   }
  }
  await cache.put(u,resp);
 }
 result.textContent='オフライン用の基本ファイルを保存しました（'+seen.size+' 件）。一度オンラインで学習画面まで開き、必要な素材を読み込んでください。通信を伴う機能はオフラインでは使えません。';
 }catch(error){result.textContent='オフライン準備を完了できませんでした。ネット接続や空き容量を確認して再試行してください。学習記録は変更していません。';console.warn(error);}
 finally{prepare.disabled=false;}
});
