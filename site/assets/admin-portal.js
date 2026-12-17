/* Extra Admin Central sections: approvals, sellers, emails, invitations, subscribers and tool links.
   Loaded only by server-admin.html, after app.js. Every call is checked by the database (is_admin). */
(()=>{
 if(typeof SAG=="undefined"||!VIEWS.sadmin)return;
 const AP={to:"",subject:"",body:""},CRM={p:null};
 const add=(group,items,after)=>{let g=SAG.find(x=>x[0]==group);if(!g){g=[group,[]];const i=SAG.findIndex(x=>x[0]==after);SAG.splice(i<0?SAG.length:i+1,0,g)}g[1].push(...items)};
 add("Today",[["approvals","Approvals"],["boards","Dashboards"]]);
 add("Sellers",[["sellers","All sellers"],["invites","Invitations"]]);
 add("Outreach",[["mail","Emails"],["camp","Campaigns"],["subs","Subscribers"]],"Catalogue");
 add("Tools",[["tools","Warehouse and finance"]],"Money");
 add("Customers",[["customers","All customers"],["crm","CRM"]],"Sellers");
 add("Money",[["checks","Money checks"],["discounts","Discount codes"]]);
 add("Sellers",[["resale","Managed resale"]]);
 add("Customers",[["cases","Support and disputes"]]);
 add("Settings",[["audit","Audit trail"],["staff","Staff"]]);
 Object.assign(SAI,{camp:"M3 10v4h4l8 5V5l-8 5zM18 9a4 4 0 0 1 0 6",staff:"M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20c0-3 3-5 6-5s6 2 6 5M17 8v6M14 11h6",discounts:"M4 12l8-8h8v8l-8 8zM15.5 8.5h.01",resale:"M3 8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8",cases:"M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8v5M12 16v1",crm:"M4 4h16v16H4zM8 9h8M8 13h8M8 17h5",boards:"M4 20V10h4v10zM10 20V4h4v16zM16 20v-7h4v7z",customers:"M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 4-6 8-6s8 2 8 6",checks:"M5 4h14v16H5zM8 9h8M8 13h8M8 17l2 2 4-4",audit:"M12 7v5l3 2M12 3a9 9 0 1 0 9 9",approvals:"M9 12l2 2 4-4M12 3l8 3v6c0 4-3 7-8 9-5-2-8-5-8-9V6z",sellers:"M3 9l2-5h14l2 5M4 9v11h16V9M9 20v-6h6v6",invites:"M3 6h18v12H3zM3 7l9 6 9-6",mail:"M4 4h16v12H8l-4 4zM8 9h8M8 12h5",subs:"M16 11a4 4 0 1 0-8 0M4 21c0-4 4-6 8-6s8 2 8 6M19 8v4M21 10h-4",tools:"M14 7a4 4 0 0 0-5 5l-6 6 3 3 6-6a4 4 0 0 0 5-5l-3 3-2-2z"});
 Object.assign(SAT,{camp:"One message to a group of customers. Nothing is sent until you press Send.",staff:"People who can ship, check listings, handle resale and answer help requests. They see no money.",discounts:"Money off for buyers in Pakistan, paid from your share. Sellers earn the same.",resale:"Pickups, inspection, items on sale and seller shares.",cases:"Questions and order disputes from customers. Refunds are still made in Payments.",crm:"History, notes, follow-ups and support tickets. Nothing here sends a message.",boards:"Sales, money, stock, warehouse, customers, marketing and countries, from your real records.",customers:"Everyone with an account, with their orders and amount paid.",checks:"Orders and balances that need a second look. Nothing is changed here.",audit:"Who did what in admin, and when.",approvals:"Listings, seller applications, ID checks and cash outs waiting for you.",sellers:"Every shop, with WhatsApp and email contact.",
  invites:"Invite a seller by WhatsApp or email. Each invitation creates a one-use supplier code.",mail:"Write to sellers, members or subscribers, and see what was sent.",
  subs:"People who signed up for the newsletter.",tools:"Open the other admin screens."});
 const MINE={camp:["admin_campaign_list_v1"],staff:["admin_staff_list_v1"],discounts:["admin_discount_list_v1"],resale:["admin_mr_list_v1"],cases:["admin_case_list_v1"],crm:["admin_crm_list_v1"],boards:["admin_dashboards_v1"],customers:["admin_customers_v1"],checks:["admin_money_checks_v1"],audit:["admin_audit_v1"],approvals:["admin_approval_queue"],sellers:["admin_sellers"],invites:["admin_invites"],mail:["admin_mail_log"],subs:["admin_subscribers"]};
 const redraw=()=>{if(VN=="sadmin"&&vw.open)renderView()};
 const why=e=>{const m=(e&&e.message)||String(e);return /schema cache|does not exist/i.test(m)?"Run backend/supabase-admin-portal.sql in Supabase to switch this on.":/daily_limit/.test(m)?"Daily email limit reached. Try again tomorrow.":/missing_details/.test(m)?"Fill in every field.":m};
 const load0=saLoad;
 saLoad=async function(){
  const t=SA.tab;if(t!="tools"&&!MINE[t])return load0();
  if(!srvOn()||!CLOUD.uid)return;SA.loading=true;SA.err="";SA.d=null;
  try{await CLOUD.init();
   if(SA.admin===null){const{data}=await CLOUD.sb.from("profiles").select("is_admin").eq("user_id",CLOUD.uid).maybeSingle();SA.admin=!!(data&&data.is_admin)}
   if(SA.admin){if(t=="tools")SA.d={};else{const r=await CLOUD.sb.rpc(MINE[t][0]);if(SA.tab!=t)return;if(r.error)throw r.error;SA.d={v:r.data}}}
  }catch(e){SA.err=why(e);SA.d={v:null}}
  SA.loading=false;redraw()};

 const e2=v=>esc(String(v==null?"":v));
 const digits=v=>{let d=String(v||"").replace(/\D/g,"");if(d.startsWith("00"))d=d.slice(2);else if(d.startsWith("0"))d="92"+d.slice(1);return d.length>9?d:""};
 const wa=(n,t)=>digits(n)?`<a class="btn sm o" target="_blank" rel="noopener" href="https://wa.me/${digits(n)}${t?"?text="+encodeURIComponent(t):""}">WhatsApp</a>`:"";
 const day=t=>t?new Date(t).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"}):"";
 const table=(head,rows,empty)=>rows.length?`<div class="aptbl"><table><thead><tr>${head.map(h=>`<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.join("")}</tbody></table></div>`:`<p class="sub apempty">${empty}</p>`;
 const box=(title,inner)=>`<section class="apbox"><h2>${title}</h2>${inner}</section>`;
 const field=(id,label,ph,v,type)=>`<label class="f"><span>${label}</span><input id="${id}" type="${type||"text"}" placeholder="${ph}" value="${e2(v)}"></label>`;
 const inviteText=i=>`Hello ${i.name}, you are invited to open a shop on ONE OF A KIND. Your supplier code is ${i.code} (valid 30 days). Open https://oneofakindretro.com/sell.html , sign in with your email and enter the code.`;
 const TPL={welcome:["Welcome to ONE OF A KIND","Hello,\n\nThank you for joining ONE OF A KIND. List clear photos, honest condition and real measurements.\n\nNeed help? WhatsApp +44 7708 213434."],
  photos:["Please improve your listing photos","Hello,\n\nPlease add clear photos in daylight (front, back, label and any flaw) to your listings. Good photos sell faster."],
  news:["New pieces this week","Hello,\n\nFresh one-of-one pieces have just landed. Have a look before they are gone."]};

 const money=n=>"Rs "+Number(n||0).toLocaleString("en-PK");
 // text a user typed must never run as a spreadsheet formula
 const saveCsv=(name,rows)=>{const cell=v=>{let s=String(v==null?"":v);if(/^[=+\-@\t\r]/.test(s)&&isNaN(+s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};const u=URL.createObjectURL(new Blob(["\ufeff"+rows.map(r=>r.map(cell).join(",")).join("\r\n")],{type:"text/csv"})),l=document.createElement("a");l.href=u;l.download=name;l.click();setTimeout(()=>URL.revokeObjectURL(u),2000)};
 const finder=label=>`<input id="ap_find" class="apfind" type="search" placeholder="${label}" aria-label="${label}">`;

 const page={
  camp(l){if(!l)return "";const who=[["subscribers","Newsletter subscribers"],["buyers","People who have bought"],["quiet","Buyers quiet for 60 days"],["sellers","All sellers"],["members","All members"]],label=k=>(who.find(x=>x[0]==k)||["",k])[1];
   return box("New campaign",`<div class="apform">${field("cp_name","Name (only you see it)","Eid offer","")}<label class="f"><span>Send to</span><select id="cp_aud">${who.map(x=>`<option value="${x[0]}">${x[1]}</option>`).join("")}</select></label>${field("cp_sub","Subject","New pieces this week","")}<label class="f"><span>Message</span><textarea id="cp_body" rows="6" maxlength="3500"></textarea></label>${field("cp_link","Button link (optional)","https://oneofakindretro.com","")}${field("cp_code","Discount code (optional, create it first)","EID500","")}<div class="aprow"><button class="btn sm" data-ap="cpadd:">Save campaign</button></div></div>`)+
   box(`Campaigns (${l.length})`,table(["Campaign","To","Emails","Sales with its code",""],l.map(c=>`<tr><td><b>${e2(c.name)}</b><br><small>${e2(c.subject)}</small></td><td>${label(c.audience)}<br><small>${c.waiting} not sent yet</small></td><td>${c.sent} sent of ${c.queued}${c.failed?"<br><small>"+c.failed+" failed</small>":""}</td><td>${c.code?c.orders+" orders, "+money(c.sales):"No code"}</td><td><button class="btn sm o" data-ap="cptest:${c.id}">Test to me</button> ${c.waiting?`<button class="btn sm" data-ap="cpsend:${c.id}:${c.waiting}">Send</button>`:""}</td></tr>`),"No campaigns yet."))+
   box("Someone asked to stop",`<div class="apform">${field("cp_stop","Their email","name@example.com","","email")}<div class="aprow"><button class="btn sm o" data-ap="cpstop:">Stop newsletters to them</button></div></div>`)},
  staff(l){if(!l)return "";return box("Add a staff member",`<div class="apform">${field("st_em","Their email","name@example.com","","email")}<div class="aprow"><button class="btn sm" data-ap="stadd:">Give staff access</button></div></div><p class="sub">They sign in on the website once first. Then they work at oneofakindretro.com/staff.html</p>`)+
   box(`Staff (${l.length})`,table(["Email","Added","Access",""],l.map(s=>`<tr><td><b>${e2(s.email)}</b></td><td>${day(s.created_at)}</td><td>${s.active?"On":"Off"}</td><td><button class="btn sm o" data-ap="stset:${e2(s.user_id)}:${s.active?0:1}">${s.active?"Turn off":"Turn on"}</button></td></tr>`),"No staff yet."))},
  discounts(l){if(!l)return "";return box("New code",`<div class="apform">${field("dc_code","Code (4 to 20 letters or numbers)","WELCOME10","")}${field("dc_pct","Percent off (or leave empty)","10","","number")}${field("dc_amt","Or rupees off","500","","number")}${field("dc_min","Smallest items total","0","","number")}${field("dc_uses","How many times in total","100","","number")}${field("dc_exp","Last day (optional)","","","date")}<div class="aprow"><button class="btn sm" data-ap="dcadd:">Create code</button></div></div>`)+
   box(`Codes (${l.length})`,table(["Code","Takes off","Used","Given away","Last day","Status",""],l.map(c=>`<tr><td><b>${e2(c.code)}</b></td><td>${c.percent?c.percent+"%":money(c.amount)}${c.min_sub?"<br><small>from "+money(c.min_sub)+"</small>":""}</td><td>${c.used} of ${c.max_uses}</td><td>${money(c.given)}</td><td>${c.expires_at?day(new Date(new Date(c.expires_at)-864e5)):""}</td><td>${c.active?"On":"Off"}</td><td><button class="btn sm o" data-ap="dcset:${e2(c.code)}:${c.active?0:1}">${c.active?"Turn off":"Turn on"}</button></td></tr>`),"No codes yet."))},
  resale(d){if(!d)return "";const P=d.pickups||[],I=d.items||[],ps={booked:"Booked",collected:"Collected",received:"At hub",closed:"Finished",cancelled:"Cancelled"},is={received:"Received",inspected:"Inspected",listed:"On sale",rejected:"Not accepted",returned:"Returned"};
   const age=t=>Math.floor((Date.now()-new Date(t))/864e5),btn=(a,l)=>`<button class="btn sm o" data-ap="${a}">${l}</button>`;
   return box(`Pickups (${P.length})`,table(["Seller","Pickup","Items","Status",""],P.map(p=>`<tr><td><b>${e2(p.email)}</b><br><small>${e2(p.phone)}</small></td><td>${e2(p.city)}, ${e2(p.address)}<br><small>${e2(p.slot)}</small></td><td>${p.items} (${p.bags} bags)<br><small>${e2(p.category)}</small></td><td>${ps[p.status]||e2(p.status)}</td><td>${p.status=="cancelled"?"":(p.status=="booked"?btn("mrpick:"+p.id+":collected","Collected"):"")+btn("mradd:"+p.id,"Add item")+(p.status=="closed"?"":btn("mrpick:"+p.id+":closed","Finish"))}</td></tr>`),"No pickups yet."))+
   box(`Items (${I.length})`,table(["Seller","Item","Status","Days","Sale","Seller share",""],I.map(i=>`<tr><td>${e2(i.email)}</td><td><b>${e2(i.title)}</b>${i.note?"<br><small>"+e2(i.note)+"</small>":""}${i.listing_id?"<br><small>Listing "+i.listing_id+"</small>":""}</td><td>${is[i.status]||e2(i.status)}</td><td>${age(i.received_at)}</td><td>${i.sold_price?money(i.sold_price):""}</td><td>${i.paid_at?"Paid "+money(i.paid_amount):i.share?money(i.share):""}</td><td>${i.paid_at?"":(i.share?btn("mrpaid:"+i.id,"Record payout"):btn("mrit:"+i.id+":inspected","Inspected")+btn("mrit:"+i.id+":listed","On sale")+btn("mrit:"+i.id+":rejected","Reject")+btn("mrit:"+i.id+":returned","Returned"))}</td></tr>`),"No items received yet."))},
  cases(l){if(!l)return "";return box(`Support and disputes (${l.filter(c=>c.status=="open").length} open)`,table(["From","About","Message","Reply","Status",""],l.map(c=>`<tr><td><b>${e2(c.email)}</b><br><small>${day(c.created_at)}</small></td><td>${c.kind=="dispute"?"Order "+e2(c.order_ref):"Question"}</td><td>${e2(c.body)}</td><td>${e2(c.reply)}</td><td>${e2(c.status)}</td><td><button class="btn sm o" data-ap="case:${c.id}:open">Reply</button> <button class="btn sm o" data-ap="case:${c.id}:resolved">Resolve</button> <button class="btn sm o" data-ap="case:${c.id}:rejected">Close</button></td></tr>`),"No requests yet."))},
  crm(d){if(!d)return "";const P=CRM.p,now=Date.now(),days=t=>t?(now-new Date(t))/864e5:Infinity;
   const kinds={note:"Note",followup:"Follow-up",ticket:"Support ticket"};
   const entry=e=>`<tr><td>${day(e.created_at)}</td><td>${kinds[e.kind]||e2(e.kind)}</td><td>${e2(e.body)}</td><td>${e.due?day(e.due):""}</td><td>${e.kind=="note"?"":`<button class="btn sm o" data-ap="${e.done_at?"crmopen":"crmdone"}:${e.id}">${e.done_at?"Reopen":"Done"}</button>`}</td></tr>`;
   const person=P?box(e2(P.email),`<div class="aprow"><button class="btn sm o" data-ap="crmclose:">Close</button><button class="btn sm o" data-ap="mailto:${e2(P.email)}">Write email</button></div>
    <p class="sub">As a seller: ${(P.listings||[]).map(x=>`${x.n} ${e2(x.status)}`).join(", ")||"no listings"}; ${P.sales||0} item(s) sold.</p>`+
    table(["Order","Total","Payment","Date"],(P.orders||[]).map(o=>`<tr><td>${e2(o.ref)}</td><td>${money(o.total)}</td><td>${e2(o.pay_status)}</td><td>${day(o.created_at)}</td></tr>`),"No orders.")+
    `<div class="apform"><label class="f"><span>Add</span><select id="crm_kind"><option value="note">Note</option><option value="followup">Follow-up</option><option value="ticket">Support ticket</option></select></label>${field("crm_body","Details","What happened or what to do","")}${field("crm_due","Due date (optional)","","","date")}</div><div class="aprow"><button class="btn p" data-ap="crmadd:${e2(P.id)}">Save</button></div>`+
    table(["Added","Type","Details","Due",""],(P.entries||[]).map(entry),"No notes yet.")):"";
   const open=box(`Open follow-ups and tickets (${(d.open||[]).length})`,table(["Customer","Type","Details","Due",""],(d.open||[]).map(e=>`<tr><td><button class="btn sm o" data-ap="crmsee:${e2(e.user_id)}">${e2(e.email)}</button></td><td>${kinds[e.kind]||e2(e.kind)}</td><td>${e2(e.body)}</td><td>${e.due?day(e.due):""}</td><td><button class="btn sm o" data-ap="crmdone:${e.id}">Done</button></td></tr>`),"Nothing waiting."));
   const segs=c=>["all",c.seller?"sellers":"",c.orders>0?"buyers":"never",c.orders>1?"repeat":"",c.orders>0&&days(c.last_order)>60?"quiet":"",days(c.created_at)<30?"new":""].filter(Boolean).join(" ");
   const people=box(`People (${(d.people||[]).length})`,`<div class="aprow"><select id="crm_seg" aria-label="Group">${[["all","Everyone"],["new","New in 30 days"],["buyers","Have bought"],["repeat","Bought more than once"],["quiet","Bought, but not in 60 days"],["never","Never bought"],["sellers","Sellers"]].map(x=>`<option value="${x[0]}">${x[1]}</option>`).join("")}</select></div>`+finder("Find by email")+
    table(["Email","Joined","Orders","Paid","Notes",""],(d.people||[]).map(c=>`<tr data-seg="${segs(c)}"><td><b>${e2(c.email)}</b></td><td>${day(c.created_at)}</td><td>${c.orders}</td><td>${money(c.paid)}</td><td>${c.entries}</td><td><button class="btn sm o" data-ap="crmsee:${e2(c.id)}">Open</button></td></tr>`),"No accounts yet."));
   return person+open+people},
  boards(l){if(!l)return "";const names=[...new Set(l.map(r=>r.board))];
   return `<div class="aprow"><button class="btn sm o" data-ap="boardcsv:">Download all</button></div>`+(names.map(n=>box(e2(n),table(["Measure","Count","Amount"],l.filter(r=>r.board===n).map(r=>`<tr><td>${e2(r.label)}</td><td>${Number(r.n||0).toLocaleString("en-PK")}</td><td>${r.money==null?"":money(r.money)}</td></tr>`),""))).join("")||`<p class="sub apempty">Nothing to show yet.</p>`)+box("SEO",`<p class="sub apempty">Search figures are not collected on this site. They come from Google Search Console.</p>`)},
  customers(l){if(!l)return "";return box(`Customers (${l.length})`,finder("Find by email")+`<div class="aprow"><button class="btn sm o" data-ap="custcsv:">Download list</button></div>`+
   table(["Email","Joined","Orders","Paid","Last order","Type"],l.map(c=>`<tr><td><b>${e2(c.email)}</b></td><td>${day(c.created_at)}</td><td>${c.orders}</td><td>${money(c.paid)}</td><td>${day(c.last_order)}</td><td><span class="chip ${c.seller?"mint":"sz"}">${c.seller?"Seller":"Buyer"}</span></td></tr>`),"No customers yet."))},
  checks(l){if(!l)return "";return box(`Money checks (${l.length})`,table(["What to look at","Where","Detail","Amount"],l.map(x=>`<tr><td><b>${e2(x.issue)}</b></td><td>${e2(x.ref)}</td><td>${e2(x.detail)}</td><td>${money(x.amount)}</td></tr>`),"Everything adds up. Nothing to check."))},
  audit(l){if(!l)return "";return box(`Audit trail (${l.length})`,finder("Find by person, action or item")+`<div class="aprow"><button class="btn sm o" data-ap="auditcsv:">Download</button></div>`+
   table(["When","Who","Action","Item","Note"],l.map(a=>`<tr><td>${a.created_at?new Date(a.created_at).toLocaleString("en-GB"):""}</td><td>${e2(a.who)}</td><td><b>${e2(a.action)}</b></td><td>${e2(a.target)}</td><td>${e2(a.note)}</td></tr>`),"Nothing recorded yet."))},
  approvals(q){if(!q)return "";const L=q.listings||[];
   const cards=L.map(l=>{const d=l.data||{},img=(d.imgs&&d.imgs[0])||d.img||"";return `<article class="apcard">${/^(https:\/\/|data:image\/)/.test(img)?`<img src="${e2(img)}" alt="" loading="lazy">`:`<div class="apnoimg">No photo</div>`}<div><b>${e2(d.t||"Untitled")}</b><p class="sub">${e2(l.shop)} · Rs ${Number(l.price||0).toLocaleString("en-PK")} · ${e2(d.c)} · ${e2(d.s)}</p><p class="apdesc">${e2(d.desc)}</p><div class="aprow"><button class="btn sm p" data-ap="ok:${l.id}">Approve</button><button class="btn sm o" data-ap="no:${l.id}">Reject</button></div></div></article>`}).join("");
   const more=[["apps","Seller applications",(q.applications||[]).length],["kyc","Identity checks",(q.kyc||[]).length],["payouts","Cash outs",(q.payouts||[]).length]];
   return `<div class="adq">${more.map(x=>`<button class="adqi ${x[2]?"hot":""}" data-sat="${x[0]}"><b>${x[2]}</b><span>${x[1]}</span></button>`).join("")}</div>`+box(`Listings waiting (${L.length})`,L.length?`<div class="apgrid">${cards}</div>`:`<p class="sub apempty">No listings are waiting.</p>`)},
  sellers(l){if(!l)return "";return box(`Sellers (${l.length})`,`<input id="ap_find" class="apfind" type="search" placeholder="Find a shop, city or email" aria-label="Find a seller">`+
   table(["Shop","Contact","City","Live","Sold","Status",""],l.map(s=>`<tr><td><b>${e2(s.shop)}</b></td><td>${e2(s.email)}<br><small>${e2(s.whatsapp||s.phone)}</small></td><td>${e2(s.city)}</td><td>${s.live}</td><td>${s.sold}</td><td><span class="chip ${s.active?"mint":"sz"}">${s.active?"Active":"Off"}</span></td><td class="aprow">${wa(s.whatsapp||s.phone,"Hello "+s.shop+", this is ONE OF A KIND.")}<button class="btn sm o" data-ap="mailto:${e2(s.email)}">Email</button><button class="btn sm o" data-ap="${s.active?"off":"on"}:${e2(s.user_id)}">${s.active?"Suspend":"Restore"}</button></td></tr>`),"No sellers yet."))},
  invites(l){return box("Invite a seller",`<div class="apform">${field("iv_name","Name or shop","e.g. Maryam Vintage","")}${field("iv_wa","WhatsApp number","+92 3xx xxxxxxx","","tel")}${field("iv_em","Email (optional, sends the invitation)","name@example.com","","email")}</div><div class="aprow"><button class="btn p" data-ap="invite:">Create invitation</button><a class="btn o" href="invitations.html">Design an invitation card</a></div>`)+
   box("Recent invitations",table(["Name","Code","Sent","Status",""],(l||[]).map(i=>`<tr><td><b>${e2(i.name)}</b><br><small>${e2(i.email||i.whatsapp)}</small></td><td><code>${e2(i.code)}</code></td><td>${day(i.created_at)}</td><td><span class="chip ${i.used?"mint":"sz"}">${i.used?"Joined":"Waiting"}</span></td><td class="aprow">${i.used?"":wa(i.whatsapp,inviteText(i))}<button class="btn sm o" data-ap="copy:${e2(i.code)}">Copy code</button></td></tr>`),"No invitations yet."))},
  mail(l){return box("Write an email",`<div class="apform"><label class="f"><span>Send to</span><select id="ml_aud">${[["","One address"],["sellers","All sellers"],["subscribers","Newsletter subscribers"],["members","All members"]].map(x=>`<option value="${x[0]}">${x[1]}</option>`).join("")}</select></label>${field("ml_to","Email address (for one address)","name@example.com",AP.to,"email")}<label class="f"><span>Start from</span><select id="ml_tpl"><option value="">Blank</option><option value="welcome">Welcome</option><option value="photos">Improve photos</option><option value="news">New arrivals</option></select></label></div>${field("ml_sub","Subject","",AP.subject)}<label class="f"><span>Message</span><textarea id="ml_body" rows="7" maxlength="4000">${e2(AP.body)}</textarea></label><button class="btn p" data-ap="send:">Send email</button><p class="sub">Sent from info@oneofakindretro.com; replies from sellers go to seller@. Emails leave in small batches every 2 minutes, up to 300 people per send.</p>`)+
   box("Sent and waiting",table(["When","To","Subject","Status"],(l||[]).map(m=>`<tr><td>${day(m.at)}</td><td>${e2(m.email)}</td><td>${e2(m.title)}${m.error?`<br><small class="aperr">${e2(m.error)}</small>`:""}</td><td><span class="chip ${m.status=="sent"?"mint":m.status=="failed"?"flw":"sz"}">${e2(m.status)}</span></td></tr>`),"Nothing sent yet."))+
   box("Read incoming mail",`<p class="sub">info@ and inquiry@ arrive in the info@ mailbox. seller@, sellercentral@ and sales@ arrive in the sales@ mailbox.</p><a class="btn o" target="_blank" rel="noopener" href="https://mail.hostinger.com">Open webmail</a>`)},
  subs(l){l=l||[];return box(`Subscribers (${l.length})`,`<div class="aprow"><button class="btn sm o" data-ap="csv:">Download list</button><button class="btn sm o" data-ap="newsto:">Email all subscribers</button></div>`+table(["Email","Joined",""],l.map(s=>`<tr><td>${e2(s.email)}</td><td>${day(s.created_at)}</td><td><button class="btn sm o" data-ap="unsub:${e2(s.email)}">Remove</button></td></tr>`),"No subscribers yet."))},
  tools(){return `<div class="aptools">${[["inventory.html","Inventory","Every piece, locations and QR codes"],["shipping-labels.html","Shipping labels","Print labels and mark parcels shipped"],["finance.html","Finance","Sales, fees and totals"],["accounts.html","Accounts","Payment accounts and ledger"],["marketing.html","Promote","Boosts, price drops and business cards"],["emails.html","Email templates","Ready-made messages"],["invitations.html","Invitation cards","Design and download cards"],["newsletter.html","Newsletter page","The public sign-up page"],["seller-central.html","Seller Central","See what sellers see"]].map(x=>`<a href="${x[0]}"><b>${x[1]}</b><span>${x[2]}</span></a>`).join("")}</div>`}};

 const body0=saBody;
 saBody=function(){const t=SA.tab;if(!page[t])return body0();if(!SA.d)return `<div class="adsk"><i></i><i></i><i></i></div>`;return page[t](SA.d.v)};

 const run=async(fn,args,ok)=>{const{data,error}=await CLOUD.sb.rpc(fn,args);if(error){toast(why(error));return null}toast(typeof ok=="function"?ok(data):ok);return data===null?true:data};
 const reload=()=>{SA.d=null;saLoad();redraw()};
 const go=tab=>{SA.tab=tab;reload()};
 const val=id=>(($(id)||{}).value||"").trim();
 const click0=VIEWS.sadmin.click;
 VIEWS.sadmin.click=async function(e,a){
  const b=e.target.closest("[data-ap]");if(!b)return click0&&click0.call(this,e,a);
  const s=b.dataset.ap,i=s.indexOf(":"),act=s.slice(0,i),id=s.slice(i+1);if(b.disabled)return;
  if(act=="mradd"){const n=prompt("Item received. Short name:");if(n&&n.trim()&&await run("admin_mr_add_v1",{p_pickup:+id,p_title:n.trim()},"Item added"))reload();return}
  if(act=="mrpick"){const[p,st]=id.split(":");if(await run("admin_mr_pickup_v1",{p_id:+p,p_status:st},"Updated"))reload();return}
  if(act=="mrit"){const[p,st]=id.split(":");let listing=null,note=null;
   if(st=="listed"){const x=prompt("Listing number of the piece now on sale:");if(!x)return;listing=+x;if(!(listing>0)){toast("Type the listing number");return}}
   else{const x=prompt("Note for the seller (condition or reason). Leave empty for none.","");if(x===null)return;note=x.trim()||null}
   if(await run("admin_mr_item_v1",{p_id:+p,p_status:st,p_note:note,p_listing:listing},"Updated"))reload();return}
  if(act=="mrpaid"){if(confirm("Have you already sent the seller their share? This only records it; no money moves.")&&await run("admin_mr_paid_v1",{p_id:+id},"Payout recorded"))reload();return}
  if(act=="case"){const[p,st]=id.split(":");const x=prompt("Reply the customer will see:","");if(x===null)return;
   if(await run("admin_case_set_v1",{p_id:+p,p_status:st,p_reply:x.trim()||null},"Saved"))reload();return}
  if(act=="dcadd"){const n=i=>val(i)===""?null:Math.round(+val(i)),code=val("dc_code").toUpperCase(),pct=n("dc_pct"),amt=n("dc_amt");
   if(!/^[A-Z0-9]{4,20}$/.test(code)){toast("Use 4 to 20 letters or numbers for the code");return}
   if((pct===null)==(amt===null)){toast("Fill percent or rupees, one of them");return}
   if(await run("admin_discount_add_v1",{p_code:code,p_percent:pct,p_amount:amt,p_min:n("dc_min")||0,p_uses:n("dc_uses")||100,p_expires:val("dc_exp")||null},"Code created"))reload();return}
  if(act=="dcset"){const[c,on]=id.split(":");if(await run("admin_discount_set_v1",{p_code:c,p_active:on=="1"},"Saved"))reload();return}
  if(act=="stadd"){const em=val("st_em");if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)){toast("Type their email");return}
   const r=await CLOUD.sb.rpc("admin_staff_add_v1",{p_email:em});if(r.error)return toast(why(r.error));if(!r.data){toast("No account with that email yet. Ask them to sign in once.");return}toast("Staff access given");return reload()}
  if(act=="stset"){const[u,on]=id.split(":");if(await run("admin_staff_set_v1",{p_user:u,p_active:on=="1"},"Saved"))reload();return}
  if(act=="cpadd"){const name=val("cp_name"),sub=val("cp_sub"),body=val("cp_body");
   if(name.length<2||!sub||!body){toast("Add a name, a subject and a message");return}
   if(await run("admin_campaign_add_v1",{p_name:name,p_audience:val("cp_aud"),p_subject:sub,p_body:body,p_link:val("cp_link"),p_code:val("cp_code")},"Saved. Send yourself a test first."))reload();return}
  if(act=="cptest"){await run("admin_campaign_send_v1",{p_id:+id,p_test:true},"Test email queued to you");return}
  if(act=="cpsend"){const[cid,n]=id.split(":");if(!confirm(`Email this campaign to ${Math.min(+n,300)} people now? It cannot be undone.`))return;
   if(await run("admin_campaign_send_v1",{p_id:+cid,p_test:false},k=>k?`${k} emails queued`:"Nobody left to send to"))reload();return}
  if(act=="cpstop"){const em=val("cp_stop");if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)){toast("Type their email");return}if(await run("admin_optout_v1",{p_email:em},"Stopped"))reload();return}
  if(act=="crmclose"){CRM.p=null;return redraw()}
  if(act=="crmsee"){const r=await CLOUD.sb.rpc("admin_crm_person_v1",{p_user:id});if(r.error)return toast(why(r.error));CRM.p=r.data;return redraw()}
  if(act=="crmadd"||act=="crmdone"||act=="crmopen"){
   let ok;
   if(act=="crmadd"){const body=val("crm_body");if(!body){toast("Write the details first");return}
    b.disabled=true;ok=await run("admin_crm_add_v1",{p_user:id,p_kind:val("crm_kind"),p_body:body,p_due:val("crm_due")||null},"Saved")}
   else{b.disabled=true;ok=await run("admin_crm_done_v1",{p_id:+id,p_done:act=="crmdone"},act=="crmdone"?"Marked done":"Reopened")}
   b.disabled=false;if(!ok)return;
   if(CRM.p){const r=await CLOUD.sb.rpc("admin_crm_person_v1",{p_user:CRM.p.id});if(!r.error)CRM.p=r.data}
   return reload()}
  if(act=="boardcsv")return saveCsv("dashboards.csv",[["Dashboard","Measure","Count","Amount PKR"],...((SA.d&&SA.d.v)||[]).map(r=>[r.board,r.label,r.n,r.money])]);
  if(act=="custcsv")return saveCsv("customers.csv",[["Email","Joined","Orders","Paid PKR","Last order","Seller"],...((SA.d&&SA.d.v)||[]).map(c=>[c.email,c.created_at,c.orders,c.paid,c.last_order,c.seller?"yes":"no"])]);
  if(act=="auditcsv")return saveCsv("audit-trail.csv",[["When","Who","Action","Item","Note"],...((SA.d&&SA.d.v)||[]).map(a=>[a.created_at,a.who,a.action,a.target,a.note])]);
  if(act=="mailto"){AP.to=id;return go("mail")}
  if(act=="newsto"){go("mail");setTimeout(()=>{const x=$("ml_aud");if(x)x.value="subscribers"},900);return}
  if(act=="copy")return navigator.clipboard.writeText(id).then(()=>toast("Code copied"),()=>toast("Copy blocked. Select the code instead."));
  if(act=="csv"){const rows=["email,joined",...((SA.d&&SA.d.v)||[]).map(x=>`"${String(x.email).replace(/^[=+\-@]/,"'$&").replace(/"/g,'""')}",${x.created_at}`)];const u=URL.createObjectURL(new Blob([rows.join("\n")],{type:"text/csv"})),l=document.createElement("a");l.href=u;l.download="subscribers.csv";l.click();setTimeout(()=>URL.revokeObjectURL(u),2000);return}
  b.disabled=true;
  try{
   if(act=="ok"){if(await run("admin_review_listing",{lid:+id,ok:true},"Listing approved"))reload()}
   else if(act=="no"){const r=prompt("Why is it rejected? The seller sees this.");if(r&&r.trim()&&await run("admin_review_listing",{lid:+id,ok:false,why:r.trim()},"Listing rejected"))reload()}
   else if(act=="off"){const r=prompt("Why is this seller suspended?");if(r&&r.trim()&&await run("admin_set_seller",{target:id,active:false,why:r.trim()},"Seller suspended"))reload()}
   else if(act=="on"){if(await run("admin_set_seller",{target:id,active:true},"Seller restored"))reload()}
   else if(act=="invite"){const name=val("iv_name"),num=val("iv_wa"),em=val("iv_em");if(name.length<2||(!digits(num)&&!em)){toast("Add a name and a WhatsApp number or email");return}
    const code=await run("admin_invite",{p_name:name,p_whatsapp:digits(num)||null,p_email:em||null},c=>"Invitation created: "+c);if(code){reload()}}
   else if(act=="send"){const aud=val("ml_aud"),to=aud||val("ml_to"),sub=val("ml_sub"),txt=val("ml_body");if(!to||(!aud&&!to.includes("@"))||!sub||!txt){toast("Add who it is for, a subject and a message");return}
    if(aud&&!confirm("Send this email to "+$("ml_aud").selectedOptions[0].text.toLowerCase()+"?"))return;
    const n=await run("admin_send_mail",{p_to:to,p_subject:sub,p_body:txt},n=>n?`${n} email${n==1?"":"s"} queued`:"Nobody to send to yet");if(n){AP.to=AP.subject=AP.body="";reload()}}
   else if(act=="unsub"){if(confirm("Remove "+id+" from the newsletter?")&&await run("admin_subscribers",{p_remove:id},"Removed"))reload()}
  }finally{b.disabled=false}};

 const filterRows=root=>{const q=((root.querySelector("#ap_find")||{}).value||"").toLowerCase(),g=(root.querySelector("#crm_seg")||{}).value||"all";root.querySelectorAll("tbody tr").forEach(r=>r.hidden=!r.textContent.toLowerCase().includes(q)||(g!="all"&&!(" "+r.dataset.seg+" ").includes(" "+g+" ")))};
 const change0=VIEWS.sadmin.change;
 VIEWS.sadmin.change=async function(e,a){if(e.target.id=="crm_seg"){filterRows(e.target.closest(".apbox"));return}if(e.target.id=="ml_tpl"){const t=TPL[e.target.value]||["",""];$("ml_sub").value=AP.subject=t[0];$("ml_body").value=AP.body=t[1];return}return change0&&change0.call(this,e,a)};
 const input0=VIEWS.sadmin.input;
 VIEWS.sadmin.input=function(e){const t=e.target;
  if(t.id=="ap_find"){filterRows(t.parentNode);return}
  if(t.id=="ml_to")AP.to=t.value;else if(t.id=="ml_sub")AP.subject=t.value;else if(t.id=="ml_body")AP.body=t.value;
  return input0&&input0.call(this,e)};
 redraw();
})();
