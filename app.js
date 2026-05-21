const STORE_KEY = "nolen_estimates_app_v1";

const money = n => Number(n || 0).toLocaleString("en-US",{style:"currency",currency:"USD"});
const pct = n => `${(Number(n||0)*100).toFixed(1)}%`;
const todayISO = () => new Date().toISOString().slice(0,10);

const seedData = {
  settings:{ company:"NOLEN SOLUTIONS LLC", location:"Long Island, NY", phone:"(631) 555-0199", email:"info@nolensolutions.com", website:"www.nolensolutions.com", taxRate:.08625, defaultMarkup:.25, defaultDeposit:.40, laborRate:95 },
  clients:[
    {id:"C-001", name:"John Smith", company:"JS Build Co.", phone:"(305) 555-0101", email:"john.smith@jsbuild.com", location:"Miami, FL", status:"Active"},
    {id:"C-002", name:"Maria Lopez", company:"Lopez Services", phone:"(786) 555-0188", email:"maria.lopez@lopezsvc.com", location:"Hialeah, FL", status:"Active"},
    {id:"C-003", name:"Carlos Rivera", company:"Rivera Construction", phone:"(305) 555-0144", email:"c.rivera@riveraconstruc.com", location:"Doral, FL", status:"Active"},
    {id:"C-004", name:"Grace Church", company:"GC Properties", phone:"(954) 555-0220", email:"grace@gcproperties.com", location:"Fort Lauderdale, FL", status:"Active"},
    {id:"C-005", name:"Daniel Torres", company:"Torres Investments", phone:"(786) 555-0303", email:"daniel.torres@torresinv.com", location:"Coral Gables, FL", status:"Inactive"}
  ],
  services:[
    {id:"SVC-001", type:"Servicio", name:"Diagnostic Visit", category:"HVAC", cost:75, markup:.25, unit:"Visita", active:true},
    {id:"SVC-002", type:"Servicio", name:"Mini Split Install", category:"HVAC", cost:1320, markup:.25, unit:"Servicio", active:true},
    {id:"SVC-003", type:"Servicio", name:"Heating Tune-Up", category:"Heating", cost:100, markup:.25, unit:"Servicio", active:true},
    {id:"SVC-004", type:"Servicio", name:"AC Maintenance", category:"Cooling", cost:80, markup:.25, unit:"Servicio", active:true},
    {id:"SVC-005", type:"Servicio", name:"Drywall + Paint", category:"Construction", cost:784, markup:.25, unit:"Servicio", active:true}
  ],
  materials:[
    {id:"MAT-001", type:"Material", name:"Thermostat", category:"HVAC", cost:85, markup:.25, unit:"Unidad", stock:18, active:true},
    {id:"MAT-002", type:"Material", name:"Copper Tubing (1/4 in)", category:"HVAC", cost:3.2, markup:.25, unit:"Pie", stock:250, active:true},
    {id:"MAT-003", type:"Material", name:"Air Filter (20x20x1)", category:"HVAC", cost:6, markup:.25, unit:"Unidad", stock:42, active:true},
    {id:"MAT-004", type:"Material", name:"Wall Bracket (Mini Split)", category:"HVAC", cost:28, markup:.25, unit:"Unidad", stock:15, active:true}
  ],
  estimates:[
    {id:"EST-1001", date:"2026-05-01", client:"John Smith", category:"HVAC", project:"Mini Split Install", subtotal:1850, tax:159.56, discount:0, total:2009.56, deposit:803.82, balance:1205.74, status:"Approved", notes:"Deposit received"},
    {id:"EST-1002", date:"2026-05-04", client:"Maria Lopez", category:"Cooling", project:"AC Maintenance", subtotal:420, tax:36.23, discount:20, total:436.23, deposit:174.49, balance:261.74, status:"Sent", notes:"Follow up"},
    {id:"EST-1003", date:"2026-05-07", client:"Carlos Rivera", category:"Construction", project:"Drywall + Paint", subtotal:2350, tax:202.69, discount:100, total:2452.69, deposit:981.08, balance:1471.61, status:"Draft", notes:"Needs measurement"},
    {id:"EST-1004", date:"2026-05-10", client:"Grace Church", category:"Heating", project:"Heating Tune-Up", subtotal:620, tax:53.48, discount:0, total:673.48, deposit:269.39, balance:404.09, status:"Paid", notes:"Completed"},
    {id:"EST-1005", date:"2026-05-13", client:"Maria Lopez", category:"HVAC", project:"Diagnostic + Repair", subtotal:780, tax:67.28, discount:0, total:847.28, deposit:338.91, balance:508.37, status:"Rejected", notes:"Price concern"}
  ],
  invoices:[
    {id:"INV-1001", estimateId:"EST-1001", date:"2026-05-01", client:"John Smith", project:"Mini Split Install", total:2009.56, balance:1205.74, status:"Approved"},
    {id:"INV-1004", estimateId:"EST-1004", date:"2026-05-10", client:"Grace Church", project:"Heating Tune-Up", total:673.48, balance:404.09, status:"Paid"}
  ],
  currentEstimate:{
    id:"EST-1006", date:todayISO(), status:"Draft", client:"John Smith", category:"HVAC", project:"Nuevo sistema HVAC", taxRate:.08625, depositRate:.40, discount:0,
    items:[
      {type:"Servicio", id:"SVC-001", description:"Diagnostic Visit", unit:"ea", qty:1, price:150, notes:"Evaluación inicial", include:true},
      {type:"Servicio", id:"SVC-002", description:"Mini Split Install", unit:"ea", qty:2, price:750, notes:"Instalación completa", include:true},
      {type:"Material", id:"MAT-002", description:"Copper Line Set 1/4 - 3/8 (25ft)", unit:"ft", qty:2, price:9.5, notes:"Línea de cobre", include:true},
      {type:"Material", id:"MAT-004", description:"Wall Bracket (Outdoor Unit)", unit:"ea", qty:2, price:45, notes:"Soporte exterior", include:true}
    ]
  }
};

let db = load();
let activeScreen = "dashboard";
let selectedClient = db.clients[0]?.name || "";
let activeCatalogTab = "services";

function load(){
  const raw = localStorage.getItem(STORE_KEY);
  if(!raw){ localStorage.setItem(STORE_KEY, JSON.stringify(seedData)); return structuredClone(seedData); }
  try { return JSON.parse(raw); } catch { return structuredClone(seedData); }
}
function save(){ localStorage.setItem(STORE_KEY, JSON.stringify(db)); render(activeScreen); }
function calcEstimate(est=db.currentEstimate){
  const subtotal = est.items.filter(i=>i.include).reduce((s,i)=>s + Number(i.qty||0)*Number(i.price||0),0);
  const discount = Number(est.discount || 0);
  const tax = Math.max(0, subtotal - discount) * Number(est.taxRate || db.settings.taxRate);
  const total = Math.max(0, subtotal - discount) + tax;
  const deposit = total * Number(est.depositRate || db.settings.defaultDeposit);
  const balance = total - deposit;
  return {subtotal,tax,total,deposit,balance,discount};
}
function nextNum(prefix, arr){
  const nums = arr.map(x=>Number(String(x.id||"").replace(prefix+"-",""))).filter(Boolean);
  return `${prefix}-${Math.max(1000,...nums)+1}`;
}
function statusBadge(status){ return `<span class="status ${status}">${status}</span>`; }

const titles = {
  dashboard:["NOLEN SOLUTIONS · Dashboard de Estimados","Control visual de ventas, estado de estimados y balance pendiente"],
  estimator:["NOLEN SOLUTIONS · Sistema de Estimados","Crear / editar estimado"],
  clients:["NOLEN SOLUTIONS · Base de Clientes","Registro, búsqueda y edición de clientes"],
  catalog:["NOLEN SOLUTIONS · Catálogo de Servicios y Materiales","Precios, costos y markup automatizado"],
  estimates:["NOLEN SOLUTIONS · Historial de Estimados","Consulta, edición y seguimiento de propuestas"],
  invoice:["NOLEN SOLUTIONS · Invoice Formal","Documento listo para enviar al cliente"],
  invoices:["NOLEN SOLUTIONS · Invoices","Control de facturas generadas y balances"],
  settings:["NOLEN SOLUTIONS · Configuración","Datos de empresa, tax, markup y depósito"]
};

document.querySelectorAll(".nav-item").forEach(btn=>{
  btn.addEventListener("click",()=>{ activeScreen=btn.dataset.screen; render(activeScreen); });
});
document.getElementById("exportDataBtn").addEventListener("click", exportData);
document.getElementById("importDataInput").addEventListener("change", importData);

let deferredPrompt;
window.addEventListener("beforeinstallprompt", e=>{
  e.preventDefault(); deferredPrompt=e; document.getElementById("installBtn").hidden=false;
});
document.getElementById("installBtn").addEventListener("click", async()=>{
  if(deferredPrompt){ deferredPrompt.prompt(); deferredPrompt=null; document.getElementById("installBtn").hidden=true; }
});

function render(screen="dashboard"){
  activeScreen=screen;
  document.querySelectorAll(".screen").forEach(s=>s.classList.remove("active"));
  document.getElementById(screen).classList.add("active");
  document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.screen===screen));
  document.getElementById("screenTitle").textContent=titles[screen][0];
  document.getElementById("screenSubtitle").textContent=titles[screen][1];
  const fn = {dashboard:renderDashboard,estimator:renderEstimator,clients:renderClients,catalog:renderCatalog,estimates:renderEstimates,invoice:renderInvoice,invoices:renderInvoices,settings:renderSettings}[screen];
  fn();
}

function renderDashboard(){
  const el=document.getElementById("dashboard");
  const total=db.estimates.reduce((s,e)=>s+Number(e.total||0),0);
  const balance=db.estimates.reduce((s,e)=>s+Number(e.balance||0),0);
  const approved=db.estimates.filter(e=>e.status==="Approved").length;
  const approval = db.estimates.length ? approved/db.estimates.length : 0;
  const statusList=["Draft","Sent","Approved","Rejected","Paid"];
  const cats=[...new Set(db.estimates.map(e=>e.category))];
  el.innerHTML=`
    <div class="grid kpi-grid">
      <div class="card kpi"><div class="icon">▤</div><div><h3>Total Estimados</h3><strong>${db.estimates.length}</strong><small>Este periodo</small></div></div>
      <div class="card kpi tan"><div class="icon">$</div><div><h3>Valor Total</h3><strong>${money(total)}</strong><small>Total estimado</small></div></div>
      <div class="card kpi green"><div class="icon">✓</div><div><h3>Aprobados</h3><strong>${approved}</strong><small>${pct(approval)} del total</small></div></div>
      <div class="card kpi tan"><div class="icon">▣</div><div><h3>Pendiente Cobro</h3><strong>${money(balance)}</strong><small>Balance pendiente</small></div></div>
      <div class="card kpi"><div class="icon">↗</div><div><h3>Tasa Aprobación</h3><strong>${pct(approval)}</strong><small>Aprobados / Total</small></div></div>
    </div>
    <div class="grid two-col">
      <div class="card">
        <h3 class="section-title">Resumen por Estado</h3>
        <div class="chart-list">
          ${statusList.map(st=>{
            const count=db.estimates.filter(e=>e.status===st).length;
            const w=db.estimates.length? count/db.estimates.length*100:0;
            return `<div class="bar-row"><strong>${st}</strong><div class="bar-bg"><div class="bar ${st==='Sent'?'tan':st==='Approved'||st==='Paid'?'green':st==='Rejected'?'red':''}" style="width:${w}%"></div></div><span>${count} · ${w.toFixed(0)}%</span></div>`
          }).join("")}
        </div>
      </div>
      <div class="card">
        <h3 class="section-title">Resumen por Categoría</h3>
        <div class="chart-list">
          ${cats.map((cat,i)=>{
            const val=db.estimates.filter(e=>e.category===cat).reduce((s,e)=>s+Number(e.total||0),0);
            const w=total? val/total*100:0;
            return `<div class="bar-row"><strong>${cat}</strong><div class="bar-bg"><div class="bar ${i==1?'tan':i==2?'green':i==3?'red':''}" style="width:${w}%"></div></div><span>${money(val)}</span></div>`
          }).join("")}
        </div>
      </div>
    </div>
    <div class="card" style="margin-top:18px">
      <h3 class="section-title">Estimados Recientes</h3>
      ${estimateTable(db.estimates.slice().reverse().slice(0,8))}
    </div>`;
}

function estimateTable(rows){
  return `<div class="table-wrap"><table><thead><tr><th>Estimate #</th><th>Fecha</th><th>Cliente</th><th>Categoría</th><th>Proyecto</th><th>Total</th><th>Balance</th><th>Status</th></tr></thead><tbody>
    ${rows.map(e=>`<tr><td><strong>${e.id}</strong></td><td>${e.date}</td><td>${e.client}</td><td>${e.category}</td><td>${e.project}</td><td>${money(e.total)}</td><td>${money(e.balance)}</td><td>${statusBadge(e.status)}</td></tr>`).join("")}
  </tbody></table></div>`;
}

function renderEstimator(){
  const el=document.getElementById("estimator"); const e=db.currentEstimate; const c=calcEstimate(e);
  el.innerHTML=`
  <div class="grid main-col">
    <div class="card">
      <div class="form-grid">
        <div class="field"><label>Estimate #</label><input id="est_id" value="${e.id}"></div>
        <div class="field"><label>Fecha</label><input id="est_date" type="date" value="${e.date}"></div>
        <div class="field"><label>Status</label><select id="est_status">${["Draft","Sent","Approved","Rejected","Paid"].map(s=>`<option ${e.status===s?"selected":""}>${s}</option>`).join("")}</select></div>
        <div class="field"><label>Cliente</label><select id="est_client">${db.clients.map(x=>`<option ${e.client===x.name?"selected":""}>${x.name}</option>`).join("")}</select></div>
        <div class="field"><label>Categoría</label><select id="est_category">${["HVAC","Heating","Cooling","Construction","Service Call","Maintenance"].map(s=>`<option ${e.category===s?"selected":""}>${s}</option>`).join("")}</select></div>
        <div class="field"><label>Proyecto</label><input id="est_project" value="${e.project}"></div>
        <div class="field"><label>Tax Rate (%)</label><input id="est_tax" type="number" step=".001" value="${(e.taxRate*100).toFixed(3)}"></div>
        <div class="field"><label>Depósito (%)</label><input id="est_deposit" type="number" step="1" value="${(e.depositRate*100).toFixed(0)}"></div>
        <div class="field"><label>Descuento ($)</label><input id="est_discount" type="number" step=".01" value="${e.discount}"></div>
      </div>
      <div class="actions-row">
        <button class="primary" onclick="saveCurrentEstimate()">Guardar estimado</button>
        <button class="ghost" onclick="newEstimate()">Nuevo estimado</button>
        <button class="success" onclick="generateInvoice()">Generar Invoice Formal</button>
      </div>
    </div>
    <div class="card">
      <h3 class="section-title">Resumen automático</h3>
      <div class="summary-row"><span>Subtotal</span><strong>${money(c.subtotal)}</strong></div>
      <div class="summary-row"><span>Tax (${(e.taxRate*100).toFixed(3)}%)</span><strong>${money(c.tax)}</strong></div>
      <div class="summary-row"><span>Descuento</span><strong>-${money(c.discount)}</strong></div>
      <div class="summary-row big"><span>Total estimado</span><strong>${money(c.total)}</strong></div>
      <div class="summary-row"><span>Depósito (${(e.depositRate*100).toFixed(0)}%)</span><strong>${money(c.deposit)}</strong></div>
      <div class="summary-row final"><span>Balance pendiente</span><strong>${money(c.balance)}</strong></div>
      <div class="actions-row"><button class="primary" onclick="generateInvoice()">Generar Invoice</button><button class="ghost" onclick="goInvoicePrint()">Exportar PDF</button></div>
    </div>
  </div>
  <div class="card" style="margin-top:18px">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:14px">
      <h3 class="section-title" style="margin:0">Detalle de Items</h3>
      <button class="ghost" onclick="addItem()">+ Agregar Item</button>
    </div>
    <div class="table-wrap"><table><thead><tr><th>Tipo</th><th>ID</th><th>Descripción</th><th>Unidad</th><th>Cant.</th><th>Precio Unit.</th><th>Total</th><th>Notas</th><th>Incluir</th><th></th></tr></thead><tbody>
      ${e.items.map((i,idx)=>`<tr>
        <td><select onchange="updateItem(${idx},'type',this.value)"><option ${i.type==='Servicio'?'selected':''}>Servicio</option><option ${i.type==='Material'?'selected':''}>Material</option></select></td>
        <td><input value="${i.id}" onchange="updateItem(${idx},'id',this.value)"></td>
        <td><input value="${i.description}" onchange="updateItem(${idx},'description',this.value)"></td>
        <td><input value="${i.unit}" onchange="updateItem(${idx},'unit',this.value)"></td>
        <td><input type="number" step=".01" value="${i.qty}" onchange="updateItem(${idx},'qty',this.value)"></td>
        <td><input type="number" step=".01" value="${i.price}" onchange="updateItem(${idx},'price',this.value)"></td>
        <td><strong>${money(Number(i.qty||0)*Number(i.price||0))}</strong></td>
        <td><input value="${i.notes||''}" onchange="updateItem(${idx},'notes',this.value)"></td>
        <td><input type="checkbox" ${i.include?'checked':''} onchange="updateItem(${idx},'include',this.checked)"></td>
        <td><button class="danger" onclick="deleteItem(${idx})">×</button></td>
      </tr>`).join("")}
    </tbody></table></div>
  </div>`;
  ["est_id","est_date","est_status","est_client","est_category","est_project","est_tax","est_deposit","est_discount"].forEach(id=>{
    document.getElementById(id).addEventListener("change", updateEstimateHeader);
  });
}
function updateEstimateHeader(){
  Object.assign(db.currentEstimate,{
    id:document.getElementById("est_id").value,
    date:document.getElementById("est_date").value,
    status:document.getElementById("est_status").value,
    client:document.getElementById("est_client").value,
    category:document.getElementById("est_category").value,
    project:document.getElementById("est_project").value,
    taxRate:Number(document.getElementById("est_tax").value)/100,
    depositRate:Number(document.getElementById("est_deposit").value)/100,
    discount:Number(document.getElementById("est_discount").value||0)
  });
  save();
}
function updateItem(idx,key,value){
  if(["qty","price"].includes(key)) value=Number(value||0);
  db.currentEstimate.items[idx][key]=value; save();
}
function addItem(){ db.currentEstimate.items.push({type:"Servicio",id:"",description:"",unit:"ea",qty:1,price:0,notes:"",include:true}); save(); }
function deleteItem(idx){ db.currentEstimate.items.splice(idx,1); save(); }
function saveCurrentEstimate(){
  updateEstimateHeader();
  const c=calcEstimate();
  const e={id:db.currentEstimate.id,date:db.currentEstimate.date,client:db.currentEstimate.client,category:db.currentEstimate.category,project:db.currentEstimate.project,subtotal:c.subtotal,tax:c.tax,discount:c.discount,total:c.total,deposit:c.deposit,balance:c.balance,status:db.currentEstimate.status,notes:""};
  const idx=db.estimates.findIndex(x=>x.id===e.id);
  if(idx>=0) db.estimates[idx]=e; else db.estimates.push(e);
  localStorage.setItem(STORE_KEY, JSON.stringify(db)); alert("Estimado guardado correctamente.");
  render("estimates");
}
function newEstimate(){
  db.currentEstimate={id:nextNum("EST",db.estimates),date:todayISO(),status:"Draft",client:db.clients[0]?.name||"",category:"HVAC",project:"Nuevo proyecto",taxRate:db.settings.taxRate,depositRate:db.settings.defaultDeposit,discount:0,items:[]}; save();
}
function generateInvoice(){
  saveCurrentEstimate();
  const id=db.currentEstimate.id.replace("EST","INV");
  const c=calcEstimate();
  const inv={id, estimateId:db.currentEstimate.id,date:todayISO(),client:db.currentEstimate.client,project:db.currentEstimate.project,total:c.total,balance:c.balance,status:"Sent"};
  const idx=db.invoices.findIndex(x=>x.id===id); if(idx>=0) db.invoices[idx]=inv; else db.invoices.push(inv);
  localStorage.setItem(STORE_KEY, JSON.stringify(db)); render("invoice");
}
function goInvoicePrint(){ render("invoice"); setTimeout(()=>window.print(),250); }

function renderClients(){
  const el=document.getElementById("clients");
  const client=db.clients.find(c=>c.name===selectedClient)||db.clients[0]||{};
  el.innerHTML=`<div class="grid kpi-grid" style="grid-template-columns:repeat(4,1fr)">
    <div class="card kpi"><div class="icon">👥</div><div><h3>Total Clientes</h3><strong>${db.clients.length}</strong><small>Todos los clientes</small></div></div>
    <div class="card kpi green"><div class="icon">✓</div><div><h3>Clientes Activos</h3><strong>${db.clients.filter(c=>c.status==="Active").length}</strong><small>Activos</small></div></div>
    <div class="card kpi tan"><div class="icon">▣</div><div><h3>Proyectos en Curso</h3><strong>${db.estimates.filter(e=>["Draft","Sent","Approved"].includes(e.status)).length}</strong><small>Estimados abiertos</small></div></div>
    <div class="card kpi"><div class="icon">$</div><div><h3>Ingresos Asociados</h3><strong>${money(db.invoices.reduce((s,i)=>s+i.total,0))}</strong><small>Total facturado</small></div></div>
  </div>
  <div class="grid main-col">
    <div class="card"><div style="display:flex;justify-content:space-between;margin-bottom:14px"><h3 class="section-title">Lista de Clientes</h3><button class="primary" onclick="openClientModal()">+ Nuevo Cliente</button></div>
      <div class="table-wrap"><table><thead><tr><th>Cliente</th><th>Empresa</th><th>Teléfono</th><th>Email</th><th>Ubicación</th><th>Status</th></tr></thead><tbody>
      ${db.clients.map(c=>`<tr onclick="selectedClient='${c.name}';renderClients()" style="cursor:pointer"><td><strong>${c.name}</strong></td><td>${c.company}</td><td>${c.phone}</td><td>${c.email}</td><td>${c.location}</td><td>${c.status}</td></tr>`).join("")}</tbody></table></div>
    </div>
    <div class="card"><h3 class="section-title">Perfil de Cliente</h3>
      <h2>${client.name||"Cliente"}</h2><p>${client.company||""}</p><br>
      <div class="summary-row"><span>Teléfono</span><strong>${client.phone||""}</strong></div>
      <div class="summary-row"><span>Email</span><strong>${client.email||""}</strong></div>
      <div class="summary-row"><span>Ubicación</span><strong>${client.location||""}</strong></div>
      <div class="summary-row"><span>Total Estimados</span><strong>${db.estimates.filter(e=>e.client===client.name).length}</strong></div>
      <div class="summary-row"><span>Total Facturado</span><strong>${money(db.invoices.filter(i=>i.client===client.name).reduce((s,i)=>s+i.total,0))}</strong></div>
    </div>
  </div>`;
}

function renderCatalog(){
  const el=document.getElementById("catalog"); const items=activeCatalogTab==="services"?db.services:db.materials;
  el.innerHTML=`<div style="display:flex;justify-content:space-between;gap:12px;margin-bottom:18px;flex-wrap:wrap"><div class="pill-tabs">
    <button class="${activeCatalogTab==='services'?'active':''}" onclick="activeCatalogTab='services';renderCatalog()">Servicios</button>
    <button class="${activeCatalogTab==='materials'?'active':''}" onclick="activeCatalogTab='materials';renderCatalog()">Materiales</button>
  </div><button class="primary" onclick="openCatalogModal()">+ Agregar ítem</button></div>
  <div class="grid main-col">
    <div class="card"><h3 class="section-title">Catálogo de ${activeCatalogTab==='services'?'Servicios':'Materiales'}</h3>${catalogTable(items,activeCatalogTab)}</div>
    <div class="card"><h3 class="section-title">Resumen del Catálogo</h3>
      <div class="grid two-col"><div class="card"><h3>Default Markup</h3><strong style="font-size:32px">${pct(db.settings.defaultMarkup)}</strong></div><div class="card"><h3>Labor Rate</h3><strong style="font-size:32px">${money(db.settings.laborRate)}/hr</strong></div></div>
      <br><p>Los precios de venta se calculan automáticamente según el markup configurado.</p>
    </div>
  </div>`;
}
function catalogTable(items,type){
  return `<div class="table-wrap"><table><thead><tr><th>ID</th><th>Nombre</th><th>Categoría</th><th>Costo</th><th>Markup</th><th>Precio Venta</th><th>Unidad</th><th>Status</th></tr></thead><tbody>
  ${items.map(i=>`<tr><td>${i.id}</td><td><strong>${i.name}</strong></td><td>${i.category}</td><td>${money(i.cost)}</td><td>${pct(i.markup)}</td><td>${money(i.cost*(1+i.markup))}</td><td>${i.unit}</td><td><span class="status Approved">Activo</span></td></tr>`).join("")}</tbody></table></div>`;
}

function renderEstimates(){
  document.getElementById("estimates").innerHTML=`<div class="card"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px"><h3 class="section-title">Historial de Estimados</h3><button class="primary" onclick="render('estimator')">+ Nuevo Estimado</button></div>${estimateTable(db.estimates)}</div>`;
}
function renderInvoices(){
  document.getElementById("invoices").innerHTML=`<div class="card"><h3 class="section-title">Facturas generadas</h3><div class="table-wrap"><table><thead><tr><th>Invoice #</th><th>Estimate #</th><th>Fecha</th><th>Cliente</th><th>Proyecto</th><th>Total</th><th>Balance</th><th>Status</th></tr></thead><tbody>${db.invoices.map(i=>`<tr><td><strong>${i.id}</strong></td><td>${i.estimateId}</td><td>${i.date}</td><td>${i.client}</td><td>${i.project}</td><td>${money(i.total)}</td><td>${money(i.balance)}</td><td>${statusBadge(i.status)}</td></tr>`).join("")}</tbody></table></div></div>`;
}

function renderInvoice(){
  const e=db.currentEstimate; const c=calcEstimate(e); const client=db.clients.find(x=>x.name===e.client)||{};
  const invId=e.id.replace("EST","INV");
  document.getElementById("invoice").innerHTML=`<div class="grid main-col"><div class="invoice-paper">
    <div class="invoice-head"><div><div class="invoice-logo">NOLEN</div><div class="invoice-logo-sub">— SOLUTIONS —</div><br><strong>${db.settings.company}</strong><p>${db.settings.location}<br>${db.settings.phone}<br>${db.settings.email}<br>${db.settings.website}</p></div>
    <div class="invoice-meta"><div><span>Invoice #</span><strong>${invId}</strong></div><div><span>Estimate Ref.</span><strong>${e.id}</strong></div><div><span>Fecha de emisión</span><strong>${todayISO()}</strong></div><div><span>Estatus</span>${statusBadge("Sent")}</div></div></div>
    <div class="invoice-head"><div><span class="muted">Facturar a</span><h3>${client.name||e.client}</h3><p>${client.company||""}<br>${client.location||""}<br>${client.email||""}<br>${client.phone||""}</p></div><div><div class="invoice-meta"><div><span>Proyecto</span><strong>${e.project}</strong></div><div><span>Categoría</span><strong>${e.category}</strong></div><div><span>Términos</span><strong>Due upon receipt</strong></div></div></div></div>
    <div class="table-wrap"><table><thead><tr><th>#</th><th>Descripción</th><th>Cantidad</th><th>Unidad</th><th>Precio Unitario</th><th>Total</th></tr></thead><tbody>${e.items.filter(i=>i.include).map((i,idx)=>`<tr><td>${idx+1}</td><td><strong>${i.description}</strong><br><span class="muted">${i.notes||""}</span></td><td>${i.qty}</td><td>${i.unit}</td><td>${money(i.price)}</td><td>${money(i.qty*i.price)}</td></tr>`).join("")}</tbody></table></div>
    <div class="invoice-total-box"><div class="summary-row"><span>Subtotal</span><strong>${money(c.subtotal)}</strong></div><div class="summary-row"><span>Tax</span><strong>${money(c.tax)}</strong></div><div class="summary-row"><span>Descuento</span><strong>-${money(c.discount)}</strong></div><div class="summary-row final"><span>Total</span><strong>${money(c.total)}</strong></div><div class="summary-row"><span>Depósito</span><strong>-${money(c.deposit)}</strong></div><div class="summary-row big"><span>Balance Pendiente</span><strong>${money(c.balance)}</strong></div></div>
    <br><p>Gracias por confiar en NOLEN SOLUTIONS.</p></div>
    <div class="card no-print"><h3 class="section-title">Flujo de automatización</h3><button class="primary" onclick="window.print()" style="width:100%">Generar PDF / Imprimir</button><br><br><button class="success" onclick="generateInvoice()" style="width:100%">Guardar en Invoices</button><br><br><button class="ghost" onclick="location.href='mailto:${client.email||''}?subject=Invoice ${invId} - NOLEN SOLUTIONS&body=Hola ${e.client}, adjunto el invoice ${invId} de NOLEN SOLUTIONS.'" style="width:100%">Enviar al cliente</button></div></div>`;
}

function renderSettings(){
  const s=db.settings;
  document.getElementById("settings").innerHTML=`<div class="card"><h3 class="section-title">Configuración General</h3><div class="form-grid">
    ${[
      ["company","Company Name"],["location","Location"],["phone","Phone"],["email","Email"],["website","Website"]
    ].map(([k,l])=>`<div class="field"><label>${l}</label><input id="set_${k}" value="${s[k]||""}"></div>`).join("")}
    <div class="field"><label>Tax Rate (%)</label><input id="set_taxRate" type="number" step=".001" value="${(s.taxRate*100).toFixed(3)}"></div>
    <div class="field"><label>Default Markup (%)</label><input id="set_defaultMarkup" type="number" step="1" value="${(s.defaultMarkup*100).toFixed(0)}"></div>
    <div class="field"><label>Default Deposit (%)</label><input id="set_defaultDeposit" type="number" step="1" value="${(s.defaultDeposit*100).toFixed(0)}"></div>
    <div class="field"><label>Labor Rate</label><input id="set_laborRate" type="number" step=".01" value="${s.laborRate}"></div>
  </div><div class="actions-row"><button class="primary" onclick="saveSettings()">Guardar Configuración</button><button class="danger" onclick="resetApp()">Resetear demo</button></div></div>`;
}
function saveSettings(){
  ["company","location","phone","email","website"].forEach(k=>db.settings[k]=document.getElementById("set_"+k).value);
  db.settings.taxRate=Number(document.getElementById("set_taxRate").value)/100;
  db.settings.defaultMarkup=Number(document.getElementById("set_defaultMarkup").value)/100;
  db.settings.defaultDeposit=Number(document.getElementById("set_defaultDeposit").value)/100;
  db.settings.laborRate=Number(document.getElementById("set_laborRate").value);
  save();
}
function resetApp(){ if(confirm("¿Resetear todos los datos de demo?")){ localStorage.setItem(STORE_KEY,JSON.stringify(seedData)); db=load(); render("dashboard"); } }

function openClientModal(){
  showModal("Nuevo Cliente", `<div class="form-grid"><div class="field"><label>Nombre</label><input id="mc_name"></div><div class="field"><label>Empresa</label><input id="mc_company"></div><div class="field"><label>Teléfono</label><input id="mc_phone"></div><div class="field"><label>Email</label><input id="mc_email"></div><div class="field"><label>Ubicación</label><input id="mc_location"></div></div><br><button class="primary" onclick="addClientFromModal()">Guardar cliente</button>`);
}
function addClientFromModal(){
  db.clients.push({id:`C-${String(db.clients.length+1).padStart(3,"0")}`,name:mc_name.value,company:mc_company.value,phone:mc_phone.value,email:mc_email.value,location:mc_location.value,status:"Active"});
  closeModal(); save();
}
function openCatalogModal(){
  showModal("Agregar ítem", `<div class="form-grid"><div class="field"><label>ID</label><input id="mi_id"></div><div class="field"><label>Nombre</label><input id="mi_name"></div><div class="field"><label>Categoría</label><input id="mi_category" value="HVAC"></div><div class="field"><label>Costo</label><input id="mi_cost" type="number" value="0"></div><div class="field"><label>Markup (%)</label><input id="mi_markup" type="number" value="${db.settings.defaultMarkup*100}"></div><div class="field"><label>Unidad</label><input id="mi_unit" value="Unidad"></div></div><br><button class="primary" onclick="addCatalogFromModal()">Guardar ítem</button>`);
}
function addCatalogFromModal(){
  const arr=activeCatalogTab==="services"?db.services:db.materials;
  arr.push({id:mi_id.value,name:mi_name.value,category:mi_category.value,cost:Number(mi_cost.value),markup:Number(mi_markup.value)/100,unit:mi_unit.value,type:activeCatalogTab==="services"?"Servicio":"Material",stock:0,active:true});
  closeModal(); save();
}
function showModal(title,body){
  const tpl=document.getElementById("modalTemplate").content.cloneNode(true);
  tpl.getElementById("modalTitle").textContent=title; tpl.getElementById("modalBody").innerHTML=body;
  document.body.append(tpl); document.getElementById("closeModal").onclick=closeModal;
}
function closeModal(){ document.querySelector(".modal-backdrop")?.remove(); }

function exportData(){
  const blob=new Blob([JSON.stringify(db,null,2)],{type:"application/json"});
  const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download=`nolen-data-${todayISO()}.json`; a.click();
}
function importData(e){
  const file=e.target.files[0]; if(!file)return;
  const reader=new FileReader(); reader.onload=()=>{try{db=JSON.parse(reader.result); localStorage.setItem(STORE_KEY,JSON.stringify(db)); render(activeScreen); alert("Datos importados.");}catch{alert("Archivo inválido.");}}; reader.readAsText(file);
}
if("serviceWorker" in navigator){ navigator.serviceWorker.register("sw.js"); }
render("dashboard");