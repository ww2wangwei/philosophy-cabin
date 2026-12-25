"use client";
import {useEffect,useMemo,useState} from "react";
import Link from "next/link";
import {Search,X,ChevronRight,MessageCircle,LayoutGrid,List} from "lucide-react";
import {getAllPhilosophers} from "@/lib/philosophy";
import PhilosopherAvatar from "@/components/PhilosopherAvatar";
import {useBookmarks} from "@/lib/user-store";
export default function PhilosophersPage(){
 const all=getAllPhilosophers();const [query,setQuery]=useState("");const [filter,setFilter]=useState("全部");const [layout,setLayout]=useState<"gallery"|"list">("gallery");const [marks]=useBookmarks();
 useEffect(()=>{try{if(localStorage.getItem("philosophy-cabin-gallery-view")==="list")setLayout("list")}catch{}},[]);
 function choose(v:"gallery"|"list"){setLayout(v);try{localStorage.setItem("philosophy-cabin-gallery-view",v)}catch{}}
 const filtered=useMemo(()=>all.filter(p=>{const q=query.trim().toLowerCase();let match=!q||[p.name,p.nameEn,p.school,p.tagline,...p.keywords,...p.coreIdeas].join(" ").toLowerCase().includes(q);return match&&(filter==="全部"||filter==="已收藏"&&marks.includes(p.id)||filter==="文学家"&&p.kind==="writer"||filter==="哲学家"&&p.kind!=="writer")}),[all,query,filter,marks]);
 return <section className="page-stack library-page"><header className="mobile-page-heading gallery-heading"><p className="app-kicker">思想图谱 · 01</p><h1>哲人长廊</h1><p>相遇二十五位思想者，走进不同时代的精神世界。</p></header>
 <div className="library-tools"><label className="search-field"><Search size={20}/><input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="搜索名字、学派或关键词" aria-label="搜索哲人"/>{query&&<button type="button" onClick={()=>setQuery("")} aria-label="清空搜索"><X size={19}/></button>}</label><div className="filter-row">{["全部","哲学家","文学家","已收藏"].map(f=><button key={f} className={filter===f?"filter-chip selected":"filter-chip"} onClick={()=>setFilter(f)} aria-pressed={filter===f}>{f}</button>)}</div></div>
 <div className="gallery-bar"><p className="library-count">{filtered.length} 位思想者</p><div className="layout-switch"><button className={layout==="gallery"?"chosen":""} aria-label="肖像画廊" aria-pressed={layout==="gallery"} onClick={()=>choose("gallery")}><LayoutGrid size={18}/></button><button className={layout==="list"?"chosen":""} aria-label="紧凑列表" aria-pressed={layout==="list"} onClick={()=>choose("list")}><List size={19}/></button></div></div>
 <div className={"library-list "+(layout==="gallery"?"portrait-gallery":"portrait-list")}>{filtered.map(p=><article className="library-row" key={p.id}><Link href={`/philosophers/${p.id}/`} className="library-main"><PhilosopherAvatar p={p} size="lg" shape={layout==="gallery"?"portrait":"circle"} className="library-painting" showKindDot={layout==="list"}/><span className="library-info"><strong>{p.name}</strong><small>{p.school}</small><span>{p.tagline}</span></span><ChevronRight size={17} className="library-arrow"/></Link><Link href={`/chat/${p.id}/`} aria-label={`和${p.name}对话`} className="library-chat"><MessageCircle size={16}/><small>开始对话</small></Link></article>)}</div>{filtered.length===0&&<div className="app-empty">没有找到匹配的哲人。试试其他关键词，或者切换分类。</div>}<p className="portrait-credit">肖像为统一风格的 AI 艺术演绎，并非历史照片。</p></section>;
}
