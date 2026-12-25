"use client";
import { POST as nativeChat } from "@/lib/native-chat";
import { MobileClient, validateConfig } from "@/lib/native-bridge";
import { buildShareCardSVG, type ShareCardInput } from "@/lib/share-card";
import { getPhilosopherById } from "@/lib/philosophy";
import type { ModelSettings } from "@/lib/settings-shared";
function json(data:unknown,status=200){return new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json;charset=utf-8"}});}
async function createCard(input:ShareCardInput):Promise<Response>{
 const svg=buildShareCardSVG({...input,origin:undefined});
 const src=URL.createObjectURL(new Blob([svg],{type:"image/svg+xml;charset=utf-8"}));
 try{
  const img=new Image();await new Promise<void>((resolve,reject)=>{img.onload=()=>resolve();img.onerror=()=>reject(Error("分享卡渲染失败"));img.src=src;});
  const canvas=document.createElement("canvas");canvas.width=800;canvas.height=1200;const ctx=canvas.getContext("2d");if(!ctx)throw Error("无法启动图像渲染");ctx.drawImage(img,0,0);
  const png=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error("生成图片失败")),"image/png"));
  return new Response(png,{headers:{"Content-Type":"image/png"}});
 }finally{URL.revokeObjectURL(src);}
}
export async function apiFetch(input:RequestInfo|URL,init:RequestInit={}):Promise<Response>{
 const url=typeof input==="string"?input:input instanceof URL?input.toString():input.url;
 const path=new URL(url,"https://localhost").pathname;
 if(!path.startsWith("/api/"))return fetch(input,init);
 try{
  const request=new Request("https://localhost"+path,init);
  if(path==="/api/chat")return await nativeChat(request);
  if(path==="/api/test-connection"){
   const cfg=validateConfig(await request.json() as ModelSettings);
   const result=await new MobileClient(cfg,request.signal).chat.completions.create({model:cfg.model,messages:[{role:"user",content:"请只回复 OK"}],max_tokens:64,stream:false});
   return json({ok:true,model:result.model||cfg.model,reply:result.choices?.[0]?.message?.content});
  }
  if(path==="/api/summarize-card"){
   const body=await request.json() as {text:string;philosopherId:string};const text=String(body.text||"").trim();const who=getPhilosopherById(body.philosopherId);
   if(!text)return json({error:"缺少内容"},400);
   const sentence=text.match(/^[^。！？\n]+[。！？]/)?.[0]||text.slice(0,50);const points=text.split(/[。！？\n]/).map(x=>x.trim()).filter(x=>x.length>0&&x.length<=26).slice(0,3);
   return json({ok:true,summary:{headline:who?"与 "+who.name+" 一席谈":"一页哲学",oneLine:sentence.replace(/[。！？]$/,""),points}});
  }
  if(path==="/api/share-card")return await createCard(await request.json() as ShareCardInput);
  if(path.startsWith("/api/portrait/"))return json({url:null}); // use locally bundled vector portraits; no unexpected network.
  return json({error:"该接口在移动端由系统功能替代。"},404);
 }catch(e){return json({error:e instanceof Error?e.message:"请求失败"},502);}
}
