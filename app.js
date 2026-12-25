const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const KEY = "shadow-studio-pwa-v1"; // Preserve existing V1.8/V1.9 browser data.
const stages = ["Brief","Research","Script","Storyboard","Assets","Edit","Render","Quality check","Delivery"];
let mode = "director", projects = [], events = [], currentProjectId = null;
let settings = { defaultMode: "director" };
function save() { localStorage.setItem(KEY, JSON.stringify({mode, projects, events, settings})); }
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY) || "{}");
    mode = d.mode || "director";
    projects = Array.isArray(d.projects) ? d.projects : [
      {id:crypto.randomUUID(),title:"Can You Survive Under the Deep Sea?",format:"long",stage:4,progress:45,status:"Needs review"},
      {id:crypto.randomUUID(),title:"What If the Moon Suddenly Disappeared?",format:"short",stage:8,progress:88,status:"QC review"}
    ];
    events = Array.isArray(d.events) ? d.events : [{text:"Studio workspace initialized",time:"Just now"}];
    settings = {...settings, ...(d.settings || {})};
  } catch(e) { projects=[]; events=[]; }
}
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function toast(t) {
  const el=$("#toast"); el.textContent=t; el.classList.add("show");
  setTimeout(()=>el.classList.remove("show"),2400);
}
function log(text) {
  events.unshift({text,time:new Date().toLocaleString()});
  events=events.slice(0,50); save(); renderEvents();
}
function setView(name) {
  const map={dashboard:"#dashboardView",project:"#projectView",activity:"#activityView",settings:"#settingsView"};
  Object.entries(map).forEach(([k,sel])=>$(sel).hidden=k!==name);
  $$(".nav-item").forEach(b=>b.classList.toggle("selected", name!=="project" && b.dataset.view===name));
  window.scrollTo({top:0,behavior:"smooth"});
}
function renderMode() {
  $$(".mode").forEach(b=>b.classList.toggle("active",b.dataset.mode===mode));
  $("#modeNote").textContent = mode==="director"
    ? "Director mode: stages pause for your approval. Final publishing always stays with you."
    : "Autopilot mode: the local tracker can advance without Director approval. Real provider tasks are not connected yet.";
}
function renderProjects() {
  $("#projects").innerHTML = projects.length ? projects.map(p=>`
    <article class="project">
      <button class="project-open" data-open="${escapeHtml(p.id)}" aria-label="Open ${escapeHtml(p.title)}">
        <div class="project-top"><div><h3>${escapeHtml(p.title)}</h3><div class="meta">${p.format==="short"?"SHORT · 9:16":"LONG · 16:9"} · ${stages[p.stage]||"Brief"}</div></div><span class="tag">${escapeHtml(p.status)}</span></div>
        <div class="progress-row"><span>Pipeline progress</span><b>${Number(p.progress)||0}%</b></div>
        <div class="bar"><span style="width:${Math.max(0,Math.min(100,Number(p.progress)||0))}%"></span></div>
        <div class="stage">Current stage: ${stages[p.stage]||"Brief"}</div>
        <span class="open-hint">Open workspace →</span>
      </button>
    </article>`).join("") : `<div class="panel muted">No projects yet. Create your first production.</div>`;
}
function renderEvents() {
  $("#activityList").innerHTML=events.map(e=>`<div class="feed">${escapeHtml(e.text)}<small>${escapeHtml(e.time)}</small></div>`).join("");
  $("#emptyActivity").hidden=events.length>0;
}
function openProject(id) {
  const p=projects.find(x=>x.id===id); if(!p) return;
  currentProjectId=id;
  let controls = "";
  if (mode==="director" && p.status==="Awaiting approval") {
    controls = '<button id="approveStage" class="primary wide">Approve current stage</button><button id="requestChanges" class="secondary wide">Request changes</button>';
  } else if (mode==="director" && p.status==="Changes requested") {
    controls = '<button id="resubmitStage" class="primary wide">Resubmit for approval</button>';
  } else {
    controls = '<button id="advanceStage" class="primary wide">'+(mode==="autopilot"?"Advance stage (Autopilot)":"Submit stage for approval")+'</button>';
  }
  $("#projectWorkspace").innerHTML=`
    <div class="page-heading"><p class="eyebrow">${p.format==="short"?"SHORT · 9:16":"LONG · 16:9"}</p><h1>${escapeHtml(p.title)}</h1><p class="muted">Project workspace · saved in this browser</p></div>
    <section class="panel"><div class="section-head"><div><p class="eyebrow">CURRENT STATUS</p><h2>${escapeHtml(p.status)}</h2></div><span class="tag">${Number(p.progress)||0}%</span></div>
      <div class="bar large"><span style="width:${Math.max(0,Math.min(100,Number(p.progress)||0))}%"></span></div>
      <p class="note">Current stage: <b>${stages[p.stage]||"Brief"}</b></p>
    </section>
    <section class="panel"><p class="eyebrow">PRODUCTION PIPELINE</p><h2>Stages</h2>
      <div class="stage-list">${stages.map((s,i)=>`<div class="stage-item ${i<p.stage?"done":i===p.stage?"current":""}"><span class="stage-mark">${i<p.stage?"✓":i+1}</span><div><b>${s}</b><small>${i<p.stage?"Previously completed":i===p.stage?"Current stage":"Not started"}</small></div></div>`).join("")}</div>
    </section>
    <section class="panel"><p class="eyebrow">WORKSPACE ACTIONS</p><h2>Project controls</h2>
      <p class="muted">These controls update the local project tracker. They do not generate video or call AI services yet.</p>
      <div class="action-group">${controls}<button id="renameProject" class="secondary wide">Rename project</button></div>
      ${p.status==="Changes requested"?'<p class="action-note">Changes were requested. After making the required changes outside this demo tracker, resubmit this stage for approval.</p>':''}
    </section>`;
  const approveButton=$("#approveStage");
  if(approveButton) approveButton.addEventListener("click",()=>{
    const project=projects.find(x=>x.id===id); if(!project) return;
    project.status="Approved"; save(); log(`Approved current stage: ${project.title}`);
    openProject(id); toast("Stage approved. You can now advance the tracker.");
  });
  const requestButton=$("#requestChanges");
  if(requestButton) requestButton.addEventListener("click",()=>{
    const project=projects.find(x=>x.id===id); if(!project) return;
    project.status="Changes requested"; save(); log(`Changes requested: ${project.title}`);
    openProject(id); toast("Changes requested. Stage remains in place.");
  });
  const resubmitButton=$("#resubmitStage");
  if(resubmitButton) resubmitButton.addEventListener("click",()=>{
    const project=projects.find(x=>x.id===id); if(!project) return;
    project.status="Awaiting approval"; save(); log(`Stage resubmitted for approval: ${project.title}`);
    openProject(id); toast("Stage resubmitted for approval.");
  });
  const advanceButton=$("#advanceStage");
  if(advanceButton) advanceButton.addEventListener("click",()=>advanceProject(id));
  $("#renameProject").addEventListener("click",()=>renameProject(id));
  setView("project");
}
function advanceProject(id) {
  const p=projects.find(x=>x.id===id); if(!p) return;
  if(p.stage>=8){toast("Delivery stage reached. Publishing is not connected.");return;}
  if(mode==="director") {
    if(p.status==="Approved") {
      p.stage++; p.progress=Math.round(p.stage/8*100);
      p.status=p.stage===8?"Ready for delivery":"In progress";
      save(); log(`Approved stage advanced: ${p.title} → ${stages[p.stage]}`);
      openProject(id); toast("Approved stage advanced in local tracker."); return;
    }
    p.status="Awaiting approval"; save(); openProject(id);
    toast("Director gate: review this stage first."); log(`Approval required: ${p.title}`); return;
  }
  p.stage++; p.progress=Math.round(p.stage/8*100);
  p.status=p.stage===8?"Ready for delivery":"In progress";
  save(); log(`Autopilot tracker advanced: ${p.title} → ${stages[p.stage]}`);
  openProject(id); toast("Autopilot advanced the local tracker.");
}
function renameProject(id) {
  const p=projects.find(x=>x.id===id); if(!p) return;
  const next=prompt("Enter the new project title:",p.title);
  if(next===null) return;
  if(!next.trim()){toast("Project title cannot be empty.");return;}
  p.title=next.trim().slice(0,80); save(); log(`Renamed project: ${p.title}`); openProject(id);
}
$$(".mode").forEach(b=>b.addEventListener("click",()=>{mode=b.dataset.mode;save();renderMode();log(`Mode changed to ${mode}`);if(currentProjectId)openProject(currentProjectId);}));
$("#newProject").addEventListener("click",()=>{$("#modal").hidden=false;$("#projectTitle").focus();});
$("#closeModal").addEventListener("click",()=>$("#modal").hidden=true);
$("#createProject").addEventListener("click",()=>{
  const title=$("#projectTitle").value.trim(); if(!title){toast("Enter a project title first.");return;}
  const format=$("#projectFormat").value;
  const p={id:crypto.randomUUID(),title,format,stage:0,progress:0,status:"Draft"};
  projects.unshift(p); $("#projectTitle").value=""; $("#modal").hidden=true;
  save(); renderProjects(); log(`Created project: ${title}`); toast("Project created in this browser.");
});
$("#projects").addEventListener("click",e=>{const b=e.target.closest("[data-open]");if(b)openProject(b.dataset.open);});
$("#modal").addEventListener("click",e=>{if(e.target.id==="modal")$("#modal").hidden=true;});
$$(".nav-item").forEach(b=>b.addEventListener("click",()=>{
  const v=b.dataset.view; setView(v);
  if(v==="activity")renderEvents();
  if(v==="settings")$("#defaultMode").value=settings.defaultMode||"director";
}));
$$("[data-go='dashboard']").forEach(b=>b.addEventListener("click",()=>setView("dashboard")));
$("#homeBtn").addEventListener("click",()=>setView("dashboard"));
$("#defaultMode").addEventListener("change",e=>{settings.defaultMode=e.target.value;mode=e.target.value;save();renderMode();toast("Default mode saved.");log(`Default mode set to ${mode}`);});
$("#exportData").addEventListener("click",()=>{
  const blob=new Blob([JSON.stringify({mode,projects,events,settings},null,2)],{type:"application/json"});
  const url=URL.createObjectURL(blob); const a=document.createElement("a");a.href=url;a.download="shadow-studio-project-data.json";a.click();URL.revokeObjectURL(url);
  toast("Project data export prepared.");
});
function render(){renderMode();renderProjects();renderEvents();$("#defaultMode").value=settings.defaultMode||"director";}
load();render();setView("dashboard");
if("serviceWorker" in navigator && location.protocol.startsWith("http"))navigator.serviceWorker.register("./sw.js").catch(()=>{});
let deferredPrompt;
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredPrompt=e;$("#installBtn").hidden=false;});
$("#installBtn").addEventListener("click",async()=>{if(!deferredPrompt)return;deferredPrompt.prompt();deferredPrompt=null;$("#installBtn").hidden=true;});
