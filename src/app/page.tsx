"use client";
import Link from "next/link";
import {useEffect,useState} from "react";
import {ArrowRight,ChevronRight,MessageCircle,Shuffle,UsersRound,Compass,BookOpen,Bookmark,Quote} from "lucide-react";
import {getAllPhilosophers,getPhilosopherById} from "@/lib/philosophy";
import PhilosopherAvatar from "@/components/PhilosopherAvatar";
import {useRecentConversations} from "@/lib/user-store";
export default function HomePage(){
 const all=getAllPhilosophers();const [idx,setIdx]=useState(0);const [date,setDate]=useState("");const {data:recent}=useRecentConversations();
 useEffect(()=>{const d=new Date();setDate(d.toLocaleDateString("zh-CN",{month:"long",day:"numeric",weekday:"long"}));setIdx((d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate())%all.length)},[all.length]);
 const p=all[idx]; const last=recent.find(x=>getPhilosopherById(x.philosopherId));const lastP=last?getPhilosopherById(last.philosopherId):null;
 return <div className="app-home page-stack">
 <div className="home-welcome"><div><p className="app-kicker home-date">{date||"今日"} <span>·</span> 思考日课</p><h1>留一点时间<br/>给思想。</h1></div><span className="home-seal" aria-hidden>思<br/>辨</span></div>
 <article className="daily-folio"><div className="folio-meta"><span><Quote size={14}/> 今日一念</span><button aria-label="换一位哲人" onClick={()=>setIdx((idx+1+Math.floor(Math.random()*(all.length-1)))%all.length)}><Shuffle size={16}/> 换一位</button></div><div className="folio-middle"><div className="folio-quote"><blockquote>「{p.quotes[0]||p.tagline}」</blockquote><p>{p.name} <span>{p.nameEn}</span></p></div><PhilosopherAvatar p={p} size="xl" className="folio-portrait" shape="portrait" showKindDot={false}/></div><div className="folio-actions"><Link href={`/chat/${p.id}/`} className="primary-action"><MessageCircle size={17}/> 开始对话 <ArrowRight size={16}/></Link><Link href={`/philosophers/${p.id}/`} className="secondary-action">阅读思想</Link></div></article>
 {lastP&&<Link href={`/chat/${lastP.id}/`} className="home-continue"><PhilosopherAvatar p={lastP} size="sm"/><span><small>继续对话</small><strong>{lastP.name}</strong></span><ChevronRight size={20}/></Link>}
 <div className="quick-actions"><Link href="/council/" className="quick-action"><span className="quick-icon burgundy"><UsersRound size={23}/></span><span><strong>哲人同台</strong><small>让不同观点相遇</small></span><ChevronRight size={17}/></Link><Link href="/life/" className="quick-action"><span className="quick-icon moss"><Compass size={23}/></span><span><strong>生活求解</strong><small>从哲学看现实难题</small></span><ChevronRight size={17}/></Link></div>
 <section><div className="app-section-heading"><h2>思想者长廊</h2><Link href="/philosophers/">查看 {all.length} 位 <ChevronRight size={16}/></Link></div><div className="thinker-rail">{all.slice(0,8).map(x=><Link href={`/philosophers/${x.id}/`} key={x.id}><PhilosopherAvatar p={x} size="lg" shape="portrait" className="rail-portrait" showKindDot={false}/><strong>{x.name}</strong><small>{x.school.split("·")[0].trim()}</small></Link>)}</div></section>
 <Link href="/me/" className="home-archive"><Bookmark size={21}/><span><strong>我的思想笔记</strong><small>收藏、对话与知识卡片</small></span><ChevronRight size={20}/></Link>
 <div className="home-footer"><BookOpen size={15}/> 好好生活，也要认真思考。</div></div>;
}
