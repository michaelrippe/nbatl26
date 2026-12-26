/* 2026-27 regular season. ESPN's season year is the year the season ends. */
var ESPN_URL="https://site.web.api.espn.com/apis/v2/sports/basketball/nba/standings?season=2027&seasontype=2";
var FB_URL="https://mlbtl26-default-rtdb.firebaseio.com/nbatl26/game.json";
/* Public web config for Firebase Auth only. Replace ADMIN_UID with Michael's uid from Authentication → Users. */
var FB_AUTH={apiKey:"AIzaSyC8UvEYET3uXzDNHBuOz_PoQj-pLUFEHDs",authDomain:"mlbtl26.firebaseapp.com",projectId:"mlbtl26"};
var ADMIN_UID="cl98lGHlG5Rs4BEaPDaerl1U1QN2";
var AUTH_FLAG="nbatl26-google-admin";
var authLoader=null;
function loadAuth(){
 if(authLoader)return authLoader;
 authLoader=Promise.all([
  import("https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js"),
  import("https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js")
 ]).then(function(mods){
  var app=mods[0].initializeApp(FB_AUTH);
  var auth=mods[1].getAuth(app);
  return {auth:auth,mod:mods[1]};
 }).catch(function(err){authLoader=null;throw err});
 return authLoader;
}
var CACHE_KEY="nbatl26-2027-standings-v1";
var CUP_CACHE_KEY="nbatl26-2027-cup-v1";
var RANK_KEY="nbatl26-rank-snap-v1";
var REFRESH_MS=15*60*1000;
var TOTAL_GAMES=1230;
var GAMES_PER_TEAM=82;
var CUP_FINAL="Dec 11, 2026";
/* Published Cup dates. Results are read from ESPN; these are only which scoreboards to ask for. */
var CUP_DATES=["20261030","20261106","20261113","20261120","20261124","20261125","20261127","20261204","20261205","20261207","20261208","20261209","20261211","20261212"];
var ALL_TEAMS=["76ers","Blazers","Bucks","Bulls","Cavaliers","Celtics","Clippers","Grizzlies","Hawks","Heat","Hornets","Jazz","Kings","Knicks","Lakers","Magic","Mavericks","Nets","Nuggets","Pacers","Pelicans","Pistons","Raptors","Rockets","Spurs","Suns","Thunder","Timberwolves","Warriors","Wizards"];
var MNAMES=["Swaggy","Gallup","Gainzy","Rippe"];
/* Fixed manager identity. Text colors are the AA pair on the cream sheet; fill/ink are the crest and ticker chip. */
var MGR={
 Gallup:{letter:"G",fill:"#000000",ink:"#A5ACAF",text:"#000000"},
 Rippe:{letter:"R",fill:"#C4B5E8",ink:"#1A1408",text:"#6B4FB3"},
 Gainzy:{letter:"S",fill:"#D3BC8D",ink:"#1A1408",text:"#1A1408"},
 Swaggy:{letter:"T",fill:"#FB4F14",ink:"#000000",text:"#B33A0C"}
};
function mgrOf(name){return MGR[name]||null}
function mgrText(name){var m=mgrOf(name);return m?m.text:"var(--muted)"}
function mgrFill(name){var m=mgrOf(name);return m?m.fill:"var(--muted)"}
var TEAM_COLORS={"Hawks":"#E03A3E","Celtics":"#007A33","Nets":"#444444","Hornets":"#1D1160","Bulls":"#CE1141","Cavaliers":"#860038","Mavericks":"#00538C","Nuggets":"#0E2240","Pistons":"#C8102E","Warriors":"#1D428A","Rockets":"#CE1141","Pacers":"#002D62","Clippers":"#C8102E","Lakers":"#552583","Grizzlies":"#5D76A9","Heat":"#98002E","Bucks":"#00471B","Timberwolves":"#236192","Pelicans":"#0C2340","Knicks":"#F58426","Thunder":"#007AC1","Magic":"#0077C0","76ers":"#006BB6","Suns":"#E56020","Blazers":"#E03A3E","Kings":"#5A2D81","Spurs":"#8A8D8F","Raptors":"#CE1141","Jazz":"#002B5C","Wizards":"#002B5C"};
var ABBR={"Hawks":"ATL","Celtics":"BOS","Nets":"BKN","Hornets":"CHA","Bulls":"CHI","Cavaliers":"CLE","Mavericks":"DAL","Nuggets":"DEN","Pistons":"DET","Warriors":"GS","Rockets":"HOU","Pacers":"IND","Clippers":"LAC","Lakers":"LAL","Grizzlies":"MEM","Heat":"MIA","Bucks":"MIL","Timberwolves":"MIN","Pelicans":"NO","Knicks":"NY","Thunder":"OKC","Magic":"ORL","76ers":"PHI","Suns":"PHX","Blazers":"POR","Kings":"SAC","Spurs":"SA","Raptors":"TOR","Jazz":"UTAH","Wizards":"WSH"};
var BY_ABBR={};
Object.keys(ABBR).forEach(function(k){BY_ABBR[ABBR[k]]=k});
BY_ABBR.GSW="Warriors";BY_ABBR.NOP="Pelicans";BY_ABBR.NYK="Knicks";BY_ABBR.SAS="Spurs";BY_ABBR.UTA="Jazz";BY_ABBR.WAS="Wizards";
var EAST={"76ers":1,"Bucks":1,"Bulls":1,"Cavaliers":1,"Celtics":1,"Hawks":1,"Heat":1,"Hornets":1,"Knicks":1,"Magic":1,"Nets":1,"Pacers":1,"Pistons":1,"Raptors":1,"Wizards":1};
/* Official group letters, applied only when the live ESPN games form the same five teams. */
var CUP_LABELS=[
 {name:"East Group A",conf:"East",teams:["Bucks","Magic","Nets","Pistons","Raptors"]},
 {name:"East Group B",conf:"East",teams:["76ers","Cavaliers","Heat","Knicks","Pacers"]},
 {name:"East Group C",conf:"East",teams:["Bulls","Celtics","Hawks","Hornets","Wizards"]},
 {name:"West Group A",conf:"West",teams:["Jazz","Mavericks","Nuggets","Rockets","Suns"]},
 {name:"West Group B",conf:"West",teams:["Clippers","Grizzlies","Pelicans","Thunder","Timberwolves"]},
 {name:"West Group C",conf:"West",teams:["Blazers","Kings","Lakers","Spurs","Warriors"]}
];
var N="var(--ink)",G="var(--accent)",GA="var(--bar-accent)",ON="var(--on-dark)",LG="var(--leader)",LN="var(--paper-2)",GR="var(--good)",RD="var(--bad)",GY="var(--muted)",MG="var(--line)";
var HIST_2526=[
 {rk:1,name:"Gainzy",w:310,best:"Thunder (64W)",teams:"Thunder 64, Pistons 60, Timberwolves 49, Magic 45, Suns 45, Grizzlies 25, Kings 22",color:LG},
 {rk:2,name:"Gallup (G$)",w:309,best:"Knicks (53W)",teams:"Knicks 53, Rockets 52, Hawks 46, Raptors 46, Hornets 44, Trail Blazers 42, Mavericks 26",color:"var(--paper-2)"},
 {rk:3,name:"Rippe",w:303,best:"Spurs (62W)",teams:"Spurs 62, Celtics 56, Nuggets 54, Clippers 42, Bucks 32, Bulls 31, Pelicans 26",color:"var(--paper)"},
 {rk:4,name:"Swaggy",w:269,best:"Lakers (53W)",teams:"Lakers 53, Cavaliers 52, 76ers 45, Heat 43, Warriors 37, Nets 20, Pacers 19",color:"var(--paper-2)"}
];

function toArr(v){if(!v)return[];if(Array.isArray(v))return v;return Object.values(v)}
function cPicks(v){if(!v)return[[],[],[],[]];var a=Array.isArray(v)?v:Object.keys(v).sort().map(function(k){return v[k]});while(a.length<4)a.push([]);return a.map(function(x){return toArr(x).filter(function(t){return t&&t!=="_"})})}
function cMgrs(v){
 if(!v)return MNAMES.map(function(n){return{name:n,teams:[]}});
 var a=Array.isArray(v)?v:Object.values(v);
 return a.map(function(m){return{name:m.name||"",teams:toArr(m.teams).filter(function(x){return x&&x!=="_"})}});
}
function cOrd(v){if(!v||v==="none")return null;if(Array.isArray(v))return v;return Object.values(v)}
function cDM(v){if(!v)return[].concat(MNAMES);return Array.isArray(v)?v:Object.values(v)}
function norm(d){
 if(!d)d={};
 return{managers:cMgrs(d.managers),draftMode:!!d.draftMode,draftRound:d.draftRound||0,draftPick:d.draftPick||0,draftManagers:cDM(d.draftManagers),draftPicks:cPicks(d.draftPicks),draftOrder:cOrd(d.draftOrder),draftLocked:d.draftLocked!==false,namesLocked:!!d.namesLocked,prevRankings:d.prevRankings||null};
}
function defData(){
 return norm({
  managers:[
   {name:"Swaggy",teams:["Thunder","Nuggets","Heat","Pacers","Magic","Wizards","Pelicans"]},
   {name:"Gallup",teams:["Spurs","Timberwolves","Rockets","Warriors","Clippers","Suns","Grizzlies"]},
   {name:"Gainzy",teams:["Knicks","Cavaliers","Pistons","Hawks","Hornets","Mavericks","Bucks"]},
   {name:"Rippe",teams:["Celtics","76ers","Raptors","Lakers","Blazers","Jazz","Bulls"]}
  ],
  draftMode:false,draftRound:7,draftPick:0,draftManagers:["Swaggy","Gallup","Gainzy","Rippe"],
  draftPicks:[["Thunder","Nuggets","Heat","Pacers","Magic","Wizards","Pelicans"],["Spurs","Timberwolves","Rockets","Warriors","Clippers","Suns","Grizzlies"],["Knicks","Cavaliers","Pistons","Hawks","Hornets","Mavericks","Bucks"],["Celtics","76ers","Raptors","Lakers","Blazers","Jazz","Bulls"]],
  draftOrder:[0,1,2,3],draftLocked:true,namesLocked:true,prevRankings:null
 });
}
function fbKey(name){return(name||"").replace(/[.#$/\[\]]/g,"_")}
function emptyRec(){var o={};ALL_TEAMS.forEach(function(t){o[t]={w:0,l:0,stk:"",l10:""}});return o}
function teamGames(records){var n=0;ALL_TEAMS.forEach(function(t){var r=records&&records[t];if(r)n+=(r.w||0)+(r.l||0)});return n}
function allPlayed82(records){return !!records&&ALL_TEAMS.every(function(t){var r=records[t];return r&&(r.w+r.l)>=GAMES_PER_TEAM})}
function etDateKey(now){return new Intl.DateTimeFormat("en-CA",{timeZone:"America/New_York",year:"numeric",month:"2-digit",day:"2-digit"}).format(now)}
function afterApr11(now){return etDateKey(now||new Date())>="2027-04-12"}
function seasonLocked(records, now){return allPlayed82(records)||afterApr11(now||new Date())}
function mondayKey(now){
 var ymd=etDateKey(now||new Date()).split("-").map(function(x){return parseInt(x,10)});
 var utc=new Date(Date.UTC(ymd[0],ymd[1]-1,ymd[2]));
 var delta=(utc.getUTCDay()+6)%7;
 utc.setUTCDate(utc.getUTCDate()-delta);
 return utc.toISOString().slice(0,10);
}
function stamp(v){
 if(v==null||v==="")return "";
 var d=new Date(v);
 if(isNaN(d.getTime()))return String(v);
 return d.toLocaleString("en-US",{month:"short",day:"numeric",year:"numeric",hour:"numeric",minute:"2-digit"});
}
function formatNum(n){
 if(n==null||!isFinite(n))return "—";
 var r=Math.round(n*10)/10;
 return (Math.abs(r-Math.round(r))<0.05?Math.round(r):r).toLocaleString("en-US");
}
function walkEntries(node, out, meta){
 if(!node)return;
 if(node.standings){
  if(node.standings.season!=null)meta.seasons.push(node.standings.season);
  if(node.standings.seasonType!=null)meta.types.push(node.standings.seasonType);
  (node.standings.entries||[]).forEach(function(e){out.push(e)});
 }
 (node.children||[]).forEach(function(c){walkEntries(c,out,meta)});
}
function parseStandings(data){
 if(!data||!data.season||Number(data.season.year)!==2027)return null;
 var entries=[];var meta={seasons:[],types:[]};
 walkEntries(data,entries,meta);
 if(meta.seasons.some(function(y){return Number(y)!==2027}))return null;
 if(!meta.types.length||meta.types.some(function(t){return Number(t)!==2}))return null;
 var records={};
 entries.forEach(function(entry){
  var tm=entry.team||{};
  var name=BY_ABBR[(tm.abbreviation||"").toUpperCase()]||"";
  if(!name)return;
  var stats={};
  (entry.stats||[]).forEach(function(s){stats[s.name]=s});
  function num(k){return stats[k]?parseInt(stats[k].value,10)||0:0}
  var stk=stats.streak?String(stats.streak.displayValue||""):"";
  var l10=stats["Last Ten Games"]?String(stats["Last Ten Games"].displayValue||""):"";
  records[name]={w:num("wins"),l:num("losses"),stk:/^[WL]\d+$/.test(stk)?stk:"",l10:/^\d+-\d+$/.test(l10)?l10:""};
  noteLogo(name,tm);
 });
 return Object.keys(records).length>=30?records:null;
}
function readCache(){
 try{
  var raw=localStorage.getItem(CACHE_KEY);if(!raw)return null;
  var c=JSON.parse(raw);
  if(!c||c.season!==2027||c.seasontype!==2||!c.at||!c.records)return null;
  var ok=ALL_TEAMS.every(function(t){var r=c.records[t];return r&&typeof r.w==="number"&&typeof r.l==="number"});
  if(!ok)return null;
  var records={};
  ALL_TEAMS.forEach(function(t){var r=c.records[t];records[t]={w:r.w,l:r.l,stk:String(r.stk||""),l10:String(r.l10||"")}});
  return {at:String(c.at),records:records};
 }catch(e){return null}
}
function writeCache(records, at){
 try{localStorage.setItem(CACHE_KEY,JSON.stringify({season:2027,seasontype:2,at:at,records:records}))}catch(e){}
}
function readJSON(key){try{var raw=localStorage.getItem(key);return raw?JSON.parse(raw):null}catch(e){return null}}
function writeJSON(key, val){try{localStorage.setItem(key,JSON.stringify(val))}catch(e){}}
function noteMovement(ranks){
 var week=mondayKey(new Date());
 var snap=readJSON(RANK_KEY);
 if(!snap||!snap.week){writeJSON(RANK_KEY,{week:week,ranks:ranks,prev:null});return null}
 if(snap.week!==week){
  writeJSON(RANK_KEY,{week:week,ranks:ranks,prev:snap.ranks,prevWeek:snap.week});
  return snap.ranks;
 }
 if(JSON.stringify(snap.ranks)!==JSON.stringify(ranks)){snap.ranks=ranks;writeJSON(RANK_KEY,snap)}
 return snap.prev||null;
}
var FEED_LOGOS={};
function feedLogo(team){
 if(!team)return "";
 if(typeof team.logo==="string"&&team.logo)return team.logo;
 if(team.logos&&team.logos[0]&&team.logos[0].href)return team.logos[0].href;
 return "";
}
function combinerLogo(nameOrAbbr){
 var ab=ABBR[nameOrAbbr]||nameOrAbbr||"";
 ab=String(ab).toLowerCase();
 if(!ab)return "";
 return "https://a.espncdn.com/combiner/i?img=/i/teamlogos/nba/500/"+ab+".png&w=40&h=40";
}
function noteLogo(name, team){
 var href=feedLogo(team);
 if(name&&href)FEED_LOGOS[name]=href;
}
function logoFor(name){return FEED_LOGOS[name]||combinerLogo(name)}
function scoreOf(raw){
 if(raw==null)return 0;
 if(typeof raw==="object")return parseFloat(raw.value!=null?raw.value:raw.displayValue)||0;
 return parseFloat(raw)||0;
}
function parseCupPayloads(payloads){
 var games=[];
 var seen={};
 payloads.forEach(function(data){
  ((data&&data.events)||[]).forEach(function(ev){
   if(!ev||seen[ev.id])return;
   var c=(ev.competitions||[])[0];if(!c)return;
   var notes=(c.notes||[]).map(function(n){return n.headline||""}).join(" ");
   if(!/nba cup/i.test(notes))return;
   seen[ev.id]=1;
   var st=(c.status&&c.status.type)||{};
   var teams=(c.competitors||[]).map(function(t){
    var abbr=((t.team&&t.team.abbreviation)||"").toUpperCase();
    var name=BY_ABBR[abbr]||"";
    if(!name&&/tbd/i.test((t.team&&(t.team.displayName||t.team.name))||""))name="";
    if(name)noteLogo(name,t.team);
    return {name:name,abbr:abbr,score:scoreOf(t.score),home:t.homeAway==="home",winner:!!t.winner};
   });
   var kind="group";
   if(/quarter/i.test(notes))kind="Quarterfinal";
   else if(/semi/i.test(notes))kind="Semifinal";
   else if(/championship/i.test(notes))kind="Championship";
   else if(!/group/i.test(notes))kind="knockout";
   var venue=c.venue||{};
   var city=venue.address&&venue.address.city||"";
   games.push({
    id:String(ev.id),date:ev.date||"",notes:notes,kind:kind,
    completed:!!st.completed||st.state==="post",
    status:st.shortDetail||st.description||"",
    venue:venue.fullName||city,
    teams:teams
   });
  });
 });
 return games;
}
function cupSort(a,b){return b.w-a.w||b.diff-a.diff||b.pf-a.pf||a.name.localeCompare(b.name)}
function buildCup(games){
 var groupGames=games.filter(function(g){return g.kind==="group"&&g.teams.length===2&&g.teams[0].name&&g.teams[1].name});
 var parent={};
 function find(x){if(!parent[x])parent[x]=x;if(parent[x]!==x)parent[x]=find(parent[x]);return parent[x]}
 function unite(a,b){a=find(a);b=find(b);if(a!==b)parent[b]=a}
 groupGames.forEach(function(g){unite(g.teams[0].name,g.teams[1].name)});
 var buckets={};
 Object.keys(parent).forEach(function(t){var r=find(t);(buckets[r]=buckets[r]||[]).push(t)});
 var groups=Object.keys(buckets).map(function(k){
  var names=buckets[k].slice().sort();
  var label=null;
  CUP_LABELS.forEach(function(L){
   if(L.teams.length===names.length&&L.teams.every(function(t,i){return t===names[i]}))label=L;
  });
  var conf=label?label.conf:(names.every(function(t){return EAST[t]})?"East":names.every(function(t){return !EAST[t]})?"West":"Group");
  var rows=names.map(function(name){
   var mine=groupGames.filter(function(g){return g.teams.some(function(t){return t.name===name})});
   var done=mine.filter(function(g){return g.completed}).sort(function(a,b){return new Date(a.date)-new Date(b.date)});
   var w=0,l=0,diff=0,pf=0,res=[];
   done.forEach(function(g){
    var me=g.teams.filter(function(t){return t.name===name})[0];
    var opp=g.teams.filter(function(t){return t.name!==name})[0];
    if(me.score>opp.score){w++;res.push("W")}
    else if(me.score<opp.score){l++;res.push("L")}
    diff+=me.score-opp.score;pf+=me.score;
   });
   var streak="";
   if(res.length){var last=res[res.length-1],n=1;for(var i=res.length-2;i>=0&&res[i]===last;i--)n++;streak=last+n}
   return {name:name,w:w,l:l,diff:diff,pf:pf,streak:streak,rem:mine.length-done.length,gp:w+l};
  }).sort(cupSort);
  rows.forEach(function(t,i){
   var others=rows.filter(function(x){return x.name!==t.name});
   var bestCatch=others.length?Math.max.apply(null,others.map(function(o){return o.w+o.rem})):0;
   var leaderW=others.length?Math.max.apply(null,others.map(function(o){return o.w})):0;
   t.clinched=t.w>bestCatch;
   t.outOfGroup=others.some(function(o){return t.w+t.rem<o.w});
   t.canTie=t.w+t.rem>=leaderW;
   t.rank=i+1;
   var tied=rows.some(function(o){return o.name!==t.name&&o.w===t.w&&o.diff===t.diff&&o.pf===t.pf});
   t.tiedKeys=tied;
  });
   var slots=rows.reduce(function(a,t){return a+t.rem},0);
  return {name:label?label.name:(conf+" group"),conf:conf,labeled:!!label,teams:rows,remaining:Math.round(slots/2),complete:rows.every(function(t){return t.rem===0})};
 });
 groups.sort(function(a,b){
  if(a.conf!==b.conf)return a.conf==="East"?-1:1;
  return a.name.localeCompare(b.name);
 });
 var knockout=games.filter(function(g){return g.kind!=="group"}).sort(function(a,b){return new Date(a.date)-new Date(b.date)});
 var champ=knockout.filter(function(g){return g.kind==="Championship"})[0]||null;
 var winner=null;
 if(champ&&champ.completed){
  var named=champ.teams.filter(function(t){return t.name});
  if(named.length===2&&named[0].score!==named[1].score){
   winner=named.slice().sort(function(a,b){return b.score-a.score})[0];
  }
 }
 return {groups:groups,knockout:knockout,champ:champ,winner:winner,groupGames:groupGames.length};
}
function champLabel(list){
 if(list.length===1)return list[0].name;
 if(list.length===2)return list[0].name+" and "+list[1].name;
 return list.slice(0,-1).map(function(m){return m.name}).join(", ")+" and "+list[list.length-1].name;
}
var h2cPromise=null;
function loadHtml2Canvas(){
 if(window.html2canvas)return Promise.resolve(window.html2canvas);
 if(h2cPromise)return h2cPromise;
 h2cPromise=new Promise(function(resolve,reject){
  var s=document.createElement("script");
  s.src="https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js";
  s.async=true;
  s.onload=function(){if(window.html2canvas)resolve(window.html2canvas);else reject(new Error("html2canvas missing"))};
  s.onerror=function(){h2cPromise=null;reject(new Error("share tool failed"))};
  document.head.appendChild(s);
 });
 return h2cPromise;
}
function saveCanvas(canvas, filename, title){
 return new Promise(function(resolve,reject){
  canvas.toBlob(function(blob){blob?resolve(blob):reject(new Error("empty"))},"image/png");
 }).then(function(blob){
  var file=new File([blob],filename,{type:"image/png"});
  if(navigator.share&&navigator.canShare&&navigator.canShare({files:[file]})){
   return navigator.share({files:[file],title:title}).catch(function(err){if(!err||err.name!=="AbortError")throw err});
  }
  var a=document.createElement("a");
  a.href=URL.createObjectURL(blob);a.download=filename;a.click();
  setTimeout(function(){URL.revokeObjectURL(a.href)},1500);
 });
}

var html=htm.bind(React.createElement);
function Crest(p){
 var m=mgrOf(p.name)||{letter:"?",fill:"var(--muted)",ink:"var(--on-dark)"};
 var sz=p.sz||28;
 var letterSize=Math.max(11,Math.round(sz*0.5));
 return html`<svg className="crest" width=${sz} height=${Math.round(sz*1.15)} viewBox="0 0 40 46" role="img" aria-label=${p.name+" crest"}>
  <path d="M20 1.5 36.5 8.2V22.5C36.5 33.2 20 44.5 20 44.5S3.5 33.2 3.5 22.5V8.2Z" fill=${m.fill} />
  <path d="M20 4.2 33.8 9.6V22.2C33.8 31.2 20 41.2 20 41.2S6.2 31.2 6.2 22.2V9.6Z" fill="none" stroke=${m.ink} strokeWidth="1.2" />
  <text x="20" y="28" textAnchor="middle" fontFamily="Libre Franklin, sans-serif" fontSize=${letterSize} fontWeight="800" fill=${m.ink}>${m.letter}</text>
 </svg>`;
}
function Logo(p){
 var pair=React.useState(false);var err=pair[0],setErr=pair[1];
 var sz=p.sz||16;var name=p.name||"";
 var src=p.src||logoFor(name);
 React.useEffect(function(){setErr(false)},[src]);
 if(err||!src)return html`<span className="logo-fallback" role="img" aria-label=${name||"Team"} style=${{width:sz,height:sz,fontSize:Math.max(10,Math.round(sz*0.38))}}>${ABBR[name]||"?"}</span>`;
 return html`<img className="team-logo" src=${src} alt=${name} width=${sz} height=${sz} loading="lazy" decoding="async" style=${{width:sz,height:sz}} onError=${function(){setErr(true)}} />`;
}
function Tm(p){
 var sz=p.sz||16;var name=p.name||"";
 return html`<span className="tm"><${Logo} name=${name} sz=${sz} src=${p.src} />${p.hideName?null:html`<span>${name}</span>`}</span>`;
}
function Stk(p){
 if(!p.v)return null;
 var w=p.v.charAt(0)==="W";
 return html`<span className="badge stk" style=${{color:w?GR:RD,background:w?"var(--good-bg)":"var(--bad-bg)"}}>${p.v}</span>`;
}
function Hd(p){
 return html`<div className="sec-bar" style=${{background:"var(--bar)",padding:"12px 16px",display:"flex",justifyContent:"space-between",alignItems:"center",gap:8,flexWrap:"wrap",minHeight:44}}>
  <span className="fine" style=${{color:"var(--on-bar)",fontWeight:800}}>${p.children}</span>
  ${p.r?html`<span className="fine" style=${{color:GA,fontWeight:700}}>${p.r}</span>`:null}
 </div>`;
}

function App(){
 var boot=React.useRef(readCache()).current;
 var rcState=React.useState(boot?boot.records:null);
 var rc=rcState[0],setRc=rcState[1];
 var srcState=React.useState({phase:boot?"saved":"checking",trusted:!!boot,at:boot?boot.at:"",error:null});
 var src=srcState[0],setSrc=srcState[1];
 var cupState=React.useState(function(){var c=readJSON(CUP_CACHE_KEY);return c&&c.games?c:null});
 var cupCache=cupState[0],setCupCache=cupState[1];
 var cupSrcState=React.useState({phase:"checking",error:null,at:cupCache?cupCache.at:""});
 var cupSrc=cupSrcState[0],setCupSrc=cupSrcState[1];
 var rosterState=React.useState(null);
 var roster=rosterState[0],setRoster=rosterState[1];
 var tabState=React.useState(function(){
  var h=window.location.hash.replace("#","");
  if(h==="records"||h==="signup")h="standings";
  return ["standings","rosters","draft","cup","history","rules"].indexOf(h)>=0?h:"standings";
 });
 var tab=tabState[0],setTabState=tabState[1];
 function setTab(t){setTabState(t);window.location.hash=t}
 React.useEffect(function(){
  function sync(){
   var x=location.hash.replace("#","");
   if(x==="records"||x==="signup")x="standings";
   setTabState(["standings","rosters","draft","cup","history","rules"].indexOf(x)>=0?x:"standings");
  }
  window.addEventListener("hashchange",sync);
  return function(){window.removeEventListener("hashchange",sync)};
 },[]);
 var viewState=React.useState("wins");
 var view=viewState[0],setView=viewState[1];
 var authState=React.useState(null);
 var authUser=authState[0],setAuthUser=authState[1];
 var authBusyState=React.useState(false);
 var authBusy=authBusyState[0],setAuthBusy=authBusyState[1];
 var authNoteState=React.useState("");
 var authNote=authNoteState[0],setAuthNote=authNoteState[1];
 var syncState=React.useState(false);
 var syncing=syncState[0],setSyncing=syncState[1];
 var shareState=React.useState("idle");
 var sharePhase=shareState[0],setShare=shareState[1];
 var shareMenuState=React.useState(false);
 var shareMenu=shareMenuState[0],setShareMenu=shareMenuState[1];
 var toastState=React.useState("");
 var toast=toastState[0],setToast=toastState[1];
 var toastTimer=React.useRef(null);
 function showToast(msg){
  setToast(msg);
  if(toastTimer.current)clearTimeout(toastTimer.current);
  toastTimer.current=setTimeout(function(){setToast("")},2200);
 }
 var dShareState=React.useState("idle");
 var dShare=dShareState[0],setDShare=dShareState[1];
 var capState=React.useState("");
 var shareCaption=capState[0],setShareCaption=capState[1];
 var moveState=React.useState(null);
 var moveBase=moveState[0],setMoveBase=moveState[1];
 var tickState=React.useState({games:[],label:"",day:"today"});
 var tick=tickState[0],setTick=tickState[1];
 var ticker=tick.games||[];
 var rootState=React.useState("");
 var rootMgr=rootState[0],setRootMgr=rootState[1];
 var tickReadyState=React.useState(false);
 var tickReady=tickReadyState[0],setTickReady=tickReadyState[1];
 var tickTrack=React.useRef(null);
 var tickPauseState=React.useState(false);
 var tickPaused=tickPauseState[0],setTickPaused=tickPauseState[1];
 var reduceMotion=React.useRef(window.matchMedia("(prefers-reduced-motion: reduce)").matches).current;
 var signState=React.useState({name:"",email:"",leagues:[],sent:false});
 var sign=signState[0],setSign=signState[1];
 var animState=React.useState(false);
 var anim=animState[0],setAnim=animState[1];
 var shufState=React.useState(null);
 var shuffled=shufState[0],setShuffled=shufState[1];
 var standingsRef=React.useRef(null);
 var draftResultsRef=React.useRef(null);
 var loadRef=React.useRef(function(){return Promise.resolve()});
 var cupRef=React.useRef(function(){return Promise.resolve()});
 var trustedRef=React.useRef(!!boot);
 var rcRef=React.useRef(boot?boot.records:null);
 var atRef=React.useRef(boot?boot.at:"");
 var isAdmin=!!(authUser&&authUser.uid===ADMIN_UID);

 React.useEffect(function(){
  var remember=false;
  try{remember=localStorage.getItem(AUTH_FLAG)==="1"}catch(e){}
  if(!remember)return;
  var alive=true,unsub=function(){};
  loadAuth().then(function(api){
   unsub=api.mod.onAuthStateChanged(api.auth,function(user){
    if(!alive)return;
    if(!user){try{localStorage.removeItem(AUTH_FLAG)}catch(e){} setAuthUser(null);return}
    setAuthUser({uid:user.uid,email:user.email||"",name:user.displayName||""});
   });
  }).catch(function(){});
  return function(){alive=false;unsub()};
 },[]);

 React.useEffect(function(){
  var alive=true;
  fetch(FB_URL,{cache:"no-store"}).then(function(r){if(!r.ok)throw new Error("fb");return r.json()}).then(function(d){
   if(!alive)return;
   if(d&&d.managers)setRoster(norm(d));
   else setRoster(defData());
  }).catch(function(){if(alive)setRoster(defData())});
  return function(){alive=false};
 },[]);

 React.useEffect(function(){
  var alive=true,timer=null,seq=0;
  function stop(){if(timer){clearInterval(timer);timer=null}}
  function load(opts){
   var my=++seq;
   if(opts&&opts.manual)setSrc(function(s){return {phase:"checking",trusted:s.trusted,at:s.at,error:null}});
   return fetch(ESPN_URL,{cache:"no-store"}).then(function(res){
    if(!res.ok)throw new Error("ESPN "+res.status);
    return res.json();
   }).then(function(j){
    if(!alive||my!==seq)return;
    var parsed=parseStandings(j);
    if(!parsed)throw new Error("reject");
    if(trustedRef.current&&rcRef.current&&teamGames(parsed)+20<teamGames(rcRef.current))throw new Error("older");
    var at=new Date().toISOString();
    writeCache(parsed,at);
    trustedRef.current=true;rcRef.current=parsed;atRef.current=at;
    setRc(parsed);
    var fin=seasonLocked(parsed);
    setSrc({phase:fin?"final":"live",trusted:true,at:at,error:null});
    if(fin)stop();
   }).catch(function(){
    if(!alive||my!==seq)return;
    var trusted=trustedRef.current;
    var fin=trusted&&seasonLocked(rcRef.current);
    setSrc({phase:!trusted?"empty":(fin?"final":"stale"),trusted:trusted,at:trusted?atRef.current:"",error:trusted?"refresh":"none"});
    if(fin||afterApr11(new Date()))stop();
   });
  }
  loadRef.current=load;
  load();
  if(!(trustedRef.current&&rcRef.current&&seasonLocked(rcRef.current)))timer=setInterval(function(){load();if(cupRef.current)cupRef.current()},REFRESH_MS);
  return function(){alive=false;stop()};
 },[]);

 React.useEffect(function(){
  var alive=true,seq=0;
  function load(opts){
   var my=++seq;
   if(opts&&opts.manual)setCupSrc(function(s){return {phase:"checking",error:null,at:s.at}});
   var today=new Date();
   var ymd=today.getFullYear()+String(today.getMonth()+1).padStart(2,"0")+String(today.getDate()).padStart(2,"0");
   var dates=CUP_DATES.indexOf(ymd)>=0?CUP_DATES:CUP_DATES.concat([ymd]);
   return Promise.all(dates.map(function(d){
    return fetch("https://site.web.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard?dates="+d,{cache:"no-store"})
     .then(function(r){if(!r.ok)throw new Error("scoreboard");return r.json()})
     .catch(function(){return {events:[]}});
   })).then(function(payloads){
    if(!alive||my!==seq)return;
    var games=parseCupPayloads(payloads);
    if(!games.length)throw new Error("no cup games");
    var at=new Date().toISOString();
    var saved={at:at,games:games};
    writeJSON(CUP_CACHE_KEY,saved);
    setCupCache(saved);
    setCupSrc({phase:"live",error:null,at:at});
   }).catch(function(){
    if(!alive||my!==seq)return;
    setCupSrc(function(s){return {phase:s.at?"stale":"empty",error:"refresh",at:s.at}});
   });
  }
  cupRef.current=load;
  return function(){alive=false};
 },[]);

 React.useEffect(function(){
  if(tab==="cup"&&cupRef.current)cupRef.current();
 },[tab]);

 React.useEffect(function(){
  function ymdOf(d){return d.getFullYear()+String(d.getMonth()+1).padStart(2,"0")+String(d.getDate()).padStart(2,"0")}
  function shiftDay(base,delta){return new Date(base.getFullYear(),base.getMonth(),base.getDate()+delta)}
  function kickoffCT(iso){
   var d=new Date(iso);
   if(isNaN(d.getTime()))return "";
   return d.toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit",timeZone:"America/Chicago"})+" CT";
  }
  function side(c){
   var team=c&&c.team||{};
   var abbr=(team.abbreviation||"").toUpperCase();
   var name=BY_ABBR[abbr]||team.shortDisplayName||team.displayName||abbr;
   if(BY_ABBR[abbr])noteLogo(BY_ABBR[abbr],team);
   return {name:name,logo:feedLogo(team)||combinerLogo(abbr||name),score:c&&c.score!=null?scoreOf(c.score):""};
  }
  function parseGames(data){
   return (data&&data.events||[]).map(function(ev){
    var c=ev.competitions&&ev.competitions[0];if(!c)return null;
    var away=(c.competitors||[]).filter(function(t){return t.homeAway==="away"})[0];
    var home=(c.competitors||[]).filter(function(t){return t.homeAway==="home"})[0];
    if(!away||!home)return null;
    var type=ev.status&&ev.status.type||{};
    var state=type.state||"pre";
    var a=side(away),h=side(home);
    var status=state==="pre"?kickoffCT(ev.date||c.date):(type.shortDetail||type.detail||"");
    return {id:String(ev.id||a.name+h.name),awayName:a.name,awayLogo:a.logo,awayScore:state==="pre"?"":a.score,homeName:h.name,homeLogo:h.logo,homeScore:state==="pre"?"":h.score,status:status,state:state,live:state==="in"};
   }).filter(Boolean);
  }
  function fetchDay(ymd){
   return fetch("https://site.web.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard?dates="+ymd).then(function(r){return r.json()}).then(parseGames);
  }
  function monthDay(d){return d.toLocaleDateString("en-US",{month:"short",day:"numeric",timeZone:"America/Chicago"}).toUpperCase()}
  function fetchScores(){
   var today=new Date();
   fetchDay(ymdOf(today)).then(function(games){
    if(games.length){setTick({games:games,label:"",day:"today"});setTickReady(true);return}
    function ahead(n){
     if(n>7)return back(1);
     var d=shiftDay(today,n);
     return fetchDay(ymdOf(d)).then(function(next){
      if(next.length){setTick({games:next,label:"NEXT UP · "+monthDay(d),day:"next"});setTickReady(true);return}
      return ahead(n+1);
     });
    }
    function back(n){
     if(n>4){setTick({games:[],label:"",day:"today"});setTickReady(true);return}
     var d=shiftDay(today,-n);
     return fetchDay(ymdOf(d)).then(function(prev){
      var finals=prev.filter(function(g){return g.state==="post"});
      if(finals.length){setTick({games:finals,label:"RECENT FINALS",day:"recent"});setTickReady(true);return}
      return back(n+1);
     });
    }
    return ahead(1);
   }).catch(function(){setTickReady(true)});
  }
  fetchScores();
  var id=setInterval(fetchScores,5*60*1000);
  return function(){clearInterval(id)};
 },[]);

 React.useEffect(function(){
  var track=tickTrack.current;
  if(!track)return;
  if(reduceMotion){track.style.animation="none";return}
  var distance=track.scrollWidth/2;
  if(distance>0)track.style.animationDuration=(distance/35)+"s";
 },[ticker,roster]);
 function syncNow(){
  setSyncing(true);
  Promise.all([loadRef.current({manual:true}),cupRef.current({manual:true})]).then(function(){setSyncing(false)},function(){setSyncing(false)});
 }

 var records=rc||emptyRec();
 var trusted=!!(src.trusted&&rc);
 var locked=trusted&&seasonLocked(records);
 var tg=trusted?teamGames(records):0;
 var gamesPlayed=trusted?tg/2:null;
 var avgGp=trusted?tg/ALL_TEAMS.length:null;
 var pct=trusted?Math.max(0,Math.min(100,tg/(ALL_TEAMS.length*GAMES_PER_TEAM)*100)):0;
 var slateLine=trusted?(formatNum(gamesPlayed)+" of 1,230 games · "+(Math.round(avgGp*10)/10).toFixed(1)+" of 82"):"Checking ESPN";

 var game=roster||defData();
 var mg=game.managers,dm=game.draftMode,dr=game.draftRound,dp=game.draftPick,dmg=game.draftManagers,dpk=game.draftPicks,dor=game.draftOrder,dlk=game.draftLocked,nlk=game.namesLocked;
 var base=dor||[0,1,2,3];
 var snk=[0,1,2,3,4,5,6].map(function(i){return i%2===0?[].concat(base):[].concat(base).reverse()});
 function recOf(t){return records[t]||{w:0,l:0,stk:"",l10:""}}
 function stats(m){
  var tw=0,tl=0,bt="",bw=-1,l10w=0,l10l=0,l10ok=true;
  (m.teams||[]).forEach(function(t){
   var r=recOf(t);tw+=r.w;tl+=r.l;if(r.w>bw){bw=r.w;bt=t}
   var m10=/^(\d+)-(\d+)$/.exec(r.l10||"");
   if(!m10)l10ok=false;else{l10w+=parseInt(m10[1],10);l10l+=parseInt(m10[2],10)}
  });
  var gp=tw+tl;
  var pace=gp>0?Math.round(tw/gp*GAMES_PER_TEAM*7):null;
  return {tw:tw,tl:tl,pct:gp>0?tw/gp:0,bt:bt,bw:Math.max(0,bw),gp:gp,pace:pace,l10w:l10w,l10l:l10l,l10ok:l10ok};
 }
 var ranked=[].concat(mg).map(function(m){return Object.assign({},m,{s:stats(m)})}).sort(function(a,b){return b.s.tw-a.s.tw||b.s.bw-a.s.bw||a.name.localeCompare(b.name)});
 var liveMgrs=dmg.map(function(name,i){return {name:name||MNAMES[i]||"",teams:dpk[i]||[]}});
 var liveRanked=[].concat(liveMgrs).map(function(m){return Object.assign({},m,{s:stats(m)})}).sort(function(a,b){return b.s.tw-a.s.tw||b.s.bw-a.s.bw||a.name.localeCompare(b.name)});
 var dR=dm||(dor&&!dlk)?liveRanked:ranked;
 var dM=dm||(dor&&!dlk)?liveMgrs:mg;
 var rankKey=dR.map(function(m){return m.name+":"+m.s.tw}).join("|");
 React.useEffect(function(){
  if(!trusted)return;
  var ranks={};
  dR.forEach(function(m,i){ranks[m.name]=i+1});
  var localPrev=noteMovement(ranks);
  var baseMap=localPrev;
  if(!baseMap&&game.prevRankings){
   baseMap={};
   Object.keys(game.prevRankings).forEach(function(k){
    var name=MNAMES.filter(function(n){return n===k||fbKey(n)===k})[0]||k;
    baseMap[name]=game.prevRankings[k];
   });
  }
  setMoveBase(baseMap);
 },[rankKey,trusted,game.prevRankings]);

 var champs=ranked.filter(function(m){return trusted&&m.s.tw===ranked[0].s.tw&&m.s.bw===ranked[0].s.bw});
 var top=dR[0]?dR[0].s.tw:0;
 var taken=dpk.reduce(function(a,b){return a.concat(b)},[]);
 if(dlk)mg.forEach(function(m){(m.teams||[]).forEach(function(t){if(t&&taken.indexOf(t)<0)taken.push(t)})});
 var avail=ALL_TEAMS.filter(function(t){return taken.indexOf(t)<0});
 var cur=dr<7&&snk[dr]?snk[dr][dp]:-1;
 var named=dmg.every(function(n){return (n||"").trim()!==""});
 var undrafted=ALL_TEAMS.filter(function(t){return taken.indexOf(t)<0});

 function getMv(name,rank){
  if(!moveBase)return null;
  var p=moveBase[name];
  if(p===undefined||p===null)return null;
  return p-rank;
 }
 function ownerOf(t){var o="";dM.forEach(function(m){if((m.teams||[]).indexOf(t)>=0)o=m.name});return o||"Undrafted"}
 function dailyWins(name){
  if(tick.day!=="today")return 0;
  var n=0;
  ticker.forEach(function(g){
   if(g.state!=="post"&&g.state!=="in")return;
   var aw=Number(g.awayScore),hw=Number(g.homeScore);
   if(!isFinite(aw)||!isFinite(hw)||aw===hw)return;
   if(g.state==="in")return;
   var winner=aw>hw?g.awayName:g.homeName;
   if(ownerOf(winner)===name)n++;
  });
  return n;
 }
 function milestonesFor(m){
  var bg=[];
  if(!trusted)return bg;
  if(m.s.tw>=150)bg.push("150 wins");
  else if(m.s.tw>=100)bg.push("100 wins");
  else if(m.s.tw>=50)bg.push("50 wins");
  var bestW=-1,bestT="";
  dR.forEach(function(x){(x.teams||[]).forEach(function(t){var r=recOf(t);if(r.w>bestW){bestW=r.w;bestT=t}})});
  if(bestW>0&&(m.teams||[]).indexOf(bestT)>=0)bg.push("Top team · "+bestT);
  var paceLead=dR.slice().sort(function(a,b){return (b.s.pace||0)-(a.s.pace||0)})[0];
  if(paceLead&&paceLead.name===m.name&&m.s.pace)bg.push("Pace leader");
  if(cupModel.winner&&ownerOf(cupModel.winner.name)===m.name)bg.push("Cup champ");
  var streak=(m.teams||[]).some(function(t){return /^W([3-9]|\d\d)/.test(recOf(t).stk)});
  if(streak)bg.push("Hot streak");
  return bg;
 }

 var hot=[],cold=[];
 if(trusted){
  dM.forEach(function(m){(m.teams||[]).forEach(function(t){
   var r=recOf(t);
   if(/^W([3-9]|\d\d)/.test(r.stk))hot.push({t:t,m:m.name,v:r.stk});
   if(/^L([3-9]|\d\d)/.test(r.stk))cold.push({t:t,m:m.name,v:r.stk});
  })});
  hot.sort(function(a,b){return parseInt(b.v.slice(1),10)-parseInt(a.v.slice(1),10)});
  cold.sort(function(a,b){return parseInt(b.v.slice(1),10)-parseInt(a.v.slice(1),10)});
 }
 function badgesFor(m){
  var bg=[];
  if(!trusted)return bg;
  var bestW=-1,bestT="";
  dR.forEach(function(x){(x.teams||[]).forEach(function(t){var r=recOf(t);if(r.w>bestW){bestW=r.w;bestT=t}})});
  if(bestW>0&&(m.teams||[]).indexOf(bestT)>=0)bg.push("Sharpshooter · "+bestT+" "+bestW+"W");
  if(m.s.tw>=300)bg.push("300 Club");
  else if(m.s.tw>=250)bg.push("250 Club");
  else if(m.s.tw>=200)bg.push("200 Club");
  else if(m.s.tw>=150)bg.push("150 Club");
  else if(m.s.tw>=100)bg.push("Century Club");
  var hc=hot.filter(function(x){return x.m===m.name}).length;
  if(hc>=2)bg.push("On fire · "+hc+" teams");
  return bg;
 }

 var cupModel=React.useMemo(function(){return buildCup((cupCache&&cupCache.games)||[])},[cupCache]);
 function confAlive(conf){
  var gs=cupModel.groups.filter(function(g){return g.conf===conf});
  if(!gs.length||gs.some(function(g){return !g.complete}))return null;
  var winners=[];var seconds=[];
  gs.forEach(function(g){
   var topRow=g.teams[0];
   var tied=g.teams.filter(function(t){return t.w===topRow.w&&t.diff===topRow.diff&&t.pf===topRow.pf});
   if(tied.length===1)winners.push(topRow.name);
   if(g.teams[1])seconds.push(g.teams[1]);
  });
  seconds.sort(cupSort);
  var wc=null;
  if(seconds.length&&(seconds.length===1||seconds[0].w!==seconds[1].w||seconds[0].diff!==seconds[1].diff||seconds[0].pf!==seconds[1].pf))wc=seconds[0].name;
  return {winners:winners,wild:wc};
 }

 function shareLink(){
  var url="https://nba.playteamleague.com/";
  var payload={title:"NBA Team League 2026-27",text:"Draft whole NBA teams with friends. Most combined wins takes it. Free to play.",url:url};
  setShareMenu(false);
  if(navigator.share){
   navigator.share(payload).then(function(){showToast("Shared")}).catch(function(err){
    if(err&&err.name==="AbortError")return;
    copyLink(url);
   });
   return;
  }
  copyLink(url);
 }
 function copyLink(url){
  var done=function(){showToast("Link copied")};
  function fallback(){
   var ta=document.createElement("textarea");
   ta.value=url;ta.setAttribute("readonly","");
   ta.style.position="fixed";ta.style.left="-9999px";
   document.body.appendChild(ta);ta.select();
   var ok=false;
   try{ok=document.execCommand("copy")}catch(e){}
   document.body.removeChild(ta);
   showToast(ok?"Link copied":"Couldn't copy the link");
  }
  if(navigator.clipboard&&navigator.clipboard.writeText){
   navigator.clipboard.writeText(url).then(done).catch(fallback);
   return;
  }
  fallback();
 }
 function shareStandings(){
  setShareMenu(function(open){return !open});
 }
 function shareStandingsImage(){
  if(!standingsRef.current||sharePhase==="working")return;
  setShareMenu(false);
  setShare("working");
  var card=standingsRef.current;
  card.classList.add("is-capturing");
  loadHtml2Canvas().then(function(h2c){return h2c(card,{backgroundColor:"#F4F1EA",scale:2,useCORS:true})})
   .then(function(canvas){
    return new Promise(function(resolve,reject){
     canvas.toBlob(function(blob){blob?resolve(blob):reject(new Error("empty"))},"image/png");
    });
   })
   .then(function(blob){
    var file=new File([blob],"nba-tl-standings.png",{type:"image/png"});
    if(navigator.share&&navigator.canShare&&navigator.canShare({files:[file]})){
     return navigator.share({files:[file],title:"NBA Team League 2026-27 Standings"}).then(function(){showToast("Shared")});
    }
    var a=document.createElement("a");
    a.href=URL.createObjectURL(blob);a.download="nba-tl-standings.png";a.click();
    setTimeout(function(){URL.revokeObjectURL(a.href)},1500);
    showToast("Image saved");
   })
   .then(function(){card.classList.remove("is-capturing");setShare("idle")})
   .catch(function(err){
    card.classList.remove("is-capturing");
    setShare("idle");
    if(err&&err.name==="AbortError")return;
    showToast("Couldn't build the image");
   });
 }
 function shareDraft(){
  if(!draftResultsRef.current||dShare==="working")return;
  setDShare("working");
  loadHtml2Canvas().then(function(h2c){return h2c(draftResultsRef.current,{backgroundColor:"#F4F1EA",scale:2,useCORS:true})})
   .then(function(canvas){return saveCanvas(canvas,"nba-tl-26-draft-recap.png","NBA TL 26 Draft Recap")})
   .then(function(){setDShare("idle")}).catch(function(){setDShare("error")});
 }

 function signInGoogle(){
  setAuthNote("");
  setAuthBusy(true);
  loadAuth().then(function(api){
   var provider=new api.mod.GoogleAuthProvider();
   return api.mod.signInWithPopup(api.auth,provider);
  }).then(function(result){
   var user=result&&result.user;
   if(!user)return;
   try{localStorage.setItem(AUTH_FLAG,"1")}catch(e){}
   setAuthUser({uid:user.uid,email:user.email||"",name:user.displayName||""});
  }).catch(function(err){
   var code=err&&err.code;
   if(code!=="auth/popup-closed-by-user"&&code!=="auth/cancelled-popup-request")setAuthNote("Sign-in didn't finish.");
  }).then(function(){setAuthBusy(false)});
 }
 function signOutGoogle(){
  loadAuth().then(function(api){return api.mod.signOut(api.auth)}).then(function(){
   try{localStorage.removeItem(AUTH_FLAG)}catch(e){}
   setAuthUser(null);
  }).catch(function(){});
 }
 function push(up){
  if(!isAdmin)return;
  setRoster(function(prev){
   var next=Object.assign({},prev||defData());
   Object.keys(up).forEach(function(k){next[k]=up[k]});
   return norm(next);
  });
  var safe={};
  Object.keys(up).forEach(function(k){safe[k]=up[k]});
  if(safe.draftPicks)safe.draftPicks=safe.draftPicks.map(function(a){return a.length?a:["_"]});
  if(safe.managers)safe.managers=safe.managers.map(function(m){return {name:m.name,teams:m.teams.length?m.teams:["_"]}});
  if(safe.draftOrder===null)safe.draftOrder="none";
  loadAuth().then(function(api){
   var user=api.auth.currentUser;
   if(!user||user.uid!==ADMIN_UID)return;
   return user.getIdToken();
  }).then(function(token){
   if(!token)return;
   return fetch(FB_URL+"?auth="+encodeURIComponent(token),{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify(safe)});
  }).catch(function(){});
 }
 function doPick(team){
  if(!isAdmin||cur<0||dlk||taken.indexOf(team)>=0)return;
  var np=dpk.map(function(a){return [].concat(a)});np[cur].push(team);
  var nP=dp+1,nR=dr;if(nP>=4){nP=0;nR++}
  var up={draftPicks:np,draftPick:nP,draftRound:nR,namesLocked:true};
  if(nR>=7){up.managers=mg.map(function(m,i){return {name:dmg[i]||m.name,teams:np[i]}});up.draftLocked=true;up.draftMode=false}
  push(up);
 }
 function startDraft(){
  if(!isAdmin||dlk)return;
  push({draftRound:0,draftPick:0,draftPicks:[[],[],[],[]],draftManagers:mg.map(function(m,i){return m.name||MNAMES[i]||""}),namesLocked:false,draftOrder:null,draftMode:true,draftLocked:false});
  setShuffled(null);setAnim(false);setTab("draft");
 }
 function doRandom(){
  if(!isAdmin||dor!==null||!named)return;
  setAnim(true);var ct=0;
  var si=setInterval(function(){
   var t=[0,1,2,3];
   for(var i=3;i>0;i--){var j=Math.floor(Math.random()*(i+1));var tmp=t[i];t[i]=t[j];t[j]=tmp}
   setShuffled([].concat(t));ct++;
   if(ct>=15){clearInterval(si);var f=[0,1,2,3];for(var k=3;k>0;k--){var j2=Math.floor(Math.random()*(k+1));var tmp2=f[k];f[k]=f[j2];f[j2]=tmp2}setShuffled(f);push({draftOrder:f,namesLocked:true});setTimeout(function(){setAnim(false)},500)}
  },120);
 }
 function undo(){
  if(!isAdmin)return;
  var pP=dp-1,pR=dr;if(pP<0){pP=3;pR--}if(pR<0)return;
  var who=snk[pR][pP];
  var np=dpk.map(function(a){return [].concat(a)});
  if(!np[who]||!np[who].length)return;
  np[who].pop();
  push({draftPicks:np,draftPick:pP,draftRound:pR,draftLocked:false,draftMode:true});
 }
 function setDMgr(i,v){if(!isAdmin||nlk)return;var nm=[].concat(dmg);nm[i]=v;push({draftManagers:nm})}

 function submitSignup(){
  if(!sign.name.trim()||!sign.email.trim())return;
  fetch("https://mlbtl26-default-rtdb.firebaseio.com/nbatl26/signups.json",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:sign.name.trim(),email:sign.email.trim(),leagues:sign.leagues,ts:Date.now()})}).catch(function(){});
  setSign(function(s){return Object.assign({},s,{sent:true})});
  var body="New Team League Sign Up!%0A%0AName: "+encodeURIComponent(sign.name)+"%0AEmail: "+encodeURIComponent(sign.email)+"%0AInterested in: "+encodeURIComponent(sign.leagues.join(", "));
  var link=document.createElement("a");
  link.href="mailto:mikebrippe@gmail.com?subject=Team%20League%20Sign%20Up%20-%20"+encodeURIComponent(sign.name)+"&body="+body;
  link.click();
 }
 function toggleLeague(lg){
  setSign(function(s){
   var has=s.leagues.indexOf(lg)>=0;
   return Object.assign({},s,{leagues:has?s.leagues.filter(function(x){return x!==lg}):s.leagues.concat([lg])});
  });
 }

 var badge=src.error&&!src.trusted?["NO DATA","var(--leather)"]:src.error?["STALE","var(--leather)"]:(src.phase==="final"||locked)?["FINAL","var(--accent-fill)"]:src.phase==="live"?["LIVE","var(--live)"]:src.trusted?["SAVED","var(--leather)"]:["CHECKING","var(--leather)"];
 var sub=src.error&&!src.trusted?"No 2026-27 standings from ESPN yet."
  :src.error?"Last update is not current"
  :src.phase==="checking"&&src.trusted?"Checking ESPN"
  :src.phase==="checking"?"Checking ESPN"
  :(src.phase==="final"||locked)?"Season final"
  :src.phase==="live"?"Refreshes every 15 min"
  :"Standings updated";
 var seasonLine=locked?"2026-27 final":"2026-27 live";
 var ranks=[];var currentRank=1;
 dR.forEach(function(m,i){
  if(i>0&&m.s.tw===dR[i-1].s.tw&&m.s.bw===dR[i-1].s.bw)ranks.push(ranks[i-1]);
  else ranks.push(currentRank);
  currentRank=i+2;
 });

 var rounds=[];
 if(dor){
  for(var rd=0;rd<7;rd++){
   var row=[];
   dor.forEach(function(mIdx,ci){
    var teams=(mg[mIdx]&&mg[mIdx].teams)||dpk[mIdx]||[];
    var picks=dpk[mIdx]||[];
    var list=picks.length>=teams.length?picks:teams;
    var pickIn=rd%2===0?ci+1:4-ci;
    row.push({m:mg[mIdx]?mg[mIdx].name:(dmg[mIdx]||"Mgr "+(mIdx+1)),t:list[rd]||"",pick:rd*4+pickIn,mIdx:mIdx});
   });
   rounds.push(row);
  }
 }

 React.useEffect(function(){
  var phaseEl=document.getElementById("hdr-phase");
  if(phaseEl)phaseEl.textContent=locked?"Season final":"Est. 2024";
  var liveEl=document.getElementById("hdr-live");
  if(liveEl){
   if(badge[0]==="LIVE")liveEl.removeAttribute("hidden");
   else liveEl.setAttribute("hidden","");
  }
  var stripPct=trusted?Math.round(pct):0;
  var stripWhen=src.at?("Updated "+new Date(src.at).toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit"})):(src.error?"No update":"Checking ESPN");
  var chip=document.getElementById("hdr-chip");
  if(chip){
   chip.setAttribute("data-games",gamesPlayed==null?"":String(gamesPlayed));
   chip.setAttribute("data-phase",src.phase||"");
   chip.setAttribute("data-locked",locked?"1":"0");
  }
  var badgeEl=document.getElementById("hdr-badge");
  if(badgeEl)badgeEl.textContent=badge[0];
  var dot=document.getElementById("hdr-dot");
  if(dot)dot.className="status-dot"+(badge[0]==="LIVE"?" live":"");
  var fill=document.getElementById("hdr-fill");
  if(fill)fill.style.width=stripPct+"%";
  var pctEl=document.getElementById("hdr-pct");
  if(pctEl)pctEl.textContent=stripPct+"%";
  var timeEl=document.getElementById("hdr-time");
  if(timeEl)timeEl.textContent=stripWhen;
 });
 if(!roster)return html`<div><div key="loading" className="floor-note" style=${{margin:"18px auto",maxWidth:420,fontSize:18}}>Loading draft…</div></div>`;

 return html`<div>
  <div className="ticker-slot">${ticker.length?html`<div className=${"ticker-wrap"+(tickPaused?" is-paused":"")} role="region" aria-label="NBA scores" onPointerDown=${function(e){if(e.pointerType==="touch")setTickPaused(true)}} onPointerUp=${function(e){if(e.pointerType==="touch")setTickPaused(false)}} onPointerCancel=${function(){setTickPaused(false)}} onPointerLeave=${function(e){if(e.pointerType==="touch")setTickPaused(false)}}>
   <div className="ticker-track" ref=${tickTrack}>
   ${(reduceMotion?[0]:[0,1]).map(function(copy){return html`<span key=${"copy"+copy} style=${{display:"inline-flex",alignItems:"center",gap:28}}>
   ${tick.label?html`<span className="tick-kicker">${tick.label}</span>`:null}
   ${ticker.map(function(g,i){
    var awayOwn=ownerOf(g.awayName), homeOwn=ownerOf(g.homeName);
    var involved=rootMgr&&(awayOwn===rootMgr||homeOwn===rootMgr);
    function side(name,logo,score){
     var own=ownerOf(name);
     var owned=own&&own!=="Undrafted";
     return html`<span className="tick-side">
      <${Logo} name=${name} src=${logo} sz=${20} />
      ${score!==""&&score!=null?html`<span className="ticker-score">${score}</span>`:null}
      ${owned?html`<${Crest} name=${own} sz=${16} />`:null}
     </span>`;
    }
    var label=g.awayName+(g.awayScore!==""?" "+g.awayScore:"")+" at "+g.homeName+(g.homeScore!==""?" "+g.homeScore:"")+(g.status?", "+g.status:"");
    return html`<span key=${g.id+"-"+copy+"-"+i} className=${"ticker-game fine"+(rootMgr?(involved?" is-hot":" is-dim"):"")} role="group" aria-label=${label}>
     ${side(g.awayName,g.awayLogo,g.awayScore)}
     <span aria-hidden="true">@</span>
     ${side(g.homeName,g.homeLogo,g.homeScore)}
     <span className=${"badge"+(g.live?" ticker-item live":"")} style=${{marginLeft:4}}>${g.status||""}</span>
    </span>`;
   })}
   </span>`})}
  </div></div>`:null}</div>
  <div className="mgr-filter" role="group" aria-label="Filter by manager">
   <button type="button" className=${rootMgr?"":"on"} aria-pressed=${rootMgr?"false":"true"} onClick=${function(){setRootMgr("")}}>All</button>
   ${dR.map(function(m){return html`<button type="button" key=${m.name} className=${rootMgr===m.name?"on":""} aria-pressed=${rootMgr===m.name?"true":"false"} onClick=${function(){setRootMgr(m.name)}}><${Crest} name=${m.name} sz=${16} /> ${m.name}</button>`})}
  </div>
  ${rootMgr?html`<div className="root-bar">
   <div style=${{display:"flex",justifyContent:"space-between",alignItems:"center",gap:8}}>
    <h2>Today's Games for ${rootMgr}</h2>
    <button type="button" className="sync-btn" onClick=${function(){setRootMgr("")}}>All</button>
   </div>
   ${ticker.filter(function(g){return ownerOf(g.awayName)===rootMgr||ownerOf(g.homeName)===rootMgr}).map(function(g){
    var mine=ownerOf(g.awayName)===rootMgr?g.awayName:g.homeName;
    var opp=mine===g.awayName?g.homeName:g.awayName;
    var score=g.state==="pre"?g.status:(g.awayScore+"–"+g.homeScore+(g.status?" · "+g.status:""));
    return html`<div className="root-game" key=${g.id}><span>${mine} vs ${opp}</span><span>${score}</span></div>`;
   })}
   ${!ticker.some(function(g){return ownerOf(g.awayName)===rootMgr||ownerOf(g.homeName)===rootMgr})?html`<div className="fine" style=${{color:GY}}>No games on this slate.</div>`:null}
  </div>`:null}

  <div className="sheet">
    <div className="fine" style=${{display:"flex",justifyContent:"space-between",alignItems:"center",gap:10,marginBottom:12,flexWrap:"wrap"}}>
    <span style=${{color:src.error?RD:GY,fontWeight:700}}>${sub}</span>
    <div style=${{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"}}>
     <button type="button" className="sync-btn" onClick=${syncNow} disabled=${syncing}>${syncing?"SYNCING…":"SYNC"}</button>
    </div>
   </div>

   ${src.error?html`<div className="alert" role="alert">
    <div>
     <strong>${src.trusted?"Standings may be stale":"Standings unavailable"}</strong>
     <p>${src.trusted
       ?"ESPN didn't respond. Last update: "+stamp(src.at)+"."
       :"No 2026-27 standings yet. Wins stay blank until ESPN responds."}</p>
    </div>
    <button type="button" className="retry-btn" onClick=${syncNow}>Retry</button>
   </div>`:null}

   ${locked&&champs.length?html`<div className="champ">
    <div className="eyebrow">2026-27 Season Final</div>
    <div style=${{display:"flex",alignItems:"center",gap:10,flexWrap:"wrap"}}>
     ${champs.map(function(m){return html`<${Crest} key=${m.name} name=${m.name} sz=${36} />`})}
     <div>
      <div className="who">${champLabel(champs)}</div>
      <div className="sub">${champs.length>1?"Co-champions":"League champion"} · ${champs[0].s.tw} wins</div>
      <div className="sub">${champs.length===1?"Best team "+champs[0].s.bt+" · "+champs[0].s.bw+" wins":champs.map(function(m){return m.name+" · "+m.s.bt+" "+m.s.bw+"W"}).join(" · ")}</div>
     </div>
    </div>
   </div>`:null}

   ${tab==="standings"?html`<div style=${{animation:"fadeIn .25s"}}>
    <div style=${{display:"flex",justifyContent:"space-between",alignItems:"center",gap:8,marginBottom:8,flexWrap:"wrap"}}>
     <div className="view-toggle" role="group" aria-label="Standings stat">
      <button type="button" className=${view==="wins"?"on":""} aria-pressed=${view==="wins"?"true":"false"} onClick=${function(){setView("wins")}}>Total wins</button>
      <button type="button" className=${view==="pct"?"on":""} aria-pressed=${view==="pct"?"true":"false"} onClick=${function(){setView("pct")}}>Win %</button>
     </div>
     ${view==="pct"?html`<div className="fine" style=${{color:G,fontWeight:700}}>Unofficial. Wins ÷ games played. Rank stays by total wins.</div>`:html`<div className="fine" style=${{color:GY,fontWeight:700}}>Rank: total wins, then best team.</div>`}
    </div>

    <div className="card" ref=${standingsRef} data-view=${view}>
     <div className="sec-bar" style=${{background:"var(--bar)",padding:"12px 16px",display:"flex",justifyContent:"space-between",alignItems:"center",gap:8,flexWrap:"wrap",minHeight:44}}>
      <span style=${{color:"var(--on-bar)",fontSize:14,fontWeight:800}}>LEAGUE STANDINGS</span>
      <div style=${{display:"flex",alignItems:"center",gap:8}}>
       <span className="fine" style=${{color:GA,fontWeight:700}}>${view==="pct"?"UNOFFICIAL WIN %":"TOTAL WINS"}</span>
       <div className="share-wrap">
        <button type="button" className="share-btn" aria-expanded=${shareMenu?"true":"false"} onClick=${shareStandings}>SHARE</button>
        ${shareMenu?html`<div className="share-pop" role="dialog" aria-label="Share standings">
         <button type="button" onClick=${shareLink}>Share link</button>
         <button type="button" onClick=${shareStandingsImage}>Share standings image</button>
        </div>`:null}
       </div>
      </div>
     </div>
     <div style=${{overflowX:"auto"}}>
      <table className="st" style=${{width:"100%"}}>
       <thead><tr style=${{background:LN}}>
        ${["#","MGR","MOVE",view==="pct"?"WIN %":"WINS","PACE","GB"].map(function(h){return html`<th key=${h} className=${h==="#"?"rank-col":h==="MGR"?"mgr-col":h==="MOVE"?"move-col":h==="PACE"?"pace-col":h==="GB"?"gb-col":"wins-col"} style=${{padding:"8px 10px",fontWeight:800,color:(h==="WINS"||h==="WIN %")?GR:h==="PACE"?G:N,textAlign:h==="MGR"?"left":"center"}}>${h}</th>`})}
       </tr></thead>
       <tbody>
        ${dR.map(function(m,i){
         var gb=ranks[i]===1?"—":(top-m.s.tw);
         var mv=getMv(m.name,i+1);
         var mvE=mv>0?html`<span className="badge mu">▲${mv}</span>`:mv<0?html`<span className="badge md">▼${Math.abs(mv)}</span>`:html`<span className="badge ms">—</span>`;
         var tied=ranks.filter(function(r){return r===ranks[i]}).length>1;
         var stat=trusted?(view==="pct"?(m.s.gp?((m.s.pct*100).toFixed(1)+"%"):"—" ):String(m.s.tw)):"—";
         var plus=trusted?dailyWins(m.name):0;
         return html`<tr key=${m.name||i} className=${ranks[i]===1&&m.s.tw>0?"gold-row":""} data-mgr=${m.name} data-wins=${trusted?m.s.tw:""} data-best=${trusted?m.s.bw:""} style=${{background:ranks[i]===1?LG:i%2===0?"var(--paper)":"var(--card)"}}>
          <td className="rank-col" style=${{padding:"6px 10px",textAlign:"center",fontWeight:800,fontSize:16,color:ranks[i]===1?G:N}}>${tied?"T"+ranks[i]:ranks[i]}${mv?html`<span className=${"mob-move "+(mv>0?"mu":"md")}>${mv>0?"▲":"▼"}${Math.abs(mv)}</span>`:null}</td>
          <td className="mgr-col" style=${{padding:"6px 10px",fontWeight:700,fontSize:14,color:N}}>
           <span style=${{display:"inline-flex",alignItems:"center",gap:8}}>
            <${Crest} name=${m.name} sz=${18} />
            <span>${m.name||"—"}${m.name==="Gainzy"?" 👑":""}</span>
           </span>
          </td>
          <td className="move-col" style=${{textAlign:"center",padding:"4px 2px"}}>${mvE}</td>
          <td className="wins-col" style=${{textAlign:"center",fontWeight:800,fontSize:view==="pct"?16:20,color:GR}}>${stat}${plus?html`<span className="win-pill">+${plus}</span>`:null}</td>
          <td className="pace-col" style=${{textAlign:"center",fontWeight:800,fontSize:16,color:G}}>${trusted&&m.s.pace!=null?m.s.pace:"—"}</td>
          <td className="gb-col" style=${{textAlign:"center",color:typeof gb==="number"?RD:GY,fontWeight:800,fontSize:14}}>${trusted?gb:"—"}</td>
         </tr>`;
        })}
       </tbody>
      </table>
     </div>
     <div className="share-stamp">nba.playteamleague.com</div>
    </div>

    <div className="card" style=${{marginTop:12}}>
     <div className="sec-bar" style=${{background:"var(--bar)",padding:"10px 16px",minHeight:40,display:"flex",alignItems:"center"}}><span style=${{color:"var(--on-bar)",fontSize:13,fontWeight:800}}>MILESTONE BADGES</span></div>
     <div style=${{padding:"10px 16px"}}>
      ${dR.map(function(m){var badges=milestonesFor(m);return html`<div key=${m.name} style=${{display:"flex",justifyContent:"space-between",gap:8,alignItems:"center",padding:"6px 0",borderBottom:"1px solid var(--line)"}}>
       <span style=${{display:"inline-flex",alignItems:"center",gap:6,fontWeight:800}}><${Crest} name=${m.name} sz=${18} /> ${m.name}</span>
       <span style=${{display:"flex",gap:4,flexWrap:"wrap",justifyContent:"flex-end"}}>${badges.length?badges.map(function(b){return html`<span className="badge chip" key=${b}>${b}</span>`}):html`<span className="fine" style=${{color:GY}}>None yet</span>`}</span>
      </div>`})}
     </div>
    </div>

    <div className="fine" style=${{marginTop:10,color:N,fontWeight:700}}>Undrafted: ${undrafted.length?undrafted.map(function(t,i){var r=recOf(t);return html`<span key=${t}>${i?" · ":""}<${Tm} name=${t} sz=${14} /> ${trusted?r.w+"-"+r.l:""}</span>`}):"None"}</div>

    <div className="two" style=${{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginTop:16}}>
     <div className="card"><${Hd} r="W3+">HOT STREAKS</${Hd}><div style=${{padding:"8px 14px"}}>
      ${!trusted?html`<div className="fine" style=${{color:GY,padding:6}}>Streaks arrive with ESPN.</div>`:hot.length===0?html`<div className="fine" style=${{color:GY,padding:6}}>No 3+ win streaks.</div>`:hot.slice(0,8).map(function(x){return html`<div key=${x.t} style=${{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"6px 0",borderBottom:"1px solid var(--line)",gap:8}}><${Tm} name=${x.t} /> <span style=${{display:"flex",gap:6,alignItems:"center"}}><span className="fine" style=${{color:mgrText(x.m),fontWeight:800}}>${x.m}</span><${Stk} v=${x.v} /></span></div>`})}
     </div></div>
     <div className="card"><${Hd} r="L3+">COLD STREAKS</${Hd}><div style=${{padding:"8px 14px"}}>
      ${!trusted?html`<div className="fine" style=${{color:GY,padding:6}}>Streaks arrive with ESPN.</div>`:cold.length===0?html`<div className="fine" style=${{color:GY,padding:6}}>No 3+ loss streaks.</div>`:cold.slice(0,8).map(function(x){return html`<div key=${x.t} style=${{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"6px 0",borderBottom:"1px solid var(--line)",gap:8}}><${Tm} name=${x.t} /> <span style=${{display:"flex",gap:6,alignItems:"center"}}><span className="fine" style=${{color:mgrText(x.m),fontWeight:800}}>${x.m}</span><${Stk} v=${x.v} /></span></div>`})}
     </div></div>
    </div>

    <div className="card" style=${{marginTop:12}}><${Hd} r="LAST 10 · NOT USED FOR RANK">RECENT FORM</${Hd}><div style=${{padding:"12px 16px"}}>
     <div className="fine" style=${{color:GY,marginBottom:10}}>Each manager's last-10 wins, summed across seven teams, from the ESPN standings. Hot is 60% or better. Cold is 40% or worse.</div>
     ${dR.map(function(m){
      var games=m.s.l10w+m.s.l10l;
      var rate=games?m.s.l10w/games:0;
      var label=!m.s.l10ok?"Last-10 missing":rate>=0.6?"Hot":rate<=0.4?"Cold":"Even";
      return html`<div key=${m.name} style=${{marginBottom:12}}>
       <div style=${{display:"flex",justifyContent:"space-between",alignItems:"center",gap:8,marginBottom:4}}>
        <span style=${{display:"inline-flex",alignItems:"center",gap:6,fontWeight:800}}><${Crest} name=${m.name} sz=${22} /> ${m.name}</span>
        <span className="fine" style=${{fontWeight:800,color:label==="Hot"?GR:label==="Cold"?RD:GY}}>${m.s.l10ok?m.s.l10w+"-"+m.s.l10l+" · "+label:label}</span>
       </div>
       <div className="meter" aria-hidden="true"><span style=${{width:(m.s.l10ok?Math.round(rate*100):0)+"%",background:mgrFill(m.name)}}></span></div>
      </div>`;
     })}
    </div></div>
   </div>`:null}

   ${tab==="rosters"?html`<div>
    <div className="roster-grid" style=${{display:"grid",gridTemplateColumns:"repeat(auto-fit, minmax(240px, 1fr))",gap:12,marginBottom:20}}>
     ${dR.map(function(m){return html`<div key=${m.name} className="card" style=${{borderTop:"3px solid "+mgrFill(m.name)}}>
      <div style=${{background:"var(--bar)",padding:"10px 14px",display:"flex",justifyContent:"space-between",alignItems:"center",gap:8}}>
       <span style=${{display:"inline-flex",alignItems:"center",gap:8,color:"var(--on-bar)",fontWeight:800}}><${Crest} name=${m.name} sz=${24} /> ${m.name||"—"}</span>
       <span style=${{color:GA,fontWeight:800,fontSize:20}}>${trusted?m.s.tw:"—"}<span className="fine" style=${{fontWeight:700,marginLeft:2}}>W</span></span>
      </div>
      <table style=${{width:"100%"}}>
       <thead><tr style=${{background:LN}}><th className="fine" style=${{padding:"6px 12px",fontWeight:800,textAlign:"left"}}>TEAM</th><th className="fine" style=${{padding:"6px 8px",fontWeight:800,color:GR,textAlign:"center"}}>W-L</th><th className="fine" style=${{padding:"6px 8px",fontWeight:800,textAlign:"center"}}>STK</th></tr></thead>
       <tbody>${[].concat(m.teams||[]).sort(function(a,b){return recOf(b).w-recOf(a).w}).map(function(t,ti){var r=recOf(t);return html`<tr key=${t} style=${{background:ti%2?"var(--paper)":"var(--paper-2)",borderLeft:"3px solid "+(TEAM_COLORS[t]||"transparent")}}>
        <td style=${{padding:"7px 12px",fontSize:13}}><${Tm} name=${t} sz=${16} /></td>
        <td style=${{textAlign:"center",fontWeight:800,color:N}}>${trusted?r.w+"-"+r.l:"—"}</td>
        <td style=${{textAlign:"center"}}><${Stk} v=${r.stk} /></td>
       </tr>`})}</tbody>
      </table>
     </div>`})}
    </div>
    <div className="fine" style=${{fontWeight:800,letterSpacing:1,marginBottom:8}}>NBA STANDINGS BY DIVISION</div>
    <div className="division-grid" style=${{display:"grid",gridTemplateColumns:"repeat(auto-fit, minmax(280px, 1fr))",gap:12}}>
     ${[
      {name:"Atlantic",conf:"East",teams:["Celtics","Nets","Knicks","76ers","Raptors"]},
      {name:"Central",conf:"East",teams:["Bulls","Cavaliers","Pistons","Pacers","Bucks"]},
      {name:"Southeast",conf:"East",teams:["Hawks","Hornets","Heat","Magic","Wizards"]},
      {name:"Northwest",conf:"West",teams:["Nuggets","Timberwolves","Thunder","Blazers","Jazz"]},
      {name:"Pacific",conf:"West",teams:["Warriors","Clippers","Lakers","Suns","Kings"]},
      {name:"Southwest",conf:"West",teams:["Mavericks","Rockets","Grizzlies","Pelicans","Spurs"]}
     ].map(function(div){return html`<div key=${div.name} className="card">
      <${Hd} r=${div.conf==="East"?"Eastern":"Western"}>${div.name}</${Hd}>
      <table style=${{width:"100%"}}><thead><tr style=${{background:LN}}>
       ${["TEAM","W-L","OWNER"].map(function(h){return html`<th key=${h} className="fine" style=${{padding:"6px 8px",fontWeight:800,textAlign:h==="TEAM"||h==="OWNER"?"left":"center"}}>${h}</th>`})}
      </tr></thead><tbody>
       ${[].concat(div.teams).sort(function(a,b){return recOf(b).w-recOf(a).w||recOf(a).l-recOf(b).l}).map(function(t,i){var r=recOf(t);var owner=ownerOf(t);return html`<tr key=${t} style=${{background:i%2?"var(--paper)":"var(--paper-2)"}}>
        <td style=${{padding:"6px 8px",fontSize:13}}><${Tm} name=${t} sz=${14} /></td>
        <td style=${{textAlign:"center",fontWeight:800}}>${trusted?r.w+"-"+r.l:"—"}</td>
        <td className="fine" style=${{padding:"6px 8px",fontWeight:700,color:owner==="Undrafted"?GY:mgrText(owner)}}>${owner}</td>
       </tr>`})}
      </tbody></table>
     </div>`})}
    </div>
   </div>`:null}

   ${tab==="draft"?html`<div>
    <div style=${{display:"flex",justifyContent:"flex-end",alignItems:"center",gap:8,marginBottom:8,flexWrap:"wrap"}}>
     ${!authUser?html`<button type="button" className="sync-btn" onClick=${signInGoogle} disabled=${authBusy}>${authBusy?"SIGNING IN…":"Sign in with Google"}</button>`:html`<span className="fine" style=${{fontWeight:700}}>${isAdmin?"Admin":"Signed in"} · ${authUser.email||authUser.name||"Google"}</span>`}
     ${isAdmin?html`<button type="button" className="retry-btn" onClick=${undo}>UNDO PICK</button>`:null}
     ${authUser?html`<button type="button" className="sync-btn" onClick=${signOutGoogle}>Sign out</button>`:null}
     ${authNote?html`<span className="fine" style=${{color:RD}}>${authNote}</span>`:null}
    </div>
    ${!dm&&!dlk?html`<div style=${{textAlign:"center",padding:40}}>
     <div style=${{fontSize:18,fontWeight:800,color:N,marginBottom:8}}>2026-27 draft</div>
     <div className="fine" style=${{color:GY,marginBottom:16}}>Snake · 7 rounds · 4 managers · 28 picks</div>
     ${isAdmin?html`<button type="button" className="share-btn" onClick=${startDraft}>START DRAFT</button>`:html`<div className="fine">Commissioner signs in to run the draft.</div>`}
    </div>`:dlk?html`<div>
     <div ref=${draftResultsRef} className="card">
      <${Hd} r="Snake · 7 rounds">2026-27 DRAFT RESULTS <span className="badge" style=${{background:"var(--accent-fill)",color:"var(--on-fill)",marginLeft:8,padding:"2px 8px",borderRadius:10}}>LOCKED</span></${Hd}>
      ${dor?html`<div className="draft-scroll" style=${{overflowX:"auto"}}><table style=${{width:"100%",minWidth:640}}>
       <thead><tr style=${{background:LN}}><th className="fine" style=${{padding:8,width:36}}>RD</th>
        ${dor.map(function(mIdx,pos){var nm=mg[mIdx]?mg[mIdx].name:dmg[mIdx]||"Mgr";return html`<th key=${pos} style=${{padding:"8px 10px",textAlign:"left"}}><span style=${{display:"inline-flex",alignItems:"center",gap:6}}><${Crest} name=${nm} sz=${22} /> ${nm}</span><div className="fine" style=${{color:G,fontWeight:800}}>Pick #${pos+1}</div></th>`})}
       </tr></thead>
       <tbody>${rounds.map(function(row,rd){return html`<tr key=${rd} style=${{background:rd%2?"var(--paper)":"var(--paper-2)"}}>
        <td style=${{textAlign:"center",fontWeight:800,padding:8,background:LN}}>${rd+1}${rd%2?"←":"→"}</td>
        ${row.map(function(c){var r=recOf(c.t);return html`<td key=${c.m} style=${{padding:"8px 10px",fontSize:13,fontWeight:600}}>${c.t?html`<div style=${{display:"flex",justifyContent:"space-between",gap:6,alignItems:"center"}}><${Tm} name=${c.t} sz=${14} /><span className="fine" style=${{color:GY,fontWeight:800}}>${trusted?r.w+"-"+r.l:""}</span></div>`:"—"}</td>`})}
       </tr>`})}
       </tbody>
      </table></div>
      <div className="draft-cards">
       ${rounds.map(function(row,rd){return html`<section className="draft-round" key=${"c"+rd}>
        <h3>ROUND ${rd+1} ${rd%2?"←":"→"}</h3>
        <div className="draft-grid">
         ${row.map(function(c){var r=recOf(c.t);return html`<div className="draft-pick" key=${c.m}>
          <div className="meta"><span style=${{display:"inline-flex",alignItems:"center",gap:4}}><${Crest} name=${c.m} sz=${20} /> ${c.m}</span><span>#${c.pick}</span></div>
          <div style=${{display:"flex",justifyContent:"space-between",alignItems:"center",gap:6}}>${c.t?html`<${Tm} name=${c.t} sz=${16} />`:html`<span className="fine">—</span>`}<span className="fine" style=${{fontWeight:800,color:GY}}>${c.t&&trusted?r.w+"-"+r.l:""}</span></div>
         </div>`})}
        </div>
       </section>`})}
      </div>`:null}
      <div style=${{padding:"10px 16px",background:LG,display:"flex",justifyContent:"space-between",gap:8,flexWrap:"wrap"}}>
       <span className="fine" style=${{fontWeight:800}}>Undrafted: ${undrafted.join(", ")||"None"}</span>
       <span className="fine" style=${{color:GY}}>2026-27 Season</span>
      </div>
      ${shareCaption?html`<div style=${{padding:"10px 16px",textAlign:"center",fontWeight:700,fontStyle:"italic"}}>${shareCaption}</div>`:null}
     </div>
     <div style=${{marginTop:12,display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"}}>
      <input value=${shareCaption} onChange=${function(e){setShareCaption(e.target.value)}} placeholder="Add a caption..." aria-label="Draft share caption" style=${{flex:1,minWidth:160,padding:"10px 12px",border:"1px solid var(--line)",borderRadius:6}} />
      <button type="button" className="share-btn" onClick=${shareDraft}>${dShare==="working"?"SAVING…":"SHARE"}</button>
     </div>
     ${dShare==="error"?html`<div className="fine" style=${{marginTop:8,color:"var(--ink)",fontWeight:800}}>Couldn't build the image. Try again.</div>`:null}
    </div>`:html`<div>
     <div className="draft-grid" style=${{marginBottom:12}}>
      ${dmg.map(function(name,i){return html`<div key=${i}><div className="fine" style=${{fontWeight:800,color:GY,marginBottom:3}}>MGR ${i+1}</div>
       <input value=${name||""} aria-label=${"Manager "+(i+1)} disabled=${nlk} onChange=${function(e){setDMgr(i,e.target.value)}} style=${{width:"100%",padding:"8px 10px",border:cur===i&&dor?"2px solid "+G:"1px solid var(--line)",borderRadius:6,fontWeight:700,background:nlk?"var(--paper-2)":"var(--paper)"}} />
      </div>`})}
     </div>
     ${!dor?html`<div style=${{textAlign:"center",padding:24,background:"var(--paper)",borderRadius:12,border:"1px solid var(--line)",marginBottom:12}}>
      ${shuffled?html`<div style=${{display:"flex",justifyContent:"center",gap:10,flexWrap:"wrap",marginBottom:12}}>${shuffled.map(function(mIdx,pos){return html`<div key=${pos} style=${{background:"var(--bar)",color:"var(--on-bar)",borderRadius:8,padding:"10px 12px",minWidth:88}}><div style=${{fontFamily:"'Playfair Display',Georgia,serif",fontWeight:900,fontSize:22,color:GA}}>#${pos+1}</div><div className="fine">${dmg[mIdx]||"Mgr"}</div></div>`})}</div>`:html`<div className="fine" style=${{marginBottom:8}}>Enter all 4 names, then randomize once.</div>`}
      <button type="button" className="share-btn" disabled=${!isAdmin||anim||!named} onClick=${doRandom}>${anim?"RANDOMIZING…":shuffled?"ORDER LOCKED":"RANDOMIZE DRAFT ORDER"}</button>
     </div>`:html`<div style=${{background:"var(--bar)",borderRadius:8,padding:"10px 16px",marginBottom:10,display:"flex",gap:14,flexWrap:"wrap",alignItems:"center"}}>
      <span className="fine" style=${{color:G,fontWeight:800}}>DRAFT ORDER</span>
      ${dor.map(function(mIdx,pos){return html`<span key=${pos} style=${{color:"var(--on-bar)",fontWeight:700}}>${pos+1}. ${dmg[mIdx]}</span>`})}
     </div>`}
     ${dor&&dr<7?html`<div className="fine" style=${{background:LG,borderRadius:6,padding:"8px 12px",marginBottom:10,fontWeight:800}}>Round ${dr+1} · ${dmg[cur]||"Manager"} is on the clock · Pick ${dr*4+dp+1} of 28</div>`:null}
     ${dor?html`<div className="card" style=${{marginBottom:12}}>
      <div className="draft-scroll" style=${{overflowX:"auto"}}><table style=${{width:"100%",minWidth:520}}>
       <thead><tr style=${{background:"var(--bar)"}}><th className="fine" style=${{color:"var(--on-bar)",padding:8}}>RD</th>${dor.map(function(mIdx,pos){return html`<th key=${pos} className="fine" style=${{color:"var(--on-bar)",padding:8}}>${dmg[mIdx]||"Mgr"}</th>`})}</tr></thead>
       <tbody>${[0,1,2,3,4,5,6].map(function(rd){return html`<tr key=${rd}>
        <td style=${{textAlign:"center",fontWeight:800,background:LN}}>${rd+1}</td>
        ${dor.map(function(mIdx){var tp=(dpk[mIdx]||[])[rd]||"";var ic=dr===rd&&cur===mIdx&&!tp;return html`<td key=${mIdx} style=${{textAlign:"center",padding:8,background:ic?"var(--leader)":"var(--paper)"}}>${tp?html`<${Tm} name=${tp} sz=${14} />`:ic?"…":"—"}</td>`})}
       </tr>`})}
       </tbody>
      </table></div>
      <div className="draft-cards">${[0,1,2,3,4,5,6].map(function(rd){return html`<section className="draft-round" key=${rd}><h3>ROUND ${rd+1}</h3><div className="draft-grid">
       ${dor.map(function(mIdx,pos){var tp=(dpk[mIdx]||[])[rd]||"";return html`<div className="draft-pick" key=${mIdx}><div className="meta"><span>${dmg[mIdx]||"Mgr"}</span><span>#${rd*4+(rd%2===0?pos+1:4-pos)}</span></div><div>${tp?html`<${Tm} name=${tp} sz=${16} />`:html`<span className="fine">—</span>`}</div></div>`})}
      </div></section>`})}</div>
     </div>`:null}
     ${dor&&dr<7&&isAdmin?html`<div><div className="fine" style=${{fontWeight:800,marginBottom:8}}>AVAILABLE (${avail.length})</div><div style=${{display:"flex",flexWrap:"wrap",gap:6}}>${avail.map(function(t){return html`<button type="button" key=${t} onClick=${function(){doPick(t)}} style=${{background:"var(--paper)",border:"1px solid var(--line)",borderRadius:6,padding:"8px 12px",minHeight:44,fontWeight:600}}><${Tm} name=${t} sz=${14} /></button>`})}</div></div>`:null}
     ${dr>=7?html`<div style=${{textAlign:"center",padding:16,background:LG,borderRadius:10}}><div style=${{fontWeight:800}}>Draft complete. Rosters are locked.</div><div className="fine" style=${{marginTop:6}}>Undrafted: ${undrafted.join(", ")||"None"}</div></div>`:null}
    </div>`}
   </div>`:null}

   ${tab==="cup"?html`<div style=${{animation:"fadeIn .25s"}}>
    <div className="card" style=${{marginBottom:12}}><${Hd} r=${"$75 pot · final "+CUP_FINAL}>NBA CUP</${Hd}><div style=${{padding:"12px 16px"}}>
     <div className="fine" style=${{color:N,fontWeight:600,lineHeight:1.45}}>Groups and the bracket come from ESPN. A team stays alive for the $75 pot while its manager owns a club that can still win the Cup. Blank until ESPN posts the game.</div>
     <div className="fine" style=${{marginTop:8,color:GY,fontWeight:700}}>${cupSrc.error&&cupCache?"Last Cup update "+stamp(cupSrc.at)+" · not current":cupSrc.at?"Updated "+stamp(cupSrc.at):"Checking ESPN"}</div>
    </div></div>
    ${cupSrc.error?html`<div className="alert" role="alert">
     <div><strong>${cupCache?"Cup update failed":"NBA Cup unavailable"}</strong>
     <p>${cupCache?"ESPN didn't respond. Last Cup update: "+stamp(cupSrc.at)+".":"No 2026-27 Cup games yet, so groups and the bracket stay blank."}</p></div>
     <button type="button" className="retry-btn" onClick=${syncNow}>Retry</button>
    </div>`:null}
    ${!cupModel.groupGames&&!cupModel.knockout.length?html`<div className="card" style=${{padding:16}}><div className="fine" style=${{fontWeight:700}}>No NBA Cup games yet.</div></div>`:null}
    ${cupModel.winner?html`<div className="champ">
     <div className="eyebrow">NBA Cup champion · ${CUP_FINAL}</div>
     <div className="who"><${Tm} name=${cupModel.winner.name} sz=${28} /></div>
     <div className="sub">${ownerOf(cupModel.winner.name)==="Undrafted"?"No manager owns "+cupModel.winner.name+". The $75 pot has no winner in this league.":ownerOf(cupModel.winner.name)+" wins the $75 Cup pot."}</div>
    </div>`:html`<div className="card" style=${{marginBottom:12,padding:"12px 16px"}}>
     <div className="fine" style=${{fontWeight:800}}>No Cup champion yet.</div>
     <div className="fine" style=${{color:GY,marginTop:4}}>${cupModel.champ?"Final"+(cupModel.champ.venue?" · "+cupModel.champ.venue:"")+" · "+(cupModel.champ.status||"time TBA")+". "+(cupModel.champ.teams.map(function(t){return t.name||"TBD"}).join(" vs "))+".":"ESPN hasn't posted the final on these dates."} The $75 pot is unawarded.</div>
    </div>`}
    ${cupModel.groups.length?html`<div className="cup-grid">
     ${cupModel.groups.map(function(g){return html`<div key=${g.name} className="card">
      <${Hd} r=${g.complete?"Group complete":g.remaining+" game"+(g.remaining===1?"":"s")+" left"}>${g.name.toUpperCase()}${g.labeled?"":" · label unmatched"}</${Hd}>
      <table style=${{width:"100%"}}><thead><tr style=${{background:LN}}>
       ${["TEAM","MGR","W-L","DIFF","STK"].map(function(h){return html`<th key=${h} className="fine" style=${{padding:"6px 8px",fontWeight:800,textAlign:h==="TEAM"||h==="MGR"?"left":"center"}}>${h}</th>`})}
      </tr></thead><tbody>
       ${g.teams.map(function(t){var own=ownerOf(t.name);var status=t.clinched?"Clinched group":g.complete?(t.rank===1?(t.tiedKeys?"Tied for the group":"Group winner"):"Did not win group"):t.outOfGroup?"Can't catch the leader":"Alive";return html`<tr key=${t.name} style=${{background:t.rank===1?LG:"var(--paper)"}}>
        <td style=${{padding:"6px 8px",fontSize:13}}><${Tm} name=${t.name} sz=${16} /><div className="badge" style=${{color:GY}}>${status}</div></td>
        <td className="fine" style=${{padding:"6px 8px",fontWeight:800,color:own==="Undrafted"?GY:mgrText(own)}}>${own==="Undrafted"?html`<span>Undrafted</span>`:html`<span style=${{display:"inline-flex",alignItems:"center",gap:4}}><${Crest} name=${own} sz=${18} /> ${own}</span>`}</td>
        <td style=${{textAlign:"center",fontWeight:800}}>${t.w}-${t.l}</td>
        <td className="fine" style=${{textAlign:"center",fontWeight:800,color:t.diff>0?GR:t.diff<0?RD:GY}}>${t.diff>0?"+":""}${t.diff}</td>
        <td style=${{textAlign:"center"}}><${Stk} v=${t.streak} /></td>
       </tr>`})}
      </tbody></table>
     </div>`})}
    </div>`:null}
    ${cupModel.groups.length?html`<div className="fine" style=${{color:GY,margin:"8px 0 14px"}}>Group order: wins, point differential, points scored, from ESPN's final score. Tied on those, the NBA uses head-to-head, which this page does not break. ${cupModel.groups.some(function(g){return !g.labeled})?"A group didn't match the published letters, so that letter is hidden.":"Group letters match the published groups."}</div>`:null}
    <div className="card"><${Hd} r="Dec 4–5 · Dec 8 · Dec 11">KNOCKOUT BRACKET</${Hd}><div style=${{padding:"8px 14px"}}>
     ${cupModel.knockout.length===0?html`<div className="fine" style=${{padding:"8px 0"}}>Knockout games are not in the ESPN feed yet.</div>`:cupModel.knockout.map(function(g){
      var names=g.teams.map(function(t){return t.name||"TBD"});
      var line=g.completed&&names[0]!=="TBD"&&names[1]!=="TBD"?names.map(function(n,i){return n+" "+g.teams[i].score}).join(" · "):names.join(" vs ");
      return html`<div key=${g.id} style=${{padding:"8px 0",borderBottom:"1px solid var(--line)"}}>
       <div className="fine" style=${{fontWeight:800,color:G}}>${g.kind}</div>
       <div style=${{fontWeight:700}}>${line}</div>
       <div className="fine" style=${{color:GY}}>${g.status||""}${g.venue?" · "+g.venue:""}${g.completed?"":" · matchup not final"}</div>
       ${g.completed&&g.teams.some(function(t){return t.name})?html`<div className="fine" style=${{marginTop:2}}>${g.teams.filter(function(t){return t.name}).map(function(t){return t.name+" · "+ownerOf(t.name)}).join(" · ")}</div>`:null}
      </div>`;
     })}
     ${["East","West"].map(function(conf){var info=confAlive(conf);return html`<div key=${conf} className="fine" style=${{padding:"8px 0"}}>
      ${info?html`<b>${conf} advances:</b> ${info.winners.join(", ")||"group tie not broken here"}${info.wild?" · wild card "+info.wild+" ("+ownerOf(info.wild)+")":" · wild card tie not broken here"}`:html`<b>${conf}:</b> group play is not complete, so the wild card and the quarterfinal field are not decided.`}
     </div>`})}
    </div></div>
   </div>`:null}

   ${tab==="history"?html`<div style=${{animation:"fadeIn .25s"}}>
    <div className="card">
     <${Hd} r="ARCHIVE">2025-26 SEASON RESULTS</${Hd}>
     <div className="fine" style=${{padding:"8px 16px",background:LG,fontWeight:700}}>Final standings from last season. This is not the 2026-27 race.</div>
     <table style=${{width:"100%"}}>
      <thead><tr style=${{background:LN}}>${["RK","MANAGER","WINS","BEST TEAM","ROSTER"].map(function(h){return html`<th key=${h} className="fine" style=${{padding:"10px 12px",fontWeight:800,textAlign:h==="MANAGER"||h==="ROSTER"?"left":"center"}}>${h}</th>`})}</tr></thead>
      <tbody>${HIST_2526.map(function(m){return html`<tr key=${m.rk} style=${{background:m.color}}>
       <td style=${{padding:"12px",textAlign:"center",fontWeight:800,fontSize:18,color:m.rk===1?G:N}}>${m.rk}</td>
       <td style=${{padding:"12px",fontWeight:700}}><span style=${{display:"inline-flex",alignItems:"center",gap:6}}><${Crest} name=${m.name.indexOf("Gallup")===0?"Gallup":m.name} sz=${22} /> ${m.name}${m.rk===1?" 🏆":""}</span></td>
       <td style=${{textAlign:"center",fontWeight:800,fontSize:18,color:GR}}>${m.w}</td>
       <td className="fine" style=${{textAlign:"center",fontWeight:700}}>${m.best}</td>
       <td className="fine" style=${{padding:"12px",color:GY}}>${m.teams}</td>
      </tr>`})}</tbody>
     </table>
     <div style=${{padding:"12px 16px",background:LN,display:"flex",justifyContent:"space-between",gap:8,flexWrap:"wrap"}}>
      <span className="fine" style=${{fontWeight:800}}>Undrafted: Jazz (22W), Wizards (17W)</span>
      <span className="fine" style=${{color:GY}}>Margin of Victory: 1 win</span>
     </div>
    </div>
   </div>`:null}

   ${tab==="rules"?html`<div style=${{animation:"fadeIn .25s"}}>
    <div style=${{fontSize:12,fontWeight:800,color:N,letterSpacing:1,marginBottom:8}}>PRIZE POOL · $300 · 2026-27</div>
    <div className="prize-row" style=${{display:"flex",gap:12,marginBottom:16,flexWrap:"wrap"}}>
     ${[["Reg Season","$150","$50 entry"],["NBA Cup","$75","$25 entry"],["NBA Finals","$75","$25 entry"]].map(function(x){return html`<div key=${x[0]} className="glass" style=${{flex:1,minWidth:180,borderRadius:8,padding:"16px 20px"}}>
      <div className="fine" style=${{color:GY,fontWeight:700,letterSpacing:1,textTransform:"uppercase"}}>${x[0]}</div>
      <div style=${{fontSize:28,fontWeight:900,color:N,fontFamily:"'Playfair Display',Georgia,serif",marginTop:4}}>${x[1]}</div>
      <div className="fine" style=${{color:GY,marginTop:2}}>${x[2]}</div>
     </div>`})}
    </div>
    <div className="card">
     <div className="sec-bar" style=${{background:"var(--bar)",padding:"12px 16px",borderBottom:"2px solid var(--bar-accent)",minHeight:44,display:"flex",alignItems:"center"}}><span style=${{color:"var(--on-bar)",fontSize:14,fontWeight:800,letterSpacing:1}}>OFFICIAL RULES</span></div>
     <div style=${{padding:"22px 20px"}}>
      <div style=${{fontSize:24,fontWeight:900,fontFamily:"'Playfair Display',Georgia,serif",marginBottom:14}}>Wins Are All That Matter</div>
      ${[
       ["THE GAME","4 managers, 7 NBA teams each. Most regular-season wins takes the league."],
       ["DRAFT","Snake, 7 rounds, 28 of 30 teams. Order: Swaggy, Gallup, Gainzy, Rippe. Nets and Kings undrafted."],
       ["SCORING","1 per regular-season win. Losses don't count. Oct 20 to Apr 11."],
       ["TIEBREAKER","Tie on total wins: the best single team wins it."],
       ["REG SEASON POT","$50 buy-in. Most wins at season's end takes $150."],
       ["NBA CUP SIDE BET","$25 buy-in. Own the NBA Cup champion (final Dec 11) and take the $75 pot."],
       ["NBA FINALS SIDE BET","$25 buy-in. Own the NBA Finals champion and take the $75 pot."]
      ].map(function(r){return html`<div key=${r[0]} style=${{marginBottom:14}}><div className="fine" style=${{fontWeight:800,color:G,letterSpacing:1}}>${r[0]}</div><div style=${{fontSize:14,marginTop:2,lineHeight:1.5}}>${r[1]}</div></div>`})}
     </div>
    </div>
    <div style=${{marginTop:12,background:"var(--bar)",borderRadius:12,padding:"14px 20px",display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,flexWrap:"wrap"}}>
     <div>
      <div className="fine" style=${{color:GA,fontWeight:800,letterSpacing:2}}>SUPPORT</div>
      <div style=${{fontWeight:800,color:"var(--on-bar)",marginTop:2}}>Coffee for the commissioner <span className="fine" style=${{color:"var(--on-bar)"}}>@michaelrippe</span></div>
     </div>
     <a href="https://venmo.com/michaelrippe?txn=pay&amount=1&note=NBA%20Team%20League%20Support" target="_blank" rel="noopener noreferrer" style=${{display:"inline-flex",alignItems:"center",gap:8,background:"#0057B8",color:"#fff",textDecoration:"none",padding:"10px 18px",borderRadius:24,fontWeight:800,minHeight:44}}> $1 via Venmo</a>
    </div>
    <div className="card" style=${{marginTop:12}}>
     <${Hd} r="EARLY ACCESS">MORE LEAGUES</${Hd}>
     <div style=${{padding:"16px"}}>
      <div style=${{display:"flex",gap:12,marginBottom:12,flexWrap:"wrap"}}>
       ${[{name:"MLB",when:"Spring 2027"},{name:"NFL",when:"Fall 2027"},{name:"NHL",when:"Fall 2027"}].map(function(lg){var sel=sign.leagues.indexOf(lg.name)>=0;return html`<button type="button" key=${lg.name} onClick=${function(){toggleLeague(lg.name)}} style=${{padding:"10px 14px",borderRadius:10,border:sel?"2px solid "+G:"1px solid var(--line)",background:"var(--paper)",minHeight:44}}>
        <div style=${{fontWeight:800}}>${lg.name}</div><div className="badge" style=${{color:sel?GR:GY}}>${sel?"SELECTED":lg.when}</div>
       </button>`})}
      </div>
      ${sign.sent?html`<div className="fine" style=${{color:GR,fontWeight:800}}>You're on the list.</div>`:html`<div style=${{display:"flex",gap:8,flexWrap:"wrap"}}>
       <input value=${sign.name} aria-label="Name" placeholder="Name" onChange=${function(e){var v=e.target.value;setSign(function(s){return Object.assign({},s,{name:v})})}} style=${{flex:1,minWidth:120,padding:"10px 12px",border:"1px solid var(--line)",borderRadius:6}} />
       <input value=${sign.email} aria-label="Email" placeholder="Email" type="email" onChange=${function(e){var v=e.target.value;setSign(function(s){return Object.assign({},s,{email:v})})}} style=${{flex:2,minWidth:160,padding:"10px 12px",border:"1px solid var(--line)",borderRadius:6}} />
       <button type="button" className="share-btn" disabled=${!sign.name.trim()||!sign.email.trim()} onClick=${submitSignup}>SIGN UP</button>
      </div>`}
     </div>
    </div>
   </div>`:null}
  </div>
  <div className="floor-note">Team League · playteamleague.com · Live via ESPN</div>
  ${toast?html`<div className="toast" role="status">${toast}</div>`:null}
 </div>`;
}
window.__nbatl={parseStandings:parseStandings,seasonLocked:seasonLocked,afterApr11:afterApr11,allPlayed82:allPlayed82,buildCup:buildCup,parseCupPayloads:parseCupPayloads,teamGames:teamGames,TOTAL_GAMES:TOTAL_GAMES,ESPN_URL:ESPN_URL};
ReactDOM.createRoot(document.getElementById("root")).render(html`<${App} />`);
