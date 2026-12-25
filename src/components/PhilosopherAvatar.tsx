"use client";
import {useEffect,useState} from "react";
import type {Philosopher} from "@/data/philosophers";
import PhilosopherPortrait from "./PhilosopherPortrait";
export type AvatarSize="xs"|"sm"|"md"|"lg"|"xl"|"2xl";
const sizes:Record<AvatarSize,{box:string;px:number}>={xs:{box:"h-8 w-8",px:32},sm:{box:"h-10 w-10",px:40},md:{box:"h-12 w-12",px:48},lg:{box:"h-20 w-20",px:80},xl:{box:"h-28 w-28",px:112},"2xl":{box:"h-40 w-40",px:160}};
export default function PhilosopherAvatar({p,size="md",className="",showKindDot=true,shape="circle"}:{p:Philosopher;size?:AvatarSize;className?:string;showKindDot?:boolean;shape?:"circle"|"portrait"}){
 const [failed,setFailed]=useState(false);useEffect(()=>setFailed(false),[p.id]);const s=sizes[size];
 return <div className={`philosopher-avatar ${shape==="portrait"?"avatar-portrait":"avatar-circle"} ${s.box} ${className}`} role="img" aria-label={`${p.name} 艺术肖像`}>
 {!failed?<img src={`/portraits/classical/${p.id}.webp`} alt="" draggable={false} decoding="async" loading={size==="xl"||size==="2xl"?"eager":"lazy"} onError={()=>setFailed(true)} className="portrait-art"/>:<PhilosopherPortrait p={p} size={s.px}/>}
 {showKindDot&&shape==="circle"&&<span className={`portrait-kind ${p.kind==="writer"?"writer":""}`} aria-hidden/>}</div>;
}
