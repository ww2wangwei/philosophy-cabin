"use client";
import { Capacitor, registerPlugin, CapacitorHttp, type PluginListenerHandle } from "@capacitor/core";
import { DEFAULT_SETTINGS, type ModelSettings } from "./settings-shared";
interface CabinBridge {
 readConfig(): Promise<{data?:string}>;
 saveConfig(options:{data:string}): Promise<void>;
 clearConfig():Promise<void>;
 speak(options:{text:string;rate?:number}):Promise<{engine:string;chunks:number;audioBytes:number}>;
 stopSpeech():Promise<void>;
 recognize():Promise<{text:string}>;
 stopRecognition():Promise<void>;
 cancelRecognition():Promise<void>;
 voiceCheck(options?:{testPcm?:string}):Promise<{ready:boolean;text:string}>;
 addListener(eventName:"voiceState",listener:(data:{state:"preparing"|"listening"|"processing"})=>void):Promise<PluginListenerHandle>;
 addListener(eventName:"voicePartial",listener:(data:{text:string})=>void):Promise<PluginListenerHandle>;
 saveCard(options:{base64:string}):Promise<{uri:string}>;
 shareCard(options:{base64:string}):Promise<void>;
 saveDocument(options:{name:string;mime:string;text:string}):Promise<void>;
}
export const cabin=registerPlugin<CabinBridge>("CabinBridge");
export const isNative=()=>Capacitor.isNativePlatform();
let session:ModelSettings={...DEFAULT_SETTINGS};
export function validateConfig(s:ModelSettings):ModelSettings {
 const u=new URL(s.baseURL.trim());
 if(u.protocol!=="https:"||!u.hostname||u.username||u.password||u.search||u.hash)throw Error("请填写合法 HTTPS API 地址，不含账号、密码或查询参数。");
 const baseURL=u.toString().replace(/\/+$/,"").replace(/\/chat\/completions$/,"");
 const apiKey=s.apiKey.trim(),model=s.model.trim();
 if(!apiKey||!model||apiKey.length>4000||model.length>200||/[\r\n]/.test(apiKey+model))throw Error("请填写有效 API Key 与模型名称。");
 return {apiKey,baseURL,model};
}
export async function readModel():Promise<ModelSettings>{
 if(!isNative())return session;
 const result=await cabin.readConfig();
 if(!result.data)return {...DEFAULT_SETTINGS};
 const v=JSON.parse(result.data) as ModelSettings;return {apiKey:v.apiKey||"",baseURL:v.baseURL||DEFAULT_SETTINGS.baseURL,model:v.model||DEFAULT_SETTINGS.model};
}
export async function writeModel(s:ModelSettings){const clean=validateConfig(s);if(isNative())await cabin.saveConfig({data:JSON.stringify(clean)});else session=clean;}
export async function eraseModel(){if(isNative())await cabin.clearConfig();else session={...DEFAULT_SETTINGS};}
export type ModelReply={model?:string;choices?:{message?:{content?:string}}[]};
type CompletionParams={model:string;messages:{role:string;content:string}[];stream?:boolean;temperature?:number;max_tokens?:number};
type Chunk={choices:{delta:{content:string}}[]};
export class MobileClient {
 constructor(private cfg:ModelSettings, private signal?:AbortSignal){}
 private async request(p:CompletionParams):Promise<ModelReply>{
  if(this.signal?.aborted)throw new DOMException("已取消","AbortError");
  const cfg=validateConfig(this.cfg);
  const body={model:cfg.model,messages:p.messages,stream:false,max_tokens:p.max_tokens??1800,...(p.temperature===undefined?{}:{temperature:p.temperature})};
  const r=await CapacitorHttp.request({url:cfg.baseURL+"/chat/completions",method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+cfg.apiKey},data:body,connectTimeout:15000,readTimeout:120000,disableRedirects:true,responseType:"json"});
  if(this.signal?.aborted)throw new DOMException("已取消","AbortError");
  if(r.status<200||r.status>=300)throw Error("模型服务 HTTP "+r.status+"，请检查密钥、模型名称与余额。");
  const data=typeof r.data==="string"?JSON.parse(r.data):r.data;
  if(!data?.choices?.[0]?.message?.content)throw Error("模型未返回有效文本，请检查服务是否兼容 Chat Completions。");
  return data as ModelReply;
 }
 readonly chat={completions:{create:async (p:CompletionParams):Promise<any>=>{
  const r=await this.request(p);
  if(!p.stream)return r;
  const content=r.choices?.[0]?.message?.content||"";
  // Native HTTP receives a complete response. Preserve the existing reader and counsel event protocol without pretending token streaming.
  return (async function*(){yield {choices:[{delta:{content}}]} as Chunk;})();
 }}};
}
export async function resolveMobileConfig(req:Request){
 const settings=await readModel();
 if(!settings.apiKey)return {apiKey:null,client:null,model:settings.model};
 const cfg=validateConfig(settings);return {apiKey:cfg.apiKey,client:new MobileClient(cfg,req.signal),model:cfg.model};
}
