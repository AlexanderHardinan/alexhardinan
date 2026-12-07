'use client';
import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookOpen, LayoutDashboard, PanelLeft, ChevronDown, ChefHat, Boxes, Calculator, X, LogOut, Library } from 'lucide-react';
import { auth, onAuthStateChanged, signOut, type User } from '../lib/myrecipebook-auth';
export default function MyRecipeWorkspace({children}:{children:ReactNode}) {
 const path=usePathname();
 const [user,setUser]=useState<User|null>(null);
 const [open,setOpen]=useState(false);
 const [expanded,setExpanded]=useState(true);
 const [archive,setArchive]=useState(false);
 const [error,setError]=useState('');
 useEffect(()=>onAuthStateChanged(auth,setUser),[]);
 useEffect(()=>{setOpen(false);},[path]);
 useEffect(()=>{if(!open)return;const close=(e:KeyboardEvent)=>{if(e.key==='Escape')setOpen(false)};window.addEventListener('keydown',close);return()=>window.removeEventListener('keydown',close)},[open]);
 const staff=user?.email?.trim().toLowerCase()==='forza.system101@gmail.com';
 const root=path==='/myrecipebook';
 const links=[{url:'dashboard',label:'Dashboard',Icon:LayoutDashboard},{url:'recipes',label:'Recipes',Icon:BookOpen},{url:'raw-materials',label:'Raw materials',Icon:Boxes},{url:'recipe-costing',label:'Costing',Icon:Calculator}].filter(x=>!staff||x.url==='recipes');
 return <div className={`mrb-workspace ${!root && user?'mrb-has-rail':''}`}>
 {!root && user && <><header className="mrb-top"><button type="button" onClick={()=>setOpen(v=>!v)} aria-expanded={open} aria-controls="mrb-nav" aria-label="Navigation"><PanelLeft size={19}/></button><Link href={staff?'/myrecipebook/recipes':'/myrecipebook/dashboard'}><ChefHat size={20}/> MyRecipeBook</Link><span>{user.displayName || user.email}</span></header>
 <nav className="mrb-rail" aria-label="Quick navigation">
 {links.map(({url,label,Icon})=><Link key={url} href={`/myrecipebook/${url}`} title={label} aria-label={label} aria-current={path===`/myrecipebook/${url}`?'page':undefined}><Icon size={21}/></Link>)}
 {!staff&&<button title="Library" aria-label="Library" aria-expanded={open&&archive} onClick={()=>{setArchive(true);setOpen(v=>!v||!archive)}}><Library size={21}/></button>}
 <button className="mrb-rail-bottom" title="Account and navigation" aria-label="Account and navigation" onClick={()=>setOpen(v=>!v)}><PanelLeft size={21}/></button>
 </nav>
 {open && <button className="mrb-scrim" aria-label="Close navigation" onClick={()=>setOpen(false)}/>}
 <aside id="mrb-nav" className={`mrb-nav ${open?'mrb-nav-open':''}`} aria-hidden={!open}>
 <div className="mrb-nav-title"><ChefHat size={20}/> MyRecipeBook <button aria-label="Close navigation" onClick={()=>setOpen(false)}><X size={18}/></button></div>
 <button className="mrb-group" onClick={()=>setExpanded(v=>!v)} aria-expanded={expanded}><LayoutDashboard size={18}/> Recipes & costs <ChevronDown size={16}/></button>
 <div className={`mrb-submenu ${expanded?'is-open':''}`}><div>{expanded&&links.map(({url,label,Icon})=><Link key={url} href={`/myrecipebook/${url}`} aria-current={path===`/myrecipebook/${url}`?'page':undefined}><Icon size={18}/>{label}</Link>)}</div></div>
 {!staff && <><button className="mrb-group" onClick={()=>setArchive(v=>!v)} aria-expanded={archive}><Library size={18}/> Library <ChevronDown size={16}/></button><div className={`mrb-submenu ${archive?'is-open':''}`}><div>{archive&&['allabout','sauces','molecular','pastry'].map(url=><Link key={url} href={`/myrecipebook/${url}`}><BookOpen size={17}/>{url==='allabout'?'All About':url[0].toUpperCase()+url.slice(1)}</Link>)}</div></div></>}
 <button className="mrb-signout" onClick={()=>void signOut(auth).then(()=>{window.location.assign('/myrecipebook')}).catch(()=>setError('Unable to sign out. Try again.'))}><LogOut size={18}/> Sign out</button>{error&&<p role="alert">{error}</p>}
 </aside></>}
 <div className="mrb-content">{children}</div></div>
}
