// @ts-nocheck — UI ported as-is from the HTML prototype; add types gradually. New code in src/lib is fully typed.
import {useState,useEffect,useCallback,useRef,memo} from "react";
import {Routes,Route,useNavigate,useLocation,useParams,useSearchParams,Navigate} from "react-router-dom";
import {createDedication,getDedication,listRecentDedications,validateDedication,draftToInput,reportDedication,hasReported} from "./lib/dedications";
import {useSongSearch} from "./hooks/useSongSearch";
import {usePreview} from "./hooks/usePreview";
import {useInstall} from "./hooks/useInstall";
import {useViewportVars} from "./hooks/useViewportVars";
<<<<<<< HEAD
=======
import NotifyControl from "./NotifyControl";
import StartPrompt from "./StartPrompt";
import {trackActivity} from "./lib/push";
>>>>>>> b63b95a (update: pick a song)
import {previewPlayer} from "./services/music/previewPlayer";
import {songKey,providerLabel,MIN_QUERY_LENGTH} from "./services/music";


const SONGS0=[
 {id:1,title:"Late Jeep Home",artist:"Mara Santos",a:"#141414",b:"#e9e9e6"},
 {id:2,title:"Paper Lanterns",artist:"The Quiet Hours",a:"#7a1f2b",b:"#f3e7e4"},
 {id:3,title:"Dahan-dahan, Ikaw",artist:"Lio Vergara",a:"#dcdcd8",b:"#141414"},
 {id:4,title:"Static in Blue",artist:"Noor & the Tides",a:"#2d3a4a",b:"#d9dee4"},
 {id:5,title:"Ferry at Midnight",artist:"Ines Calderon",a:"#efeee9",b:"#7a1f2b"},
 {id:6,title:"Second Floor Window",artist:"Pale Cassette",a:"#5c5c5a",b:"#f2f2ef"},
 {id:7,title:"Sundo",artist:"Rey Alcantara",a:"#f5f5f3",b:"#141414"},
 {id:8,title:"Soft Opening",artist:"Hana Ibarra",a:"#a8a8a4",b:"#ffffff"},
 {id:9,title:"Ulan sa Bubong",artist:"Kiko dela Rosa",a:"#3a1218",b:"#e7cfd2"},
 {id:10,title:"Slow Orbit",artist:"Vesper Club",a:"#141414",b:"#8a8a87"},
 {id:11,title:"Canteen Love Song",artist:"Mara Santos",a:"#e4e4e0",b:"#7a1f2b"},
 {id:12,title:"Last Tricycle",artist:"Tala",a:"#faf9f6",b:"#2a2a2a"},
];
const SONGS=SONGS0.map(x=>({...x,id:String(x.id),provider:"sample"}));
const POOL=["I heard this and thought of you.", "No reason. You just came to mind.", "Thank you for being there this semester.", "For the late-night study sessions.", "Play this on your way home.", "This song reminds me of our last group project. Thanks for carrying us.", "Sana maging okay ang araw mo. Pakinggan mo 'to.", "You make hallway walks feel shorter.", "Happy birthday! Turn this up loud today.", "This one's for the person who always saves me a seat.", "Good luck on your exams. You've got this.", "Just a reminder that you're doing better than you think.", "I can't say it out loud, so here's a song instead.", "Thank you for explaining the lesson three times without sighing.", "For the friend who never lets me skip lunch.", "Para sa'yo 'to, kahit hindi mo alam kung sino ako.", "Play this when the deadline feels too close.", "Every time this plays, I think of our canteen table.", "You make this campus feel a little more like home.", "Congrats! Hard work really does pay off.", "I owe you a coffee and this song.", "For the one who laughs at my jokes even when they're bad.", "Miss na kita. Pakinggan mo 'to pag may time ka.", "Thank you for staying until the lab was finished.", "This is the song I hum when you walk past.", "Take a break. Listen to this. Then go back to studying.", "You deserve a good song today.", "Para sa kaibigang laging may extra pamasahe at tawa.", "Thinking of you during finals week. Hang in there.", "Thanks for always replying to my random messages.", "I hope this song finds you on a good day.", "For the best seatmate in every class.", "Happy anniversary! Still choosing you.", "This was playing the day I decided to say thank you.", "Sorry for the late reply. Here's a song to make up for it.", "You're the reason Monday mornings are okay.", "Para sa lahat ng sabay nating biyahe pauwi.", "Just wanted to make your day a bit softer.", "Thank you for being kind when I really needed it.", "Proud of you. Truly.", "For the one who made orientation week less scary.", "Lagi kitang naaalala pag naririnig ko 'to.", "You're a great leader, and an even better friend.", "This one's for the late jeep rides we survived together.", "If you're reading this, someone is rooting for you.", "Happy graduation! We made it.", "You sing off-key and I love it. This one's better.", "Sending you good vibes and a better playlist.", "I wanted you to have a song that sounds like how I feel.", "Thank you for the notes you shared. Lifesaver.", "For the person who makes the library feel less lonely.", "Bawal malungkot ngayon. Play mo na.", "This song is my way of saying sorry.", "Cheering for you today and every day.", "You always know what to say. Here's my turn.", "Sana mapangiti ka nito, kahit saglit lang.", "For the teammate who never gives up.", "Thinking of our first day here. Look how far we've come.", "You've been on my mind all week.", "Play this when you need a reminder that you matter.", "Thank you for being the calm in my chaos.", "A song, a smile, and a big thank you.", "This one's for you, and only you.", "Happy Valentine's. I hope this makes you smile.", "Whatever today brings, you're not alone."];
const pickStarters=(not=[])=>{const a=POOL.filter(x=>!not.includes(x));for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a.slice(0,2)};

const P={play:"M7 4.5v15l12-7.5z",pause:"M7 4h3.5v16H7zM13.5 4H17v16h-3.5z",search:"M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-4.3-4.3",back:"M15 5l-7 7 7 7",check:"M5 12.5l4.5 4.5L19 7.5",copy:"M9 9h10v11H9zM5 15V4h10",arrow:"M5 12h14M13 6l6 6-6 6",plus:"M12 5v14M5 12h14",ext:"M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5",moon:"M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z",download:"M12 4v11M7 11l5 5 5-5M5 20h14",home:"M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z",send:"M22 2L11 13M22 2l-7 20-4-9-9-4z",link:"M10 13a5 5 0 0 0 7.07 0l3-3a5 5 0 0 0-7.07-7.07l-1.5 1.5M14 11a5 5 0 0 0-7.07 0l-3 3a5 5 0 0 0 7.07 7.07l1.5-1.5",list:"M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",sun:"M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"};
const Ic=({n,s=18,fill})=><svg width={s} height={s} viewBox="0 0 24 24" fill={fill?"currentColor":"none"} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={P[n]}/></svg>;

const PAL=[["#141414","#e9e9e6"],["#7a1f2b","#f3e7e4"],["#2d3a4a","#d9dee4"],["#5c5c5a","#f2f2ef"]];
const hashN=x=>{let h=0;for(const c of String(x))h=(h*31+c.charCodeAt(0))>>>0;return h};
const Art=({song,className="",rounded="rounded-[3px]"})=>{
 const [bad,setBad]=useState(false);
 const src=song.artwork;
 if(src&&!bad)return <img src={src} alt={`Cover of ${song.title}`} className={`${className} ${rounded} block object-cover`} loading="lazy" decoding="async" onError={()=>setBad(true)}/>;
 const h=hashN(song.id),k=h%4,[pa,pb]=PAL[(h>>2)%4],a=song.a||pa,b=song.b||pb;
 return <svg viewBox="0 0 100 100" className={`${className} ${rounded} block`} role="img" aria-label={`Cover of ${song.title}`}>
  <rect width="100" height="100" fill={a}/>
  {k===0&&<><circle cx="66" cy="38" r="26" fill={b}/><circle cx="66" cy="38" r="9" fill={a}/></>}
  {k===1&&<><path d="M0 100V58c20-18 44-18 64 0s26 8 36-4v46z" fill={b}/><circle cx="30" cy="28" r="9" fill={b}/></>}
  {k===2&&[0,1,2,3,4,5].map(i=><rect key={i} x={10+i*14} y={78-(i%3+1)*18} width="9" height={(i%3+1)*18+12} fill={b}/>)}
  {k===3&&<><path d="M18 78c0-30 22-52 52-52 0 30-22 52-52 52z" fill={b}/>{[0,1,2].map(i=>[0,1,2].map(j=><circle key={i+"-"+j} cx={20+i*9} cy={22+j*9} r="1.6" fill={b}/>))}</>}
 </svg>;
};
const Eq=({on})=><span className={`eq inline-flex items-end gap-[2px] h-[14px] ${on?"":"off"}`}><i/><i/><i/><i/></span>;
const fmt=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,"0")}`;

/* Real preview player: uses the shared audio engine, so only one preview plays at a time */
const Player=({song})=>{
<<<<<<< HEAD
 const p=usePreview(song.previewUrl);
 if(!song.previewUrl)return <p className="text-sm text-mute">{song.provider==="sample"?"This is a sample dedication, so there’s no audio.":"No preview available for this song."}{song.externalUrl&&<> <a href={song.externalUrl} target="_blank" rel="noopener noreferrer" className="text-ink underline underline-offset-2 hover:text-wine">Listen on {providerLabel(song.provider)}<span className="sr-only"> (opens in a new tab)</span></a></>}</p>;
 const D=p.duration||30,playing=p.status==="playing",busy=p.status==="loading";
=======
 const clip=song.clip||null;
 const p=usePreview(song.previewUrl,clip);
 if(!song.previewUrl)return <p className="text-sm text-mute">{song.provider==="sample"?"This is a sample dedication, so there’s no audio.":"No preview available for this song."}{song.externalUrl&&<> <a href={song.externalUrl} target="_blank" rel="noopener noreferrer" className="text-ink underline underline-offset-2 hover:text-wine">Listen on {providerLabel(song.provider)}<span className="sr-only"> (opens in a new tab)</span></a></>}</p>;
 const off=clip?clip.start:0,D=clip?clip.len:(p.duration||30),playing=p.status==="playing",busy=p.status==="loading";
 const cur=Math.max(0,Math.min(p.currentTime-off,D));
>>>>>>> b63b95a (update: pick a song)
 return <div className="w-full">
  <div className="flex items-center gap-4">
   <button onClick={p.toggle} aria-label={playing||busy?"Pause":"Play"} className="shrink-0 w-12 h-12 rounded-full bg-ink text-onink grid place-items-center hover:bg-wine transition-colors">{busy?<span className="spin" aria-hidden="true"/>:<Ic n={playing?"pause":"play"} s={18} fill/>}</button>
   <div className="flex-1 min-w-0">
<<<<<<< HEAD
    <input type="range" min="0" max={D} step="0.1" value={Math.min(p.currentTime,D)} aria-label="Seek" aria-valuetext={`${fmt(p.currentTime)} of ${fmt(D)}`} style={{"--p":(p.currentTime/D*100)+"%"}} onChange={e=>p.seek(+e.target.value)}/>
    <div className="flex justify-between text-xs text-mute tabular-nums -mt-0.5"><span>{fmt(p.currentTime)}</span><span>{fmt(D)} preview</span></div>
=======
    <input type="range" min={off} max={off+D} step="0.1" value={Math.min(Math.max(p.currentTime,off),off+D)} aria-label="Seek" aria-valuetext={`${fmt(cur)} of ${fmt(D)}`} style={{"--p":(cur/D*100)+"%"}} onChange={e=>p.seek(+e.target.value)}/>
    <div className="flex justify-between text-xs text-mute tabular-nums -mt-0.5"><span>{fmt(cur)}</span><span>{fmt(D)} {clip?"clip":"preview"}</span></div>
>>>>>>> b63b95a (update: pick a song)
   </div>
  </div>
  {p.status==="error"&&<p role="alert" className="text-sm text-wine mt-2">{p.error} {song.externalUrl&&<a href={song.externalUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">Listen on {providerLabel(song.provider)}</a>}</p>}
 </div>;
};

const Dedication=({d,big})=>{
<<<<<<< HEAD
 const s=d.song,long=(d.msg||"").length>280,T=big?"h1":"h3",when=d.created?ago(d.created):"";
=======
 const s=d.song&&d.clipLen&&d.clipLen<30?{...d.song,clip:{start:Math.min(d.clipStart||0,30-d.clipLen),len:d.clipLen}}:d.song,long=(d.msg||"").length>280,T=big?"h1":"h3",when=d.created?ago(d.created):"";
>>>>>>> b63b95a (update: pick a song)
 return <article className={`bg-canvas border border-line ${big?"p-5 sm:p-8":"p-4 sm:p-5"} shadow-[0_30px_50px_-30px_rgba(0,0,0,.25)]`}>
  <div className={`flex ${big?"flex-col sm:flex-row sm:items-end gap-6":"gap-4 items-end"}`}>
   {s?<Art song={s} className={big?"w-[min(100%,15rem)] sm:w-56 aspect-square":"w-24 h-24 shrink-0"}/>:<div className={`${big?"w-56 aspect-square":"w-24 h-24"} shrink-0 bg-paper dots opacity-70`}/>}
   <div className="min-w-0">
    <p className="text-sm text-mute">For {d.to||"someone"}{d.campus?` · ${d.campus} campus`:""}</p>
    <T id={big?"msg-title":undefined} tabIndex={big?-1:undefined} className={`font-serif font-bold leading-[1.02] tracking-tight outline-none ${big?"text-[clamp(1.9rem,7.5vw,3rem)]":"text-2xl"} mt-1 break-words`}>{s?s.title:"Pick a song"}</T>
    <p className="text-mute mt-1 truncate">{s?s.artist:"Your choice shows up here"}</p>
   </div>
  </div>
  <div className={big?"mt-6":"mt-5"}>{s?<Player key={songKey(s)} song={s}/>:<p className="text-sm text-mute">Player appears once you choose a song.</p>}</div>
  <div className={`${big?"mt-8 pt-6":"mt-5 pt-4"} border-t border-line`}>
   <p tabIndex={long&&!big?0:undefined} className={`font-serif whitespace-pre-line break-words ${long?"leading-relaxed max-w-prose":"italic leading-snug"} ${big?(long?"text-[clamp(1.1rem,4.2vw,1.35rem)]":"text-[clamp(1.35rem,5.2vw,1.9rem)]"):(long?"text-base max-h-[34svh] overflow-y-auto":"text-lg")} ${d.msg?"text-ink":"text-mute"}`}>{d.msg?(long?d.msg:`“${d.msg}”`):"Your message will appear here."}</p>
   <p className="text-sm text-mute mt-4">{d.from?`— ${d.from}`:"— Someone who was thinking of you"}{when&&<span> · {when}</span>}</p>
  </div>
 </article>;
};

const Wordmark=({go})=><button onClick={()=>go("home")} className="font-serif font-bold text-lg min-[380px]:text-xl sm:text-2xl tracking-tight shrink-0 whitespace-nowrap">SendTheSong<span className="font-sans font-semibold text-[11px] sm:text-xs ml-1 align-super text-wine tracking-wide">RTU</span></button>;
const Nav=({v,go,dark,toggle})=><header className="relative z-20 max-w-6xl mx-auto px-4 min-[400px]:px-5 sm:px-8 h-16 sm:h-20 flex items-center justify-between gap-2">
 <Wordmark go={go}/>
 <nav className="flex items-center gap-2 sm:gap-8 text-sm">
  <button onClick={()=>go("home")} className={`hidden sm:block ${v==="home"?"text-ink":"text-mute hover:text-ink"}`}>Home</button>
  <button onClick={()=>go("explore")} className={`hidden sm:block px-2 py-2.5 ${v==="explore"?"text-ink":"text-mute hover:text-ink"}`}>Explore</button>
  <button onClick={()=>go("sent")} className={`hidden sm:block px-2 py-2.5 ${v==="sent"?"text-ink":"text-mute hover:text-ink"}`}>Uploads</button>
  <button onClick={()=>go("create")} className={`hidden sm:block border border-ink rounded-full px-4 py-2 transition-colors whitespace-nowrap ${v==="create"?"bg-ink text-onink":"hover:bg-ink hover:text-onink"}`}>Send a song</button>
<<<<<<< HEAD
=======
  <NotifyControl variant="icon"/>
>>>>>>> b63b95a (update: pick a song)
  <button onClick={toggle} aria-label={dark?"Switch to light mode":"Switch to dark mode"} className="w-10 h-10 rounded-full grid place-items-center text-mute hover:text-ink hover:bg-paper transition-colors"><Ic n={dark?"sun":"moon"} s={18}/></button>
 </nav>
</header>;

/* ---------- Phone bottom tab bar ---------- */
const TabBar=({v,go})=>{const T=[["home","Home","home"],["explore","Explore","search"],["create","Send","send"],["sent","Uploads","list"]];
 return <nav aria-label="Main" className="kb-hide sm:hidden fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 bg-canvas/95 backdrop-blur border-t border-line" style={{paddingBottom:"env(safe-area-inset-bottom,0px)",paddingLeft:"env(safe-area-inset-left,0px)",paddingRight:"env(safe-area-inset-right,0px)"}}>
  {T.map(([k,l,ic])=>{const on=v===k;return <button key={k} onClick={()=>go(k)} aria-current={on?"page":undefined} className={`flex flex-col items-center justify-center gap-1 min-h-14 text-[11px] ${on?"text-ink font-medium":"text-mute"}`}>{k==="create"?<span className="w-11 h-7 rounded-full bg-ink text-onink grid place-items-center"><Ic n={ic} s={16}/></span>:<Ic n={ic} s={20}/>}{l}</button>})}
 </nav>};

const Back=({back})=><button onClick={back} className="inline-flex items-center gap-1.5 min-h-11 pr-3 text-sm text-mute hover:text-ink"><Ic n="back" s={16}/>Back</button>;

/* ---------- Install (PWA) ---------- */
const IosHelp=({close})=>{
 useEffect(()=>{const k=e=>{if(e.key==="Escape")close()};window.addEventListener("keydown",k);document.getElementById("ios-close")?.focus();return()=>window.removeEventListener("keydown",k)},[]);
 return <div className="fixed inset-0 z-50 grid place-items-end sm:place-items-center bg-ink/40 p-4" onClick={close}>
  <div role="dialog" aria-modal="true" aria-labelledby="ios-t" onClick={e=>e.stopPropagation()} className="w-full max-w-sm bg-canvas border border-line rounded-3xl p-6 shadow-[0_30px_60px_-20px_rgba(0,0,0,.4)]" style={{marginBottom:"env(safe-area-inset-bottom,0px)"}}>
   <h2 id="ios-t" className="font-serif font-bold text-2xl">Install SendTheSongRTU</h2>
   <ol className="mt-4 space-y-3 text-sm list-decimal pl-5"><li>Tap the <strong>Share</strong> button in your browser’s toolbar.</li><li>Scroll down and tap <strong>Add to Home Screen</strong>.</li><li>Tap <strong>Add</strong>. The app icon will show up on your home screen.</li></ol>
   <button id="ios-close" onClick={close} className="mt-6 w-full bg-ink text-onink rounded-full py-3 font-medium hover:bg-wine transition-colors">Got it</button>
  </div>
 </div>};
/* Shows nothing when the app is already installed or the browser can't install it. */
const InstallButton=({className=""})=>{
 const {mode,install}=useInstall();const [help,setHelp]=useState(false);
 if(mode==="none")return null;
 return <><button onClick={()=>mode==="prompt"?install():setHelp(true)} className={`inline-flex items-center gap-2 ${className}`}><Ic n="download" s={16}/>Install app</button>{help&&<IosHelp close={()=>setHelp(false)}/>}</>};

/* ---------- Home ---------- */
const L=({k=20,c,children})=><div className={`absolute ${c}`} style={{transform:`translate3d(calc(var(--mx,0)*${k}px),calc(var(--my,0)*${k}px),0)`,transition:"transform .5s ease-out"}}>{children}</div>;
const sh="shadow-[0_28px_40px_-14px_rgba(0,0,0,.45)]";
const HomeSearch=()=>{const nav=useNavigate();const [q,setQ]=useState("");
 const go=()=>{const t=q.trim();nav(t?"/explore?q="+encodeURIComponent(t):"/explore");window.scrollTo(0,0)};
 return <div className="mt-10 max-w-sm">
  <label htmlFor="home-q" className="text-sm text-mute">Did someone send you a song? Search your name.</label>
  <div className="mt-2 flex items-center gap-2 border border-line bg-canvas/80 backdrop-blur rounded-full pl-4 pr-1.5 focus-within:border-ink transition-colors">
   <span className="text-mute"><Ic n="search" s={16}/></span>
   <input id="home-q" type="search" value={q} onChange={e=>setQ(e.target.value)} maxLength={40} placeholder="Your name" autoComplete="off" autoCorrect="off" autoCapitalize="words" spellCheck={false} inputMode="search" enterKeyHint="search" onKeyDown={e=>{if(e.key==="Enter"){e.currentTarget.blur();go()}}} className="flex-1 min-w-0 bg-transparent py-3 text-lg outline-none focus-visible:outline-none placeholder:text-mute"/>
   <button onClick={go} className="shrink-0 bg-ink text-onink rounded-full px-5 h-10 text-sm font-medium hover:bg-wine transition-colors">Search</button>
  </div>
 </div>};
const Home=({go})=><main className="relative isolate overflow-hidden bg-canvas" onMouseMove={e=>{const r=e.currentTarget.getBoundingClientRect(),st=e.currentTarget.style;st.setProperty("--mx",((e.clientX-r.left)/r.width-.5).toFixed(3));st.setProperty("--my",((e.clientY-r.top)/r.height-.5).toFixed(3))}}>
 <div className="absolute inset-y-0 left-1/2 w-full max-w-[1500px] -translate-x-1/2 z-0 pointer-events-none" aria-hidden="true">
  <L k={-40} c="aspect-square w-[110%] sm:w-[64%] lg:w-[50%] right-[-38%] sm:right-[-12%] lg:right-[-4%] top-[-2%] lg:top-[4%]"><div className="blob blob-soft inset-0" style={{animationDuration:"19s,13s"}}/></L>
  <L k={60} c="aspect-square w-[88%] sm:w-[52%] lg:w-[33%] right-[-28%] sm:right-[-6%] lg:right-[2%] bottom-[-16%] lg:bottom-[-12%]"><div className="blob blob-ink inset-0"/></L>
  <L k={25} c="max-sm:hidden left-[5%] bottom-[13%] w-[40%] h-[8%] lg:left-[47%] lg:top-[8%] lg:bottom-auto lg:w-[15%] lg:h-[24%]"><div className="hatch w-full h-full bob opacity-80" style={{animationDuration:"11s"}}/></L>
  <L k={-20} c="hidden lg:block w-[17%] h-[22%] right-[5%] top-[6%]"><div className="dots w-full h-full opacity-60"/></L>
  <L k={35} c="max-sm:hidden w-[22%] h-[14%] right-[8%] bottom-[24%] lg:right-[22%] lg:bottom-[12%]"><div className="dots-w w-full h-full bob opacity-70" style={{animationDuration:"9s"}}/></L>
  <L k={70} c="right-[12%] bottom-[14%] sm:right-[16%] lg:right-[17%] lg:bottom-[22%]"><div className="bob" style={{"--r":"-6deg"}}>
   <Art song={SONGS[1]} className={`w-28 sm:w-36 lg:w-44 aspect-square ${sh}`}/>
   <span className="inline-block mt-2 bg-canvas rounded-full px-3 py-1 text-xs shadow-[0_8px_16px_-6px_rgba(0,0,0,.3)]">Your song here</span></div></L>
  <L k={-55} c="[@media(max-height:520px)]:hidden right-[4%] top-[54%] sm:top-[34%] lg:right-[5%] lg:top-[32%]"><div className="bob" style={{"--r":"6deg",animationDuration:"10s"}}>
   <Art song={SONGS[2]} className={`w-16 sm:w-20 lg:w-28 aspect-square ${sh}`}/></div></L>
  <L k={30} c="[@media(max-height:520px)]:hidden left-[5%] bottom-[3%] sm:left-[8%] lg:left-auto lg:right-[36%] lg:bottom-[7%]"><div className="bob bg-canvas border border-line rounded-full pl-1.5 pr-4 py-1.5 flex items-center gap-2.5 shadow-[0_18px_30px_-14px_rgba(0,0,0,.3)]" style={{"--r":"2deg",animationDuration:"8s"}}>
   <span className="w-8 h-8 rounded-full bg-ink text-onink grid place-items-center"><Ic n="play" s={12} fill/></span>
   <span className="text-xs leading-tight">Someone sent<br/>you a song</span><span className="text-wine"><Eq on/></span></div></L>
 </div>
 <div className="relative z-10 max-w-6xl mx-auto px-5 sm:px-8 min-h-[min(calc(100svh-4rem),46rem)] sm:min-h-[min(calc(100svh-5rem),50rem)] lg:min-h-[min(760px,calc(100svh-5rem))] flex flex-col justify-start lg:justify-center pt-6 pb-10">
  <h1 className="font-serif font-bold tracking-tight leading-[0.92] text-[clamp(2.6rem,11vw,8rem)] max-w-[12ch] text-ink [text-wrap:balance]">Some songs are meant for someone.</h1>
  <p className="mt-6 text-lg text-mute max-w-xs">Pick a song. Leave a message. Send it to someone.</p>
  <div className="mt-8 flex flex-wrap items-center gap-3">
   <button onClick={()=>go("create")} className="bg-ink text-onink rounded-full px-6 sm:px-7 py-3.5 font-medium hover:bg-wine transition-colors shadow-[0_0_0_4px_rgb(var(--canvas))]">Send a song</button>
   <button onClick={()=>go("explore")} className="px-6 py-3.5 rounded-full border border-line bg-canvas/80 backdrop-blur hover:border-ink transition-colors">Explore</button>
   <InstallButton className="px-5 py-3.5 rounded-full text-mute hover:text-ink transition-colors"/>
<<<<<<< HEAD
=======
   <NotifyControl variant="pill" className="px-5 py-3.5 rounded-full text-mute hover:text-ink transition-colors"/>
>>>>>>> b63b95a (update: pick a song)
  </div>
  <HomeSearch/>
 </div>
</main>;

/* ---------- Explore ---------- */
/* Covers are saved at 512px, but the list only shows ~80px thumbnails, so ask Apple's CDN for a smaller file. */
const ago=iso=>{const t=new Date(iso).getTime();if(!isFinite(t))return"";const m=Math.max(0,Math.round((Date.now()-t)/6e4));if(m<1)return"just now";if(m<60)return m+"m ago";const h=Math.round(m/60);if(h<24)return h+"h ago";const d=Math.round(h/24);if(d<30)return d+"d ago";return new Date(t).toLocaleDateString(undefined,{month:"short",day:"numeric"})};
/* Opens the phone's share sheet when there is one, otherwise copies the link. Returns "copied", "shared" or "cancel". */
const shareSong=async(slug,title)=>{const url=`${location.origin}/s/${slug}`;
 if(navigator.share){try{await navigator.share({title:"SendTheSongRTU",text:`${title}: someone sent this song on SendTheSongRTU`,url});return"shared"}catch(e){if(e&&e.name==="AbortError")return"cancel"}}
 try{await navigator.clipboard.writeText(url)}catch(e){const t=document.createElement("textarea");t.value=url;t.setAttribute("readonly","");t.style.cssText="position:fixed;opacity:0";document.body.appendChild(t);t.select();try{document.execCommand("copy")}catch(_){}t.remove()}
 return"copied"};
const ShareBtn=({slug,title,label=false,className=""})=>{const [done,setDone]=useState(false);
 const run=async()=>{const r=await shareSong(slug,title);if(r==="copied"){setDone(true);setTimeout(()=>setDone(false),1800)}};
 return <><button onClick={run} aria-label={`Share ${title}`} title="Share or copy link" className={`inline-flex items-center justify-center gap-2 transition-colors ${className} ${done?"!text-wine !border-wine":""}`}><Ic n={done?"check":"link"} s={label?16:15}/>{label&&(done?"Link copied":"Share")}</button><span className="sr-only" role="status">{done?"Link copied":""}</span></>};
<<<<<<< HEAD
const MiniPlay=({url,title})=>{const p=usePreview(url),playing=p.status==="playing",busy=p.status==="loading";
=======
const MiniPlay=({url,title,clip})=>{const p=usePreview(url,clip||null),playing=p.status==="playing",busy=p.status==="loading";
>>>>>>> b63b95a (update: pick a song)
 return <button onClick={p.toggle} aria-label={(playing||busy?"Pause preview of ":"Play preview of ")+title} className={`w-11 h-11 shrink-0 rounded-full border grid place-items-center hover:border-ink transition-colors ${playing?"border-wine text-wine":"border-line"}`}>{busy?<span className="spin" aria-hidden="true"/>:<Ic n={playing?"pause":"play"} s={14} fill/>}</button>};
const thumb=(u,n=200)=>u?u.replace(/\/\d+x\d+bb\.(jpg|png|webp)$/i,`/${n}x${n}bb.$1`):u;
/* Last results per search/filter, shown instantly on return while a fresh copy loads in the background. */
const feedCache=new Map();
const CAMPUS_FILTERS=[["","All"],["Pasig","Pasig"],["Boni","Boni"]];
const Explore=({go,open,back})=>{
 const [sp]=useSearchParams();const iq=(sp.get("q")||"").trim().slice(0,40);
 const [st,setSt]=useState(()=>{const c=feedCache.get(`${iq}||20`);return c?{s:"ok",data:c,busy:true}:{s:"loading"}});const [tick,setTick]=useState(0);
 const [q,setQ]=useState(iq);const [dq,setDq]=useState(iq);const [campus,setCampus]=useState("");const [limit,setLimit]=useState(20);
 useEffect(()=>{const t=setTimeout(()=>setDq(q.trim()),300);return()=>clearTimeout(t)},[q]);
<<<<<<< HEAD
=======
 useEffect(()=>{if(dq.length>=2)trackActivity("search")},[dq]);
 useEffect(()=>{if(campus)trackActivity("campus",campus)},[campus]);
>>>>>>> b63b95a (update: pick a song)
 useEffect(()=>{let live=true;const key=`${dq}|${campus}|${limit}`,hit=feedCache.get(key);
  setSt(p=>hit?{s:"ok",data:hit,busy:true}:p.s==="ok"?{...p,busy:true}:{s:"loading"});
  listRecentDedications({search:dq,campus,limit}).then(r=>{if(!live)return;if(r.s==="ok"){feedCache.set(key,r.data);if(feedCache.size>12)feedCache.delete(feedCache.keys().next().value)}setSt(r)});return()=>{live=false}},[tick,dq,campus,limit]);
 const items=st.s==="ok"?st.data:[];
 const filtered=!!dq||!!campus;
 const clear=()=>{setQ("");setDq("");setCampus("")};
 return <main className="max-w-6xl mx-auto px-5 sm:px-8 pb-10">
 <Back back={back}/>
 <div className="lg:grid lg:grid-cols-12 gap-10 mt-6">
  <div className="lg:col-span-4 relative min-h-[140px]">
   <h1 className="font-serif font-bold text-[clamp(2.4rem,9.5vw,3.75rem)] tracking-tight leading-[0.98] [text-wrap:balance]">Recently sent.</h1>
   <p className="text-mute mt-4 max-w-xs">Songs people have sent across RTU. Search a name to find yours, then tap it to open.</p>
   <div className="hidden lg:block blob blob-ink w-40 h-40 !relative mt-14 opacity-95"/>
  </div>
  <div className="lg:col-span-8 mt-8 lg:mt-0 min-w-0">
   <div className="relative"><span className="absolute left-0 top-1/2 -translate-y-1/2 text-mute"><Ic n="search"/></span>
    <input type="search" value={q} onChange={e=>setQ(e.target.value)} maxLength={40} placeholder="Search by recipient name" aria-label="Search by recipient name" autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} inputMode="search" enterKeyHint="search" onKeyDown={e=>{if(e.key==="Enter")e.currentTarget.blur()}} className="w-full bg-transparent border-b border-ink/25 focus:border-ink py-2.5 pl-8 pr-2 text-lg outline-none placeholder:text-mute transition-colors"/></div>
   <div role="group" aria-label="Filter by campus" className="flex flex-wrap gap-2 mt-4">{CAMPUS_FILTERS.map(([v,l])=><button key={l} type="button" aria-pressed={campus===v} onClick={()=>setCampus(v)} className={`h-10 px-5 rounded-full border text-sm transition-colors ${campus===v?"bg-ink text-onink border-ink":"border-line hover:border-ink"}`}>{v?`${l} campus`:l}</button>)}</div>
   <p className="sr-only" role="status">{st.s==="ok"&&!st.busy?`${items.length} songs found`:""}</p>
   <ul aria-busy={st.s==="ok"&&!!st.busy} className={`mt-4 divide-y divide-line border-y border-line transition-opacity ${st.busy?"opacity-60":""}`}>
    {st.s==="loading"&&[0,1,2,3].map(i=><li key={i} role={i===0?"status":undefined} aria-label={i===0?"Loading songs":undefined} aria-hidden={i===0?undefined:"true"} className="py-5 flex gap-4 items-center animate-pulse"><div className="w-16 h-16 sm:w-20 sm:h-20 shrink-0 bg-paper"/><div className="flex-1 space-y-2"><div className="h-5 w-2/3 bg-paper"/><div className="h-3 w-1/2 bg-paper"/><div className="h-3 w-3/4 bg-paper"/></div></li>)}
    {st.s==="error"&&<li className="py-10"><p role="alert" className="text-mute">We couldn’t load the songs. Check your connection and try again.</p><button onClick={()=>setTick(t=>t+1)} className="mt-3 px-5 py-2.5 rounded-full border border-line text-sm hover:border-ink transition-colors">Try again</button></li>}
    {st.s==="ok"&&!items.length&&(filtered
     ?<li className="py-10 text-mute"><p>{dq?<>No songs for “{dq}”</>:"No songs"}{campus?` on ${campus} campus`:""}.</p><button onClick={clear} className="mt-3 px-5 py-2.5 rounded-full border border-line text-sm hover:border-ink transition-colors">Clear search and filters</button></li>
     :<li className="py-10 text-mute">Nothing here yet. Be the first to send a song.</li>)}
    {items.map(r=>{const v=rowToView(r),t=ago(r.created_at);return <li key={r.slug} className="flex items-center gap-2 sm:gap-3">
<<<<<<< HEAD
     <button onClick={()=>open(r.slug)} className="flex-1 min-w-0 text-left py-5 flex gap-4 items-center">
      <Art song={{...v.song,artwork:thumb(v.song.artwork)}} className="w-16 h-16 sm:w-20 sm:h-20 shrink-0"/>
      <div className="min-w-0 flex-1"><p className="font-serif font-bold text-xl sm:text-2xl leading-tight break-words">{v.song.title}</p><p className="text-sm text-mute">For {v.to||"someone"}{v.campus?` · ${v.campus} campus`:""} · {v.song.artist}</p><p className="text-sm text-mute mt-1 line-clamp-1 italic">“{v.msg}{v.msg.length>=160?"…":""}”</p>{t&&<p className="text-xs text-mute mt-1">{t}</p>}</div>
     </button>
     <div className="flex flex-col gap-1 shrink-0">{v.song.previewUrl&&<MiniPlay url={v.song.previewUrl} title={v.song.title}/>}<ShareBtn slug={r.slug} title={v.song.title} className="w-11 h-11 rounded-full border border-line text-mute hover:border-ink hover:text-ink"/></div>
=======
     <button onClick={()=>{trackActivity("open",r.campus);open(r.slug)}} className="flex-1 min-w-0 text-left py-5 flex gap-4 items-center">
      <Art song={{...v.song,artwork:thumb(v.song.artwork)}} className="w-16 h-16 sm:w-20 sm:h-20 shrink-0"/>
      <div className="min-w-0 flex-1"><p className="font-serif font-bold text-xl sm:text-2xl leading-tight break-words">{v.song.title}</p><p className="text-sm text-mute">For {v.to||"someone"}{v.campus?` · ${v.campus} campus`:""} · {v.song.artist}</p><p className="text-sm text-mute mt-1 line-clamp-1 italic">“{v.msg}{v.msg.length>=160?"…":""}”</p>{t&&<p className="text-xs text-mute mt-1">{t}</p>}</div>
     </button>
     <div className="flex flex-col gap-1 shrink-0">{v.song.previewUrl&&<MiniPlay url={v.song.previewUrl} title={v.song.title} clip={v.song.clip}/>}<ShareBtn slug={r.slug} title={v.song.title} className="w-11 h-11 rounded-full border border-line text-mute hover:border-ink hover:text-ink"/></div>
>>>>>>> b63b95a (update: pick a song)
    </li>})}
   </ul>
   {st.s==="ok"&&items.length>=limit&&limit<50&&<button onClick={()=>setLimit(50)} className="mt-4 px-5 py-2.5 rounded-full border border-line text-sm hover:border-ink transition-colors">Show more</button>}
  </div>
 </div>
 <div className="mt-12 flex flex-wrap gap-3"><button onClick={()=>go("create")} className="bg-ink text-onink rounded-full px-7 py-3.5 font-medium hover:bg-wine transition-colors">Send a song</button><button onClick={()=>go("sent")} className="px-6 py-3.5 rounded-full border border-line hover:border-ink transition-colors">Your uploads</button><InstallButton className="px-5 py-3.5 rounded-full text-mute hover:text-ink transition-colors"/></div>
</main>};

/* ---------- Uploads (songs sent from this device) ---------- */
const SENT_KEY="sts-sent";
const loadSent=()=>{try{const a=JSON.parse(localStorage.getItem(SENT_KEY)||"[]");return Array.isArray(a)?a.filter(x=>x&&typeof x.slug==="string"):[]}catch(e){return[]}};
const saveSent=a=>{try{localStorage.setItem(SENT_KEY,JSON.stringify(a.slice(0,100)))}catch(e){}};
const rememberSent=(slug,d)=>saveSent([{slug,to:d.to.trim(),campus:d.campus,title:d.song.title,artist:d.song.artist,artwork:d.song.artwork,id:d.song.id,created:Date.now()},...loadSent().filter(x=>x.slug!==slug)]);
const Sent=({go,back})=>{
 const nav=useNavigate();const [items,setItems]=useState(loadSent);const [copied,setCopied]=useState("");
 const copy=async sl=>{const l=`${location.origin}/s/${sl}`;
  try{await navigator.clipboard.writeText(l)}catch(e){const t=document.createElement("textarea");t.value=l;t.setAttribute("readonly","");t.style.cssText="position:fixed;opacity:0";document.body.appendChild(t);t.select();try{document.execCommand("copy")}catch(_){}t.remove()}
  setCopied(sl);setTimeout(()=>setCopied(""),1800)};
 const share=async sl=>{if(navigator.share){try{await navigator.share({title:"SendTheSongRTU",text:"Someone sent you a song.",url:`${location.origin}/s/${sl}`});return}catch(e){if(e&&e.name==="AbortError")return}}await copy(sl)};
 return <main className="max-w-3xl mx-auto px-5 sm:px-8 pb-10">
  <Back back={back}/>
  <h1 className="font-serif font-bold text-[clamp(2.4rem,9.5vw,3.75rem)] tracking-tight leading-[0.98] [text-wrap:balance] mt-6">Your uploads.</h1>
  <p className="text-mute mt-4 max-w-md">Songs you uploaded from this device. They’re on Explore for everyone to find. Share one to let them know.</p>
  <span className="sr-only" role="status">{copied?"Link copied":""}</span>
  <ul className="mt-8 divide-y divide-line border-y border-line">
   {!items.length&&<li className="py-10 text-mute">You haven’t uploaded a song from this device yet.</li>}
   {items.map(x=><li key={x.slug} className="py-4 flex flex-wrap items-center gap-x-4 gap-y-3">
    <Art song={{id:x.id||x.slug,title:x.title,artwork:x.artwork}} className="w-16 h-16 shrink-0"/>
    <div className="min-w-0 flex-1 basis-40"><p className="font-serif font-bold text-xl leading-tight break-words">{x.title}</p><p className="text-sm text-mute">For {x.to||"someone"}{x.campus?` · ${x.campus} campus`:""} · {x.artist}</p><p className="text-xs text-mute mt-0.5">Uploaded {new Date(x.created).toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"})}</p></div>
    <div className="flex items-center gap-2 shrink-0">
     <button onClick={()=>share(x.slug)} className="h-11 px-4 rounded-full bg-ink text-onink text-sm inline-flex items-center gap-2 hover:bg-wine transition-colors"><Ic n={copied===x.slug?"check":"send"} s={15}/>{copied===x.slug?"Link copied":"Share"}</button>
     <button onClick={()=>nav("/s/"+x.slug)} className="h-11 px-4 rounded-full border border-line text-sm hover:border-ink transition-colors">Open</button>
    </div>
   </li>)}
  </ul>
  <p className="text-xs text-mute mt-3">This list is saved in this browser only. Uploaded songs can’t be removed.</p>
  <div className="mt-8"><button onClick={()=>go("create")} className="bg-ink text-onink rounded-full px-7 py-3.5 font-medium hover:bg-wine transition-colors">Send a song</button></div>
 </main>};

/* ---------- Create ---------- */
const SongRow=memo(({s,sel,onPick})=>{
 const p=usePreview(s.previewUrl),playing=p.status==="playing",busy=p.status==="loading";
 return <li onClick={()=>onPick(s)} className={`flex items-center gap-3 py-3 px-2 cursor-pointer transition-colors hover:bg-paper ${sel?"bg-paper shadow-[inset_3px_0_0_rgb(var(--wine))]":""}`}>
  <Art song={s} className="w-12 h-12 shrink-0"/>
  <div className="min-w-0 flex-1"><p className="font-medium leading-snug line-clamp-2 break-words">{s.title}</p><p className="text-sm text-mute truncate">{s.artist}{s.album?` · ${s.album}`:""}</p>
   {!s.previewUrl&&<p className="text-xs text-mute">No preview available</p>}
   {p.status==="error"&&<p role="alert" className="text-xs text-wine">{p.error}</p>}</div>
  {playing&&<span className="text-wine hidden sm:block"><Eq on/></span>}
  {s.previewUrl?<button onClick={e=>{e.stopPropagation();p.toggle()}} aria-label={(playing||busy?"Stop preview of ":"Preview ")+s.title} className={`w-11 h-11 shrink-0 rounded-full border grid place-items-center hover:border-ink ${playing?"border-wine text-wine":"border-line"}`}>{busy?<span className="spin" aria-hidden="true"/>:<Ic n={playing?"pause":"play"} s={14} fill/>}</button>
   :s.externalUrl?<a href={s.externalUrl} target="_blank" rel="noopener noreferrer" onClick={e=>e.stopPropagation()} title={`Listen on ${providerLabel(s.provider)}`} aria-label={`No preview. Listen to ${s.title} on ${providerLabel(s.provider)} (opens in a new tab)`} className="w-11 h-11 shrink-0 rounded-full border border-dashed border-line grid place-items-center text-mute hover:text-ink hover:border-ink"><Ic n="ext" s={14}/></a>
   :<span className="w-11 h-11 shrink-0" aria-hidden="true"/>}
  <button onClick={e=>{e.stopPropagation();onPick(s)}} aria-pressed={sel} aria-label={(sel?"Selected: ":"Select ")+s.title} className={`h-11 w-11 sm:w-auto sm:px-4 shrink-0 grid place-items-center rounded-full text-sm border transition-colors ${sel?"bg-ink text-onink border-ink":"border-line hover:border-ink"}`}><span className="sm:hidden"><Ic n={sel?"check":"plus"} s={18}/></span><span className="hidden sm:inline">{sel?"Selected":"Select"}</span></button>
 </li>});

<<<<<<< HEAD
=======
/* ---------- Clip picker: choose which part of the 30-second preview plays ---------- */
const CLIP_LENGTHS=[10,15,30];
const ClipPicker=({d,setD})=>{
 const url=d.song.previewUrl,len=d.clipLen||30,max=30-len,start=Math.min(d.clipStart||0,max);
 const p=usePreview(url,len<30?{start,len}:null),playing=p.status==="playing",busy=p.status==="loading";
 const upd=(s,l)=>{const st=Math.min(s,30-l);previewPlayer.setClip(url,l<30?{start:st,len:l}:null);setD(prev=>({...prev,clipStart:st,clipLen:l}));if(p.active)void previewPlayer.seek(url,st)};
 return <div className="mt-5 border border-line p-4">
  <h3 className="font-medium">Choose the part they hear</h3>
  <p className="text-xs text-mute mt-1">Previews are 30 seconds long. Pick which part plays when they open your song.</p>
  <div className="mt-3 flex items-center gap-3">
   <button type="button" onClick={p.toggle} aria-label={playing||busy?"Pause the clip":"Play the clip"} className="shrink-0 w-11 h-11 rounded-full bg-ink text-onink grid place-items-center hover:bg-wine transition-colors">{busy?<span className="spin" aria-hidden="true"/>:<Ic n={playing?"pause":"play"} s={16} fill/>}</button>
   <div className="flex-1 min-w-0">
    <input type="range" min="0" max={max} step="1" disabled={max===0} value={start} aria-label="Where the clip starts" aria-valuetext={`Starts at ${fmt(start)}`} style={{"--p":(max?start/max*100:0)+"%"}} onChange={e=>upd(+e.target.value,len)}/>
    <div className="flex justify-between text-xs text-mute tabular-nums -mt-0.5"><span>Starts at {fmt(start)}</span><span>{len<30?`plays ${len}s`:"whole 30s"}</span></div>
   </div>
  </div>
  <div role="group" aria-label="Clip length" className="flex flex-wrap gap-2 mt-3">{CLIP_LENGTHS.map(l=><button key={l} type="button" aria-pressed={len===l} onClick={()=>upd(start,l)} className={`h-10 px-4 rounded-full border text-sm transition-colors ${len===l?"bg-ink text-onink border-ink":"border-line hover:border-ink"}`}>{l===30?"Whole 30s":`${l} seconds`}</button>)}</div>
 </div>};

>>>>>>> b63b95a (update: pick a song)
const Create=({d,setD,back})=>{
 const [q,setQ]=useState("");const [starters,setStarters]=useState(()=>pickStarters());const navigate=useNavigate();const [saving,setSaving]=useState(false);const [err,setErr]=useState("");
 const msgRef=useRef(null);
 useEffect(()=>{const el=msgRef.current;if(!el)return;el.style.height="auto";const vh=window.visualViewport?.height||window.innerHeight;el.style.height=Math.min(el.scrollHeight,Math.round(vh*.6))+"px"},[d.msg]);
 const {status,songs,error,retry,query:nq}=useSongSearch(q);
 const loading=status==="loading";
 const set=k=>e=>setD({...d,[k]:e.target.value});
<<<<<<< HEAD
 const pick=useCallback(s=>{setD(prev=>({...prev,song:s}));if(s.previewUrl)previewPlayer.warm(s.previewUrl)},[setD]);
=======
 const pick=useCallback(s=>{setD(prev=>({...prev,song:s,clipStart:0,clipLen:30}));if(s.previewUrl)previewPlayer.warm(s.previewUrl)},[setD]);
>>>>>>> b63b95a (update: pick a song)
 const ready=d.song&&d.to.trim()&&d.campus&&d.msg.trim();
 const jump=(id,f)=>{const el=document.getElementById(id);el&&el.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"});if(f)setTimeout(()=>{const x=document.getElementById(f);x&&x.focus({preventScroll:true})},450)};
 const next=!d.song?{t:"Choose a song",id:"sec-song"}:!d.to.trim()?{t:"Add who it’s for",id:"sec-msg",f:"f-to"}:!d.campus?{t:"Pick a campus",id:"sec-msg",f:"campus-boni"}:!d.msg.trim()?{t:"Write a message",id:"sec-msg",f:"f-msg"}:{t:"Upload"};
 const act=()=>next.id?jump(next.id,next.f):make();
 const make=async()=>{
  if(saving)return;
  const input=draftToInput(d),bad=validateDedication(input);
  if(bad){setErr(bad);return}
  setErr("");setSaving(true);
<<<<<<< HEAD
  try{const sl=await createDedication(input);feedCache.clear();rememberSent(sl,d);setD({song:null,to:"",from:"",msg:"",campus:""});window.scrollTo(0,0);navigate("/s/"+sl,{state:{fromExplore:true,uploaded:true}})}
=======
  try{const sl=await createDedication(input);trackActivity("send",d.campus);feedCache.clear();rememberSent(sl,d);setD({song:null,to:"",from:"",msg:"",campus:""});window.scrollTo(0,0);navigate("/s/"+sl,{state:{fromExplore:true,uploaded:true}})}
>>>>>>> b63b95a (update: pick a song)
  catch(e){setErr(e.message||"Couldn’t save your song. Try again.");setTimeout(()=>document.getElementById("save-error")?.focus(),50)}
  finally{setSaving(false)}
 };
 const field="w-full bg-transparent border-b border-ink/25 focus:border-ink py-2.5 text-lg outline-none placeholder:text-mute transition-colors";
 return <main className="max-w-6xl mx-auto px-5 sm:px-8 pb-10">
  <Back back={back}/>
  <h1 className="font-serif font-bold text-[clamp(2.4rem,9.5vw,3.75rem)] tracking-tight leading-[0.98] [text-wrap:balance] mt-6">Send a song.</h1>
  <ol className="flex items-center gap-2 mt-6 text-sm w-full sm:max-w-md">{[["Song",!!d.song],["Message",!!(d.to.trim()&&d.msg.trim())],["Upload",false]].map(([n,ok],i)=><li key={n} className={`flex items-center gap-2 ${i<2?"flex-1":""}`}><span className={`w-5 h-5 rounded-full grid place-items-center text-[11px] border transition-colors ${ok?"bg-ink text-onink border-ink":"border-line text-mute"}`}>{ok?<Ic n="check" s={12}/>:i+1}</span><span className={ok?"text-ink":"text-mute"}>{n}</span>{i<2&&<span className="flex-1 min-w-2 h-px bg-line"/>}</li>)}</ol>
  <div className="lg:grid lg:grid-cols-12 gap-12 mt-10">
   <div className="lg:col-span-7 min-w-0 max-w-2xl lg:max-w-none">
    <section>
     <h2 id="sec-song" className="font-serif font-bold text-2xl scroll-mt-6">1. Choose the song</h2>
     <div className="relative mt-4"><span className="absolute left-0 top-1/2 -translate-y-1/2 text-mute"><Ic n="search"/></span>
      <input type="search" value={q} onChange={e=>setQ(e.target.value)} placeholder="Search by title, artist or album" aria-label="Search songs" aria-busy={loading} autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} inputMode="search" enterKeyHint="search" onKeyDown={e=>{if(e.key==="Enter")e.currentTarget.blur()}} className={field+" pl-8 pr-14"}/>
      {loading&&<span className="spin absolute right-7 top-1/2 -translate-y-1/2 text-mute" aria-hidden="true"/>}</div>
     <p className="sr-only" role="status">{loading?"Searching…":status==="success"?`${songs.length} songs found`:""}</p>
     <ul className={`mt-2 max-h-[min(26rem,calc(var(--vvh,100svh)*.55))] overflow-y-auto overscroll-contain scroll divide-y divide-line transition-opacity ${loading&&songs.length?"opacity-60":""}`}>
      {songs.map(s=><SongRow key={songKey(s)} s={s} sel={!!d.song&&songKey(d.song)===songKey(s)} onPick={pick}/>)}
      {status==="idle"&&<li className="py-8 text-mute">{q.trim().length>0&&q.trim().length<MIN_QUERY_LENGTH?`Keep typing — at least ${MIN_QUERY_LENGTH} characters.`:"Search for a song, artist or album to get started."}</li>}
      {loading&&!songs.length&&[0,1,2].map(i=><li key={i} aria-hidden="true" className="flex items-center gap-3 py-3 px-2 animate-pulse"><div className="w-12 h-12 shrink-0 bg-paper"/><div className="flex-1 space-y-2"><div className="h-3 w-2/3 bg-paper"/><div className="h-3 w-1/3 bg-paper"/></div></li>)}
      {status==="success"&&!songs.length&&<li className="py-8 text-mute">No songs match “{nq}”. Try a different title, artist or album.</li>}
      {status==="error"&&<li className="py-8"><p role="alert" className="text-mute">{error}</p><button onClick={retry} className="mt-3 px-5 py-2.5 rounded-full border border-line text-sm hover:border-ink transition-colors">Try again</button></li>}
     </ul>
     <p className="text-xs text-mute mt-2">Song info and 30-second previews from iTunes.</p>
<<<<<<< HEAD
=======
     {d.song?.previewUrl&&<ClipPicker key={d.song.previewUrl} d={d} setD={setD}/>}
>>>>>>> b63b95a (update: pick a song)
    </section>
    <section className="mt-12">
     <h2 id="sec-msg" className="font-serif font-bold text-2xl scroll-mt-6">2. Write the message</h2>
     {d.song&&<p className="text-sm text-mute mt-1">Sending <span className="text-ink font-medium">{d.song.title}</span> by {d.song.artist}{d.song.album?` · ${d.song.album}`:""}</p>}
     <div className="grid sm:grid-cols-2 gap-x-8 gap-y-5 mt-4">
      <label className="block text-sm text-mute">Recipient name<input id="f-to" autoComplete="off" autoCapitalize="words" autoCorrect="off" spellCheck={false} enterKeyHint="next" onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();document.getElementById("f-from")?.focus()}}} required value={d.to} onChange={set("to")} placeholder="Who’s it for?" className={field+" text-ink"}/><span className="block text-xs text-mute mt-1.5">Use the name they go by, so they can find it by searching.</span></label>
      <label className="block text-sm text-mute">Your name (optional)<input id="f-from" autoComplete="nickname" autoCapitalize="words" autoCorrect="off" spellCheck={false} enterKeyHint="next" onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();document.getElementById("f-msg")?.focus()}}} value={d.from} onChange={set("from")} placeholder="Leave blank to stay anonymous" className={field+" text-ink"}/></label>
     </div>
     <fieldset className="mt-6"><legend className="text-sm text-mute">Recipient’s campus</legend><div className="grid grid-cols-2 gap-3 mt-2">{["Boni","Pasig"].map(c=><label key={c} className="cursor-pointer"><input id={"campus-"+c.toLowerCase()} type="radio" name="campus" value={c} checked={d.campus===c} onChange={()=>setD({...d,campus:c})} className="peer sr-only"/><span className="flex items-center justify-center h-12 rounded-full border border-line transition-colors hover:border-ink peer-checked:bg-ink peer-checked:text-onink peer-checked:border-ink peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-wine">{c} campus</span></label>)}</div></fieldset>
     <label className="block text-sm text-mute mt-6">Message or letter<textarea id="f-msg" ref={msgRef} required autoCapitalize="sentences" enterKeyHint="enter" aria-describedby="msg-count" value={d.msg} onChange={set("msg")} maxLength={2000} rows={5} placeholder="Say it in a few lines, or write a whole letter." className={field+" text-ink resize-none overflow-y-auto"}/></label>
     <p id="msg-count" className={`text-xs text-right ${d.msg.length>=1800?"text-wine":"text-mute"}`}>{d.msg.length}/2000</p>
     <div className="flex items-center justify-between mt-4"><p className="text-sm text-mute">Quick starters</p><button type="button" onClick={()=>setStarters(pickStarters(starters))} className="text-sm text-mute hover:text-ink underline underline-offset-2 min-h-11 px-1">Shuffle</button></div>
     <div className="flex flex-wrap gap-2">{starters.map(p=><button key={p} type="button" aria-pressed={d.msg===p} onClick={()=>setD({...d,msg:p})} className={`text-sm border rounded-full px-4 py-2.5 text-left transition-colors ${d.msg===p?"border-ink bg-paper":"border-line hover:border-ink"}`}>{p}</button>)}</div>
    </section>
   </div>
   <aside className="lg:col-span-5 min-w-0 max-w-2xl lg:max-w-none mt-12 lg:mt-0">
    <div className="lg:sticky lg:top-6">
     <h2 className="font-serif font-bold text-2xl mb-4">3. Preview</h2>
     <div className="relative">
      <div className="blob blob-soft w-40 h-40 -right-2 -top-6 -z-0 opacity-90"/>
      <div className="relative"><Dedication d={d}/></div>
     </div>
     <button onClick={act} disabled={saving} aria-busy={saving} className="hidden lg:block mt-6 w-full bg-ink text-onink rounded-full py-3.5 font-medium hover:bg-wine transition-colors">{saving?"Uploading…":next.t}</button>
     <div className="kb-hide lg:hidden fixed inset-x-0 bottom-0 z-30 bg-canvas/95 backdrop-blur border-t border-line px-4 pt-3 flex items-center gap-3" style={{paddingBottom:"calc(12px + env(safe-area-inset-bottom,0px))",paddingLeft:"max(1rem,env(safe-area-inset-left,0px))",paddingRight:"max(1rem,env(safe-area-inset-right,0px))"}}>{d.song?<Art song={d.song} className="w-11 h-11 shrink-0"/>:<div className="w-11 h-11 shrink-0 bg-paper dots"/>}<div className="min-w-0 flex-1 text-sm"><p className="font-medium truncate">{d.song?d.song.title:"No song yet"}</p><p className="text-mute truncate">{d.song?d.song.artist:"Pick one to start"}</p></div><button onClick={act} disabled={saving} aria-busy={saving} className="shrink-0 bg-ink text-onink rounded-full px-5 h-11 text-sm font-medium">{saving?"Uploading…":next.t}</button></div><div className="kb-hide lg:hidden h-[calc(5.5rem+env(safe-area-inset-bottom,0px))]"/>
     {err&&<p id="save-error" role="alert" tabIndex={-1} className="mt-3 text-sm text-wine outline-none">{err}</p>}
     <p className="text-xs text-mute mt-3">Uploaded songs are posted on Explore, so {d.to.trim()||"the recipient"} can find theirs by searching their name. You can’t take it back after uploading.</p>
     {!ready&&<p className="hidden lg:block text-xs text-mute mt-2">Choose a song, add a recipient and write a message to continue.</p>}
    </div>
   </aside>
  </div>
 </main>;
};

/* ---------- Recipient ---------- */
const REPORT_REASONS=[["harassment","Harassing or bullying"],["private_info","Shares private information"],["inappropriate","Inappropriate content"],["other","Something else"]];
const ReportSheet=({slug,close,onDone})=>{
 const [st,setSt]=useState("idle");
 useEffect(()=>{const k=e=>{if(e.key==="Escape")close()};window.addEventListener("keydown",k);document.getElementById("rep-close")?.focus();return()=>window.removeEventListener("keydown",k)},[]);
 const send=async r=>{setSt("sending");const ok=await reportDedication(slug,r);setSt(ok?"done":"error");if(ok&&onDone)onDone()};
 return <div className="fixed inset-0 z-50 grid place-items-end sm:place-items-center bg-ink/40 p-4" onClick={close}>
  <div role="dialog" aria-modal="true" aria-labelledby="rep-t" onClick={e=>e.stopPropagation()} className="w-full max-w-sm bg-canvas border border-line rounded-3xl p-6 shadow-[0_30px_60px_-20px_rgba(0,0,0,.4)]" style={{marginBottom:"env(safe-area-inset-bottom,0px)"}}>
   <h2 id="rep-t" className="font-serif font-bold text-2xl">{st==="done"?"Thanks for telling us.":"Report this song"}</h2>
   {st==="done"
    ?<p className="text-sm text-mute mt-3">Songs that several people report are hidden until they’re reviewed.</p>
    :<><p className="text-sm text-mute mt-3">What’s wrong with it?</p><div className="mt-4 grid gap-2">{REPORT_REASONS.map(([k,l])=><button key={k} disabled={st==="sending"} onClick={()=>send(k)} className="h-12 rounded-full border border-line px-5 text-left text-sm hover:border-ink transition-colors disabled:opacity-60">{l}</button>)}</div>{st==="error"&&<p role="alert" className="text-sm text-wine mt-3">Couldn’t send the report. Try again in a moment.</p>}</>}
   <button id="rep-close" onClick={close} className="mt-6 w-full rounded-full border border-line py-3 hover:border-ink transition-colors">{st==="done"?"Close":"Cancel"}</button>
  </div>
 </div>};

const Recipient=({d,back,go,reply,startOpen=false,uploaded=false})=>{
 const [open,setOpen]=useState(startOpen);const [rep,setRep]=useState(false);const [did,setDid]=useState(()=>hasReported(d.slug));
 const pu=d.song?.previewUrl;
 useEffect(()=>{if(pu)previewPlayer.warm(pu)},[pu]);
 useEffect(()=>{if(open)document.getElementById("msg-title")?.focus({preventScroll:true})},[open]);
<<<<<<< HEAD
 const openIt=()=>{setOpen(true);window.scrollTo(0,0);if(pu)void previewPlayer.play(pu)}; /* the tap is the user gesture that lets audio start */
=======
 const openIt=()=>{setOpen(true);window.scrollTo(0,0);if(pu){previewPlayer.setClip(pu,d.song?.clip);void previewPlayer.play(pu)}}; /* the tap is the user gesture that lets audio start */
>>>>>>> b63b95a (update: pick a song)
 return <main className="max-w-6xl mx-auto px-5 sm:px-8 pb-10 min-h-[70svh]">
  <Back back={back}/>
  {!open?<div className="relative fade mt-6 sm:mt-10 lg:grid lg:grid-cols-12 items-center">
   <div className="lg:col-span-6 relative z-10 pt-8">
    <h1 className="font-serif font-bold text-[clamp(2.4rem,10vw,5.8rem)] tracking-tight leading-[0.96] [text-wrap:balance] break-words">{d.to?`A song for ${d.to}.`:"Someone sent you a song."}</h1>
    <p className="text-mute mt-5 text-lg">{d.from?`From ${d.from}`:"From someone who was thinking of you"}{d.campus?` · ${d.campus} campus`:""}</p>
    <button onClick={openIt} className="mt-8 bg-ink text-onink rounded-full px-8 py-4 font-medium hover:bg-wine transition-colors">Open your song</button>
    {pu&&<p className="text-xs text-mute mt-3">Turn your sound on. A 30-second preview plays when you open it.</p>}
   </div>
   <div className="lg:col-span-6 relative h-[min(22rem,48svh)] sm:h-[460px]" aria-hidden="true">
    <div className="blob blob-ink w-[70%] h-[80%] right-[4%] top-[8%]"/>
    <div className="dots-w absolute right-[48%] top-[20%] w-[24%] h-[22%] opacity-70 bob"/>
    <div className="blob blob-soft w-[34%] h-[34%] left-[6%] bottom-[2%]" style={{animationDuration:"13s,8s"}}/>
   </div>
  </div>:<div className="rise mt-6 lg:grid lg:grid-cols-12 gap-10">
   <div className="lg:col-span-8 lg:col-start-3 relative">
    <div className="blob blob-ink w-32 h-32 -left-10 -top-8 hidden sm:block" style={{animationDuration:"14s,9s"}}/>
    {uploaded&&<p role="status" className="relative mb-4 border border-line bg-paper px-4 py-3 text-sm"><span className="font-medium">Uploaded.</span> This is what {d.to||"they"} will see. It’s also on Explore, where they can find it by searching their name.</p>}
    <div className="relative"><Dedication d={d} big/></div>
    <div className="relative mt-6 grid gap-3 sm:flex sm:flex-wrap sm:items-center">{uploaded
     ?<><button onClick={()=>go("explore")} className="w-full sm:w-auto bg-ink text-onink rounded-full px-6 py-3.5 font-medium hover:bg-wine transition-colors">See it on Explore</button><div className="flex flex-wrap items-center gap-1 sm:gap-2">{d.slug&&<ShareBtn slug={d.slug} title={d.song.title} label className="h-11 px-5 rounded-full border border-line hover:border-ink"/>}<button onClick={()=>go("create")} className="px-4 py-3 text-mute hover:text-ink">Send another</button></div></>
     :<><button onClick={()=>reply?reply(d.from):go("create")} className="w-full sm:w-auto bg-ink text-onink rounded-full px-6 py-3.5 font-medium hover:bg-wine transition-colors">Send a song back</button><div className="flex flex-wrap items-center gap-1 sm:gap-2">{d.slug&&<ShareBtn slug={d.slug} title={d.song.title} label className="h-11 px-5 rounded-full border border-line hover:border-ink"/>}<button onClick={()=>startOpen?back():setOpen(false)} className="px-4 py-3 text-mute hover:text-ink">Close</button>{d.slug&&(did?<span className="px-4 py-3 text-sm text-mute">Reported</span>:<button onClick={()=>setRep(true)} className="px-4 py-3 text-sm text-mute hover:text-ink">Report</button>)}</div></>}</div>
   </div>
  </div>}
  {rep&&<ReportSheet slug={d.slug} close={()=>setRep(false)} onDone={()=>setDid(true)}/>}
 </main>;
};


/* ---------- Backend-driven views ---------- */
const StateScreen=({title,text,actions,extra})=><main className="relative max-w-6xl mx-auto px-5 sm:px-8 pb-10 min-h-[60svh] overflow-x-clip fade">
 <div className="relative z-10 pt-10 lg:pt-16 max-w-2xl">
  {extra}
  <h1 className="font-serif font-bold text-[clamp(2.4rem,9vw,4.5rem)] tracking-tight leading-[0.98] [text-wrap:balance]">{title}</h1>
  <p className="text-mute mt-4 max-w-md">{text}</p>
  {actions&&<div className="mt-8 flex flex-wrap gap-3">{actions}</div>}
 </div>
 <div aria-hidden="true" className="blob blob-soft w-48 h-48 sm:w-72 sm:h-72 right-2 bottom-6"/>
</main>;
const Btn=({onClick,children,solid})=><button onClick={onClick} className={solid?"bg-ink text-onink rounded-full px-6 py-3 font-medium hover:bg-wine transition-colors":"px-5 py-3 rounded-full border border-line hover:border-ink transition-colors"}>{children}</button>;

const rowToView=r=>{
 const local=SONGS.find(x=>x.title===r.song_title&&x.artist===r.artist_name),id=r.song_track_id||String(hashN(r.song_title+r.artist_name));
 return {slug:r.slug,created:r.created_at,to:r.recipient_name||"",from:r.sender_name||"",msg:r.message||"",campus:r.campus||"",
<<<<<<< HEAD
  song:{a:local?.a,b:local?.b,id,provider:r.song_provider||"",title:r.song_title,artist:r.artist_name,album:r.album_name||undefined,artwork:r.album_art_url||undefined,previewUrl:r.preview_url||undefined,externalUrl:r.song_url||undefined}};
=======
  song:{a:local?.a,b:local?.b,id,provider:r.song_provider||"",title:r.song_title,artist:r.artist_name,album:r.album_name||undefined,artwork:r.album_art_url||undefined,previewUrl:r.preview_url||undefined,externalUrl:r.song_url||undefined,clip:r.preview_length?{start:r.preview_start||0,len:r.preview_length}:undefined}};
>>>>>>> b63b95a (update: pick a song)
};

const SharedRecipient=({go,back,reply})=>{
 const {slug}=useParams(),{state:ls}=useLocation();
 const [st,setSt]=useState({s:"loading"});const [tick,setTick]=useState(0);
 useEffect(()=>{let live=true;setSt({s:"loading"});getDedication(slug||"").then(r=>{if(live)setSt(r)});return()=>{live=false}},[slug,tick]);
 const home=<><Btn solid onClick={()=>go("explore")}>Explore songs</Btn><Btn onClick={()=>go("create")}>Send a song</Btn></>;
 if(st.s==="loading")return <StateScreen title="Opening your song…" text="Hang on, this only takes a moment." extra={<span role="status" aria-label="Loading" className="text-wine inline-block mb-5"><Eq on/></span>}/>;
 if(st.s==="ok")return <Recipient d={rowToView(st.data)} back={back} go={go} key={slug} reply={reply} startOpen={!!ls?.fromExplore} uploaded={!!ls?.uploaded}/>;
 if(st.s==="expired")return <StateScreen title="This song has expired." text="Dedications stay open for a while, then close. Ask the sender to send it again." actions={home}/>;
 if(st.s==="inactive")return <StateScreen title="This song was taken down." text="It’s no longer available." actions={home}/>;
 if(st.s==="error")return <StateScreen title="We couldn’t reach your song." text="Check your connection and try again." actions={<><Btn solid onClick={()=>setTick(t=>t+1)}>Try again</Btn><Btn onClick={()=>go("home")}>Go home</Btn></>}/>;
 return <StateScreen title="This link doesn’t lead anywhere." text="Check the link for typos, or ask the sender to send it again." actions={home}/>;
};
const Preview=({back,go})=>{const {state,key}=useLocation();if(!state?.d)return <Navigate to="/create" replace/>;return <Recipient d={state.d} back={back} go={go} key={key}/>};

/* ---------- App shell (router) ---------- */
const TITLES={home:"SendTheSongRTU",explore:"Explore · SendTheSongRTU",create:"Send a song · SendTheSongRTU",sent:"Your uploads · SendTheSongRTU",view:"Someone sent you a song"};
export default function App(){
 const nav=useNavigate(),loc=useLocation();
 useViewportVars();
<<<<<<< HEAD
=======
 useEffect(()=>{trackActivity("visit")},[]);
>>>>>>> b63b95a (update: pick a song)
 const v=loc.pathname==="/"?"home":loc.pathname.startsWith("/explore")?"explore":loc.pathname.startsWith("/create")?"create":loc.pathname.startsWith("/sent")?"sent":"view";
 const go=x=>{const to=x==="home"?"/":"/"+x;if(to!==loc.pathname)nav(to);window.scrollTo(0,0)};
 const back=()=>{(window.history.state?.idx??0)>0?nav(-1):nav("/");window.scrollTo(0,0)};
 const open=slug=>{nav("/s/"+slug,{state:{fromExplore:true}});window.scrollTo(0,0)};
 const [d,setD]=useState(()=>{const e={song:null,to:"",from:"",msg:"",campus:""};try{const r={...e,...JSON.parse(localStorage.getItem("sts-draft")||"{}")},sg=r.song;if(!(sg&&sg.provider&&sg.provider!=="sample"&&sg.title&&sg.artist&&sg.id))r.song=null;return r}catch(x){return e}});
 const reply=name=>{setD(p=>({song:null,to:(name||"").trim().slice(0,40),from:p.from,msg:"",campus:p.campus}));go("create")};
 const [dark,setDark]=useState(()=>document.documentElement.classList.contains("dark"));
 const toggle=()=>{const n=!dark;setDark(n);document.documentElement.classList.toggle("dark",n);try{localStorage.setItem("sts-theme",n?"dark":"light")}catch(e){}};
 useEffect(()=>{document.querySelectorAll('meta[name="theme-color"]').forEach(m=>m.setAttribute("content",dark?"#0b0b0d":"#ffffff"))},[dark]);
 useEffect(()=>{try{localStorage.setItem("sts-draft",JSON.stringify(d))}catch(e){}},[d]);
 useEffect(()=>{document.title=TITLES[v];document.getElementById("main")?.focus({preventScroll:true})},[loc.pathname,v]);
 return <div className="min-h-[100svh] font-sans">
  <a href="#main" onClick={e=>{e.preventDefault();document.getElementById("main")?.focus()}} className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-3 focus:bg-ink focus:text-onink focus:px-4 focus:py-2 focus:rounded-full">Skip to content</a>
  <Nav v={v} go={go} dark={dark} toggle={toggle}/>
  <div id="main" tabIndex={-1} className="outline-none">
   <Routes>
    <Route path="/" element={<Home go={go}/>}/>
    <Route path="/explore" element={<Explore go={go} open={open} back={back}/>}/>
    <Route path="/create" element={<Create d={d} setD={setD} back={back}/>}/>
    <Route path="/sent" element={<Sent go={go} back={back}/>}/>
    <Route path="/preview" element={<Preview back={back} go={go}/>}/>
    <Route path="/s/:slug" element={<SharedRecipient go={go} back={back} reply={reply}/>}/>
    <Route path="*" element={<StateScreen title="Page not found." text="That page doesn’t exist." actions={<Btn solid onClick={()=>go("home")}>Go home</Btn>}/>}/>
   </Routes>
  </div>
  {v!=="create"&&<><div className="kb-hide sm:hidden h-[calc(4rem+env(safe-area-inset-bottom,0px))]"/><TabBar v={v} go={go}/></>}
<<<<<<< HEAD
=======
  <StartPrompt hide={v==="create"}/>
>>>>>>> b63b95a (update: pick a song)
 </div>;
}
