"use client";
import Link from "next/link";
import {useState} from "react";
import {getAllPhilosophers} from "@/lib/philosophy";
import PhilosopherAvatar from "@/components/PhilosopherAvatar";
import {ArrowRight,Check,Plus,X,Search} from "lucide-react";
export default function CouncilPicker(){
 const all=getAllPhilosophers(), [picked,setPicked]=useState<string[]>(["socrates","zhuangzi"]),[query,setQuery]=useState("");
 const toggle=(id:string)=>setPicked(p=>p.includes(id)?p.filter(x=>x!==id):p.length<3?[...p,id]:p);
 const current=all.filter(p=>p.name.includes(query)||p.nameEn.toLowerCase().includes(query.toLowerCase())||p.school.includes(query));
 return <section className="page-stack council-picker"><header className="mobile-page-heading"><p className="app-kicker">多视角对话</p><h1>让思想相遇</h1><p>邀请 2–3 位哲人，一起回答你的问题。</p></header>
 <div className="council-seat"><div className="app-section-heading"><h2>已入席 {picked.length}/3</h2><button onClick={()=>setPicked([])}>清空</button></div><div className="seat-row">{[0,1,2].map(i=>{const p=all.find(x=>x.id===picked[i]);return p?<button className="seat-slot" key={i} onClick={()=>toggle(p.id)} aria-label={`移除${p.name}`}><PhilosopherAvatar p={p} size="md"/><span>{p.name}</span><X className="seat-remove" size={13}/></button>:<div className="seat-slot seat-empty" key={i}><Plus size={23}/><span>待邀请</span></div>})}</div>
 <Link href={picked.length>=2?`/council/session/?ids=${picked.join(",")}`:"#"} aria-disabled={picked.length<2} className={"primary-action council-start "+(picked.length<2?"disabled":"")}>开始同台 <ArrowRight size={19}/></Link></div>
 <div className="recommend-groups"><h2>推荐组合</h2><div className="filter-row">{[{names:"苏格拉底 × 尼采",ids:["socrates","nietzsche"]},{names:"庄子 × 王阳明",ids:["zhuangzi","wangyangming"]},{names:"追问 · 解结 · 笃行",ids:["socrates","zhuangzi","wangyangming"]}].map(g=><button className="filter-chip" key={g.names} onClick={()=>setPicked(g.ids)}>{g.names}</button>)}</div></div>
 <label className="search-field"><Search size={19}/><input value={query} placeholder="搜索可邀请的哲人" aria-label="搜索可邀请哲人" onChange={e=>setQuery(e.target.value)}/></label><div className="app-section-heading"><h2>选择哲人</h2><span className="app-kicker">{current.length} 位</span></div>
 <div className="council-grid">{current.map(p=>{const sel=picked.includes(p.id);return <button key={p.id} onClick={()=>toggle(p.id)} aria-pressed={sel} disabled={!sel&&picked.length>=3} className={"council-choice "+(sel?"selected":"")}><PhilosopherAvatar p={p} size="md"/><span><strong>{p.name}</strong><small>{p.school}</small></span>{sel?<Check size={17}/>:<Plus size={17}/>}</button>})}</div>{!current.length&&<div className="app-empty">未找到哲人</div>}</section>;
}
