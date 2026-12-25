"use client";
import Link from "next/link";
import {usePathname} from "next/navigation";
import {Home, LibraryBig, UsersRound, Compass, UserRound, Settings, ChevronLeft, BookOpen} from "lucide-react";
const tabs=[{href:"/",label:"今日",Icon:Home},{href:"/philosophers/",label:"哲人",Icon:LibraryBig},{href:"/council/",label:"同台",Icon:UsersRound},{href:"/life/",label:"求解",Icon:Compass},{href:"/me/",label:"我的",Icon:UserRound}];
export default function Navbar(){
 const path=(usePathname()||"/").replace(/\/+$/, "")||"/";
 const chat=path.startsWith("/chat/"), session=path==="/council/session", detail=path.startsWith("/philosophers/"), settings=path==="/settings";
 const focus=chat||session;const sub=focus||detail||settings;
 const back=chat?"/philosophers/":session?"/council/":detail?"/philosophers/":"/me/";
 const title=chat?"哲人对话":session?"哲人同台":detail?"哲人档案":settings?"模型设置":path==="/philosophers"?"哲人图谱":path==="/council"?"哲人同台":path==="/life"?"生活求解":path==="/me"?"我的小屋":"哲学小屋";
 return <><header className="app-topbar"><div className="app-top-inner"><div className="app-top-left">{sub?<Link href={back} aria-label="返回" className="app-icon"><ChevronLeft size={24}/></Link>:<Link className="app-mark" href="/" aria-label="哲学小屋首页"><svg viewBox="0 0 32 32" width="24" height="24" aria-hidden><path d="M5 8c4-1 8 0 11 3 3-3 7-4 11-3v15c-4-1-8 0-11 3-3-3-7-4-11-3z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"/><path d="M16 11v15M8 12c2-.1 4 .6 6 2M8 16c2-.1 4 .5 6 1.7M18 14c2-1.4 4-2.1 6-2M18 18c2-1.4 4-2.1 6-2" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/><path d="M16 3l1.7 2.8L16 8.5l-1.7-2.7z" fill="#D5A965"/></svg></Link>}<span className="app-top-title">{title}</span></div><Link href="/settings/" className="app-icon" aria-label="模型设置"><Settings size={21} strokeWidth={1.8}/></Link></div></header>{!focus&&<nav className="app-tabbar" aria-label="应用主导航">{tabs.map(({href,label,Icon})=>{const base=href.replace(/\/+$/, "")||"/";const active=base==="/"?path===base:path===base||path.startsWith(base+"/")||(base==="/me"&&settings);return <Link key={href} href={href} className={"app-tab "+(active?"is-current":"")} aria-current={active?"page":undefined}><span><Icon size={23} strokeWidth={active?2.3:1.7}/></span><small>{label}</small></Link>})}</nav>}</>;
}
