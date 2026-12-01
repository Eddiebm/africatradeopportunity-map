"use client";
import { useEffect, useState } from "react";
import SiteHeader from "../components/SiteHeader";
type N={id:number;title:string;body:string;readAt:string|null;createdAt:string;entityType:string;entityId:number};
export default function Notifications(){
  const[rows,setRows]=useState<N[]>([]),[state,setState]=useState("Loading…");
  async function load(){const r=await fetch("/api/notifications");if(r.status===401){location.href="/signin?return_to=/notifications";return}const d=await r.json();setRows(d.notifications||[]);setState("")}
  useEffect(()=>{load()},[]);
  async function read(){await fetch("/api/notifications",{method:"PATCH"});await load()}
  return <main className="portal"><SiteHeader subtitle="Notifications" extra={[{ href: "/dashboard", label: "Desk" }, { href: "/marketplace", label: "Matches" }]} /><section className="portalhead"><div><p>ACTIVITY INBOX</p><h1>Actions requiring attention</h1></div><aside><b>{rows.filter(x=>!x.readAt).length}</b><span>unread notifications</span></aside></section><section className="timeline noticeboard"><div className="roomtitle"><small>NOTIFICATIONS</small><button onClick={read}>Mark all read</button></div>{state&&<p>{state}</p>}{rows.length?rows.map(x=><article className={x.readAt?"read":"unread"} key={x.id}><i>{x.createdAt}</i><div><b>{x.title}</b><span>{x.body}</span></div><a href={x.entityType==="match"?"/marketplace":x.entityType==="dispute"?"/disputes":"/dashboard"}>Open →</a></article>):<div className="portalempty"><h2>No notifications</h2><p>Match requests, evidence reviews and dispute updates will appear here.</p></div>}</section></main>}
