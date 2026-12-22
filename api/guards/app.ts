import type { VercelRequest, VercelResponse } from '@vercel/node'
import { loadBranchLoginOptionsHtml } from '../_lib/branch-login-options.js'
import { hodLoginHtml, otpLoginHtml, otpLoginScript } from '../_lib/embedded-otp.js'

/**
 * Agile Guards portal — recovered from production (Wage Slip + ICC included).
 * Live HTML restored Dec 2026; login shell still uses shared OTP helpers.
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  const url = new URL(req.url ?? '/', 'https://www.agilegroup-digital.co.in')
  const isMgmt =
    url.searchParams.get('portal') === 'management' ||
    url.searchParams.get('suite_role') === 'management'
  const otpRole = isMgmt ? 'management' : 'staff'
  const otpScript = otpLoginScript('guards', 'Agile Guards', otpRole)
  const loginHtml = isMgmt
    ? otpLoginHtml(
        'Agile Guards — Management',
        'Director / Admin — sign in with your @agilegroup.co.in email.',
      )
    : hodLoginHtml(
        'Agile Guards — HOD Portal',
        'Select your branch (Mumbai, Chennai, Kochi, …), then email PIN (morning) or branch password',
        await loadBranchLoginOptionsHtml('guards'),
      )
  // Prefer recovered live OTP (embedded). Shared otpScript kept as fallback inject if marker present.
  let html = PAGE.replace('__GUARDS_LOGIN__', loginHtml)
  if (html.includes('__GUARDS_OTP_SCRIPT__')) html = html.replace('__GUARDS_OTP_SCRIPT__', otpScript)
  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  return res.status(200).send(html)
}

const PAGE = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Agile Guards — HOD / Management Portal</title>
<style>
*{box-sizing:border-box;margin:0;padding:0}html,body{height:100%}body{font-family:'Segoe UI',Arial,sans-serif;background:linear-gradient(160deg,#0b1220,#14224f 50%,#1e3a6e);color:#e2e8f0;font-size:15px}
#login{max-width:420px;margin:0 auto;padding-top:10vh}
.card{background:linear-gradient(180deg,#111a30,#0e1730);border:1px solid #334155;border-radius:14px;padding:24px}
input,select,textarea{width:100%;padding:10px;border:1px solid #334155;border-radius:8px;background:#0b1220;color:#e2e8f0;font-size:15px}
label{display:block;font-size:13px;color:#94a3b8;margin:8px 0 4px;font-weight:600}
.btn{padding:12px 18px;border:none;border-radius:9px;font-weight:700;cursor:pointer;font-size:15px;background:linear-gradient(135deg,#1d4ed8,#1e3a8a);color:#fff;margin-right:6px;margin-top:6px}
.btn:disabled{opacity:.55;cursor:not-allowed}
.gold{background:linear-gradient(135deg,#d97706,#b45309);color:#fff}
.btn-danger{background:transparent;border:1px solid #ef4444;color:#f87171}
.btn-danger:hover{background:rgba(127,29,29,.35);color:#fecaca}
.btn-ol{background:transparent;border:1px solid #334155;color:#94a3b8}.btn-sm{padding:8px 14px;font-size:13px}
.msg{padding:10px;border-radius:8px;font-size:14px;margin-top:10px;display:none}
.hidden{display:none!important}
#shell{display:none;height:100vh}
.side{position:fixed;top:0;left:0;bottom:0;width:280px;background:linear-gradient(180deg,#0c1528,#0a1020);border-right:1px solid #1e3050;overflow-y:auto;display:flex;flex-direction:column}
.brand{padding:16px;text-align:center;border-bottom:1px solid #1e3050}.brand img{height:44px}.brand b{display:block;color:#93c5fd;font-size:15px;margin-top:6px}.brand small{color:#94a3b8;font-size:11px}
.menu{padding:8px;flex:1;overflow-y:auto}.mi{padding:12px 14px;border-radius:10px;color:#94a3b8;cursor:pointer;margin-bottom:4px;border:none;background:transparent;width:100%;text-align:left}
.top-menu{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:6px;padding:12px 18px 0}
.top-menu .mi{margin:0;background:#111a30;border:1px solid #334155}
.mi b{display:block;font-size:15px;color:#e2e8f0}.mi small{display:block;font-size:11px;margin-top:3px;line-height:1.35}
.mi.on{background:linear-gradient(135deg,rgba(29,78,216,.35),rgba(30,58,138,.2));border:1px solid rgba(147,197,253,.4)}.mi.on b{color:#fff}
.logout{padding:14px;border-top:1px solid #1e3050;color:#94a3b8;cursor:pointer;font-size:13px;text-align:center}
.help-links{padding:10px 14px;border-top:1px solid #1e3050;font-size:12px}
.help-links a{display:block;color:#c9a84c;text-decoration:none;padding:7px 0;font-weight:700}
.help-links a:hover{color:#fde68a}
.main{margin-left:280px;min-height:100vh}
.bar{background:#111a30;border-bottom:1px solid #1e3050;padding:14px 18px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px}
.bar h1{font-size:20px;color:#93c5fd}.content{padding:18px;max-width:1100px}
.kgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;margin-bottom:16px}
.kpi{border-radius:12px;padding:14px;border:1px solid #1e3050;background:#111a30}.kpi b{font-size:26px;color:#93c5fd;display:block}.kpi span{font-size:12px;color:#94a3b8}
.panel{background:#111a30;border:1px solid #1e3050;border-radius:12px;padding:16px;margin-bottom:12px}
.panel h3{color:#93c5fd;margin-bottom:10px;font-size:17px}
.tblwrap{overflow-x:auto}table{border-collapse:collapse;width:100%;font-size:13px;min-width:760px}
th,td{border-bottom:1px solid #1e3050;padding:10px 8px;text-align:left;vertical-align:top}th{color:#94a3b8;font-size:11px;text-transform:uppercase}
tr.click{cursor:pointer}tr.click:hover td{background:rgba(29,78,216,.1)}
.badge{display:inline-block;padding:3px 8px;border-radius:8px;font-size:11px;font-weight:700}
.badge.ok{background:rgba(34,197,94,.2);color:#4ade80}.badge.wn{background:rgba(245,158,11,.2);color:#fbbf24}.badge.er{background:rgba(239,68,68,.2);color:#f87171}.badge.inf{background:rgba(59,130,246,.2);color:#93c5fd}
.sla-bar{height:8px;background:#1e3050;border-radius:99px;overflow:hidden;margin-top:4px}.sla-fill{height:100%;background:linear-gradient(90deg,#22c55e,#f59e0b,#ef4444)}
.clock{font-size:11px;color:#94a3b8;line-height:1.4}
.alert{padding:10px 12px;border-radius:8px;margin-bottom:8px;font-size:13px;border-left:4px solid}
.alert.red{background:rgba(127,29,29,.4);border-color:#ef4444}.alert.amber{background:rgba(120,53,15,.4);border-color:#f59e0b}.alert.green{background:rgba(20,83,45,.4);border-color:#4ade80}
.suggest li{margin:6px 0 6px 18px;line-height:1.45;color:#e2e8f0}
.timeline{border-left:3px solid #1e3050;margin:12px 0 0 8px;padding-left:16px}
.tl{margin-bottom:14px}.tl b{color:#93c5fd;font-size:12px;text-transform:uppercase}.tl p{margin:4px 0;font-size:14px}
.page-help{background:#0b1220;border:1px solid #1e3050;border-radius:10px;padding:12px 14px;margin-bottom:14px;color:#94a3b8;font-size:14px}
.page-help b{color:#93c5fd}
.burger{display:none;background:#1d4ed8;color:#fff;border:none;border-radius:8px;padding:8px 12px}
.search-row{display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap}
.search-row input{flex:1;min-width:180px}
.share-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.reg-form .row2{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.dept-bars{margin:4px 0}
.db-row{display:flex;align-items:center;gap:6px;margin:3px 0;font-size:11px}
.db-label{width:68px;color:#94a3b8;flex-shrink:0}
.db-track{flex:1;height:7px;background:#1e3050;border-radius:99px;overflow:hidden}
.db-fill{height:100%;border-radius:99px}
.db-fill.hod{background:#f59e0b}.db-fill.ops{background:#3b82f6}.db-fill.dept{background:#a855f7}
.db-hrs{width:34px;text-align:right;font-weight:600}
.db-delay{color:#93c5fd;font-size:11px;margin-top:3px}
.sla-overall{margin-top:6px}
.sla-overall small{color:#94a3b8;font-size:10px;display:block;margin-bottom:3px}
.pie-wrap{display:flex;flex-wrap:wrap;gap:20px;align-items:flex-start;margin:12px 0}
.pie-chart{width:190px;height:190px;border-radius:50%;flex-shrink:0;border:2px solid #1e3050}
.pie-legend{font-size:13px;flex:1;min-width:180px}
.pie-legend div{margin:6px 0;display:flex;align-items:center;gap:8px}
.pie-dot{width:12px;height:12px;border-radius:3px;flex-shrink:0}
.delay-card{background:#0b1220;border:1px solid #1e3050;border-radius:10px;padding:12px;margin-bottom:10px}
.share-dash{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px;align-items:flex-end}
.share-dash input{max-width:240px;flex:1;min-width:160px}
.status-cell{min-width:240px}
.status-cell label{font-size:11px;color:#b8a0a0;display:block;margin-top:6px}
.status-cell input,.status-cell select{margin:4px 0 6px;width:100%}
.remind-cell{min-width:220px}
.remind-cell label{font-size:11px;color:#b8a0a0;display:block;margin:6px 0 2px}
.remind-cell select{width:100%;min-width:180px;margin-bottom:4px}
.assign-note{display:block;font-size:11px;color:#c4b5fd;margin-top:6px;line-height:1.45}
.assign-note b{color:#e9d5ff;font-weight:600}
.case-card{background:#0b1220;border:1px solid #1e3050;border-radius:12px;padding:14px 16px;margin-bottom:12px;cursor:pointer}
.case-card:hover{border-color:#3b82f6}
.case-card.mismatch{border-color:#ef4444;background:rgba(127,29,29,.12)}
.case-head{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:6px}
.branch-pill{background:rgba(59,130,246,.22);color:#93c5fd;padding:4px 10px;border-radius:8px;font-size:12px;font-weight:700}
.guard-title{font-size:19px;font-weight:700;color:#f8fafc;margin:2px 0 4px}
.guard-banner{font-size:20px;font-weight:800;color:#fff;background:linear-gradient(90deg,#1e40af,#6d28d9);padding:10px 14px;border-radius:8px;margin:0 0 10px;line-height:1.3}
.guard-banner small{display:block;font-size:12px;font-weight:600;color:#e0e7ff;margin-top:4px}
.guard-meta{font-size:12px;color:#94a3b8}
.case-cat{font-size:13px;color:#cbd5e1;margin:8px 0 4px}
.case-foot{margin-top:12px;display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.case-actions{margin-top:12px;padding-top:12px;border-top:1px solid #1e3050}
.case-actions summary{cursor:pointer;color:#93c5fd;font-size:13px;font-weight:600}
.content.mgmt-wide{max-width:1280px}
.reg-form .row2{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.reg-ok{background:rgba(20,83,45,.45);border:1px solid #4ade80;border-radius:10px;padding:14px;margin-top:12px;color:#bbf7d0}
.form-frame{width:100%;min-height:520px;border:1px solid #3d2828;border-radius:10px;background:#fff}

.ws-row{display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end;margin-bottom:10px}
.ws-row>div{min-width:200px;flex:1}
.ws-row>div.ws-btncell{flex:0 0 auto;min-width:0}
.ws-btncell .btn{white-space:nowrap}
.ws-note{color:#94a3b8;font-size:13px;line-height:1.45}
.ws-ok{color:#86efac}.ws-bad{color:#fca5a5}
.ws-pre{white-space:pre-wrap;word-break:break-all;background:#0b1220;border:1px solid #1e3050;border-radius:8px;padding:10px;font-size:13px}
.ws-pop{position:fixed;inset:0;background:rgba(2,6,23,.72);z-index:9999;display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:24px 10px}
.ws-pop-card{background:#111a30;border:1px solid #334155;border-radius:14px;padding:16px;max-width:560px;width:100%;color:#e2e8f0}
.ws-pop-card h3{margin:0 0 8px;color:#93c5fd}
.ws-pick{display:flex;gap:8px;align-items:center;justify-content:space-between;border-bottom:1px solid #1e3050;padding:6px 0}
.wd-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin:0 0 10px}
.wd-head h3{margin:0;font-size:19px}
.wd-kpis{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin:0 0 16px}
.wd-kpi{border-radius:12px;padding:12px 14px;color:#fff;box-shadow:0 4px 14px rgba(0,0,0,.25)}
.wd-kpi b{display:block;font-size:23px;line-height:1.25}
.wd-kpi span{font-size:11px;opacity:.95;text-transform:uppercase;letter-spacing:.05em;font-weight:700}
.wd-kpi small{display:block;font-size:12px;opacity:.9;margin-top:2px}
.wd-br{border-radius:14px;margin:0 0 14px;overflow:hidden;background:rgba(15,26,51,.85);border:1px solid rgba(255,255,255,.08)}
.wd-brh{padding:12px 14px;color:#fff;display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;justify-content:space-between}
.wd-brh h4{margin:0;font-size:18px;color:#fff}
.wd-chips{display:flex;flex-wrap:wrap;gap:6px}
.wd-chip{background:rgba(255,255,255,.22);border-radius:999px;padding:3px 10px;font-size:12px;font-weight:700;color:#fff}
.wd-bars{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:4px 16px;padding:10px 14px 2px}
.wd-bars label{font-size:12px;color:#cbd5e1;display:flex;justify-content:space-between}
.wd-bar{height:9px;border-radius:99px;background:rgba(148,163,184,.25);overflow:hidden;margin:3px 0 8px}
.wd-bar i{display:block;height:100%;border-radius:99px}
.wd-body{padding:0 14px 12px;overflow-x:auto}
.wd-tbl{width:100%;border-collapse:collapse;font-size:13px}
.wd-tbl th{text-align:left;color:#94a3b8;font-weight:600;padding:6px 8px;border-bottom:1px solid rgba(255,255,255,.12)}
.wd-tbl td{padding:7px 8px;border-bottom:1px solid rgba(255,255,255,.06)}
.wd-num{text-align:right;white-space:nowrap}
.wd-pill{display:inline-block;border-radius:99px;padding:2px 9px;font-size:12px;font-weight:700;color:#fff}
.wd-br details{margin-top:8px;font-size:13px;color:#cbd5e1}
.wd-br summary{cursor:pointer;color:#fbbf24;font-weight:700}
.ws-qr{background:#fff;color:#0f172a;border-radius:10px;padding:10px;text-align:center}
.ws-qr img{width:160px;height:160px;display:block;margin:0 auto 6px}
.ws-qb{position:relative;margin:0 auto 6px}
.ws-qb img{width:100%!important;height:auto!important;margin:0!important}
.ws-qr b{display:block;font-size:15px}.ws-qr small{display:block;color:#475569;margin-bottom:6px}


.icc-tabs{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:14px}
.icc-tabs .btn{margin:0}
.icc-tabs .btn.on{background:linear-gradient(135deg,#d97706,#b45309)}
.icc-law h4{color:#fde68a;margin:14px 0 6px;font-size:15px}
.icc-law p,.icc-law li{font-size:14px;line-height:1.6;color:#e2e8f0}
.icc-law ul,.icc-law ol{margin:4px 0 8px 20px}
.icc-law .sec{color:#93c5fd;font-weight:700}
.icc-row2{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.icc-row3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px}
.icc-qr{display:flex;flex-wrap:wrap;gap:18px;align-items:flex-start}
.icc-qr img{width:260px;max-width:100%;background:#fff;border-radius:10px;padding:6px}
.icc-link{font-size:16px;font-weight:700;color:#fde68a;word-break:break-all}
.icc-detail{background:#0b1220;border:1px solid #1e3050;border-radius:10px;padding:12px;margin-top:8px}
.icc-detail textarea{min-height:90px}
.icc-log{font-size:12px;color:#94a3b8;margin:4px 0}.icc-log b{color:#cbd5e1}
.icc-card{background:#0b1220;border:1px solid #1e3050;border-radius:12px;padding:12px 14px;margin:10px 0}
.icc-card-top{display:flex;justify-content:space-between;gap:10px;align-items:flex-start;flex-wrap:wrap}
.icc-track{position:relative;height:14px;background:#1e293b;border-radius:99px;margin:16px 4px 6px}
.icc-track .fill{position:absolute;left:0;top:0;bottom:0;border-radius:99px}
.icc-track i{position:absolute;top:-3px;width:2px;height:20px;background:#fde68a;margin-left:-1px}
.icc-head{font-weight:800;color:#fde68a;font-size:16px;line-height:1.45;margin:10px 0 0}
.icc-end{font-weight:800;color:#fde68a;margin:12px 0 0}
.icc-lines li{margin:10px 0;font-size:16px;line-height:1.5}
.icc-lines input[type=date]{width:auto;display:inline-block;margin:4px 0 0 8px}
.icc-step{border:1px solid #334155;border-radius:10px;padding:8px;background:#0f172a}
.icc-step b{display:block;font-size:13px;color:#fde68a}
.icc-step .due{font-size:12px;color:#94a3b8;margin-top:2px}
.icc-step.on{border-color:#166534}
.icc-step.late{border-color:#b45309}
.icc-step.over{border-color:#b91c1c}
.icc-step input[type=date],.icc-card input[type=date]{width:100%;margin-top:6px}
@media(max-width:700px){.icc-row2,.icc-row3,.icc-steps{grid-template-columns:1fr}}

@media(max-width:900px){
  #shell{height:auto;min-height:100vh}
  .side{display:none}
  .main{margin-left:0}
  .burger{display:none}
  .top-menu{grid-template-columns:1fr 1fr;padding:10px 12px 0}
  .share-grid{grid-template-columns:1fr}
}
</style></head>
<body>
__GUARDS_LOGIN__

<div id="shell">
  <div class="side" id="side">
    <div class="brand"><img src="https://www.agilegroup-digital.co.in/agile-logo.png"><b>Agile Guards</b><small id="sideBranch">HOD Portal</small></div>
    <div class="menu" id="menu"></div>
    <div class="help-links">
      <a href="/mis-admin" id="masterDirLink" style="display:none">🗄 Master Directory</a>
      <a href="/guards/manual" target="_blank">📖 User Guide (HOD &amp; Management)</a>
      <a href="/guards/troubleshooting" target="_blank">🔧 Troubleshooting</a>
    </div>
    <div class="logout" onclick="logout()">⎋ Logout</div>
  </div>
  <div class="main">
    <div class="top-menu" id="topMenu"></div>
    <div class="bar">
      <div><button class="burger" onclick="document.getElementById('side').classList.toggle('open')">☰ Menu</button>
      <h1 id="pageTitle">Branch Dashboard</h1><div id="userLine" style="font-size:13px;color:#b8a0a0"></div></div>
      <button class="btn btn-sm btn-ol" id="refreshBtn" onclick="load(true)">↻ Refresh</button>
    </div>
    <div class="content" id="content">Loading…</div>
  </div>
</div>

<script>

function el(id){return document.getElementById(id);}
var OTP_EMAIL='',OTP_SESSION='',OTP_APP='guards',OTP_ROLE='staff',OTP_STAFF_PIN=true,OTP_BRANCH_ID='',OTP_BRANCH_NAME='',OTP_VISIT_OK=false;
var FALLBACK_BRANCHES=[{"id":"br1","name":"Bangalore","displayName":"Bangalore"},{"id":"br2","name":"Bhopal","displayName":"Bhopal"},{"id":"br3","name":"Chennai","displayName":"Chennai"},{"id":"br4","name":"Corporate Office","displayName":"Corporate Office"},{"id":"br5","name":"Hi-Tech City","displayName":"Hi-Tech City"},{"id":"br6","name":"Hyderabad-A","displayName":"Hyderabad-A"},{"id":"br7","name":"Hyderabad-B","displayName":"Hyderabad-B"},{"id":"br8","name":"Kakinada","displayName":"Kakinada"},{"id":"br9","name":"Kochi","displayName":"Kochi"},{"id":"br10","name":"Mumbai","displayName":"Mumbai"},{"id":"br11","name":"Nellore","displayName":"Nellore"},{"id":"br12","name":"Puducherry","displayName":"Puducherry"},{"id":"br13","name":"Surat","displayName":"Surat"},{"id":"br14","name":"Tada","displayName":"Tada"},{"id":"br15","name":"Tadipatri","displayName":"Tadipatri"},{"id":"br16","name":"Tirupati","displayName":"Tirupati"},{"id":"br17","name":"Training Academy","displayName":"Training Academy"},{"id":"br18","name":"Vijayawada","displayName":"Vijayawada"},{"id":"br19","name":"Visakhapatnam","displayName":"Visakhapatnam"}];
var BRANCH_HINTS={};
function branchDisplayName(b){return (b&&b.displayName)||(b.name+(BRANCH_HINTS[b.id]||''));}
function otpMsg(t,ok){var m=el('msg');if(!m)return;m.style.display='block';m.style.background=ok?'#0a2e1a':'#3a0a0a';m.style.color=ok?'#4ade80':'#ef4444';m.textContent=t;m.scrollIntoView({behavior:'smooth',block:'nearest'});}
function branchHideAll(){
  ['branchLoginMain','branchLoginForgot','otpStepEmail','otpStepPin'].forEach(function(id){var e=el(id);if(e)e.classList.add('hidden');});
}
function branchShowMain(){branchHideAll();var m=el('branchLoginMain');if(m)m.classList.remove('hidden');var from=el('otpEmailBranch')&&el('otpEmailBranch').value||'';var to=el('branchLoginBranch');if(to&&from)to.value=from;var msg=el('msg');if(msg)msg.style.display='none';}
function branchShowForgot(){
  branchHideAll();var f=el('branchLoginForgot');if(!f)return;f.classList.remove('hidden');
  var em=(el('branchLoginEmail')&&el('branchLoginEmail').value||'').trim();
  var br=el('branchLoginBranch')&&el('branchLoginBranch').value||'';
  if(el('branchForgotEmail')&&em)el('branchForgotEmail').value=em;
  if(el('branchForgotBranch')&&br)el('branchForgotBranch').value=br;
  var s2=el('branchForgotStep2');if(s2)s2.classList.add('hidden');
}
function otpReset(){
  OTP_EMAIL='';
  var stepEmail=el('otpStepEmail');if(stepEmail)stepEmail.classList.remove('hidden');
  var stepPin=el('otpStepPin');if(stepPin)stepPin.classList.remove('hidden');
  if(el('otpPin'))el('otpPin').value='';
  var m=el('msg');if(m)m.style.display='none';
}
function branchShowEmailPin(){
  branchHideAll();
  var e=el('otpStepEmail');if(e)e.classList.remove('hidden');
  var p=el('otpStepPin');if(p)p.classList.remove('hidden');
  var em=el('branchLoginEmail')&&el('branchLoginEmail').value||'';
  if(el('otpEmail')&&em)el('otpEmail').value=em;
}
function branchFillSelects(list){
  var keep=branchSelectedId()||OTP_BRANCH_ID||'';
  var sorted=(list||[]).slice().sort(function(a,b){
    return String(branchDisplayName(a)).localeCompare(String(branchDisplayName(b)),'en',{sensitivity:'base'});
  });
  var opts='<option value="">— select branch —</option>'+sorted.map(function(b){return '<option value="'+b.id+'">'+branchDisplayName(b)+'</option>';}).join('');
  ['otpEmailBranch','branchLoginBranch','branchForgotBranch'].forEach(function(id){
    var s=el(id);if(!s)return;
    var cur=(s.value||'').trim()||keep;
    s.innerHTML=opts;
    if(cur) s.value=cur;
  });
}
function branchHasRealOptions(sel){
  if(!sel)return false;
  return Array.prototype.some.call(sel.options,function(o){return String(o.value||'').trim();})&&sel.options.length>1;
}
function branchSelectedId(){
  var a=(el('otpEmailBranch')&&el('otpEmailBranch').value||'').trim();
  var b=(el('branchLoginBranch')&&el('branchLoginBranch').value||'').trim();
  return a||b||OTP_BRANCH_ID||'';
}
function branchLoadList(){
  var sel=el('otpEmailBranch')||el('branchLoginBranch');
  fetch('/api/auth/branch-login',{method:'POST',credentials:'include',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'branches',appId:OTP_APP})})
    .then(function(r){return r.json();})
    .then(function(j){
      var list=j.branches||[];
      if(list.length) branchFillSelects(list);
      else if(!branchHasRealOptions(sel)){
        if(FALLBACK_BRANCHES&&FALLBACK_BRANCHES.length) branchFillSelects(FALLBACK_BRANCHES);
        else if(sel){sel.innerHTML='<option value="">No branches found — contact Head Office</option>';otpMsg('Branch list is empty. Please contact Head Office.',false);}
      }
    })
    .catch(function(){
      if(branchHasRealOptions(sel))return;
      if(FALLBACK_BRANCHES&&FALLBACK_BRANCHES.length) branchFillSelects(FALLBACK_BRANCHES);
      else if(sel){
        sel.innerHTML='<option value="">Could not load — refresh page</option>';
        otpMsg('Could not load branch list — refresh the page.',false);
      }
    });
}
function branchSignIn(){
  if(window.__BRANCH_SIGNIN_BUSY__)return;
  /** Blur first so iPhone commits the last password digit before we read the field. */
  try{if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();}catch(e){}
  var run=function(){
    if(window.__BRANCH_SIGNIN_BUSY__)return;
    var branchId=(el('branchLoginBranch')&&el('branchLoginBranch').value||'').trim();
    var email=(el('branchLoginEmail')&&el('branchLoginEmail').value||'').trim().toLowerCase();
    var pwd=(el('branchLoginPwd')&&el('branchLoginPwd').value||'').replace(/\\D/g,'').trim();
    if(!branchId){otpMsg('Select your branch — Puducherry is its own city (not Chennai). For Hyderabad-A choose Hyderabad - A.',false);return;}
    if(!email||email.indexOf('@')<0){otpMsg('Enter your @agilegroup.co.in work email.',false);return;}
    if(!pwd){otpMsg('Enter your branch password (same as MIS / Guards).',false);return;}
    if(pwd.length<4){otpMsg('Branch password looks too short — enter all digits, then tap Sign in.',false);return;}
    window.__BRANCH_SIGNIN_BUSY__=true;
    var btn=el('branchSignInBtn');if(btn){btn.disabled=true;btn.textContent='Signing in…';}
    otpMsg('Checking…',true);
    fetch('/api/auth/branch-login',{method:'POST',credentials:'include',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'login',branchId:branchId,email:email,password:pwd,appId:OTP_APP,role:OTP_ROLE})})
      .then(function(r){return r.json().then(function(j){return{s:r.status,j:j};}).catch(function(){return{s:r.status,j:{error:'Sign in failed'}};});})
      .then(function(res){
        if(res.s!==200){
          window.__BRANCH_SIGNIN_BUSY__=false;
          if(btn){btn.disabled=false;btn.textContent='Sign in';}
          otpMsg((res.j&&res.j.error)||'Sign in failed. Check branch password, or tap Forgot password.',false);
          return;
        }
        OTP_EMAIL=email;OTP_SESSION=res.j.sessionToken||'';OTP_BRANCH_ID=res.j.branchId||branchId;OTP_BRANCH_NAME=res.j.branchName||'';
        if(!OTP_SESSION){
          window.__BRANCH_SIGNIN_BUSY__=false;
          if(btn){btn.disabled=false;btn.textContent='Sign in';}
          otpMsg('Sign in succeeded but no session was returned. Please try again.',false);
          return;
        }
        otpStoreSession(OTP_SESSION,OTP_EMAIL,OTP_BRANCH_ID,OTP_BRANCH_NAME);
        try{sessionStorage.setItem('otp_role_'+OTP_APP,OTP_ROLE||'staff');}catch(e){}
        otpMarkThisVisit();
        hodPersistSession();
        otpMsg('Signed in — opening…',true);
        try{onOtpLogin(res.j);}catch(err){
          window.__BRANCH_SIGNIN_BUSY__=false;
          if(btn){btn.disabled=false;btn.textContent='Sign in';}
          var dest=(typeof TARGET_URL!=='undefined'&&TARGET_URL)?TARGET_URL:(location.pathname||'/');
          var fall=new URL(dest,location.origin);
          fall.searchParams.set('suite_token',OTP_SESSION);
          if(OTP_EMAIL) fall.searchParams.set('suite_email',OTP_EMAIL);
          if(OTP_BRANCH_ID) fall.searchParams.set('suite_branch',OTP_BRANCH_ID);
          if(OTP_BRANCH_NAME) fall.searchParams.set('suite_branch_name',OTP_BRANCH_NAME);
          fall.searchParams.set('suite_role','staff');
          fall.searchParams.set('suite_ok','1');
          location.href=fall.toString();
        }
      }).catch(function(){
        window.__BRANCH_SIGNIN_BUSY__=false;
        if(btn){btn.disabled=false;btn.textContent='Sign in';}
        otpMsg('Network error. Try again, or open Fresh sign-in link.',false);
      });
  };
  setTimeout(run,50);
}
function branchForgotSend(){
  if(window.__OTP_FORGOT_BUSY__)return;
  var branchId=(el('branchForgotBranch')&&el('branchForgotBranch').value||'').trim();
  var email=(el('branchForgotEmail')&&el('branchForgotEmail').value||'').trim().toLowerCase();
  if(!branchId){otpMsg('Select your branch.',false);return;}
  if(!email||email.indexOf('@')<0){otpMsg('Enter your work email.',false);return;}
  window.__OTP_FORGOT_BUSY__=true;
  var btn=el('branchForgotSendBtn');if(btn){btn.disabled=true;btn.textContent='Sending…';}
  fetch('/api/auth/branch-login',{method:'POST',credentials:'include',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'forgot-send',branchId:branchId,email:email,appId:OTP_APP,appTitle:'Agile Guards'})})
    .then(function(r){return r.json().then(function(j){return{s:r.status,j:j};});})
    .then(function(res){
      window.__OTP_FORGOT_BUSY__=false;
      if(btn){btn.disabled=false;btn.textContent='Send reset PIN to email';}
      if(res.s!==200){otpMsg(res.j.error||'Could not send PIN.',false);return;}
      OTP_EMAIL=email;OTP_BRANCH_ID=branchId;
      var s2=el('branchForgotStep2');if(s2)s2.classList.remove('hidden');
      otpMsg(res.j.message||'PIN sent — check email and spam.',true);
    }).catch(function(){
      window.__OTP_FORGOT_BUSY__=false;
      if(btn){btn.disabled=false;btn.textContent='Send reset PIN to email';}
      otpMsg('Network error.',false);
    });
}
function branchForgotReset(){
  var branchId=(el('branchForgotBranch')&&el('branchForgotBranch').value||OTP_BRANCH_ID||'').trim();
  var email=(el('branchForgotEmail')&&el('branchForgotEmail').value||OTP_EMAIL||'').trim().toLowerCase();
  var otp=(el('branchForgotOtp')&&el('branchForgotOtp').value||'').replace(/\\D/g,'');
  var npw=(el('branchForgotNewPwd')&&el('branchForgotNewPwd').value||'').replace(/\\D/g,'');
  if(otp.length!==6){otpMsg('Enter the 6-digit PIN from your email.',false);return;}
  if(npw.length<6){otpMsg('New password must be 6 digits.',false);return;}
  otpMsg('Saving…',true);
  fetch('/api/auth/branch-login',{method:'POST',credentials:'include',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'forgot-reset',branchId:branchId,email:email,otp:otp,newPassword:npw,appId:OTP_APP})})
    .then(function(r){return r.json().then(function(j){return{s:r.status,j:j};});})
    .then(function(res){
      if(res.s!==200){otpMsg(res.j.error||'Reset failed.',false);return;}
      OTP_EMAIL=email;OTP_SESSION=res.j.sessionToken||'';OTP_BRANCH_ID=res.j.branchId||branchId;OTP_BRANCH_NAME=res.j.branchName||'';
      otpStoreSession(OTP_SESSION,OTP_EMAIL,OTP_BRANCH_ID,OTP_BRANCH_NAME);
      otpMarkThisVisit();
      hodPersistSession();
      onOtpLogin(res.j);
    }).catch(function(){otpMsg('Network error.',false);});
}
function otpSend(){
  if(window.__OTP_SEND_BUSY__)return;
  try{if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();}catch(e){}
  var run=function(){
    if(window.__OTP_SEND_BUSY__)return;
    var em=((el('otpEmail')&&el('otpEmail').value)||'').trim().toLowerCase();
    var storesDesk=typeof STORES_DESK!=='undefined'&&STORES_DESK;
    if(OTP_STAFF_PIN&&!storesDesk){
      var br=branchSelectedId();
      var dir=em==='director@agilegroup.co.in'||em==='selwyn.john@gmail.com'||em==='sai@agilegroup.co.in'||em==='neha@agilegroup.co.in';
      var stores=OTP_APP==='recruitment'&&em==='stores@agilegroup.co.in';
      if(!br&&!dir&&!stores){otpMsg('Select your branch first (Puducherry, Chennai, Mumbai, Kochi, …).',false);return;}
    }
    if(!em||em.indexOf('@')<0){otpMsg('Enter your @agilegroup.co.in work email.',false);return;}
    window.__OTP_SEND_BUSY__=true;
    var btn=el('otpSendBtn');if(btn){btn.disabled=true;btn.textContent='Sending PIN…';}
    otpMsg('Sending PIN…',true);
    fetch('/api/auth/app-otp',{method:'POST',credentials:'include',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'send',email:em,appId:OTP_APP,appTitle:'Agile Guards',role:OTP_ROLE,branchId:storesDesk?'':branchSelectedId(),desk:storesDesk?'stores':''})})
      .then(function(r){return r.json().then(function(j){return{s:r.status,j:j};}).catch(function(){return{s:r.status,j:{error:'Could not send PIN'}};});})
      .then(function(res){
        if(btn){btn.disabled=false;btn.textContent='Send 6-digit PIN to email';}
        window.__OTP_SEND_BUSY__=false;
        if(res.s!==200){otpMsg(res.j.error||'Could not send PIN. Please try again in 90 seconds.',false);return;}
        /* Send PIN only mails the code. Never open the portal from this response. */
        OTP_EMAIL=em;
        OTP_BRANCH_ID=branchSelectedId()||OTP_BRANCH_ID;
        var stepEmail=el('otpStepEmail');if(stepEmail)stepEmail.classList.remove('hidden');
        var stepPin=el('otpStepPin');if(stepPin)stepPin.classList.remove('hidden');
        try{
          if(el('otpPin')){
            el('otpPin').focus();
            if(el('otpPin').scrollIntoView) el('otpPin').scrollIntoView({block:'center',behavior:'smooth'});
          }
        }catch(e){}
        otpMsg(res.j.message||('PIN sent to '+em+'. Check inbox and spam. Type it in the box below.'),true);
      }).catch(function(){
        window.__OTP_SEND_BUSY__=false;
        if(btn){btn.disabled=false;btn.textContent='Send 6-digit PIN to email';}
        otpMsg('Network error. Try again.',false);
      });
  };
  setTimeout(run,50);
}
function otpVerify(){
  if(window.__OTP_VERIFY_BUSY__)return;
  try{if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();}catch(e){}
  var pin=((el('otpPin')&&el('otpPin').value)||'').replace(/\\D/g,'').trim();
  if(pin.length!==6){otpMsg('Type all 6 digits in the white box, then tap Verify & enter.',false);return;}
  var em=OTP_EMAIL||((el('otpEmail')&&el('otpEmail').value)||'').trim().toLowerCase();
  try{em=em||sessionStorage.getItem('otp_email_'+OTP_APP)||localStorage.getItem('otp_email_'+OTP_APP)||'';}catch(e){}
  if(!em||em.indexOf('@')<0){
    if(OTP_ROLE==='management'){
      em='director@agilegroup.co.in';
      if(el('otpEmail'))el('otpEmail').value=em;
    }else{
      otpMsg('Type your work email first, then the 6-digit PIN.',false);
      return;
    }
  }
  OTP_EMAIL=em;
  window.__OTP_VERIFY_BUSY__=true;
  otpMsg('Checking…',true);
  var vbtn=el('otpVerifyBtn');if(vbtn){vbtn.disabled=true;vbtn.textContent='Opening…';}
  var storesDesk=typeof STORES_DESK!=='undefined'&&STORES_DESK;
  fetch('/api/auth/app-otp',{method:'POST',credentials:'include',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'verify',email:em,pin:pin,appId:OTP_APP,role:OTP_ROLE,branchId:storesDesk?'':(branchSelectedId()||OTP_BRANCH_ID),desk:storesDesk?'stores':''})})
    .then(function(r){return r.json().then(function(j){return{s:r.status,j:j};});})
    .then(function(res){
      if(res.s!==200){
        window.__OTP_VERIFY_BUSY__=false;
        if(vbtn){vbtn.disabled=false;vbtn.textContent='Verify & enter';}
        otpMsg(res.j.error||'Wrong PIN. Tap Send PIN, then type the 6 digits from the mail.',false);
        return;
      }
      OTP_SESSION=res.j.sessionToken||'';
      OTP_EMAIL=res.j.email||OTP_EMAIL;
      OTP_BRANCH_ID=res.j.branchId||branchSelectedId()||'';
      OTP_BRANCH_NAME=res.j.branchName||'';
      otpStoreSession(OTP_SESSION,OTP_EMAIL,OTP_BRANCH_ID,OTP_BRANCH_NAME);
      try{sessionStorage.setItem('otp_role_'+OTP_APP,OTP_ROLE||'management');}catch(e){}
      otpMarkThisVisit();
      hodPersistSession();
      otpMsg('PIN accepted — opening…',true);
      onOtpLogin(res.j);
    }).catch(function(){
      window.__OTP_VERIFY_BUSY__=false;
      if(vbtn){vbtn.disabled=false;vbtn.textContent='Verify & enter';}
      otpMsg('Network error. Tap Verify & enter once more.',false);
    });
}
function otpBranchFromJwt(token){
  if(!token)return '';
  try{
    var parts=token.split('.');
    if(parts.length<2)return '';
    var b=parts[1].replace(/-/g,'+').replace(/_/g,'/');
    while(b.length%4)b+='=';
    var p=JSON.parse(atob(b));
    return String(p.branchId||'').trim();
  }catch(e){return '';}
}
function otpClearAuthFailed(){
  try{sessionStorage.removeItem('otp_fail_'+OTP_APP);}catch(e){}
}
function otpMarkAuthFailed(){
  try{sessionStorage.setItem('otp_fail_'+OTP_APP,'1');}catch(e){}
}
function otpAuthIsFailed(){
  try{return sessionStorage.getItem('otp_fail_'+OTP_APP)==='1';}catch(e){return false;}
}
function otpTokenStillGood(token){
  try{
    var parts=String(token||'').split('.');
    if(parts.length<2)return false;
    var b=parts[1].replace(/-/g,'+').replace(/_/g,'/');
    while(b.length%4)b+='=';
    var p=JSON.parse(atob(b));
    return !!(p&&p.exp&&p.exp*1000>Date.now()+60000);
  }catch(e){return false;}
}
function otpDirectorMailbox(em){
  em=String(em||'').trim().toLowerCase();
  return em==='director@agilegroup.co.in'||em==='selwyn.john@gmail.com';
}
function otpSavedEmail(){
  try{return sessionStorage.getItem('otp_email_'+OTP_APP)||localStorage.getItem('otp_email_'+OTP_APP)||'';}catch(e){return '';}
}
function otpEmailFromToken(token){
  try{
    var parts=String(token||'').split('.');
    if(parts.length<2)return '';
    var b=parts[1].replace(/-/g,'+').replace(/_/g,'/');
    while(b.length%4)b+='=';
    var p=JSON.parse(atob(b));
    return String(p.email||'').trim().toLowerCase();
  }catch(e){return '';}
}
function otpReadHubSession(){
  try{
    var raw=sessionStorage.getItem('agil_auth_session')||localStorage.getItem('agil_auth_session')||'';
    if(!raw)return null;
    var s=JSON.parse(raw);
    if(!s||!s.token||!otpTokenStillGood(s.token))return null;
    var id=String(s.appId||'');
    var ok=['mis','mis-report','fleet','fleets','recruitment','guards','crm','pulse','securityjob'];
    if(ok.indexOf(id)<0)return null;
    return s;
  }catch(e){return null;}
}
function otpPickStoredToken(){
  var t='';
  try{t=sessionStorage.getItem('otp_'+OTP_APP)||localStorage.getItem('otp_'+OTP_APP)||'';}catch(e){t='';}
  var em=otpSavedEmail();
  if(!t||!otpTokenStillGood(t)){
    var hub=otpReadHubSession();
    if(hub){t=hub.token;em=em||hub.email||'';}
  }
  if(!em&&t) em=otpEmailFromToken(t);
  return {t:t,em:em};
}
/** Remove fresh=1 after a successful sign-in so refresh does not wipe the new session. */
function otpStripFreshFromUrl(){
  try{
    var u=new URL(location.href);
    if(!u.searchParams.has('fresh'))return;
    u.searchParams.delete('fresh');
    var q=u.searchParams.toString();
    history.replaceState(null,'',u.pathname+(q?'?'+q:'')+(u.hash||''));
  }catch(e){}
}
function otpClearStoredSession(){
  try{
    sessionStorage.removeItem('otp_'+OTP_APP);
    sessionStorage.removeItem('otp_email_'+OTP_APP);
    sessionStorage.removeItem('otp_branch_'+OTP_APP);
    sessionStorage.removeItem('otp_branch_name_'+OTP_APP);
    sessionStorage.removeItem('otp_role_'+OTP_APP);
    sessionStorage.removeItem('otp_pass_'+OTP_APP);
    localStorage.removeItem('otp_'+OTP_APP);
    localStorage.removeItem('otp_email_'+OTP_APP);
    localStorage.removeItem('otp_pass_'+OTP_APP);
  }catch(e){}
  OTP_VISIT_OK=false;
  OTP_SESSION='';OTP_EMAIL='';OTP_BRANCH_ID='';OTP_BRANCH_NAME='';
  fetch('/api/auth/hod-session',{method:'DELETE',credentials:'include'}).catch(function(){});
}
function otpShowLoginScreen(){
  var login=el('login');
  var shell=el('shell');
  if(login){
    login.style.display='block';
    login.classList.remove('hidden');
  }
  if(shell){
    shell.style.display='none';
    shell.classList.add('hidden');
  }
  window.__BRANCH_SIGNIN_BUSY__=false;
  window.__OTP_SEND_BUSY__=false;
  var btn=el('branchSignInBtn');
  if(btn){btn.disabled=false;btn.textContent='Sign in';}
  var sendBtn=el('otpSendBtn');
  if(sendBtn){sendBtn.disabled=false;sendBtn.textContent='Send 6-digit PIN to email';}
}
function otpStoreSession(token,email,branchId,branchName){
  OTP_SESSION=token||'';
  OTP_EMAIL=email||'';
  OTP_BRANCH_ID=branchId||'';
  OTP_BRANCH_NAME=branchName||'';
  try{
    if(OTP_SESSION){
      sessionStorage.setItem('otp_'+OTP_APP,OTP_SESSION);
      if(otpPinEachVisit()){localStorage.removeItem('otp_'+OTP_APP);}
      else localStorage.setItem('otp_'+OTP_APP,OTP_SESSION);
    }
    if(OTP_EMAIL){
      sessionStorage.setItem('otp_email_'+OTP_APP,OTP_EMAIL);
      if(otpPinEachVisit()){localStorage.removeItem('otp_email_'+OTP_APP);}
      else localStorage.setItem('otp_email_'+OTP_APP,OTP_EMAIL);
    }
    if(OTP_BRANCH_ID){
      sessionStorage.setItem('otp_branch_'+OTP_APP,OTP_BRANCH_ID);
    } else {
      sessionStorage.removeItem('otp_branch_'+OTP_APP);
    }
    if(OTP_BRANCH_NAME){
      sessionStorage.setItem('otp_branch_name_'+OTP_APP,OTP_BRANCH_NAME);
    } else {
      sessionStorage.removeItem('otp_branch_name_'+OTP_APP);
    }
  }catch(e){}
  otpClearAuthFailed();
  otpStripFreshFromUrl();
}
function hodPersistSession(){
  if(!OTP_SESSION||OTP_ROLE!=='staff')return;
  fetch('/api/auth/hod-session',{method:'POST',credentials:'include',headers:{'Content-Type':'application/json'},body:JSON.stringify({sessionToken:OTP_SESSION})}).catch(function(){});
}
function applyHodBoot(){
  var boot=typeof window.__HOD_BOOT__!=='undefined'?window.__HOD_BOOT__:null;
  if(!boot||!boot.sessionToken)return false;
  otpStoreSession(boot.sessionToken,boot.email||'',boot.branchId||'',boot.branchName||'');
  return true;
}
function otpPinEachVisit(){
  return OTP_APP==='recruitment'||OTP_APP==='guards'||OTP_APP==='mis'||OTP_APP==='mis-report'||OTP_APP==='fleet'||OTP_APP==='fleets'||OTP_APP==='crm'||OTP_APP==='training'||OTP_APP==='deployment';
}
function otpPathInApp(path){
  var p=String(path||'').split('?')[0];
  if(p.length>1&&p.charAt(p.length-1)==='/')p=p.slice(0,-1);
  if(OTP_APP==='recruitment')return p==='/recruitment'||p.indexOf('/recruitment/')===0;
  if(OTP_APP==='guards')return p==='/guards'||p.indexOf('/guards/')===0;
  if(OTP_APP==='crm')return p==='/crm'||p.indexOf('/crm/')===0;
  if(OTP_APP==='training')return p==='/training'||p.indexOf('/training/')===0;
  if(OTP_APP==='deployment')return p==='/deployment'||p.indexOf('/deployment')===0;
  if(OTP_APP==='fleet'||OTP_APP==='fleets')return p==='/fleets'||p.indexOf('/fleet')===0;
  if(OTP_APP==='mis'){
    if(p==='/mis')return true;
    if(p.indexOf('/mis-staff')===0||p.indexOf('/mis-report')===0)return false;
    return p.indexOf('/mis-')===0;
  }
  if(OTP_APP==='mis-report')return p.indexOf('/mis-staff')===0||p.indexOf('/mis-report')===0||p.indexOf('/mis-guard')===0;
  return false;
}
function otpSameVisitContinue(){
  var type='';
  try{
    var nav=performance.getEntriesByType&&performance.getEntriesByType('navigation')[0];
    type=nav&&nav.type||'';
  }catch(e){}
  if(type==='back_forward')return false;
  if(type==='reload')return true;
  try{
    if(!document.referrer)return false;
    var u=new URL(document.referrer);
    if(u.origin!==location.origin)return false;
    var rp=u.pathname||'';
    if(/\\/gate\\/?$/.test(rp))return false;
    if(OTP_APP==='training'&&/\\/training\\/?$/.test(rp))return false;
    return otpPathInApp(rp);
  }catch(e){return false;}
}
function otpMarkThisVisit(){
  OTP_VISIT_OK=true;
  try{sessionStorage.setItem('otp_pass_'+OTP_APP,'1');}catch(e){}
}
function otpRestoreSession(){
  // Suite gate redirect: ?suite_ok=1&suite_token=...&suite_email=...&suite_role=...&suite_branch=...
  try{
    var q=new URLSearchParams(location.search);
    if(q.get('suite_ok')==='1'){
      var suiteToken=q.get('suite_token')||'';
      var suiteEmail=q.get('suite_email')||'';
      var suiteBranch=q.get('suite_branch')||'';
      var suiteBranchName=q.get('suite_branch_name')||'';
      if(suiteToken){
        otpClearAuthFailed();
        otpStoreSession(suiteToken,suiteEmail,suiteBranch,suiteBranchName);
        var suiteRole=q.get('suite_role')||'';
        if(suiteRole){try{sessionStorage.setItem('otp_role_'+OTP_APP,suiteRole);}catch(e3){}}
        q.delete('suite_token');q.delete('suite_email');q.delete('suite_branch');q.delete('suite_branch_name');q.delete('suite_role');q.delete('suite_ok');
        var keep=q.toString();
        try{history.replaceState(null,'',location.pathname+(keep?'?'+keep:''));}catch(e2){}
        otpMarkThisVisit();
        hodPersistSession();
        return OTP_SESSION;
      }
    }
  }catch(e){}
  if(otpPinEachVisit()){
    try{
      if(String(location.hash||'').indexOf('otp=')>=0){
        history.replaceState(null,'',location.pathname+location.search);
      }
    }catch(e1){}
    if(new URLSearchParams(location.search).get('fresh')==='1'){
      otpClearStoredSession();
      otpClearAuthFailed();
      OTP_VISIT_OK=false;
      return '';
    }
    if(OTP_VISIT_OK&&OTP_SESSION)return OTP_SESSION;
    var kept='', passed='', em2='', br='', brn='';
    try{
      kept=sessionStorage.getItem('otp_'+OTP_APP)||'';
      passed=sessionStorage.getItem('otp_pass_'+OTP_APP)||'';
      em2=sessionStorage.getItem('otp_email_'+OTP_APP)||'';
      br=sessionStorage.getItem('otp_branch_'+OTP_APP)||'';
      brn=sessionStorage.getItem('otp_branch_name_'+OTP_APP)||'';
    }catch(e2){}
    if(kept&&passed==='1'&&otpTokenStillGood(kept)&&otpSameVisitContinue()){
      otpClearAuthFailed();
      otpStoreSession(kept,em2,br,brn);
      otpMarkThisVisit();
      return OTP_SESSION;
    }
    otpClearStoredSession();
    otpClearAuthFailed();
    return '';
  }
  // Director Coming Soon → Control: token in #otp=...
  try{
    var hash=String(location.hash||'');
    var m=hash.match(/[#&]otp=([^&]+)/);
    if(m&&m[1]){
      var ht=decodeURIComponent(m[1]);
      if(ht){
        otpClearAuthFailed();
        otpStoreSession(ht,otpSavedEmail(),'','');
        try{history.replaceState(null,'',location.pathname+location.search);}catch(e2){location.hash='';}
        hodPersistSession();
        return OTP_SESSION;
      }
    }
  }catch(e){}
  if(applyHodBoot())return OTP_SESSION;
  var picked=otpPickStoredToken();
  var t=picked.t;
  var em=picked.em;
  if(new URLSearchParams(location.search).get('fresh')==='1'){
    if(t&&otpTokenStillGood(t)&&otpDirectorMailbox(em)){
      /* Do not wipe the Director — keep a still-good Director sign-in */
      otpClearAuthFailed();
      otpStoreSession(t,em,'','');
      return OTP_SESSION;
    }
    otpClearStoredSession();
    otpClearAuthFailed();
    return '';
  }
  // After a 401 / failed auto-login, do not restore the same dead token (stops flicker loops).
  if(otpAuthIsFailed()){
    if(!(t&&otpTokenStillGood(t)&&otpDirectorMailbox(em))){
      otpClearStoredSession();
      return '';
    }
    otpClearAuthFailed();
  }
  if(t){
    OTP_SESSION=t;
    try{
      OTP_EMAIL=em||sessionStorage.getItem('otp_email_'+OTP_APP)||localStorage.getItem('otp_email_'+OTP_APP)||'';
      OTP_BRANCH_ID=sessionStorage.getItem('otp_branch_'+OTP_APP)||'';
      OTP_BRANCH_NAME=sessionStorage.getItem('otp_branch_name_'+OTP_APP)||'';
    }catch(e){}
    if(!OTP_BRANCH_ID||!String(OTP_BRANCH_ID).trim()){
      var bid=otpBranchFromJwt(t);
      if(bid&&String(bid).trim()){OTP_BRANCH_ID=bid;try{sessionStorage.setItem('otp_branch_'+OTP_APP,bid);}catch(e){}}
    }
    hodPersistSession();
    return t;
  }
  return '';
}
/** Sign out — clear every stored token and show login (no reload flicker). */
function otpLogout(){
  otpClearStoredSession();
  otpMarkAuthFailed();
  otpStripFreshFromUrl();
  if(el('login')){
    otpShowLoginScreen();
    try{otpMsg('Signed out. Please sign in again.',true);}catch(e){}
    return;
  }
  location.replace(location.pathname+(function(){try{var u=new URL(location.href);u.searchParams.delete('fresh');var q=u.searchParams.toString();return q?'?'+q:'';}catch(e){return '';}})());
}
/** Call on HTTP 401 — clears bad tokens and stops restore→reload loops across the suite. */
function otpHandleUnauthorized(){
  otpClearStoredSession();
  otpMarkAuthFailed();
  otpStripFreshFromUrl();
  if(el('login')){
    otpShowLoginScreen();
    try{otpMsg('Session expired. Please sign in again.',false);}catch(e){}
    return;
  }
  location.replace(location.pathname+(function(){try{var u=new URL(location.href);u.searchParams.delete('fresh');var q=u.searchParams.toString();return q?'?'+q:'';}catch(e){return '';}})());
}
function pinOnlyInput(el){
  if(!el)return;
  el.addEventListener('input',function(){
    var max=parseInt(this.getAttribute('maxlength')||'6',10);
    this.value=String(this.value||'').replace(/\\D/g,'').slice(0,max);
  });
}
function otpBoot(){
  window.__BRANCH_SIGNIN_BUSY__=false;
  var signBtn=el('branchSignInBtn');
  if(signBtn){signBtn.disabled=false;signBtn.textContent='Sign in';}
  if(!OTP_STAFF_PIN){var wrap=el('otpEmailBranchWrap');if(wrap)wrap.classList.add('hidden');}
  if(OTP_STAFF_PIN||el('branchLoginBranch')||el('otpEmailBranch')) branchLoadList();
  /** Deep link: ?branch=br2 pre-selects Hyderabad-A for HOD login. */
  try{
    var want=new URLSearchParams(location.search).get('branch')||'';
    if(want){
      var applyBranch=function(){
        ['otpEmailBranch','branchLoginBranch'].forEach(function(id){
          var s=el(id);
          if(!s)return;
          if(!Array.prototype.some.call(s.options,function(o){return o.value===want;}))return;
          s.value=want;
        });
      };
      applyBranch();
      setTimeout(applyBranch,400);
      setTimeout(applyBranch,1200);
    }
  }catch(e){}
  ['otpPin','branchLoginPwd','branchForgotOtp','branchForgotNewPwd'].forEach(function(id){pinOnlyInput(el(id));});
  window.__OTP_SEND_BUSY__=false;
  window.__OTP_VERIFY_BUSY__=false;
  var emailIn=el('otpEmail');
  if(emailIn && OTP_ROLE==='management' && !(emailIn.value||'').trim()) emailIn.value='director@agilegroup.co.in';
  if(emailIn) emailIn.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();otpSend();}});
  var otpForm=el('otpEmailForm');
  if(otpForm) otpForm.addEventListener('submit',function(e){e.preventDefault();try{otpSend();}catch(err){}});
  var sendBtn=el('otpSendBtn');
  if(sendBtn){
    sendBtn.addEventListener('click',function(e){e.preventDefault();try{otpSend();}catch(err){}});
    sendBtn.addEventListener('touchend',function(e){e.preventDefault();try{otpSend();}catch(err){}},{passive:false});
  }
  var pinForm=el('otpPinForm');
  if(pinForm) pinForm.addEventListener('submit',function(e){e.preventDefault();try{otpVerify();}catch(err){}});
  var verifyBtn=el('otpVerifyBtn');
  if(verifyBtn){
    verifyBtn.addEventListener('click',function(e){e.preventDefault();try{otpVerify();}catch(err){}});
    verifyBtn.addEventListener('touchend',function(e){e.preventDefault();try{otpVerify();}catch(err){}},{passive:false});
  }
  var resetBtn=el('otpResetBtn');
  if(resetBtn) resetBtn.addEventListener('click',function(e){e.preventDefault();try{otpReset();}catch(err){}});
  var branchEmail=el('branchLoginEmail');
  if(branchEmail) branchEmail.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();var p=el('branchLoginPwd');if(p)p.focus();}});
  var branchPwd=el('branchLoginPwd');
  if(branchPwd){
    branchPwd.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();branchSignIn();}});
    branchPwd.addEventListener('focus',function(){
      setTimeout(function(){var b=el('branchSignInBtn');if(b&&b.scrollIntoView)b.scrollIntoView({block:'nearest',behavior:'smooth'});},300);
    });
  }
  var form=el('branchLoginForm');
  if(form) form.addEventListener('submit',function(e){e.preventDefault();branchSignIn();});
  var otpPinIn=el('otpPin');
  if(otpPinIn) otpPinIn.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();otpVerify();}});
  if(new URLSearchParams(location.search).get('fresh')!=='1') otpRestoreSession();
}
if(document.readyState==='loading'){
  document.addEventListener('DOMContentLoaded',otpBoot);
}else{
  otpBoot();
}
(function suiteTapFeedbackInit(){
  if(window.__SUITE_TAP_FB__) return;
  window.__SUITE_TAP_FB__=true;
  if(!document.getElementById('suite-tap-feedback-css')){
    var st=document.createElement('style');
    st.id='suite-tap-feedback-css';
    st.textContent=\`@keyframes suite-tap-press {
  0% { filter: brightness(1); box-shadow: none; }
  40% { filter: brightness(0.9); box-shadow: inset 0 4px 10px rgba(0, 0, 0, 0.22); }
  100% { filter: brightness(1); box-shadow: none; }
}
.suite-tap-press {
  animation: suite-tap-press 0.3s ease-out !important;
}
button, .btn, .app-tap-btn, .m-btn, input[type="submit"], input[type="button"] {
  transition: filter 0.1s ease, box-shadow 0.1s ease;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
  position: relative;
  z-index: 1;
}
/* No transform on :active — Safari/iOS drops the tap when the button moves under the finger. */
button:active:not(:disabled), .btn:active:not(:disabled), .app-tap-btn:active:not(:disabled), .m-btn:active:not(:disabled), input[type="submit"]:active:not(:disabled), input[type="button"]:active:not(:disabled) {
  filter: brightness(0.9);
  box-shadow: inset 0 3px 8px rgba(0, 0, 0, 0.18);
}
button:disabled, .btn:disabled, .m-btn:disabled { opacity: 0.72; cursor: wait; }
.suite-tap-working { opacity: 0.88; cursor: wait !important; }\`;
    document.head.appendChild(st);
  }
  window.suiteTapFeedback=function(el){
    if(!el||el.disabled||el.classList.contains('suite-tap-no-feedback')) return;
    el.classList.remove('suite-tap-press');
    void el.offsetWidth;
    el.classList.add('suite-tap-press');
    setTimeout(function(){ el.classList.remove('suite-tap-press'); }, 320);
  };
  window.suiteBtnWorking=function(btn,label){
    if(!btn) return function(){};
    var orig=btn.textContent;
    btn.disabled=true;
    btn.textContent=label||'Working…';
    btn.classList.add('suite-tap-working');
    return function restore(){
      btn.disabled=false;
      btn.textContent=orig;
      btn.classList.remove('suite-tap-working');
    };
  };
  document.addEventListener('click',function(ev){
    var t=ev.target;
    if(!t||!t.closest) return;
    var btn=t.closest('button,.btn,.app-tap-btn,.m-btn,input[type="submit"],input[type="button"]');
    if(!btn||btn.disabled||btn.classList.contains('suite-tap-no-feedback')) return;
    window.suiteTapFeedback(btn);
  },{capture:true,passive:true});
})();
(function suiteDocGuardInit(){
  if(window.__SUITE_DOC_GUARD__) return;
  window.__SUITE_DOC_GUARD__=true;
  if(/^\\/(mis-capitaland|mis-staff-capitaland|capitaland-occupancy)(\\/|$|-)/i.test(location.pathname)||/[?&]page=capitaland\\b/i.test(location.search)) return;
  var FREE=["director@agilegroup.co.in","selwyn.john@gmail.com","sai@agilegroup.co.in"];
  var MSG="Download and print are allowed only for the Director and Sai.";
  var on=false,who='';
  function findEmail(){
    var e='';
    try{if(typeof OTP_EMAIL!=='undefined'&&OTP_EMAIL)e=String(OTP_EMAIL);}catch(x){}
    try{if(!e&&typeof OTP_APP!=='undefined')e=sessionStorage.getItem('otp_email_'+OTP_APP)||localStorage.getItem('otp_email_'+OTP_APP)||'';}catch(x){}
    try{var b=window.__HOD_BOOT__;if(!e&&b&&b.email)e=String(b.email);}catch(x){}
    try{var raw=sessionStorage.getItem('agil_auth_session')||localStorage.getItem('agil_auth_session')||'';if(!e&&raw){var s=JSON.parse(raw);if(s&&s.email)e=String(s.email);}}catch(x){}
    [sessionStorage,localStorage].forEach(function(st){
      try{for(var i=0;!e&&i<st.length;i++){var k=st.key(i)||'';if(k.indexOf('otp_email_')===0)e=st.getItem(k)||'';}}catch(x){}
    });
    if(!e){var ob=document.getElementById('suiteOpenedBy');var m=ob&&String(ob.textContent||'').match(/[\\w.+-]+@[\\w.-]+/);if(m)e=m[0];}
    return String(e||'').trim().toLowerCase();
  }
  var preview=/[?&]wmpreview=1\\b/.test(location.search);
  function isFree(){return !preview&&FREE.indexOf(who)>=0;}
  function inField(t){
    if(!t||!t.closest)return false;
    return !!t.closest('input,textarea,select,[contenteditable="true"],[contenteditable=""]');
  }
  function toast(){
    var d=document.getElementById('suiteDocToast');
    if(!d){
      d=document.createElement('div');d.id='suiteDocToast';
      d.style.cssText='position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:2147483647;background:#334155;color:#f8fafc;padding:12px 18px;border-radius:10px;font:600 14px Arial,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.3);max-width:90vw;text-align:center';
      document.body.appendChild(d);
    }
    d.textContent=MSG;d.style.display='block';
    clearTimeout(d._t);d._t=setTimeout(function(){d.style.display='none';},3200);
  }
  function stamp(){
    var t=new Date().toLocaleString('en-GB',{timeZone:'Asia/Kolkata',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:false}).replace(/\\//g,'-').replace(',','');
    return (who||'Agile Group')+' · '+t+' IST';
  }
  function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
  function paintMark(){
    if(!on||!document.body)return;
    var m=document.getElementById('suiteDocMark');
    if(!m){
      m=document.createElement('div');m.id='suiteDocMark';m.setAttribute('aria-hidden','true');
      m.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:2147483646;background-repeat:repeat';
      document.body.appendChild(m);
    }
    var raw=stamp();
    if(crest){
      try{
        var W=600,H=250,r=Math.min(3,window.devicePixelRatio||1),cv=document.createElement('canvas');
        cv.width=W*r;cv.height=H*r;
        var x=cv.getContext('2d');x.scale(r,r);x.translate(W/2,H/2);x.rotate(-24*Math.PI/180);
        x.font='bold 14px Arial';
        var tw=x.measureText(raw).width,ch=44,cw=ch*crest.width/crest.height,gap=10,left=-(cw+gap+tw)/2;
        x.globalAlpha=0.2;x.drawImage(crest,left,-ch/2,cw,ch);
        x.globalAlpha=0.2;x.fillStyle='rgb(100,116,139)';x.textBaseline='middle';x.fillText(raw,left+cw+gap,0);
        m.style.backgroundImage='url('+cv.toDataURL('image/png')+')';
        m.style.backgroundSize=W+'px '+H+'px';
        return;
      }catch(e){}
    }
    var svg='<svg xmlns="http://www.w3.org/2000/svg" width="540" height="230"><text x="270" y="115" text-anchor="middle" font-family="Arial" font-size="14" font-weight="700" fill="rgb(100,116,139)" fill-opacity="0.18" transform="rotate(-24 270 115)">'+esc(raw)+'</text></svg>';
    m.style.backgroundImage='url("data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)+'")';
    m.style.backgroundSize='';
  }
  var crest=null;
  (function(){var im=new Image();im.onload=function(){crest=im;paintMark();};im.src="/suite-watermark-crest.png";})();
  var BTN_BLOCK=/\\b(download|export|excel|csv|xlsx|pdf|print)\\b/i;
  var BTN_KEEP=/upload|import|template|choose|select|send|mail|whatsapp|attach|preview|download report/i;
  function hideButtons(root){
    if(!on)return;
    (root||document).querySelectorAll('button,a,.btn,.m-btn,input[type="button"]').forEach(function(b){
      if(b._sdg)return;
      var t=String(b.textContent||b.value||b.title||'').replace(/\\s+/g,' ').trim();
      if(!t||!BTN_BLOCK.test(t)||BTN_KEEP.test(t))return;
      b._sdg=1;b.style.display='none';
    });
  }
  function fileLink(a){
    if(!a)return false;
    var h=String(a.getAttribute('href')||'');
    return a.hasAttribute('download')||/^(blob:|data:)/i.test(h)||/\\.(pdf|xlsx?|csv|docx?)(\\?|#|$)/i.test(h)||/[?&]format=xlsx\\b/i.test(h);
  }
  function arm(){
    if(on)return;
    on=true;
    var st=document.createElement('style');st.id='suite-doc-guard-css';
    st.textContent='body{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}input,textarea,select,[contenteditable]{-webkit-user-select:text;user-select:text}'+
      '@media print{body *{display:none!important}body:after{content:"'+MSG+'";display:block;font:20px Arial;padding:40px}}';
    document.head.appendChild(st);
    paintMark();hideButtons();
    setInterval(paintMark,60000);
    var pend=0;
    try{new MutationObserver(function(){
      if(pend)return;
      pend=setTimeout(function(){pend=0;if(!on)return;if(!document.getElementById('suiteDocMark'))paintMark();hideButtons();},80);
    }).observe(document.documentElement,{childList:true,subtree:true});}catch(x){}
  }
  function blocked(){return on&&!isFree();}
  document.addEventListener('copy',function(e){if(blocked()&&!inField(e.target)){e.preventDefault();toast();}},true);
  document.addEventListener('cut',function(e){if(blocked()&&!inField(e.target)){e.preventDefault();}},true);
  document.addEventListener('contextmenu',function(e){if(blocked()&&!inField(e.target))e.preventDefault();},true);
  document.addEventListener('dragstart',function(e){if(blocked()&&!inField(e.target))e.preventDefault();},true);
  document.addEventListener('keydown',function(e){
    if(!blocked())return;
    var k=String(e.key||'').toLowerCase();
    if((e.ctrlKey||e.metaKey)&&(k==='s'||k==='p'||k==='u'||((k==='c'||k==='a'||k==='x')&&!inField(e.target)))){e.preventDefault();e.stopPropagation();toast();}
  },true);
  document.addEventListener('click',function(e){
    if(!blocked())return;
    var a=e.target&&e.target.closest&&e.target.closest('a');
    if(a&&fileLink(a)){e.preventDefault();e.stopImmediatePropagation();toast();}
  },true);
  var aClick=HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click=function(){if(blocked()&&fileLink(this)){toast();return;}return aClick.apply(this,arguments);};
  var wPrint=window.print;
  window.print=function(){if(blocked()){toast();return;}return wPrint.apply(window,arguments);};
  var wOpen=window.open;
  window.open=function(u){if(blocked()&&/^(blob:|data:)|\\.(pdf|xlsx?|csv|docx?)(\\?|#|$)|[?&]format=xlsx\\b/i.test(String(u||''))){toast();return null;}return wOpen.apply(window,arguments);};
  if(navigator.share){
    var nShare=navigator.share.bind(navigator);
    try{navigator.share=function(d){if(blocked()&&d&&d.files&&d.files.length){toast();return Promise.reject(new Error(MSG));}return nShare(d);};}catch(x){}
  }
  window.suiteDocCanExport=function(){return !blocked();};
  function check(){
    var e=findEmail();
    if(e)who=e;
    if(isFree()){
      var m=document.getElementById('suiteDocMark');if(m)m.remove();
      var c=document.getElementById('suite-doc-guard-css');if(c)c.remove();
      on=false;
      document.querySelectorAll('[style*="display: none"]').forEach(function(b){if(b._sdg){b._sdg=0;b.style.display='';}});
      return;
    }
    arm();paintMark();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',check);else check();
  setInterval(check,3000);
})();
(function suiteDateInputInit(){
  if(window.__SUITE_DATE_INP__) return;
  window.__SUITE_DATE_INP__=true;
  if(!document.getElementById('suite-date-input-css')){
    var st=document.createElement('style');
    st.id='suite-date-input-css';
    st.textContent=\`input[type="date"], input[type="month"], input[type="datetime-local"] {
  min-height: 44px;
  cursor: pointer;
  color-scheme: dark;
}
input[type="date"]::-webkit-calendar-picker-indicator,
input[type="month"]::-webkit-calendar-picker-indicator,
input[type="datetime-local"]::-webkit-calendar-picker-indicator {
  cursor: pointer;
  opacity: 0.85;
}
#suite-date-modal {
  position: fixed; inset: 0; z-index: 99999;
  background: rgba(0,0,0,0.55); display: flex; align-items: center; justify-content: center; padding: 16px;
}
#suite-date-modal .suite-date-box {
  background: #111a30; border: 1px solid #334155; border-radius: 14px; padding: 20px; max-width: 320px; width: 100%;
  box-shadow: 0 12px 40px rgba(0,0,0,0.45);
}
#suite-date-modal label { display: block; color: #e2e8f0; font-weight: 700; margin-bottom: 10px; font-size: 14px; }
#suite-date-modal input[type="date"] { width: 100%; margin-bottom: 14px; }
#suite-date-modal .suite-date-actions { display: flex; gap: 10px; justify-content: flex-end; }
#suite-date-modal button { padding: 10px 16px; border: none; border-radius: 8px; font-weight: 700; cursor: pointer; }
#suite-date-modal .suite-date-ok { background: #16a34a; color: #fff; }
#suite-date-modal .suite-date-cancel { background: #334155; color: #e2e8f0; }\`;
    document.head.appendChild(st);
  }
  window.suiteDateToIso=function(v){
    if(!v)return '';
    var s=String(v).trim();
    if(/^\\d{4}-\\d{2}-\\d{2}$/.test(s))return s;
    var m=s.match(/^(\\d{1,2})[\\/\\-](\\d{1,2})[\\/\\-](\\d{2,4})$/);
    if(m){var y=m[3].length===2?('20'+m[3]):m[3];return y+'-'+String(m[2]).padStart(2,'0')+'-'+String(m[1]).padStart(2,'0');}
    var d=new Date(s);
    if(!isNaN(d.getTime()))return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
    return '';
  };
  window.suiteDateFromIso=function(iso,fmt){
    if(!iso)return '';
    fmt=fmt||'dmy';
    var p=String(iso).slice(0,10).split('-');
    if(p.length!==3)return iso;
    if(fmt==='dmy')return String(+p[2]).padStart(2,'0')+'/'+String(+p[1]).padStart(2,'0')+'/'+p[0];
    if(fmt==='dmy-dash')return String(+p[2]).padStart(2,'0')+'-'+String(+p[1]).padStart(2,'0')+'-'+p[0];
    return iso;
  };
  window.fmtDate=function(v){
    if(!v)return '—';
    var iso=window.suiteDateToIso(v)||String(v).slice(0,10);
    if(!iso||iso.length<8)return '—';
    return window.suiteDateFromIso(iso,'dmy')||'—';
  };
  window.suitePickDate=function(label,defaultVal,cb){
    var old=document.getElementById('suite-date-modal');
    if(old)old.remove();
    var wrap=document.createElement('div');
    wrap.id='suite-date-modal';
    wrap.innerHTML='<div class="suite-date-box"><label>'+String(label||'Pick a date').replace(/</g,'&lt;')+'</label><input type="date" id="suiteDatePickVal"><div class="suite-date-actions"><button type="button" class="suite-date-cancel">Cancel</button><button type="button" class="suite-date-ok">OK</button></div></div>';
    document.body.appendChild(wrap);
    var inp=document.getElementById('suiteDatePickVal');
    inp.value=window.suiteDateToIso(defaultVal)||defaultVal||'';
    function close(v){wrap.remove();if(typeof cb==='function')cb(v);}
    wrap.querySelector('.suite-date-cancel').onclick=function(){close(null);};
    wrap.querySelector('.suite-date-ok').onclick=function(){close(inp.value||null);};
    wrap.addEventListener('click',function(e){if(e.target===wrap)close(null);});
    inp.focus();
  };
  function applyDatePickers(root){
    (root||document).querySelectorAll('input[data-suite-date]').forEach(function(inp){
      if(inp.type!=='date'&&inp.type!=='month'&&inp.type!=='datetime-local')inp.type='date';
    });
  }
  applyDatePickers(document);
  if(typeof MutationObserver!=='undefined'){
    new MutationObserver(function(muts){
      muts.forEach(function(m){if(m.addedNodes&&m.addedNodes.length)m.addedNodes.forEach(function(n){if(n.nodeType===1)applyDatePickers(n);});});
    }).observe(document.body||document.documentElement,{childList:true,subtree:true});
  }
})();


function showMasterDirectoryLink(isMgmt){var el=document.getElementById('masterDirLink');if(el)el.style.display=isMgmt?'block':'none';}

function suiteMgmtBranchOptionsHtml(branches, selected){
  var list=branches||[];
  var cur=selected||'ALL';
  var html='<option value="ALL"'+(cur==='ALL'?' selected':'')+'>All Branches</option>';
  list.forEach(function(b){
    var id=typeof b==='string'?b:(b.id||b.name||'');
    var name=typeof b==='string'?b:(b.name||b.id||'');
    if(!id)return;
    html+='<option value="'+String(id).replace(/"/g,'&quot;')+'"'+(String(cur)===String(id)?' selected':'')+'>'+String(name).replace(/</g,'&lt;')+'</option>';
  });
  return html;
}
function suiteIsAllBranches(id){
  var v=String(id||'').trim();
  return !v||v==='ALL'||v==='All'||v==='All Branches';
}


var WS={key:'',clients:[],clientId:'',sheets:[],uploadUrl:'',month:'',sheetId:'',view:null,filter:'',busy:false};
function wsEl(id){return document.getElementById(id);}
function wsH(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
function wsA(s){return wsH(s).replace(/"/g,'&quot;');}
function wsTap(b){if(b&&window.suiteTapFeedback) window.suiteTapFeedback(b);}
function wsRs(n){return 'Rs. '+Number(n||0).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});}
function wsStamp(iso){
  if(!iso) return '';
  try{return new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}).format(new Date(iso)).replace(',','');}catch(e){return String(iso).slice(0,16);}
}
function wsCopy(text){
  text=String(text||'');
  function ok(){alert('Link copied. You can paste it in WhatsApp.');}
  if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(text).then(ok).catch(function(){prompt('Copy this link',text);});}
  else prompt('Copy this link',text);
}
function wsStart(){
  var root=wsEl('ws_root');
  if(!root) return;
  var key=(wsIsMgmt()?'m':'h')+'|'+wsBranchFilter();
  if(WS.key!==key){
    WS={key:key,clients:[],clientId:'',sheets:[],uploadUrl:'',month:wsMonthsBack(1)[0],sheetId:'',view:null,filter:'',busy:true,dash:null,dashBusy:false};
    wsPaint();
    wsCall('clients',{}).then(function(res){
      WS.busy=false;
      if(res.s!==200){root.innerHTML='<p class="ws-bad">'+wsH(res.j.error||'Could not load the clients.')+'</p>';return;}
      WS.clients=res.j.clients||[];
      WS.uploadUrl=res.j.uploadUrl||'';
      WS.canQr=!!res.j.canQr;WS.qrSentAt=res.j.qrSentAt||'';WS.qrSentTo=res.j.qrSentTo||'';WS.selfUrl=res.j.selfUrl||'';
      wsLoadDash();
    }).catch(function(){WS.busy=false;root.innerHTML='<p class="ws-bad">Could not load. Check internet.</p>';});
    return;
  }
  wsPaint();
}
function wsLoadSheets(){
  WS.busy=true;wsPaint();
  wsCall('sheets',{clientId:WS.clientId}).then(function(res){
    WS.busy=false;
    if(res.s!==200){alert(res.j.error||'Could not load the Wage Slips.');wsPaint();return;}
    WS.sheets=res.j.sheets||[];
    var have=(WS.sheets||[]).map(function(x){return x.month;}).sort().reverse();
    if(wsMonths().indexOf(WS.month)<0) WS.month=have[0]||wsMonthsBack(1)[0];
    wsPaint();
  }).catch(function(){WS.busy=false;alert('Could not load. Check internet.');wsPaint();});
}
var WS_MONTH_NAMES=['January','February','March','April','May','June','July','August','September','October','November','December'];
function wsMonthsBack(from){
  var d=new Date(Date.now()+330*60000),y=d.getUTCFullYear(),m=d.getUTCMonth()+1,out=[];
  for(var i=0;i<from+12;i++){if(i>=from) out.push(y+'-'+(m<10?'0':'')+m);m--;if(!m){m=12;y--;}}
  return out;
}
function wsMonths(){
  var seen={},out=[];
  wsMonthsBack(0).concat((WS.sheets||[]).map(function(s){return s.month;})).forEach(function(m){if(m&&!seen[m]){seen[m]=1;out.push(m);}});
  return out.sort().reverse();
}
function wsMonthLabel(m){
  var p=String(m||'').split('-'),n=Number(p[1]);
  return n>=1&&n<=12?WS_MONTH_NAMES[n-1]+' '+p[0]:String(m||'');
}
function wsClient(){return (WS.clients||[]).filter(function(c){return c.id===WS.clientId;})[0]||null;}
function wsPickClient(sel){WS.clientId=sel.value||'';WS.sheetId='';WS.view=null;if(WS.clientId) wsLoadSheets(); else wsLoadDash();}
function wsPickMonth(sel){WS.month=sel.value||'';WS.sheetId='';WS.view=null;wsLoadDash();}
function wsToDash(btn){wsTap(btn);WS.clientId='';WS.sheetId='';WS.view=null;wsLoadDash();}
function wsDashOpen(btn){wsTap(btn);WS.clientId=btn.getAttribute('data-id')||'';WS.sheetId='';WS.view=null;if(WS.clientId){wsLoadSheets();try{wsEl('ws_root').scrollIntoView({behavior:'smooth',block:'start'});}catch(e){}}}
function wsLoadDash(){
  WS.dashBusy=true;wsPaint();
  wsCall('dash',{month:WS.month}).then(function(res){
    WS.dashBusy=false;
    WS.dash=res.s===200?res.j:{error:res.j.error||'Could not load the dashboard.'};
    wsPaint();
  }).catch(function(){WS.dashBusy=false;WS.dash={error:'Could not load. Check internet.'};wsPaint();});
}
var WD_COLOURS=['#2563eb','#16a34a','#d97706','#db2777','#7c3aed','#0891b2','#dc2626','#65a30d','#ea580c','#0d9488','#9333ea','#ca8a04','#4f46e5','#e11d48','#0284c7','#c026d3'];
function wdColour(name){var h=0,t=String(name||'');for(var i=0;i<t.length;i++){h=(h*31+t.charCodeAt(i))%9973;}return WD_COLOURS[h%WD_COLOURS.length];}
function wdRs(n){return 'Rs. '+Math.round(Number(n||0)).toLocaleString('en-IN');}
function wdPct(a,b){return b?Math.round(a*100/b):0;}
function wdKpi(label,value,sub,from,to){return '<div class="wd-kpi" style="background:linear-gradient(135deg,'+from+','+to+')"><span>'+wsH(label)+'</span><b>'+wsH(value)+'</b>'+(sub?'<small>'+wsH(sub)+'</small>':'')+'</div>';}
function wdBar(label,pct,col){return '<div><label><span>'+wsH(label)+'</span><b>'+pct+'%</b></label><div class="wd-bar"><i style="width:'+Math.max(0,Math.min(100,pct))+'%;background:'+col+'"></i></div></div>';}
function wdPill(n,total,goodCol){
  var col=!n?'#475569':(n>=total?goodCol:'#d97706');
  return '<span class="wd-pill" style="background:'+col+'">'+n+'</span>';
}
function wsDashHtml(){
  var d=WS.dash;
  var head='<div class="wd-head"><h3>Wage Slip Dashboard — '+wsH(wsMonthLabel(WS.month))+'</h3><button type="button" class="btn btn-sm btn-ol" onclick="wsTap(this);wsLoadDash()">Refresh</button></div>';
  if(WS.dashBusy||!d) return '<div class="panel">'+head+'<p class="ws-note">Loading the dashboard…</p></div>';
  if(d.error) return '<div class="panel">'+head+'<p class="ws-bad">'+wsH(d.error)+'</p></div>';
  var t=d.totals||{};
  var h='<div class="panel">'+head+'<div class="wd-kpis">'+
    wdKpi('Branches',(t.branches||0)+' / '+(t.branchesTotal||0),'with wage slips','#2563eb','#1e3a8a')+
    wdKpi('Clients',(t.clientsUploaded||0)+' / '+(t.clientsTotal||0),'uploaded','#7c3aed','#4c1d95')+
    wdKpi('Employees',String(t.employees||0),'on wage slips','#0891b2','#155e75')+
    wdKpi('Net pay',wdRs(t.net),'this month','#16a34a','#14532d')+
    wdKpi('Sent',(t.sent||0)+' ('+wdPct(t.sent||0,t.employees||0)+'%)','wage slips sent','#d97706','#78350f')+
    wdKpi('Opened',(t.opened||0)+' ('+wdPct(t.opened||0,t.sent||0)+'%)','by employees','#db2777','#831843')+
    wdKpi('Acknowledged',(t.acked||0)+' ('+wdPct(t.acked||0,t.employees||0)+'%)','confirmed received','#0d9488','#134e4a')+
    wdKpi('No mobile',String(t.noMobile||0),'need a number','#dc2626','#7f1d1d')+
    '</div>';
  var list=d.branches||[];
  if(!list.length) h+='<p class="ws-note">No clients in this branch yet.</p>';
  list.forEach(function(b){
    var col=wdColour(b.branch);
    h+='<div class="wd-br" style="border-left:6px solid '+col+'">'+
      '<div class="wd-brh" style="background:linear-gradient(135deg,'+col+','+col+'88)"><h4>'+wsH(b.branch)+'</h4><div class="wd-chips">'+
      '<span class="wd-chip">'+b.clientsUploaded+' / '+b.clientsTotal+' clients</span>'+
      '<span class="wd-chip">'+b.employees+' employees</span>'+
      '<span class="wd-chip">'+wdRs(b.net)+'</span>'+
      '<span class="wd-chip">Sent '+b.sent+'</span>'+
      '<span class="wd-chip">Opened '+b.opened+'</span>'+
      '<span class="wd-chip">Acknowledged '+(b.acked||0)+'</span>'+
      (b.noMobile?'<span class="wd-chip" style="background:rgba(127,29,29,.75)">No mobile '+b.noMobile+'</span>':'')+
      '</div></div>';
    if(b.clientsUploaded){
      h+='<div class="wd-bars">'+
        wdBar('Clients uploaded',wdPct(b.clientsUploaded,b.clientsTotal),'#a78bfa')+
        wdBar('Wage slips sent',wdPct(b.sent,b.employees),'#fbbf24')+
        wdBar('Opened by employees',wdPct(b.opened,b.sent),'#f472b6')+
        wdBar('Mobile ready',wdPct(b.employees-b.noMobile,b.employees),'#34d399')+
        wdBar('Acknowledged',wdPct(b.acked||0,b.employees),'#2dd4bf')+
        '</div><div class="wd-body"><table class="wd-tbl"><thead><tr><th>Client</th><th class="wd-num">Units</th><th class="wd-num">Employees</th><th class="wd-num">Net pay</th><th class="wd-num">Sent</th><th class="wd-num">Opened</th><th class="wd-num">Acknowledged</th><th class="wd-num">No mobile</th><th></th></tr></thead><tbody>'+
        (b.clients||[]).map(function(c){
          return '<tr'+(c.clientId===WS.clientId?' style="background:rgba(250,204,21,.16)"':'')+'><td><b>'+wsH(c.clientName)+'</b></td><td class="wd-num">'+c.units+'</td><td class="wd-num">'+c.employees+'</td><td class="wd-num">'+wdRs(c.net)+'</td>'+
            '<td class="wd-num">'+wdPill(c.sent,c.employees,'#16a34a')+'</td><td class="wd-num">'+wdPill(c.opened,c.sent,'#db2777')+'</td><td class="wd-num">'+wdPill(c.acked||0,c.employees,'#0d9488')+'</td>'+
            '<td class="wd-num">'+(c.noMobile?'<span class="wd-pill" style="background:#dc2626">'+c.noMobile+'</span>':'<span class="wd-pill" style="background:#16a34a">0</span>')+'</td>'+
            '<td><button type="button" class="btn btn-sm" data-id="'+wsA(c.clientId)+'" onclick="wsDashOpen(this)">Open</button></td></tr>';
        }).join('')+'</tbody></table>';
    } else h+='<div class="wd-body"><p class="ws-note" style="margin:10px 0 0">No wage slip uploaded yet for '+wsH(wsMonthLabel(WS.month))+'.</p>';
    if(b.pending&&b.pending.length) h+='<details><summary>Not uploaded yet ('+b.pending.length+')</summary><p>'+b.pending.map(wsH).join(' · ')+'</p></details>';
    h+='</div></div>';
  });
  return h+'</div>';
}
function wsPaint(){
  var root=wsEl('ws_root');
  if(!root) return;
  if(WS.sheetId){root.innerHTML=wsSheetHtml();return;}
  var copts='<option value="">— Select client —</option>'+(WS.clients||[]).map(function(c){return '<option value="'+wsA(c.id)+'"'+(c.id===WS.clientId?' selected':'')+'>'+wsH(c.name)+(wsIsMgmt()&&!wsBranchFilter()?' ('+wsH(c.branchId)+')':'')+'</option>';}).join('');
  var months=wsMonths();
  var hasSheet={};(WS.sheets||[]).forEach(function(x){hasSheet[x.month]=1;});
  var mopts=months.map(function(m){return '<option value="'+wsA(m)+'"'+(m===WS.month?' selected':'')+'>'+wsH(wsMonthLabel(m))+(hasSheet[m]?' ✓':'')+'</option>';}).join('');
  var h='<div class="panel"><div class="ws-row">'+
    '<div><label>Client</label><select onchange="wsPickClient(this)">'+copts+'</select></div>'+
    '<div><label>Month</label><select onchange="wsPickMonth(this)">'+mopts+'</select></div>'+
    (WS.clientId?'<div class="ws-btncell"><button type="button" class="btn btn-sm btn-ol" onclick="wsToDash(this)">← Dashboard</button></div>':'')+'</div>'+
    (wsIsMgmt()?'<div class="ws-row"><div class="ws-btncell"><button type="button" class="btn" style="font-size:16px;padding:10px 16px" onclick="wsDlReport(this)">📥 Wage Slip Download Report</button></div>'+
      '<div class="ws-btncell"><button type="button" class="btn" onclick="wsReady(this)">✅ Download check</button></div>'+
      '<div class="ws-btncell"><button type="button" class="btn btn-ol" onclick="wsHealth(this)">🔍 Check Wage Slips</button></div></div>':'');
  if(WS.busy) h+='<p class="ws-note">Loading…</p>';
  else if(!WS.clients.length) h+='<p class="ws-note">No outsourcing client in this branch yet.</p>';
  else if(!WS.clientId) h+='<p class="ws-note">Select a client above, or tap Open on a client in the dashboard below.</p>';
  h+='</div>';
  if(wsIsMgmt()) h+=wsReadyHtml();
  if(WS.clientId&&!WS.busy){
    h+=wsUnitsCard();
    h+=wsUploadCard();
  }
  if(!WS.busy) h+=wsDashHtml();
  if(!WS.busy) h+=wsSelfCard()+wsPayrollCard();
  if(!WS.busy&&wsIsMgmt()) h+=wsHealthCard();
  root.innerHTML=h;
}
function wsHealthCard(){
  var r=WS.health;
  var h='<div class="panel" id="ws_health"><h3>🔍 Check Wage Slips</h3>'+
    '<p class="ws-note">Checks every uploaded Wage Slip of the month selected above: can each employee open their own Wage Slip with Emp Id and bank account number? Type an Emp Id to see why one guard cannot open his slip.</p>'+
    '<div class="ws-row"><div><label>Emp Id (optional)</label><input id="ws_h_emp" value="'+wsA(WS.healthEmp||'')+'" placeholder="e.g. 0101018722"></div>'+
    '<div class="ws-btncell"><button type="button" class="btn" onclick="wsHealth(this)">Check Wage Slips</button></div>'+
    '<div class="ws-btncell"><button type="button" class="btn btn-ol" onclick="wsDlReport(this)">📥 Wage Slip Download Report</button></div></div>';
  if(WS.healthBusy) h+='<p class="ws-note">Checking…</p>';
  h+=wsDlReportHtml();
  if(r&&!WS.healthBusy){
    var months=Object.keys(r.byMonth||{}).sort().reverse().map(function(m){return wsH(wsMonthLabel(m))+': '+r.byMonth[m];}).join(' · ');
    h+='<p class="ws-note"><b>'+wsH(r.monthLabel)+'</b> — '+r.sheets.length+' sheet(s) · '+r.totalRows+' employees · <b>'+r.totalReady+'</b> can open with Emp Id + bank · '+r.withProblems+' sheet(s) need attention.</p>'+
      '<p class="ws-note">Staff QR opens <b>'+wsH(r.selfMonthLabel)+'</b> Wage Slips. Sheets stored by month: '+(months||'none')+'</p>';
    if(r.month!==r.selfMonth) h+='<p class="ws-bad">Note: the staff QR shows '+wsH(r.selfMonthLabel)+' only. Select '+wsH(r.selfMonthLabel)+' above to check what staff can open today.</p>';
    if(r.empId){
      if(!r.found.length) h+='<p class="ws-bad">Emp Id '+wsH(r.empId)+' is not in any '+wsH(r.monthLabel)+' Wage Slip. Payroll must upload the file of his client for this month.</p>';
      else h+=r.found.map(function(f){
        return '<p class="'+(f.hasBank?'ws-ok':'ws-bad')+'">Emp Id '+wsH(r.empId)+' — <b>'+wsH(f.name)+'</b> · '+wsH(f.clientName)+' · '+wsH(f.unitName)+' ('+wsH(f.branchId)+') · '+
          (f.hasBank?'bank account ends ..'+wsH(f.bankEnds):'NO bank account number in the sheet')+' · downloaded '+f.downloads+' of 2</p>';
      }).join('');
      h+='<p class="ws-note">Wrong tries today: '+r.wrongTries+' of '+r.maxTries+'.'+(r.wrongTries?' <button type="button" class="btn btn-sm btn-ol" onclick="wsHealthReset(this)">Clear wrong tries</button>':'')+'</p>';
    }
    if(r.sheets.length){
      h+='<div class="tblwrap"><table><thead><tr><th>Branch</th><th>Client</th><th>Unit</th><th>Employees</th><th>Can open</th><th>Check</th></tr></thead><tbody>'+
        r.sheets.map(function(x){
          return '<tr><td>'+wsH(x.branchId)+'</td><td>'+wsH(x.clientName)+'</td><td>'+wsH(x.unitName)+'<div class="ws-note">'+wsH(x.uploadedBy)+' · '+wsH(wsStamp(x.uploadedAt))+'</div></td>'+
            '<td style="text-align:right">'+x.rows+'</td><td style="text-align:right">'+x.ready+'</td>'+
            '<td>'+(x.problems.length?'<span class="ws-bad">✗ '+x.problems.map(wsH).join('<br>✗ ')+'</span>'+wsHealthWho('No bank account number',x.noBank)+wsHealthWho('Emp Id twice',x.twice):'<span class="ws-ok">✓ All good</span>')+'</td></tr>';
        }).join('')+'</tbody></table></div>';
    } else h+='<p class="ws-bad">No Wage Slip is uploaded for '+wsH(r.monthLabel)+' yet.</p>';
  }
  return h+'</div>';
}
function wsHealthWho(title,list){
  if(!list||!list.length) return '';
  return '<div class="ws-note" style="margin-top:6px"><b>'+wsH(title)+':</b><br>'+list.map(function(p){return wsH(p.empId)+' — '+wsH(p.name);}).join('<br>')+'</div>';
}
function wsHealth(btn){
  wsTap(btn);
  var e=wsEl('ws_h_emp');WS.healthEmp=e?e.value.trim():'';
  WS.healthBusy=true;wsPaint();
  wsCall('health',{month:WS.month||'',empId:WS.healthEmp}).then(function(res){
    WS.healthBusy=false;
    if(res.s!==200){alert(res.j.error||'Could not check.');wsPaint();return;}
    WS.health=res.j;wsPaint();
    var p=wsEl('ws_health');if(p&&p.scrollIntoView) p.scrollIntoView({behavior:'smooth',block:'start'});
  }).catch(function(){WS.healthBusy=false;wsPaint();alert('Could not check. Check internet.');});
}
var WR={month:''};
function wrStart(){
  if(!WR.month) WR.month=wsMonthsBack(1)[0];
  wrLoad(null);
}
function wrPaint(){
  var root=wsEl('wr_root');
  if(!root) return;
  var mopts=wsMonthsBack(0).map(function(m){return '<option value="'+wsA(m)+'"'+(m===WR.month?' selected':'')+'>'+wsH(wsMonthLabel(m))+'</option>';}).join('');
  root.innerHTML='<div class="panel"><div class="ws-row"><div style="max-width:260px"><label>Month</label><select onchange="WR.month=this.value;wrLoad(null)">'+mopts+'</select></div>'+
    '<div class="ws-btncell"><button type="button" class="btn" onclick="wrLoad(this)">↻ Refresh report</button></div>'+
    '<div class="ws-btncell"><button type="button" class="btn btn-ol" onclick="wsReady(this)">✅ Download check</button></div></div>'+
    wsReadyHtml()+
    (WS.dl||WS.dlBusy?wsDlReportHtml():'<p class="ws-note">Loading…</p>')+'</div>';
}
function wrLoad(btn){
  wsTap(btn);
  WS.dlBusy=true;WS.dl=null;wrPaint();
  wsCall('dlReport',{month:WR.month}).then(function(res){
    WS.dlBusy=false;
    if(res.s!==200){alert(res.j.error||'Could not load the report.');wrPaint();return;}
    WS.dl=res.j;wrPaint();
  }).catch(function(){WS.dlBusy=false;wrPaint();alert('Could not load the report. Check internet.');});
}
function wsDlReport(btn){
  wsTap(btn);
  WS.dlBusy=true;WS.dl=null;wsPaint();
  wsCall('dlReport',{month:WS.month||''}).then(function(res){
    WS.dlBusy=false;
    if(res.s!==200){alert(res.j.error||'Could not load the report.');wsPaint();return;}
    WS.dl=res.j;wsPaint();
    var p=wsEl('ws_dl');if(p&&p.scrollIntoView) p.scrollIntoView({behavior:'smooth',block:'start'});
  }).catch(function(){WS.dlBusy=false;wsPaint();alert('Could not load the report. Check internet.');});
}
function wsDlReportHtml(){
  if(WS.dlBusy) return '<p class="ws-note" id="ws_dl">Loading the download report…</p>';
  var r=WS.dl;
  if(!r) return '';
  var h='<div id="ws_dl" style="margin-top:14px"><h3 style="margin:0 0 6px">📥 Download report — '+wsH(r.monthLabel)+'</h3>'+
    '<p class="ws-note" style="font-size:15px">'+r.totalRows+' employees · <b class="ws-ok">'+r.totalHave+'</b> have their Wage Slip · <b>'+(r.totalRows-r.totalHave)+'</b> not yet.</p>';
  var fails=[];
  r.units.forEach(function(u){u.notYet.forEach(function(p){if(p.failed) fails.push({u:u,p:p});});});
  var miss=r.misses||[],mob=r.mobMisses||[],all=miss.length+mob.length+fails.length;
  h+='<div class="panel" style="border:2px solid '+(all?'#f87171':'#22c55e')+';margin:10px 0">'+
    '<h3 style="margin:0 0 6px" class="'+(all?'ws-bad':'ws-ok')+'">'+(all?'❌ Could not download — '+all:'✓ Nobody has failed so far')+'</h3>';
  if(miss.length) h+='<p style="margin:8px 0 4px"><b>Emp Id not in any '+wsH(r.monthLabel)+' Wage Slip ('+miss.length+')</b> — not in the file Payroll uploaded, or typed wrong:</p>'+
    '<div class="ws-note">'+miss.map(function(x){return '<b>'+wsH(x.empId)+'</b>'+(x.site?' · '+wsH(x.site):'')+' · '+x.n+' time(s) · '+wsH(wsTries(x.tries,x.n,x.last));}).join('<br>')+'</div>';
  if(mob.length) h+='<p style="margin:10px 0 4px"><b>Mobile number not on any Wage Slip ('+mob.length+')</b>:</p>'+
    '<div class="ws-note">'+mob.map(function(x){return '<b>'+wsH(x.mobile)+'</b>'+(x.site?' · '+wsH(x.site):'')+(x.reg&&x.reg.length?' · Guard register Emp Id '+wsH(x.reg.join(', '))+' (not in the Wage Slip)':'')+' · '+x.n+' time(s) · '+wsH(wsTries(x.tries,x.n,x.last));}).join('<br>')+'</div>';
  if(fails.length) h+='<p style="margin:10px 0 4px"><b>Bank digits did not match ('+fails.length+')</b>:</p>'+
    '<div class="ws-note">'+fails.map(function(f){return '<b>'+wsH(f.p.empId)+' — '+wsH(f.p.name)+'</b> · '+wsH(f.u.branchId)+' · '+wsH(f.u.clientName)+' / '+wsH(f.u.unitName)+' · '+wsH(f.p.reason)+' · '+wsH(wsTries(f.p.tries,f.p.failed));}).join('<br>')+'</div>';
  h+='</div>';
  h+='<div class="ws-row"><div class="ws-btncell"><button type="button" class="btn btn-sm" onclick="wsDlCsv(this)">Save list as Excel</button></div></div>';
  if(!r.units.length) return h+'<p class="ws-bad">No Wage Slip is uploaded for '+wsH(r.monthLabel)+' yet.</p></div>';
  WS.dlUnits=r.units.slice().sort(function(a,b){return b.failed-a.failed;});
  h+='<p class="ws-note" style="margin-top:10px">Site-wise ('+r.units.length+' sites) — tap <b>Names</b> to see who downloaded and who has not.</p>'+
    '<div class="tblwrap"><table><thead><tr><th>Branch</th><th>Client</th><th>Unit (site)</th><th>Employees</th><th>Downloaded (QR)</th><th>Opened link</th><th>Not yet</th><th>Tried &amp; failed</th></tr></thead><tbody>'+
    WS.dlUnits.map(function(u,i){
      return '<tr><td>'+wsH(u.branchId)+'</td><td>'+wsH(u.clientName)+'</td><td>'+wsH(u.unitName)+
        ' <button type="button" class="btn btn-sm btn-ol" onclick="wsDlNames(this,'+i+')">Names</button><div id="ws_dln_'+i+'"></div></td>'+
        '<td style="text-align:right">'+u.rows+'</td><td style="text-align:right">'+u.byQr+'</td><td style="text-align:right">'+u.byLink+'</td>'+
        '<td style="text-align:right">'+u.notYet.length+'</td><td style="text-align:right">'+(u.failed?'<b class="ws-bad">'+u.failed+'</b>':'0')+'</td></tr>';
    }).join('')+'</tbody></table></div>';
  return h+'</div>';
}
function wsDlNames(btn,i){
  wsTap(btn);
  var box=wsEl('ws_dln_'+i),u=(WS.dlUnits||[])[i];
  if(!box||!u) return;
  if(box.innerHTML){box.innerHTML='';return;}
  box.innerHTML=(u.have.length?'<div class="ws-ok" style="margin-top:6px"><b>Downloaded — '+u.have.length+'</b></div>'+
    u.have.map(function(p){return '<div class="ws-note">'+wsH(p.empId)+' — <b>'+wsH(p.name)+'</b> · '+wsH(wsWhen(p.at))+' · '+wsH(p.how)+(p.site?' · typed: '+wsH(p.site):'')+(p.times>1?' · '+p.times+' times':'')+(p.failed?' · <span class="ws-bad">failed tries before: '+wsH(wsTries(p.tries,p.failed))+'</span>':'')+'</div>';}).join(''):'')+
    (u.notYet.length?'<div class="ws-bad" style="margin-top:6px"><b>Not yet — '+u.notYet.length+'</b></div>'+
    u.notYet.map(function(p){return '<div class="'+(p.failed?'ws-bad':'ws-note')+'">'+wsH(p.empId)+' — <b>'+wsH(p.name)+'</b> · '+wsH(p.reason)+(p.failed?' · tries: '+wsH(wsTries(p.tries,p.failed)):'')+'</div>';}).join(''):'');
}
function wsReadyMonth(){return wsEl('wr_root')?WR.month:(WS.month||'');}
function wsReadyRepaint(){if(wsEl('wr_root')) wrPaint(); else wsPaint();}
function wsReady(btn){
  wsTap(btn);
  WS.readyBusy=true;WS.ready=null;wsReadyRepaint();
  wsCall('readyCheck',{month:wsReadyMonth()}).then(function(res){
    WS.readyBusy=false;
    if(res.s!==200){alert(res.j.error||'Could not run the download check.');wsReadyRepaint();return;}
    WS.ready=res.j;wsReadyRepaint();
    var p=wsEl('ws_ready');if(p&&p.scrollIntoView) p.scrollIntoView({behavior:'smooth',block:'start'});
  }).catch(function(){WS.readyBusy=false;wsReadyRepaint();alert('Could not run the download check. Check internet.');});
}
function wsReadyHtml(){
  if(WS.readyBusy) return '<div class="panel" id="ws_ready"><p class="ws-note">Checking that every staff member can download … please wait.</p></div>';
  var j=WS.ready;
  if(!j) return '';
  var bad=j.cannotCount>0||j.broken.length>0;
  var h='<div class="panel" id="ws_ready" style="border:2px solid '+(bad?'#f87171':'#22c55e')+'"><h3 style="margin:0 0 6px">✅ Download check — '+wsH(j.monthLabel)+'</h3>'+
    '<p class="'+(bad?'ws-bad':'ws-ok')+'" style="font-size:16px;margin:0 0 6px">'+(bad?'✗ ':'✓ ')+j.canDownload+' of '+j.rows+' staff can download now ('+j.sheets+' sites).</p>'+
    '<p class="ws-note">Emp Id + bank and Mobile + PIN: '+j.both+' · Emp Id + bank only: '+j.bankOnly+' · Mobile + PIN only: '+j.mobOnly+(j.tested?' · Real download test: '+j.testedOk+' of '+j.tested+' sites passed':'')+'</p>'+
    (j.live?'':'<p class="ws-bad">The QR gives '+wsH(j.liveLabel)+' Wage Slips now. '+wsH(j.monthLabel)+' opens on the QR from next month.</p>');
  if(j.broken.length) h+='<p class="ws-bad">Please upload these again: '+j.broken.map(wsH).join(' · ')+'</p>';
  if(j.cannot.length) h+='<p class="ws-bad" style="margin:8px 0 4px"><b>'+j.cannotCount+' cannot download:</b></p><div class="ws-note" style="max-height:340px;overflow:auto">'+
    j.cannot.map(function(x){return wsH(x.empId)+' — <b>'+wsH(x.name)+'</b> · '+wsH(x.branch)+' · '+wsH(x.client)+' / '+wsH(x.unit)+' — <span class="ws-bad">'+wsH(x.reason)+'</span>';}).join('<br>')+'</div>';
  return h+'</div>';
}
function wsWhen(iso){
  if(!iso) return '';
  try{return new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:true}).format(new Date(iso)).replace(',','');}catch(e){return String(iso).slice(0,16);}
}
function wsTries(list,n,last){
  var t=(list||[]).map(wsWhen);
  if(!t.length&&last) t=[wsWhen(last)];
  if(n>t.length) t.unshift((n-t.length)+' earlier (time not kept)');
  return t.join(', ');
}
function wsCsvCell(v){v=String(v==null?'':v);return /[",\\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v;}
function wsDlCsv(btn){
  wsTap(btn);
  var r=WS.dl;if(!r) return;
  var lines=[['Branch','Client','Unit (site)','Emp Id','Name','Status','Downloaded on','How','Failed tries','Failed try date and time','Client and location typed by staff'].join(',')];
  r.units.forEach(function(u){
    u.have.forEach(function(p){lines.push([u.branchId,u.clientName,u.unitName,p.empId,p.name,'Downloaded',wsWhen(p.at),p.how,p.failed||'',p.failed?wsTries(p.tries,p.failed):'',p.site||''].map(wsCsvCell).join(','));});
    u.notYet.forEach(function(p){lines.push([u.branchId,u.clientName,u.unitName,p.empId,p.name,'Not yet — '+p.reason,'','',p.failed||'',p.failed?wsTries(p.tries,p.failed):''].map(wsCsvCell).join(','));});
  });
  (r.misses||[]).forEach(function(x){lines.push(['','','Not in any sheet',x.empId,'','Emp Id not in any uploaded Wage Slip','','',x.n,wsTries(x.tries,x.n,x.last),x.site||''].map(wsCsvCell).join(','));});
  (r.mobMisses||[]).forEach(function(x){lines.push(['','','Not in any sheet',(x.reg||[]).join(' / '),'Mobile '+x.mobile,'Mobile number not on any Wage Slip','','',x.n,wsTries(x.tries,x.n,x.last),x.site||''].map(wsCsvCell).join(','));});
  var blob=new Blob(['\\ufeff'+lines.join('\\r\\n')],{type:'text/csv;charset=utf-8'});
  var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='Wage Slip downloads - '+r.monthLabel+'.csv';
  document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},1500);
}
function wsHealthReset(btn){
  wsTap(btn);
  if(!WS.healthEmp) return;
  btn.disabled=true;
  wsCall('healthReset',{empId:WS.healthEmp}).then(function(res){
    if(res.s!==200){btn.disabled=false;alert(res.j.error||'Could not clear.');return;}
    wsHealth(null);
  }).catch(function(){btn.disabled=false;alert('Could not clear. Check internet.');});
}
function wsUnitsCard(){
  var list=(WS.sheets||[]).filter(function(s){return s.month===WS.month;});
  if(!list.length) return '<div class="panel"><h3>Wage slip</h3><p class="ws-note">No Wage Slip uploaded yet for this client for '+wsH(wsMonthLabel(WS.month))+'. Payroll uploads it on the Head Office Payroll link, or you can upload the Excel file yourself below.</p></div>';
  var tot=0,emp=0,sent=0;
  var rows=list.map(function(s){
    tot+=Number(s.net||0);emp+=Number(s.count||0);sent+=Number(s.sent||0);
    return '<tr><td><b>'+wsH(s.unitName)+'</b></td><td style="text-align:right">'+s.count+'</td><td style="text-align:right">'+wsRs(s.net)+'</td><td style="text-align:right">'+s.sent+'</td><td style="text-align:right">'+s.opened+'</td>'+
      '<td>'+wsH(s.uploadedBy)+'<div class="ws-note">'+wsH(wsStamp(s.uploadedAt))+'</div></td>'+
      '<td><button type="button" class="btn btn-sm" data-id="'+wsA(s.id)+'" onclick="wsOpen(this)">Open</button>'+
      (s.sent?'':' <button type="button" class="btn btn-sm btn-ol" data-id="'+wsA(s.id)+'" onclick="wsRemove(this)">Remove</button>')+'</td></tr>';
  }).join('');
  return '<div class="panel"><h3>Wage slip — '+wsH(wsMonthLabel(WS.month))+'</h3><p class="ws-note">'+list.length+' unit(s) · '+emp+' employees · Net pay '+wsRs(tot)+' · '+sent+' wage slips sent</p>'+
    '<div class="tblwrap"><table><thead><tr><th>Unit</th><th>Employees</th><th>Net pay</th><th>Wage slips sent</th><th>Opened</th><th>Uploaded by</th><th></th></tr></thead><tbody>'+rows+'</tbody></table></div></div>';
}
function wsPayrollText(){
  return 'Agile Security Force Private Limited\\nWage Sheet upload — all clients\\n\\nDear Payroll team,\\n\\nEvery month, please open this link (or scan the QR), select the month, type your name and choose all the Excel Wage Slip files of all clients at once, then tap Upload. If a file asks for its client, select it and tap Upload this file.\\n\\n'+WS.uploadUrl+'\\n\\nThank you.';
}
function wsQrImg(url,n,p){return '/api/qr?p='+(p||'wage-slip')+'&s='+n+'&v=2&d='+encodeURIComponent(url);}
function wsQrBox(url,px,alt,p){return '<div class="ws-qb" style="width:'+px+'px"><img src="'+wsA(wsQrImg(url,600,p))+'" alt="'+wsA(alt)+'"></div>';}
function wsPrintQr(btn){
  wsTap(btn);
  var h='<!doctype html><html><head><meta charset="utf-8"><title>Wage Slip upload QR — Payroll</title>'+
    '<style>body{font-family:Arial,sans-serif;margin:24px;color:#0f172a;text-align:center}h1{font-size:24px;margin:0 0 6px}h2{font-size:18px;margin:0 0 18px;font-weight:400}'+
    'img{width:360px;height:auto;border:1px solid #94a3b8;border-radius:12px;padding:8px}ol{text-align:left;max-width:520px;margin:18px auto;font-size:17px;line-height:1.6}'+
    '.np{font-size:16px;padding:8px 16px;margin-bottom:12px}@media print{.np{display:none}}</style></head><body>'+
    '<button class="np" onclick="window.print()">Print</button>'+
    '<h1>Agile Security Force Private Limited</h1><h2>Wage Slip upload — Payroll — all clients, every month</h2>'+
    '<div style="width:360px;margin:0 auto"><img src="'+wsA(location.origin+wsQrImg(WS.uploadUrl,800,'wage-upload'))+'" alt="Wage Slip upload QR" style="width:360px;height:auto;padding:0;border:0"></div>'+
    '<ol><li>Scan this QR.</li><li>Select the month and type your name.</li><li>Choose all the Excel Wage Slip files (all clients at once) and tap Upload.</li><li>If a file asks for its client, select it and tap Upload this file.</li></ol>'+
    '<p style="font-size:13px;color:#475569;word-break:break-all">'+wsH(WS.uploadUrl)+'</p></body></html>';
  var w=window.open('','_blank');
  if(!w){alert('Please allow pop-ups for this site, then tap again.');return;}
  w.document.write(h);w.document.close();
}
function wsSendQr(btn){
  wsTap(btn);
  var fmd=!!(wsEl('ws_qr_fmd')&&wsEl('ws_qr_fmd').checked);
  if(!confirm('Send the Payroll QR by mail and WhatsApp to Payroll'+(fmd?' and FMD':'')+'?')) return;
  var msg=wsEl('ws_qr_msg');
  btn.disabled=true;if(msg) msg.innerHTML='Sending…';
  wsCall('sendQr',{fmd:fmd}).then(function(res){
    btn.disabled=false;
    if(res.s!==200){if(msg) msg.innerHTML='<span class="ws-bad">'+wsH(res.j.error||'Could not send.')+'</span>';return;}
    WS.qrSentAt=new Date().toISOString();WS.qrSentTo=fmd?'Payroll + FMD':'Payroll';
    var lines=(res.j.results||[]).map(function(r){
      return r.ok?('<span class="ws-ok">✓ '+wsH(r.team)+' — '+wsH(r.to)+'</span>'):
        ('<span class="ws-bad">✗ '+wsH(r.team)+' — '+wsH(r.to)+' — '+wsH(r.error||'did not go')+'</span>'+(r.waUrl?' <a class="btn btn-sm" target="_blank" rel="noopener" href="'+wsA(r.waUrl)+'">Send by hand</a>':''));
    });
    if(msg) msg.innerHTML=lines.join('<br>');
  }).catch(function(){btn.disabled=false;if(msg) msg.innerHTML='<span class="ws-bad">Could not send. Check internet.</span>';});
}
function wsPayrollCard(){
  if(!WS.canQr) return '<div class="panel"><h3>Payroll upload</h3><p class="ws-note">Payroll uploads every client\\'s Wage Slip each month with the Head Office Payroll QR. You will get a mail when your client\\'s Wage Slip arrives. You can also upload it yourself above (select the client first).</p></div>';
  if(!WS.uploadUrl){
    return '<div class="panel"><h3>Payroll upload — one QR code</h3><p class="ws-note">Make <b>one</b> QR code for Payroll for <b>all clients of all branches</b>. Every month they scan it, select the month and upload all the Excel Wage Slip files at once — each file goes to its own client and branch. No sign-in needed.</p>'+
      '<button type="button" class="btn btn-sm gold" onclick="wsNewKey(this,false)">Make the Payroll QR code</button></div>';
  }
  return '<div class="panel"><h3>Payroll upload — one QR code (all clients)</h3>'+
    '<div class="ws-qr" style="max-width:300px;margin:6px 0 10px">'+wsQrBox(WS.uploadUrl,240,'Payroll QR','wage-upload')+'<b>Wage Slip upload</b><small>All clients · every month</small></div>'+
    '<p style="margin:0 0 12px"><b>Upload link:</b><br><a id="ws_upload_link" href="'+wsA(WS.uploadUrl)+'" target="_blank" rel="noopener" style="color:#93c5fd;font-weight:700;word-break:break-all;font-size:15px">'+wsH(WS.uploadUrl)+'</a><br>'+
    '<span class="ws-note">Tap the link to open the upload page on this computer — the all-clients file or client-wise files.</span></p>'+
    '<div class="panel" style="background:rgba(148,163,184,.08)"><b>Send this QR by mail + WhatsApp</b>'+
    '<p class="ws-note" style="margin:6px 0">Payroll — payroll@agilegroup.co.in · +91 91216 32381 · +91 89788 82333</p>'+
    '<label style="display:flex;gap:8px;align-items:center;font-weight:400"><input type="checkbox" id="ws_qr_fmd"> Also send to FMD — fmd@agilegroup.co.in · +91 80083 10909</label>'+
    '<button type="button" class="btn btn-sm gold" onclick="wsSendQr(this)">Send QR to Payroll</button>'+
    (WS.qrSentAt?'<p class="ws-note">Last sent to '+wsH(WS.qrSentTo)+' on '+wsH(wsStamp(WS.qrSentAt))+'</p>':'')+
    '<div id="ws_qr_msg" class="ws-note" style="margin-top:6px"></div></div>'+
    '<p class="ws-note">Payroll scans this QR every month, selects the month and chooses <b>all the Excel Wage Slip files at once</b>. Each file is read and put under its own client and branch (if not clear, Payroll picks the client for that file). A file of another month is refused. Each branch gets a mail; nothing goes to employees until the branch taps Send.</p>'+
    '<div style="margin-top:8px"><button type="button" class="btn btn-sm gold" onclick="wsPrintQr(this)">Print QR</button>'+
    '<button type="button" class="btn btn-sm" data-url="'+wsA(WS.uploadUrl)+'" onclick="wsTap(this);wsCopy(this.getAttribute(\\'data-url\\'))">Copy link</button>'+
    '<button type="button" class="btn btn-sm gold" data-text="'+wsA(wsPayrollText())+'" onclick="wsTap(this);window.open(\\'https://wa.me/?text=\\'+encodeURIComponent(this.getAttribute(\\'data-text\\')),\\'_blank\\',\\'noopener\\')">Send to Payroll on WhatsApp</button>'+
    '<button type="button" class="btn btn-sm btn-ol" onclick="wsNewKey(this,true)">Change QR</button></div>'+
    '<p class="ws-note">Change QR makes a new QR and link; the old one stops at once.</p></div>';
}
function wsSelfText(){
  return 'Agile Security Force Private Limited\\nYour Wage Slip\\n\\nOpen this link (or scan the QR), then type your mobile number and the PIN we send you, or your Emp Id and the last 4 digits of your bank account. You can download last month\\'s Wage Slip 2 times.\\n\\n'+WS.selfUrl+'\\n\\nThank you.';
}
function wsSelfCard(){
  if(!WS.selfUrl) return '';
  return '<div class="panel"><h3>Staff QR — each person downloads his own Wage Slip</h3>'+
    '<div class="ws-qr" style="max-width:300px;margin:6px 0 10px">'+wsQrBox(WS.selfUrl,240,'Staff Wage Slip QR','wage-slip')+'<b>My Wage Slip</b><small>All staff · all branches</small></div>'+
    '<p style="margin:0 0 12px"><b>Staff link to share:</b><br><a id="ws_self_link" href="'+wsA(WS.selfUrl)+'" target="_blank" rel="noopener" style="color:#93c5fd;font-weight:700;word-break:break-all;font-size:16px">'+wsH(WS.selfUrl)+'</a><br>'+
    '<span class="ws-note">Copy this link and send it to the staff on WhatsApp. It always opens last month\\'s Wage Slip.</span></p>'+
    '<p class="ws-note">One QR for everyone. The staff member scans it and types <b>his mobile number + the PIN</b> sent to his WhatsApp / SMS, or <b>his Emp Id + the last 4 digits of his bank account</b> (both are on the Wage Slip). He sees only his own Wage Slip of last month and can download it <b>2 times</b>. Aadhaar is not used. Each download shows as Opened in the dashboard.</p>'+
    '<div style="margin-top:8px"><button type="button" class="btn btn-sm gold" onclick="wsPrintSelfQr(this)">Print QR poster</button>'+
    '<button type="button" class="btn btn-sm" data-url="'+wsA(WS.selfUrl)+'" onclick="wsTap(this);wsCopy(this.getAttribute(\\'data-url\\'))">Copy link</button>'+
    '<button type="button" class="btn btn-sm gold" data-text="'+wsA(wsSelfText())+'" onclick="wsTap(this);window.open(\\'https://wa.me/?text=\\'+encodeURIComponent(this.getAttribute(\\'data-text\\')),\\'_blank\\',\\'noopener\\')">Share on WhatsApp</button></div></div>';
}
function wsPrintSelfQr(btn){
  wsTap(btn);
  var w=window.open(WS.selfUrl+'?poster=1','_blank');
  if(!w) alert('Please allow pop-ups for this site, then tap again.');
}
function wsUploadCard(){
  var c=wsClient();
  return '<div class="panel"><h3>Upload the Wage Slip here — '+wsH(c?c.name:'')+'</h3>'+
    '<p class="ws-note">Or upload it yourself: choose the Excel Wage Slip file(s) of this client. The same unit and month again replaces the earlier file.</p>'+
    '<input type="file" id="ws_files" multiple accept=".xlsx,.xls">'+
    '<label>Month (only if the file does not show it)</label><input type="month" id="ws_month" style="max-width:240px" value="'+wsA(WS.month)+'">'+
    '<div><button type="button" class="btn btn-sm gold" onclick="wsUpload(this)">Upload Wage Slip</button></div>'+
    '<div id="ws_upmsg" class="ws-note" style="margin-top:8px"></div></div>';
}
function wsNewKey(btn,change){
  wsTap(btn);
  if(change&&!confirm('Make a new QR? The old QR and link will stop working at once. Send the new one to Payroll.')) return;
  btn.disabled=true;
  wsCall('makeKey',{}).then(function(res){
    btn.disabled=false;
    if(res.s!==200){alert(res.j.error||'Could not make the link.');return;}
    WS.uploadUrl=res.j.url||'';wsPaint();
  }).catch(function(){btn.disabled=false;alert('Could not save. Check internet.');});
}
function wsRead(f){
  return new Promise(function(ok,bad){var r=new FileReader();r.onload=function(){ok(String(r.result||''));};r.onerror=function(){bad(new Error('read'));};r.readAsDataURL(f);});
}
var WS_PART=2000000;
function wsShip(f,body,b64,note){
  var raw=String(b64||'').replace(/^data:[^,]*,/,'');
  if(raw.length<=WS_PART){body.b64=raw;return wsCall('upload',body);}
  var id='u'+Date.now().toString(36)+Math.random().toString(36).slice(2,12);
  var n=Math.ceil(raw.length/WS_PART);
  function part(i){
    if(i>=n){note('Reading '+f.name+' …');body.uploadId=id;body.parts=n;return wsCall('upload',body);}
    note('Uploading '+f.name+' … part '+(i+1)+' of '+n);
    return wsCall('uploadPart',{uploadId:id,part:i,parts:n,data:raw.slice(i*WS_PART,(i+1)*WS_PART)}).then(function(r){return r.s===200?part(i+1):r;});
  }
  return part(0);
}
function wsUpload(btn){
  wsTap(btn);
  var inp=wsEl('ws_files'), msg=wsEl('ws_upmsg');
  var files=inp&&inp.files?Array.prototype.slice.call(inp.files):[];
  if(!files.length){alert('Choose the Wage Slip file(s) first.');return;}
  var month=(wsEl('ws_month')&&wsEl('ws_month').value)||'';
  btn.disabled=true;
  var lines=[];
  function show(){if(msg) msg.innerHTML=lines.join('<br>');}
  function next(i){
    if(i>=files.length){btn.disabled=false;setTimeout(wsLoadSheets,1200);return;}
    var f=files[i];
    if(f.size>15*1024*1024){lines.push('<span class="ws-bad">✗ '+wsH(f.name)+' — too large (over 15 MB).</span>');show();next(i+1);return;}
    lines.push('Uploading '+wsH(f.name)+' …');show();
    wsRead(f).then(function(b64){return wsShip(f,{clientId:WS.clientId,fileName:f.name,month:month},b64,function(t){lines[lines.length-1]=wsH(t);show();});}).then(function(res){
      lines[lines.length-1]=res.s===200?('<span class="ws-ok">✓ '+wsH(res.j.sheet.unitName)+' — '+wsH(res.j.sheet.monthLabel)+' — '+res.j.sheet.count+' employees — '+res.j.matched+' linked to a mobile'+(res.j.replaced?' (replaced earlier file)':'')+'</span>'):('<span class="ws-bad">✗ '+wsH(f.name)+' — '+wsH(res.j.error||'Could not upload.')+'</span>');
      if(res.s===200) WS.month=res.j.sheet.month;
      show();next(i+1);
    }).catch(function(){lines[lines.length-1]='<span class="ws-bad">✗ '+wsH(f.name)+' — could not upload. Check internet.</span>';show();next(i+1);});
  }
  next(0);
}
function wsRemove(btn){
  wsTap(btn);
  if(!confirm('Remove this Wage Slip? (Only possible before any wage slip is sent.)')) return;
  btn.disabled=true;
  wsCall('remove',{sheetId:btn.getAttribute('data-id')||''}).then(function(res){
    btn.disabled=false;
    if(res.s!==200){alert(res.j.error||'Could not remove.');return;}
    wsLoadSheets();
  }).catch(function(){btn.disabled=false;alert('Could not remove. Check internet.');});
}
function wsOpen(btn){
  wsTap(btn);
  var id=btn?btn.getAttribute('data-id')||'':WS.sheetId;
  WS.sheetId=id;
  if(btn){WS.view=null;WS.filter='';wsPaint();}
  wsCall('sheet',{sheetId:id}).then(function(res){
    if(res.s!==200){alert(res.j.error||'Could not open.');WS.sheetId='';wsPaint();return;}
    WS.view=res.j;wsPaint();
  }).catch(function(){alert('Could not open. Check internet.');});
}
function wsBack(btn){wsTap(btn);WS.sheetId='';WS.view=null;wsLoadSheets();}
function wsFilter(sel){WS.filter=sel.value||'';wsPaint();}
function wsSheetHtml(){
  var v=WS.view;
  if(!v) return '<div class="panel"><button type="button" class="btn btn-sm btn-ol" onclick="wsBack(this)">← Back</button><p class="ws-note">Opening…</p></div>';
  var s=v.sheet, rows=v.rows||[];
  var linked=rows.filter(function(r){return r.phone||r.email;}).length;
  var sent=rows.filter(function(r){return r.sentAt;}).length;
  var opened=rows.filter(function(r){return r.openedAt;}).length;
  var acked=rows.filter(function(r){return r.ackAt;}).length;
  var dl=rows.filter(function(r){return r.downloads;}).length;
  var f=WS.filter;
  var shown=rows.filter(function(r){
    if(f==='nolink') return !r.phone&&!r.email;
    if(f==='unsent') return !r.sentAt;
    if(f==='sent') return !!r.sentAt;
    if(f==='failed') return !!r.error;
    if(f==='acked') return !!r.ackAt;
    if(f==='noack') return !r.ackAt;
    return true;
  });
  var body=shown.map(function(r,i){
    var who=(r.phone||r.email)?
      ('<b>'+wsH(r.appName||r.name)+'</b><div class="ws-note">'+wsH(r.phone||'')+(r.email?' · '+wsH(r.email):'')+(r.by==='auto'?' · matched by name':'')+'</div>'+
       '<button type="button" class="btn btn-sm btn-ol" data-emp="'+wsA(r.empId)+'" onclick="wsLinkPop(this)">Change</button>'):
      ('<span class="ws-bad">No mobile yet</span><div><button type="button" class="btn btn-sm" data-emp="'+wsA(r.empId)+'" onclick="wsLinkPop(this)">Link person / mobile</button></div>');
    var st=r.sentAt?('<b class="ws-ok">Sent '+wsH(wsStamp(r.sentAt))+'</b><div class="ws-note">'+wsH(r.via)+'</div>'):'<span class="ws-note">Not sent</span>';
    if(r.openedAt) st+='<div class="ws-ok">Opened '+wsH(wsStamp(r.openedAt))+'</div>';
    if(r.downloads) st+='<div class="ws-ok">Downloaded '+r.downloads+'× '+wsH(wsStamp(r.downloadAt))+'</div>';
    st+=r.ackAt?'<div class="ws-ok"><b>✓ Received '+wsH(wsStamp(r.ackAt))+'</b> ('+wsH(r.ackVia)+')</div>':'<div class="ws-note">Not yet acknowledged</div>';
    if(r.error) st+='<div class="ws-bad">'+wsH(r.error)+'</div>'+(r.waUrl?'<a class="btn btn-sm" target="_blank" rel="noopener" href="'+wsA(r.waUrl)+'">Send by hand</a>':'');
    return '<tr><td>'+(i+1)+'</td><td>'+wsH(r.empId)+'</td><td>'+wsH(r.name)+'<div class="ws-note">'+wsH(r.desg)+'</div></td><td style="text-align:right">'+wsRs(r.net)+'</td><td>'+who+'</td><td>'+st+'</td>'+
      '<td><button type="button" class="btn btn-sm btn-ol" data-emp="'+wsA(r.empId)+'" onclick="wsPreview(this)">Preview</button>'+
      ((r.phone||r.email)?'<div><button type="button" class="btn btn-sm gold" data-emp="'+wsA(r.empId)+'" onclick="wsSendOne(this)">'+(r.sentAt?'Send again':'Send')+'</button></div>':'')+'</td></tr>';
  }).join('');
  var opt=function(val,lbl){return '<option value="'+val+'"'+(f===val?' selected':'')+'>'+lbl+'</option>';};
  return '<div class="panel">'+
    '<button type="button" class="btn btn-sm btn-ol" onclick="wsBack(this)">← Back</button>'+
    '<h3 style="margin-top:10px">'+wsH(s.unitName)+' — '+wsH(s.monthLabel)+'</h3>'+
    '<p class="ws-note">'+s.count+' employees · Net pay '+wsRs(s.net)+' · '+linked+' linked to a mobile · '+sent+' sent · '+opened+' opened · '+dl+' downloaded by QR · <b>'+acked+' acknowledged</b></p>'+
    '<div class="ws-row" style="margin-top:8px">'+
    '<button type="button" class="btn gold" onclick="wsSendNext(this)">Send next 20 wage slips</button>'+
    '<button type="button" class="btn" onclick="wsPrintAll(this)">Print all wage slips</button>'+
    '<button type="button" class="btn" onclick="wsAckCsv(this)">Acknowledgement list (Excel)</button>'+
    '<div style="max-width:220px"><label>Show</label><select onchange="wsFilter(this)">'+opt('','All')+opt('nolink','No mobile yet')+opt('unsent','Not sent')+opt('sent','Sent')+opt('failed','Did not go')+opt('acked','Acknowledged')+opt('noack','Not acknowledged')+'</select></div></div>'+
    '<p class="ws-note">Check one wage slip with <b>Preview</b> first. <b>Send next 20</b> sends WhatsApp (and mail if known) to the next 20 people not yet sent — tap again for the next 20.</p></div>'+wsLetterCard()+
    '<div class="tblwrap"><table><thead><tr><th>#</th><th>Emp Id</th><th>Name / Post</th><th>Net pay</th><th>Person &amp; mobile</th><th>Status</th><th></th></tr></thead><tbody>'+body+'</tbody></table></div>';
}
function wsLetterCard(){
  var v=WS.view,j=v&&v.letter;if(!j) return '';
  var ho=wsIsMgmt()||WS.canQr;
  var st=j.sentAt?('<b class="ws-ok">✓ Sent to the client '+wsH(wsStamp(j.sentAt))+'</b> <span class="ws-note">to '+wsH(j.sentTo)+' ('+wsH(j.auto?'automatic, after Payroll upload':j.by)+')</span>'):'<span class="ws-note">Not sent yet</span>';
  if(j.error) st+='<div class="ws-bad">Did not go: '+wsH(j.error)+'</div>';
  var sites=(j.sites||[]).map(function(x,i){
    var tag=x.corrected?'<span class="ws-bad"> · corrected after sending</span>':x.sent?'<span class="ws-ok"> · sent</span>':'<span class="ws-note"> · not sent</span>';
    return '<div class="ws-note">'+(i+1)+'. '+wsH(x.unit)+' — '+x.count+' employees'+tag+'</div>';
  }).join('');
  var mailNote=j.to?('<span class="ws-ok">Saved'+(j.emailFrom==='client master'?' (from the client master)':'')+'</span>'):('<b class="ws-bad">Not saved yet — the letter cannot go until the client\\'s mail address is saved.</b>'+(j.suggestion?' <button type="button" class="btn btn-sm btn-ol" onclick="wsLetterUse(this)">Use '+wsH(j.suggestion)+'</button>':''));
  return '<div class="panel" style="border:1px solid #c9a84c">'+
    '<h3 style="margin:0 0 6px">Wages to client — '+wsH(j.clientName)+' — '+wsH(j.monthLabel)+' (all sites, one letter)</h3>'+
    '<p class="ws-note">Covering letter (computer-generated, no signature) with the wages sheet of all sites (PDF + Excel) goes only to the client\\'s mail address. The branch, Payroll and Director get the covering letter only. Ref: '+wsH(j.ref)+'</p>'+
    '<div class="ws-row"><div><label>Client mail address</label><input type="email" id="ws_let_mail" value="'+wsA(j.to||'')+'" placeholder="name@client.com"><div style="margin-top:4px">'+mailNote+'</div></div>'+
    '<div><label>Addressed to (one line each)</label><textarea id="ws_let_addr" rows="3">'+wsH((j.addressee||[]).join('\\n'))+'</textarea></div></div>'+
    '<div class="ws-row"><button type="button" class="btn" onclick="wsLetterSave(this)">Save mail address</button></div>'+
    '<p style="margin:6px 0 6px">'+st+'</p>'+sites+
    '<div class="ws-row" style="margin-top:10px"><div style="max-width:220px"><label>Wages released on</label><input type="date" id="ws_jip_rel" value="'+wsA(j.release||'')+'"></div></div>'+
    '<div class="ws-row">'+
    '<button type="button" class="btn btn-ol" data-kind="letter" onclick="wsLetterDoc(this)">Covering letter (PDF)</button>'+
    '<button type="button" class="btn btn-ol" data-kind="pdf" onclick="wsLetterDoc(this)">All sites wages sheet (PDF)</button>'+
    '<button type="button" class="btn btn-ol" data-kind="xlsx" onclick="wsLetterDoc(this)">All sites wages sheet (Excel)</button>'+
    (ho&&j.to?'<button type="button" class="btn gold" onclick="wsLetterSend(this)">'+(j.sentAt?'Send again to the client':'Send to the client now')+'</button>':'')+
    '</div></div>';
}
function wsJipRel(){var e=wsEl('ws_jip_rel');return e?e.value||'':'';}
function wsLetterUse(btn){wsTap(btn);var v=WS.view,j=v&&v.letter;var e=wsEl('ws_let_mail');if(e&&j) e.value=j.suggestion||'';}
function wsLetterSave(btn){
  wsTap(btn);
  var v=WS.view;if(!v) return;
  var old=btn.textContent;btn.disabled=true;btn.textContent='Saving…';
  wsCall('stmtSave',{sheetId:WS.sheetId,email:(wsEl('ws_let_mail')||{}).value||'',addressee:(wsEl('ws_let_addr')||{}).value||''}).then(function(res){
    btn.disabled=false;btn.textContent=old;
    if(!res.j||!res.j.ok){alert((res.j&&res.j.error)||'Could not save.');return;}
    if(res.j.status) v.letter=res.j.status;
    alert(v.letter&&v.letter.to?'Saved. From now on the covering letter goes to '+v.letter.to+' automatically after Payroll uploads.':'Saved.');
    wsPaint();
  }).catch(function(){btn.disabled=false;btn.textContent=old;alert('Could not save. Please try again.');});
}
function wsLetterDoc(btn){
  wsTap(btn);
  var kind=btn.getAttribute('data-kind')||'letter',old=btn.textContent;
  btn.disabled=true;btn.textContent='Opening…';
  wsCall('stmtDoc',{sheetId:WS.sheetId,kind:kind,release:wsJipRel()}).then(function(res){
    btn.disabled=false;btn.textContent=old;
    if(!res.j||!res.j.ok){alert((res.j&&res.j.error)||'Could not open.');return;}
    var bin=atob(res.j.b64),arr=new Uint8Array(bin.length);
    for(var i=0;i<bin.length;i++) arr[i]=bin.charCodeAt(i);
    var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([arr],{type:res.j.type}));a.download=res.j.filename;document.body.appendChild(a);a.click();
    setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},4000);
  }).catch(function(){btn.disabled=false;btn.textContent=old;alert('Could not open. Please try again.');});
}
function wsLetterSend(btn){
  wsTap(btn);
  var v=WS.view,j=v&&v.letter;if(!j) return;
  var n=(j.sites||[]).length;
  if(!confirm((j.sentAt?'This month was already sent on '+wsStamp(j.sentAt)+'. Send again':'Send')+' the wages of '+j.monthLabel+' ('+n+' site'+(n===1?'':'s')+') to '+j.clientName+' ('+j.to+')?\\n\\nThe complete wages sheet goes only to the client. The branch, Payroll and Director get the covering letter only.')) return;
  var old=btn.textContent;btn.disabled=true;btn.textContent='Sending…';
  wsCall('stmtSend',{sheetId:WS.sheetId,release:wsJipRel()}).then(function(res){
    btn.disabled=false;btn.textContent=old;
    if(!res.j||!res.j.ok){alert((res.j&&res.j.error)||'Could not send.');return;}
    j.sentAt=res.j.sentAt;j.sentTo=res.j.to||j.to;j.auto=false;j.by='you, just now';j.error='';j.ref=res.j.ref||j.ref;
    (j.sites||[]).forEach(function(x){x.sent=true;x.corrected=false;});
    alert('Sent to '+j.sentTo+'. Copy with the covering letter went to the branch, Payroll and Director.');
    wsPaint();
  }).catch(function(){btn.disabled=false;btn.textContent=old;alert('Could not send. Please try again.');});
}
function wsAckCsv(btn){
  wsTap(btn);
  var v=WS.view;if(!v) return;
  var q=function(x){x=String(x==null?'':x);return /[",\\n]/.test(x)?'"'+x.replace(/"/g,'""')+'"':x;};
  var lines=[['S.No','Emp Id','Name','Designation','Net Pay','Mobile','Sent on','Opened on','Downloads','Last download','Acknowledged on','Acknowledged by'].join(',')];
  (v.rows||[]).forEach(function(r,i){
    lines.push([i+1,r.empId,r.name,r.desg,Number(r.net||0).toFixed(2),r.phone,wsStamp(r.sentAt),wsStamp(r.openedAt),r.downloads||0,wsStamp(r.downloadAt),wsStamp(r.ackAt),r.ackAt?r.ackVia:''].map(q).join(','));
  });
  var name=('Wage Slip acknowledgement - '+v.sheet.clientName+' - '+v.sheet.unitName+' - '+v.sheet.monthLabel).replace(/[\\/:*?"<>|]/g,' ')+'.csv';
  var blob=new Blob(['\\ufeff'+lines.join('\\r\\n')],{type:'text/csv;charset=utf-8'});
  var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();
  setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},1500);
}
function wsRow(empId){
  var rows=(WS.view&&WS.view.rows)||[];
  for(var i=0;i<rows.length;i++) if(rows[i].empId===empId) return rows[i];
  return null;
}
function wsScore(x,y){
  var A=String(x||'').toUpperCase().replace(/[^A-Z]/g,' ').split(' ').filter(function(t){return t.length>1;});
  var B=String(y||'').toUpperCase().replace(/[^A-Z]/g,' ').split(' ').filter(function(t){return t.length>1;});
  var n=0;A.forEach(function(t){if(B.indexOf(t)>=0)n++;});
  return n;
}
var WS_PICK={empId:'',appId:''};
function wsClosePop(){var p=wsEl('ws_pop');if(p) p.remove();}
function wsLinkPop(btn){
  wsTap(btn);
  var r=wsRow(btn.getAttribute('data-emp')||'');
  if(!r) return;
  WS_PICK={empId:r.empId,appId:r.appId||''};
  var people=(WS.view.people||[]);
  var sug=people.map(function(p){return {p:p,s:wsScore(r.name,p.name)};}).filter(function(x){return x.s>0;}).sort(function(x,y){return y.s-x.s;}).slice(0,8).map(function(x){return x.p;});
  wsClosePop();
  var wrap=document.createElement('div');
  wrap.id='ws_pop';wrap.className='ws-pop';
  wrap.innerHTML='<div class="ws-pop-card">'+
    '<button type="button" class="btn btn-sm btn-ol" style="float:right" onclick="wsClosePop()">Close</button>'+
    '<h3>Link '+wsH(r.name)+' ('+wsH(r.empId)+')</h3>'+
    '<p class="ws-note">Choose the person from our list (their mobile is used), or type the mobile number. This is remembered for every month.</p>'+
    '<div id="ws_sel" class="ws-note" style="margin:6px 0"></div>'+
    '<label>Search our list</label><input id="ws_q" placeholder="Type a name or mobile" oninput="wsSearch()">'+
    '<div id="ws_res" style="max-height:260px;overflow:auto;margin:6px 0">'+wsPeopleHtml(sug)+'</div>'+
    '<label>Or type the mobile (10 digits)</label><input id="ws_phone" inputmode="numeric" maxlength="14" value="'+wsA(r.appId?'':r.phone)+'">'+
    '<label>Mail ID (optional)</label><input id="ws_mail" value="'+wsA(r.appId?'':r.email)+'">'+
    '<div style="margin-top:10px"><button type="button" class="btn gold" onclick="wsSaveLink(this,false)">Save</button>'+
    '<button type="button" class="btn btn-ol" onclick="wsSaveLink(this,true)">Remove link</button></div></div>';
  wrap.addEventListener('click',function(ev){if(ev.target===wrap) wsClosePop();});
  document.body.appendChild(wrap);
  wsShowPick();
}
function wsPeopleHtml(list){
  if(!list.length) return '<p class="ws-note">No close name found. Search above or type the mobile.</p>';
  return list.map(function(p){
    return '<div class="ws-pick"><div><b>'+wsH(p.name)+'</b><div class="ws-note">'+wsH(p.post||'')+' · '+wsH(p.loc||'')+' · '+wsH(p.phone||'no mobile')+'</div></div>'+
      '<button type="button" class="btn btn-sm" data-id="'+wsA(p.id)+'" onclick="wsPick(this)">Choose</button></div>';
  }).join('');
}
function wsSearch(){
  var q=String((wsEl('ws_q')&&wsEl('ws_q').value)||'').trim().toLowerCase();
  var people=(WS.view.people||[]);
  var hits=q.length<2?[]:people.filter(function(p){return String(p.name||'').toLowerCase().indexOf(q)>=0||String(p.phone||'').indexOf(q)>=0;}).slice(0,30);
  var box=wsEl('ws_res');
  if(box) box.innerHTML=q.length<2?'<p class="ws-note">Type at least 2 letters.</p>':wsPeopleHtml(hits);
}
function wsPick(btn){
  wsTap(btn);
  WS_PICK.appId=btn.getAttribute('data-id')||'';
  if(wsEl('ws_phone')) wsEl('ws_phone').value='';
  wsShowPick();
}
function wsShowPick(){
  var box=wsEl('ws_sel');
  if(!box) return;
  var p=(WS.view.people||[]).filter(function(x){return x.id===WS_PICK.appId;})[0];
  box.innerHTML=p?('Chosen: <b>'+wsH(p.name)+'</b> · '+wsH(p.phone||'no mobile')):'Nobody chosen yet.';
}
function wsSaveLink(btn,remove){
  wsTap(btn);
  var phone=remove?'':String((wsEl('ws_phone')&&wsEl('ws_phone').value)||'').trim();
  var mail=remove?'':String((wsEl('ws_mail')&&wsEl('ws_mail').value)||'').trim();
  var appId=remove?'':(phone?'':WS_PICK.appId);
  if(!remove&&!appId&&!phone&&!mail){alert('Choose a person or type the mobile.');return;}
  btn.disabled=true;
  wsCall('link',{sheetId:WS.sheetId,empId:WS_PICK.empId,appId:appId,phone:phone,email:mail}).then(function(res){
    btn.disabled=false;
    if(res.s!==200){alert(res.j.error||'Could not save.');return;}
    wsClosePop();wsOpen(null);
  }).catch(function(){btn.disabled=false;alert('Could not save. Check internet.');});
}
function wsShowHtml(empIds){
  var w=window.open('','_blank');
  if(w) w.document.write('<p style="font-family:sans-serif;padding:20px">Opening the Wage Slip…</p>');
  wsCall('slipHtml',{sheetId:WS.sheetId,empIds:empIds}).then(function(res){
    if(res.s!==200){if(w) w.close();alert(res.j.error||'Could not open the wage slip.');return;}
    if(!w){alert('Please allow pop-ups for this site, then tap again.');return;}
    w.document.open();w.document.write(res.j.html);w.document.close();
  }).catch(function(){if(w) w.close();alert('Could not open. Check internet.');});
}
function wsPreview(btn){wsTap(btn);wsShowHtml([btn.getAttribute('data-emp')||'']);}
function wsPrintAll(btn){wsTap(btn);wsShowHtml([]);}
function wsSendDone(btn,res){
  btn.disabled=false;
  if(res.s!==200){alert(res.j.error||'Could not send.');return;}
  var j=res.j;
  var msg=j.sent+' wage slip(s) sent.';
  if(j.failed) msg+=' '+j.failed+' did not go'+(j.errors&&j.errors.length?' ('+j.errors.join('; ')+')':'')+'.';
  if(j.remaining) msg+=' '+j.remaining+' more waiting — tap Send next 20 again.';
  if(j.noContact) msg+=' '+j.noContact+' have no mobile yet — use Link person / mobile.';
  alert(msg);
  wsOpen(null);
}
function wsSendNext(btn){
  wsTap(btn);
  if(!confirm('Send the next 20 Wage Slips on WhatsApp now?')) return;
  btn.disabled=true;
  wsCall('send',{sheetId:WS.sheetId,empIds:[]}).then(function(res){wsSendDone(btn,res);}).catch(function(){btn.disabled=false;alert('Could not send. Check internet.');});
}
function wsSendOne(btn){
  wsTap(btn);
  btn.disabled=true;
  wsCall('send',{sheetId:WS.sheetId,empIds:[btn.getAttribute('data-emp')||'']}).then(function(res){wsSendDone(btn,res);}).catch(function(){btn.disabled=false;alert('Could not send. Check internet.');});
}


var ICC=null;
function rIcc(){return '<div id="icc_root"><p style="color:#94a3b8">Loading ICC…</p></div>';}
function iccStart(){
  api({action:'icc',op:'load'}).then(function(j){
    if(j&&j.error) throw new Error(j.error);
    ICC=j||{};iccDraw();
  }).catch(function(e){var r=el('icc_root');if(r) r.innerHTML='<div class="alert red">'+esc(e.message||'Could not load ICC')+'</div>';});
}
function iccCall(op,extra){
  return api(Object.assign({action:'icc',op:op},extra||{})).then(function(j){if(!j||j.error||j.ok===false) throw new Error((j&&j.error)||'Failed');return j;});
}
function iccTab(t){S.iccTab=t;S.iccOpen='';iccDraw();}
function iccDraw(){
  var r=el('icc_root');if(!r||!ICC) return;
  var t=S.iccTab||'list';
  var tabs=[['act','1. POSH Act'],['guide','2. ICC Guidelines'],['committee','3. ICC Committee'],['returns','4. Returns (upload)'],['link','5. Complaint link & QR'],['status','6. Complaint Status Enquiry'],['list','7. Registered Complaints']];
  var h='<div class="icc-tabs">';
  tabs.forEach(function(x){h+='<button type="button" class="btn btn-sm'+(t===x[0]?' on':' btn-ol')+'" onclick="iccTab(\\''+x[0]+'\\')">'+x[1]+'</button>';});
  h+='</div>';
  if(ICC.storageOk===false) h+='<div class="alert amber">Storage is not connected — changes cannot be saved.</div>';
  if(t==='act') h+=iccActHtml();
  else if(t==='guide') h+=iccGuideHtml();
  else if(t==='committee') h+=iccCommitteeHtml();
  else if(t==='returns') h+=iccReturnsHtml();
  else if(t==='link') h+=iccLinkHtml();
  else if(t==='status') h+=iccStatusEnquiryHtml();
  else h+=iccListHtml();
  r.innerHTML=h;
}
function iccBranchNames(){
  var out=['Head Office'];(S.branches||[]).forEach(function(b){var n=b&&(b.name||b);if(n&&out.indexOf(n)<0) out.push(n);});
  return out;
}
function iccBranchOpts(sel,withAll){
  var h=withAll?'<option value="">All branches</option>':'';
  iccBranchNames().forEach(function(n){h+='<option'+(sel===n?' selected':'')+'>'+esc(n)+'</option>';});
  return h;
}
function iccDate(ymd){if(!ymd) return '—';var p=String(ymd).slice(0,10).split('-');return p.length===3?p[2]+'-'+p[1]+'-'+p[0]:ymd;}
function iccStamp(iso){try{return new Date(iso).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'});}catch(e){return iso||'';}}
function iccDays(c){var end=c.closedAt?Date.parse(c.closedAt):Date.now();return Math.max(0,Math.floor((end-Date.parse(c.createdAt))/86400000));}

/* ---------- documents (Act / guidelines / committee order) ---------- */
function iccDocsHtml(kind,label){
  var docs=(ICC.docs||[]).filter(function(d){return d.kind===kind;});
  var h='<div class="panel"><h3>'+esc(label)+'</h3>';
  if(!docs.length) h+='<p style="color:#94a3b8;font-size:13px">No document uploaded yet.</p>';
  docs.forEach(function(d){
    h+='<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:6px 0"><b style="flex:1;min-width:200px">'+esc(d.title)+'</b><small style="color:#94a3b8">'+esc(iccStamp(d.uploadedAt))+' · '+esc(d.uploadedBy)+'</small>'+
      '<button type="button" class="btn btn-sm" onclick="iccView(\\''+esc(d.id)+'\\')">View</button>'+
      (ICC.canEditCommittee?'<button type="button" class="btn btn-sm btn-danger" onclick="iccRemoveDoc(\\''+esc(d.id)+'\\')">Remove</button>':'')+'</div>';
  });
  if(ICC.canEditCommittee){
    h+='<div class="icc-row2" style="margin-top:10px"><div><label>Title</label><input id="icc_dt_'+kind+'" placeholder="e.g. '+esc(label)+'"></div>'+
      '<div><label>File (PDF or photo, under 3 MB)</label><input type="file" id="icc_df_'+kind+'" accept="application/pdf,image/*"></div></div>'+
      '<button type="button" class="btn btn-sm gold" onclick="iccUploadDoc(\\''+kind+'\\',this)">Upload</button>';
  }
  return h+'</div>';
}
function iccReadFile(input){
  return new Promise(function(ok,bad){
    var f=input&&input.files&&input.files[0];if(!f){ok(null);return;}
    if(f.size>3*1024*1024){bad(new Error('File is too large. Please keep it under 3 MB.'));return;}
    var fr=new FileReader();fr.onload=function(){ok({dataUrl:fr.result,fileName:f.name});};fr.onerror=function(){bad(new Error('Could not read the file.'));};fr.readAsDataURL(f);
  });
}
function iccUploadDoc(kind,btn){
  window.suiteTapFeedback&&window.suiteTapFeedback(btn);
  iccReadFile(el('icc_df_'+kind)).then(function(f){
    if(!f) throw new Error('Please choose the file first.');
    btn.disabled=true;btn.textContent='Uploading…';
    return iccCall('uploadDoc',{kind:kind,title:(el('icc_dt_'+kind).value||'').trim(),dataUrl:f.dataUrl,fileName:f.fileName});
  }).then(function(){iccStart();}).catch(function(e){alert(e.message);btn.disabled=false;btn.textContent='Upload';});
}
function iccRemoveDoc(id){if(!confirm('Remove this document?')) return;iccCall('removeDoc',{id:id}).then(iccStart).catch(function(e){alert(e.message);});}
function iccView(id){
  iccCall('file',{id:id}).then(function(j){
    var m=String(j.dataUrl||'').match(/^data:([^;]+);base64,(.*)$/);if(!m) throw new Error('File not found.');
    var bin=atob(m[2]),arr=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++) arr[i]=bin.charCodeAt(i);
    window.open(URL.createObjectURL(new Blob([arr],{type:m[1]})),'_blank');
  }).catch(function(e){alert(e.message);});
}

/* ---------- 1. POSH Act ---------- */
function iccActHtml(){
  return '<div class="panel icc-law"><h3>The Sexual Harassment of Women at Workplace (Prevention, Prohibition and Redressal) Act, 2013</h3>'+
  '<p>Called the <b>POSH Act</b>, with the POSH Rules, 2013. It protects every woman at the workplace — permanent, contract, trainee, part-time or visitor — whatever her age. For Agile, a client site where our guard or staff works is a workplace, and so is transport given by the company.</p>'+
  '<h4>What is sexual harassment <span class="sec">(Section 2(n) and 3)</span></h4><ul>'+
  '<li>Unwelcome physical contact and advances</li><li>Demand or request for sexual favours</li><li>Sexually coloured remarks</li><li>Showing pornography</li><li>Any other unwelcome physical, verbal or non-verbal conduct of a sexual nature</li>'+
  '<li>Also: promise of better treatment or threat to her job, interfering with her work, a hostile or offensive workplace, or humiliating treatment that affects her health or safety</li></ul>'+
  '<h4>Employer duties <span class="sec">(Sections 4 and 19)</span></h4><ul>'+
  '<li>Form an Internal Complaints Committee (ICC) at every office or branch with 10 or more employees</li>'+
  '<li>Display the penal consequences and the ICC names and phone numbers at every workplace</li>'+
  '<li>Hold awareness workshops; give the ICC facilities to work; help with the inquiry; treat sexual harassment as misconduct</li></ul>'+
  '<h4>Time limits</h4><ul>'+
  '<li><b>Complaint:</b> in writing within 3 months of the incident (or the last incident). The ICC may extend by 3 more months for good reason <span class="sec">(Sec 9)</span></li>'+
  '<li><b>Notice to the person complained against:</b> copy within 7 working days; reply within 10 working days <span class="sec">(Rule 7)</span></li>'+
  '<li><b>Inquiry:</b> completed within 90 days <span class="sec">(Sec 11)</span></li>'+
  '<li><b>Inquiry report:</b> to the employer and both parties within 10 days of completing the inquiry <span class="sec">(Sec 13)</span></li>'+
  '<li><b>Employer action:</b> within 60 days of the report <span class="sec">(Sec 13(4))</span></li>'+
  '<li><b>On this register:</b> the four clocks run one after another from the received date — 7 + 90 + 10 + 60 = <b>167 days</b>. Type each date on tab 6.</li>'+
  '<li><b>Appeal:</b> within 90 days of the recommendations <span class="sec">(Sec 18)</span></li></ul>'+
  '<h4>Other key points</h4><ul>'+
  '<li><b>Conciliation</b> only if she asks, and never with a money settlement <span class="sec">(Sec 10)</span></li>'+
  '<li><b>Interim relief</b> during inquiry: transfer of either person, leave up to 3 months, or stop the respondent from reporting on her work <span class="sec">(Sec 12)</span></li>'+
  '<li><b>False or malicious complaint</b> may be acted upon; a complaint that cannot be proved is not false by itself <span class="sec">(Sec 14)</span></li>'+
  '<li><b>Confidentiality:</b> identity of the woman, respondent and witnesses, the inquiry and the action must not be published or told to the public or media <span class="sec">(Sec 16, 17)</span></li>'+
  '<li><b>Annual report</b> of the ICC to the employer and the District Officer <span class="sec">(Sec 21, Rule 14)</span> — see tab 4</li>'+
  '<li><b>Penalty:</b> up to ₹50,000 for not following the Act; double for a repeat, and the business licence can be cancelled <span class="sec">(Sec 26)</span></li>'+
  '<li><b>Local Committee</b> at the district handles complaints where there are fewer than 10 workers, or where the complaint is against the employer <span class="sec">(Sec 6)</span></li></ul></div>'+
  iccDocsHtml('act','POSH Act & Rules — document');
}

/* ---------- 2. ICC Guidelines ---------- */
function iccGuideHtml(){
  return '<div class="panel icc-law"><h3>Agile ICC guidelines</h3>'+
  '<h4>For the woman who complains</h4><ol>'+
  '<li>Scan the ICC QR or open the ICC link (tab 5), or give a written complaint to any ICC member.</li>'+
  '<li>Complain within 3 months of the incident. If you cannot write, an ICC member will help you write it.</li>'+
  '<li>You get a complaint number. Your identity stays confidential.</li>'+
  '<li>No one may punish, transfer or threaten you for complaining. Tell the ICC at once if this happens.</li></ol>'+
  '<h4>For the ICC</h4><ol>'+
  '<li>Acknowledge and call the complainant; record each call (tab 6 → Open → Log call).</li>'+
  '<li>Send a copy to the person complained against within 7 working days; take the reply within 10 working days.</li>'+
  '<li>Hear both sides and witnesses; follow natural justice. At least 3 members including the Presiding Officer must be present at each hearing.</li>'+
  '<li>On tab 6, type the date for each step on the 167-day bar: notice served within 7 days, enquiry completed in the next 90 days, report to the complainant in the next 10 days, employer acts in the next 60 days.</li>'+
  '<li>Mark Pending → Under inquiry → Closed. Send the outcome from Open → Report to complainant.</li>'+
  '<li>If the person complained against is client staff, inform the client so their own ICC can act; the Agile ICC still supports our employee.</li></ol>'+
  '<h4>For Branch HODs and supervisors</h4><ol>'+
  '<li>Do not investigate on your own. Pass the matter to the ICC within 24 hours.</li>'+
  '<li>Do not share names or details with anyone except the ICC.</li>'+
  '<li>Display the ICC poster (QR) and member phone numbers at the branch and at every site.</li>'+
  '<li>Make sure guards — especially women guards — know about the ICC QR during training and briefing.</li></ol></div>'+
  iccDocsHtml('guideline','Company POSH policy / ICC guidelines — document');
}

/* ---------- 3. ICC Committee ---------- */
function iccGroupChecks(list){
  var po=list.filter(function(m){return m.role==='Presiding Officer';});
  var emp=list.filter(function(m){return m.role==='Member';});
  var ext=list.filter(function(m){return m.role==='External Member';});
  var women=list.filter(function(m){return m.gender==='Woman';}).length;
  var today=new Date().toISOString().slice(0,10);
  var out=[];
  out.push([po.length>=1,'Presiding Officer appointed']);
  out.push([po.length>=1&&po.every(function(m){return m.gender==='Woman';}),'Presiding Officer is a senior woman employee']);
  out.push([emp.length>=2,'At least 2 employee members ('+emp.length+')']);
  out.push([ext.length>=1,'1 external member from an NGO / legal background ('+ext.length+')']);
  out.push([list.length>0&&women*2>=list.length,'At least half the members are women ('+women+' of '+list.length+')']);
  var expired=list.filter(function(m){return m.termEnds&&m.termEnds<today;});
  out.push([!expired.length,expired.length?expired.length+' member term(s) ended — reappoint':'All terms current (max 3 years)']);
  return out;
}
function iccCommitteeHtml(){
  var all=ICC.committee||[];
  var groups={};all.forEach(function(m){(groups[m.branch]=groups[m.branch]||[]).push(m);});
  var h='<div class="panel icc-law"><h3>Who must be on the ICC <span class="sec">(Section 4)</span></h3><ul>'+
    '<li><b>Presiding Officer</b> — a woman employed at a senior level</li>'+
    '<li><b>At least 2 members</b> from employees, committed to the cause of women or with legal knowledge or social-work experience</li>'+
    '<li><b>1 external member</b> from an NGO or association for women, or a person familiar with sexual harassment issues</li>'+
    '<li>At least <b>half the members must be women</b>. Term: <b>up to 3 years</b></li></ul></div>';
  var names=Object.keys(groups);
  if(!names.length) h+='<div class="alert amber">No ICC members added yet.</div>';
  names.sort(function(a,b){return a==='Head Office'?-1:b==='Head Office'?1:a.localeCompare(b);}).forEach(function(g){
    var list=groups[g];
    h+='<div class="panel"><h3>ICC — '+esc(g)+'</h3><div style="margin-bottom:10px">';
    iccGroupChecks(list).forEach(function(c){h+='<span class="badge '+(c[0]?'ok':'er')+'" style="margin:2px 4px 2px 0">'+(c[0]?'✓ ':'✗ ')+esc(c[1])+'</span>';});
    h+='</div><div class="tblwrap"><table><thead><tr><th>Role</th><th>Name</th><th>Designation</th><th>Phone</th><th>Email</th><th>Appointed</th><th>Term ends</th>'+(ICC.canEditCommittee?'<th></th>':'')+'</tr></thead><tbody>';
    list.forEach(function(m){
      h+='<tr><td><b>'+esc(m.role)+'</b></td><td>'+esc(m.name)+' <small style="color:#94a3b8">('+esc(m.gender)+')</small></td><td>'+esc(m.designation||'—')+'</td>'+
        '<td>'+(m.mobile?'<a style="color:#93c5fd" href="tel:'+esc(m.mobile)+'">'+esc(m.mobile)+'</a>':'—')+'</td><td>'+esc(m.email||'—')+'</td><td>'+iccDate(m.appointedOn)+'</td><td>'+iccDate(m.termEnds)+'</td>'+
        (ICC.canEditCommittee?'<td><button type="button" class="btn btn-sm btn-ol" onclick="iccEditMember(\\''+esc(m.id)+'\\')">Edit</button><button type="button" class="btn btn-sm btn-danger" onclick="iccRemoveMember(\\''+esc(m.id)+'\\')">Remove</button></td>':'')+'</tr>';
    });
    h+='</tbody></table></div></div>';
  });
  if(ICC.canEditCommittee){
    var m=S.iccEdit||{};
    h+='<div class="panel" id="icc_mform"><h3>'+(m.id?'Edit member':'Add ICC member')+'</h3>'+
      '<div class="icc-row3"><div><label>ICC for</label><select id="icc_m_branch">'+iccBranchOpts(m.branch||'Head Office')+'</select></div>'+
      '<div><label>Role</label><select id="icc_m_role">'+['Presiding Officer','Member','External Member'].map(function(r){return '<option'+(m.role===r?' selected':'')+'>'+r+'</option>';}).join('')+'</select></div>'+
      '<div><label>Woman / Man</label><select id="icc_m_gender"><option'+(m.gender!=='Man'?' selected':'')+'>Woman</option><option'+(m.gender==='Man'?' selected':'')+'>Man</option></select></div></div>'+
      '<div class="icc-row3"><div><label>Name</label><input id="icc_m_name" value="'+esc(m.name||'')+'"></div>'+
      '<div><label>Designation / organisation</label><input id="icc_m_desig" value="'+esc(m.designation||'')+'"></div>'+
      '<div><label>Phone</label><input id="icc_m_mobile" type="tel" value="'+esc(m.mobile||'')+'"></div></div>'+
      '<div class="icc-row3"><div><label>Email (gets new complaints)</label><input id="icc_m_email" type="email" value="'+esc(m.email||'')+'"></div>'+
      '<div><label>Appointed on</label><input id="icc_m_from" type="date" value="'+esc(m.appointedOn||'')+'" onchange="iccTermDefault()"></div>'+
      '<div><label>Term ends</label><input id="icc_m_to" type="date" value="'+esc(m.termEnds||'')+'"></div></div>'+
      '<button type="button" class="btn gold" onclick="iccSaveMember(this)">'+(m.id?'Save changes':'Add member')+'</button>'+
      (m.id?'<button type="button" class="btn btn-ol" onclick="S.iccEdit=null;iccDraw()">Cancel</button>':'')+'</div>';
  }
  return h+iccDocsHtml('committee','ICC constitution order / office order — document');
}
function iccTermDefault(){
  var f=el('icc_m_from'),t=el('icc_m_to');if(!f||!t||t.value||!f.value) return;
  var d=new Date(f.value+'T00:00:00Z');d.setUTCFullYear(d.getUTCFullYear()+3);d.setUTCDate(d.getUTCDate()-1);t.value=d.toISOString().slice(0,10);
}
function iccEditMember(id){S.iccEdit=(ICC.committee||[]).filter(function(m){return m.id===id;})[0]||null;iccDraw();var f=el('icc_mform');if(f) f.scrollIntoView({behavior:'smooth'});}
function iccSaveMember(btn){
  window.suiteTapFeedback&&window.suiteTapFeedback(btn);
  var m=S.iccEdit||{};
  iccCall('saveMember',{id:m.id||'',branch:el('icc_m_branch').value,role:el('icc_m_role').value,gender:el('icc_m_gender').value,name:el('icc_m_name').value,designation:el('icc_m_desig').value,mobile:el('icc_m_mobile').value,email:el('icc_m_email').value,appointedOn:el('icc_m_from').value,termEnds:el('icc_m_to').value})
    .then(function(){S.iccEdit=null;iccStart();}).catch(function(e){alert(e.message);});
}
function iccRemoveMember(id){if(!confirm('Remove this ICC member?')) return;iccCall('removeMember',{id:id}).then(iccStart).catch(function(e){alert(e.message);});}

/* ---------- 4. Returns ---------- */
function iccReturnsHtml(){
  var list=(ICC.returns||[]).slice().sort(function(a,b){return b.year.localeCompare(a.year)||a.branch.localeCompare(b.branch);});
  var h='<div class="panel icc-law"><h3>ICC annual report / returns <span class="sec">(Section 21, Rule 14)</span></h3>'+
    '<p>Every calendar year the ICC prepares an annual report and gives it to the employer and the District Officer. It must show: complaints received, complaints disposed, cases pending for more than 90 days, workshops / awareness programmes held, and the action taken. The company also shows these numbers in its Annual Report (Sec 22).</p></div>';
  h+='<div class="panel"><h3>Returns filed</h3>';
  if(!list.length) h+='<p style="color:#94a3b8">No returns saved yet.</p>';
  else{
    h+='<div class="tblwrap"><table><thead><tr><th>Year</th><th>ICC</th><th>Received</th><th>Disposed</th><th>Pending &gt;90 days</th><th>Workshops</th><th>Filed on / with</th><th>Copy</th>'+(ICC.canEditReturns?'<th></th>':'')+'</tr></thead><tbody>';
    list.forEach(function(r){
      h+='<tr><td><b>'+esc(r.year)+'</b></td><td>'+esc(r.branch)+'</td><td>'+r.received+'</td><td>'+r.disposed+'</td><td>'+r.pendingOver90+'</td><td>'+r.workshops+'</td>'+
        '<td>'+iccDate(r.filedOn)+'<br><small>'+esc(r.filedWith||'')+'</small></td>'+
        '<td>'+(r.fileId?'<button type="button" class="btn btn-sm" onclick="iccView(\\''+esc(r.fileId)+'\\')">View</button>':'<span class="badge wn">Not uploaded</span>')+'</td>'+
        (ICC.canEditReturns?'<td><button type="button" class="btn btn-sm btn-ol" onclick="iccEditReturn(\\''+esc(r.id)+'\\')">Edit</button><button type="button" class="btn btn-sm btn-danger" onclick="iccRemoveReturn(\\''+esc(r.id)+'\\')">Remove</button></td>':'')+'</tr>';
      if(r.actionTaken) h+='<tr><td></td><td colspan="8"><small style="color:#94a3b8">Action taken: '+esc(r.actionTaken)+'</small></td></tr>';
    });
    h+='</tbody></table></div>';
  }
  h+='</div>';
  if(ICC.canEditReturns){
    var r=S.iccRet||{};var y=new Date().getFullYear();var years='';
    for(var i=y;i>=y-6;i--) years+='<option'+(String(r.year||y-1)===String(i)?' selected':'')+'>'+i+'</option>';
    h+='<div class="panel" id="icc_rform"><h3>'+(r.id?'Edit return':'Add return')+'</h3>'+
      '<div class="icc-row3"><div><label>Calendar year</label><select id="icc_r_year">'+years+'</select></div>'+
      '<div><label>ICC</label><select id="icc_r_branch">'+iccBranchOpts(r.branch||'Head Office')+'</select></div>'+
      '<div><label>&nbsp;</label><button type="button" class="btn btn-sm btn-ol" style="margin:0;width:100%" onclick="iccFillReturn()">Fill numbers from complaint register</button></div></div>'+
      '<div class="icc-row3"><div><label>Complaints received</label><input id="icc_r_rec" type="number" min="0" value="'+(r.received||0)+'"></div>'+
      '<div><label>Complaints disposed</label><input id="icc_r_dis" type="number" min="0" value="'+(r.disposed||0)+'"></div>'+
      '<div><label>Pending more than 90 days</label><input id="icc_r_pen" type="number" min="0" value="'+(r.pendingOver90||0)+'"></div></div>'+
      '<div class="icc-row3"><div><label>Workshops / awareness held</label><input id="icc_r_ws" type="number" min="0" value="'+(r.workshops||0)+'"></div>'+
      '<div><label>Filed on</label><input id="icc_r_on" type="date" value="'+esc(r.filedOn||'')+'"></div>'+
      '<div><label>Filed with (District Officer)</label><input id="icc_r_with" value="'+esc(r.filedWith||'')+'"></div></div>'+
      '<label>Nature of action taken</label><textarea id="icc_r_act" rows="3">'+esc(r.actionTaken||'')+'</textarea>'+
      '<label>Upload return copy / acknowledgement (PDF or photo, under 3 MB)'+(r.fileName?' — current: '+esc(r.fileName):'')+'</label><input id="icc_r_file" type="file" accept="application/pdf,image/*">'+
      '<button type="button" class="btn gold" onclick="iccSaveReturn(this)">'+(r.id?'Save changes':'Save return')+'</button>'+
      (r.id?'<button type="button" class="btn btn-ol" onclick="S.iccRet=null;iccDraw()">Cancel</button>':'')+'</div>';
  }
  return h;
}
function iccFillReturn(){
  var y=el('icc_r_year').value,b=el('icc_r_branch').value;
  var list=(ICC.complaints||[]).filter(function(c){return b==='Head Office'||c.branch===b;});
  var yEnd=Date.parse((Number(y)+1)+'-01-01T00:00:00+05:30');
  el('icc_r_rec').value=list.filter(function(c){return String(c.createdAt).slice(0,4)===y;}).length;
  el('icc_r_dis').value=list.filter(function(c){return c.closedAt&&String(c.closedAt).slice(0,4)===y;}).length;
  el('icc_r_pen').value=list.filter(function(c){var cr=Date.parse(c.createdAt);var open=!c.closedAt||Date.parse(c.closedAt)>=yEnd;return cr<yEnd&&open&&(Math.min(Date.now(),yEnd)-cr)/86400000>90;}).length;
}
function iccEditReturn(id){S.iccRet=(ICC.returns||[]).filter(function(r){return r.id===id;})[0]||null;iccDraw();var f=el('icc_rform');if(f) f.scrollIntoView({behavior:'smooth'});}
function iccSaveReturn(btn){
  window.suiteTapFeedback&&window.suiteTapFeedback(btn);
  var r=S.iccRet||{};
  iccReadFile(el('icc_r_file')).then(function(f){
    btn.disabled=true;btn.textContent='Saving…';
    return iccCall('saveReturn',{id:r.id||'',year:el('icc_r_year').value,branch:el('icc_r_branch').value,received:el('icc_r_rec').value,disposed:el('icc_r_dis').value,pendingOver90:el('icc_r_pen').value,workshops:el('icc_r_ws').value,filedOn:el('icc_r_on').value,filedWith:el('icc_r_with').value,actionTaken:el('icc_r_act').value,dataUrl:f?f.dataUrl:'',fileName:f?f.fileName:''});
  }).then(function(){S.iccRet=null;iccStart();}).catch(function(e){alert(e.message);btn.disabled=false;btn.textContent='Save return';});
}
function iccRemoveReturn(id){if(!confirm('Remove this return?')) return;iccCall('removeReturn',{id:id}).then(iccStart).catch(function(e){alert(e.message);});}

/* ---------- 5. Link + QR ---------- */
function iccShareText(){
  var train=ICC.trainingUrl||'https://youtu.be/eMS6fXmV0Pg';
  return 'Agile Group — POSH training and ICC complaint registration.\\nWatch the POSH training film: '+train+'\\nRegister a complaint of sexual harassment at the workplace, in confidence: '+ICC.complaintUrl+'\\nPlease complain within 3 months of the incident. Your identity is kept confidential.';
}
function iccLinkHtml(){
  var train=ICC.trainingUrl||'https://youtu.be/eMS6fXmV0Pg';
  var tq=ICC.trainingQrUrl||'';
  var h='<div class="panel"><h3>POSH training and case registration</h3>'+
    '<p style="color:#94a3b8;font-size:13px">One banner. Give the training film and the complaint form together.</p>'+
    '<div class="icc-qr" style="align-items:flex-start;gap:22px;flex-wrap:wrap">'+
    '<div style="text-align:center;max-width:340px"><img src="'+esc(tq)+'" alt="POSH training QR" style="width:280px;height:auto;background:#fff">'+
    '<p style="font-weight:800;margin:8px 0 4px">1. POSH training</p>'+
    '<p class="icc-link">'+esc(train)+'</p>'+
    '<button type="button" class="btn btn-sm" onclick="iccCopyTrain()">Copy training link</button> '+
    '<a class="btn btn-sm btn-ol" style="display:inline-block;text-decoration:none" href="'+esc(train)+'" target="_blank">Open film</a></div>'+
    '<div style="text-align:center;max-width:340px"><img src="'+esc(ICC.qrUrl)+'" alt="POSH complaint QR" style="width:280px;height:auto;background:#fff">'+
    '<p style="font-weight:800;margin:8px 0 4px">2. Case registration</p>'+
    '<p class="icc-link">'+esc(ICC.complaintUrl)+'</p>'+
    '<button type="button" class="btn btn-sm" onclick="iccCopy()">Copy registration link</button> '+
    '<a class="btn btn-sm btn-ol" style="display:inline-block;text-decoration:none" href="'+esc(ICC.complaintUrl)+'" target="_blank">Open form</a> '+
    '<a class="btn btn-sm btn-ol" style="display:inline-block;text-decoration:none" href="'+esc(ICC.qrUrl)+'" target="_blank">Open QR picture</a></div>'+
    '</div>'+
    '<div style="margin-top:14px"><a class="btn btn-sm gold" style="display:inline-block;text-decoration:none" href="/icc-poster.jpg" target="_blank">ICC poster (print / share)</a></div>'+
    '<h3 style="margin-top:16px">Send on WhatsApp</h3><label>Mobile number (leave empty to choose a chat or group)</label><input id="icc_wa" type="tel" placeholder="10-digit mobile">'+
    '<button type="button" class="btn btn-sm" style="background:#16a34a" onclick="iccShareWa(this)">Send on WhatsApp</button>'+
    '<h3 style="margin-top:16px">Send by mail</h3><label>Email addresses (comma between them)</label><input id="icc_mail" type="email" multiple placeholder="name@agilegroup.co.in, …">'+
    '<button type="button" class="btn btn-sm gold" onclick="iccShareMail(this)">Send mail with both links &amp; QR</button><div id="icc_mail_msg" class="clock" style="margin-top:6px"></div>'+
    '</div>';
  return h;
}
function iccCopyTrain(){
  var u=ICC.trainingUrl||'https://youtu.be/eMS6fXmV0Pg';
  if(navigator.clipboard) navigator.clipboard.writeText(u).then(function(){alert('Training link copied.');},function(){prompt('Copy this link:',u);});
  else prompt('Copy this link:',u);
}
function iccCopy(){
  var u=ICC.complaintUrl;
  if(navigator.clipboard) navigator.clipboard.writeText(u).then(function(){alert('Link copied.');},function(){prompt('Copy this link:',u);});
  else prompt('Copy this link:',u);
}
function iccStatusEnquiryHtml(){
  var u=ICC.statusUrl||'https://www.agilegroup-digital.co.in/icc?enquiry=1';
  var q=ICC.statusQrUrl||'';
  return '<div class="panel"><h3>Complaint Status Enquiry</h3><div class="icc-qr"><img src="'+esc(q)+'" alt="Complaint Status Enquiry QR">'+
    '<div style="flex:1;min-width:240px"><p style="color:#94a3b8;font-size:13px">Opens the status enquiry. The woman types her registered number. The complaint details are not on this page.</p><p class="icc-link">'+esc(u)+'</p>'+
    '<button type="button" class="btn btn-sm" onclick="iccCopyStatus()">Copy link</button>'+
    '<a class="btn btn-sm btn-ol" style="display:inline-block;text-decoration:none" href="'+esc(u)+'" target="_blank">Open status enquiry</a>'+
    '<a class="btn btn-sm btn-ol" style="display:inline-block;text-decoration:none" href="'+esc(q)+'" target="_blank">Open QR picture</a>'+
    '</div></div></div>';
}
function iccCopyStatus(){
  var u=ICC.statusUrl||'https://www.agilegroup-digital.co.in/icc?enquiry=1';
  if(navigator.clipboard) navigator.clipboard.writeText(u).then(function(){alert('Link copied.');},function(){prompt('Copy this link:',u);});
  else prompt('Copy this link:',u);
}
function iccShareWa(btn){
  window.suiteTapFeedback&&window.suiteTapFeedback(btn);
  var n=String(el('icc_wa').value||'').replace(/\\D/g,'');if(n.length===10) n='91'+n;
  window.open('https://wa.me/'+(n.length>=12?n:'')+'?text='+encodeURIComponent(iccShareText()),'_blank');
}
function iccShareMail(btn){
  window.suiteTapFeedback&&window.suiteTapFeedback(btn);
  var msg=el('icc_mail_msg');btn.disabled=true;msg.textContent='Sending…';
  iccCall('shareLink',{emails:el('icc_mail').value}).then(function(j){msg.textContent='✓ Mail sent to '+j.sent+' address(es).';btn.disabled=false;})
    .catch(function(e){msg.textContent=e.message;btn.disabled=false;});
}

/* ---------- 6. Registered complaints ---------- */
function iccStatusLabel(s){return s==='closed'?'Closed':s==='inquiry'?'Under inquiry':'Pending';}
function iccYmdParts(ymd){var p=String(ymd||'').slice(0,10).split('-');return p.length===3?[+p[0],+p[1]-1,+p[2]]:null;}
function iccAddDays(ymd,n){
  var p=iccYmdParts(ymd);if(!p) return '';
  var d=new Date(Date.UTC(p[0],p[1],p[2]));d.setUTCDate(d.getUTCDate()+n);
  var z=function(x){return x<10?'0'+x:''+x;};
  return d.getUTCFullYear()+'-'+z(d.getUTCMonth()+1)+'-'+z(d.getUTCDate());
}
function iccDiff(a,b){
  var pa=iccYmdParts(a),pb=iccYmdParts(b);if(!pa||!pb) return 0;
  return Math.round((Date.UTC(pb[0],pb[1],pb[2])-Date.UTC(pa[0],pa[1],pa[2]))/86400000);
}
function iccToday(){return new Date(Date.now()+19800000).toISOString().slice(0,10);}
function iccReceived(c){
  if(c.receivedOn&&/^\\d{4}-\\d{2}-\\d{2}$/.test(String(c.receivedOn).slice(0,10))) return String(c.receivedOn).slice(0,10);
  if(!c.createdAt) return iccToday();
  return new Date(Date.parse(c.createdAt)+19800000).toISOString().slice(0,10);
}
var ICC_CLOCK=[{key:'noticeServedOn',name:'Notice served',span:'Within 7 days',at:7},{key:'enquiryDate',name:'Enquiry completed',span:'90 days',at:97},{key:'reportedOn',name:'Report to complainant',span:'10 days',at:107},{key:'employerActedOn',name:'Employer to act',span:'60 days',at:167}];
function iccStep(c,s){
  var start=iccReceived(c),due=iccAddDays(start,s.at),done=String(c[s.key]||'').slice(0,10);
  if(/^\\d{4}-\\d{2}-\\d{2}$/.test(done)){var late=iccDiff(due,done);return {due:due,done:done,late:late>0?late:0};}
  var left=iccDiff(iccToday(),due);
  return {due:due,done:'',over:left<0?-left:0,left:left>0?left:0};
}
function iccLateCount(c){var n=0;ICC_CLOCK.forEach(function(s){var st=iccStep(c,s);if(!st.done&&st.over) n++;});return n;}
function iccBar(c){
  var start=iccReceived(c),elapsed=Math.max(0,iccDiff(start,iccToday())),pct=Math.min(100,Math.round(elapsed/167*100));
  var doneN=0;ICC_CLOCK.forEach(function(s){if(c[s.key]) doneN++;});
  var col=doneN===4?'#22c55e':elapsed>167?'#ef4444':iccLateCount(c)?'#f59e0b':'#38bdf8';
  var lbl=doneN===4?'All four dates recorded':elapsed>167?'Day '+elapsed+' · past 167 days by '+(elapsed-167):'Day '+elapsed+' of 167 · '+(167-Math.min(elapsed,167))+' days left';
  var h='<div class="icc-track" title="167 days"><div class="fill" style="width:'+pct+'%;background:'+col+'"></div>';
  ICC_CLOCK.forEach(function(s){h+='<i style="left:'+(s.at/167*100)+'%"></i>';});
  return h+'</div><div class="clock">'+lbl+' · 7 + 90 + 10 + 60 = 167 days</div>';
}
function iccWords(c,s,doneWords){
  var st=iccStep(c,s);
  return st.done?doneWords+' '+iccDate(st.done):'under process';
}
function iccStatusLines(c,canEdit){
  var id=esc(c.id);
  var tails=[
    ['Notice served — within 7 days — ','Notice served on','noticeServedOn'],
    ['Enquiry completed — the next 90 days — ','Completed on','enquiryDate'],
    ['Report to complainant — the next 10 days — ','sent on','reportedOn'],
    ['Employer to act — the next 60 days — ','completed on','employerActedOn']
  ];
  var h='<ol class="icc-lines"><li>Complaint received on ';
  if(canEdit) h+='<input type="date" value="'+esc(iccReceived(c))+'" onchange="iccUpdate(\\''+id+'\\',{receivedOn:this.value})">';
  else h+=iccDate(iccReceived(c));
  h+='</li>';
  tails.forEach(function(t,i){
    h+='<li>'+t[0]+iccWords(c,ICC_CLOCK[i],t[1]);
    if(canEdit) h+=' <input type="date" value="'+esc(c[t[2]]||'')+'" onchange="iccUpdate(\\''+id+'\\',{'+t[2]+':this.value})">';
    h+='</li>';
  });
  return '<p class="icc-head">Agile Security Force Private Limited - ICC registered complaint status report.</p>'+h+'</ol><p class="icc-end">ICC-Committee.</p>';
}
function iccListHtml(){
  var all=ICC.complaints||[];
  var f=S.iccFilter||'open',b=S.iccBranch||'';
  var list=all.filter(function(c){
    if(b&&c.branch!==b) return false;
    if(f==='open') return c.status!=='closed';
    if(f==='all') return true;
    return c.status===f;
  });
  var k={total:all.length,pending:0,inquiry:0,closed:0,over:0};
  all.forEach(function(c){k[c.status]=(k[c.status]||0)+1;if(iccLateCount(c)) k.over++;});
  var h='<div class="kgrid"><div class="kpi"><b>'+k.total+'</b><span>Registered</span></div><div class="kpi"><b>'+k.pending+'</b><span>Pending</span></div>'+
    '<div class="kpi"><b>'+k.inquiry+'</b><span>Under inquiry</span></div><div class="kpi"><b>'+k.closed+'</b><span>Closed</span></div>'+
    '<div class="kpi"><b style="color:'+(k.over?'#f87171':'#4ade80')+'">'+k.over+'</b><span>A step is late</span></div></div>';
  h+='<p class="clock">Each complaint shows the status in this order. Type the date when that step is done. Until then it says under process.</p>';
  h+='<div class="search-row"><select style="max-width:220px" onchange="S.iccFilter=this.value;iccDraw()">'+
    [['open','Open (pending + inquiry)'],['pending','Pending'],['inquiry','Under inquiry'],['closed','Closed'],['all','All']].map(function(o){return '<option value="'+o[0]+'"'+(f===o[0]?' selected':'')+'>'+o[1]+'</option>';}).join('')+'</select>';
  if(S.isManagement) h+='<select style="max-width:240px" onchange="S.iccBranch=this.value;iccDraw()">'+iccBranchOpts(b,true)+'</select>';
  h+='</div>';
  if(!list.length) return h+'<div class="panel"><p style="color:#94a3b8">No ICC complaints in this view.</p></div>';
  list.forEach(function(c){
    var id=esc(c.id);
    h+='<div class="icc-card"><div class="icc-card-top"><div><b>'+esc(c.code)+'</b><br><small>'+esc(c.branch)+' · '+esc(iccStamp(c.createdAt))+'</small></div>';
    if(c.masked){
      h+='<span class="badge inf">Confidential — ICC only</span></div>';
      h+=iccStatusLines(c,false)+'</div>';
      return;
    }
    h+='<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><select onchange="iccUpdate(\\''+id+'\\',{status:this.value})" style="min-width:140px">'+['pending','inquiry','closed'].map(function(s){return '<option value="'+s+'"'+(c.status===s?' selected':'')+'>'+iccStatusLabel(s)+'</option>';}).join('')+'</select>'+
      '<button type="button" class="btn btn-sm" onclick="S.iccOpen=S.iccOpen===\\''+id+'\\'?\\'\\':\\''+id+'\\';iccDraw()">'+(S.iccOpen===c.id?'Close':'Open')+'</button></div></div>';
    h+='<p style="margin:8px 0 4px"><b>'+esc(c.complainantName)+'</b> · <a style="color:#93c5fd" href="tel:'+esc(c.mobile)+'">📞 '+esc(c.mobile)+'</a></p>';
    h+=iccStatusLines(c,true);
    if(S.iccOpen===c.id) h+=iccDetailHtml(c);
    h+='</div>';
  });
  return h;
}
function iccDefaultReport(c){
  var t='Dear '+c.complainantName+', this is the Agile Internal Complaints Committee (ICC) about your complaint '+c.code+'.\\nStatus: '+iccStatusLabel(c.status)+'.';
  if(c.enquiryDate) t+='\\nEnquiry date: '+iccDate(c.enquiryDate)+'.';
  if(c.status==='closed'&&c.outcome) t+='\\nOutcome: '+c.outcome;
  return t+'\\nFor any help, please reply to this message.';
}
function iccLogs(title,arr){
  if(!arr||!arr.length) return '';
  var h='<p style="margin-top:8px"><b style="color:#93c5fd;font-size:12px">'+esc(title)+'</b></p>';
  arr.slice().reverse().forEach(function(x){h+='<div class="icc-log"><b>'+esc(iccStamp(x.at))+'</b> · '+esc(x.by)+(x.channel?' · '+esc(x.channel==='mail'?'Mail':'WhatsApp'):'')+' — '+esc(x.text)+'</div>';});
  return h;
}
function iccDetailHtml(c){
  var id=esc(c.id);
  var h='<div class="icc-detail"><div class="icc-row2"><div>'+
    '<p><b>Place / site:</b> '+esc(c.site)+'</p><p><b>Date of incident:</b> '+iccDate(c.incidentDate)+'</p>'+
    '<p><b>Complained against:</b> '+esc([c.respondentName,c.respondentRole].filter(Boolean).join(' — ')||'—')+'</p>'+
    '<p><b>Witnesses:</b> '+esc(c.witnesses||'—')+'</p></div><div>'+
    '<p><b>Email:</b> '+esc(c.email||'—')+'</p><p><b>Employee ID:</b> '+esc(c.empId||'—')+' · <b>Designation:</b> '+esc(c.designation||'—')+'</p>'+
    '<p><b>Prefers:</b> '+esc(c.contactPref||'—')+'</p></div></div>'+
    '<p style="margin-top:8px"><b>What happened</b></p><p style="white-space:pre-wrap;font-size:14px">'+esc(c.description)+'</p>';
  h+='<div class="icc-row2" style="margin-top:10px"><div><label>Call note</label><input id="icc_call_'+id+'" placeholder="e.g. Spoke to her, hearing fixed">'+
    '<a class="btn btn-sm" style="display:inline-block;text-decoration:none" href="tel:'+esc(c.mobile)+'">📞 Call</a>'+
    '<button type="button" class="btn btn-sm btn-ol" onclick="iccAct(\\''+id+'\\',\\'logCall\\',\\'icc_call_'+id+'\\',this)">Log call</button></div>'+
    '<div><label>ICC note (inquiry steps, hearings)</label><input id="icc_note_'+id+'">'+
    '<button type="button" class="btn btn-sm btn-ol" onclick="iccAct(\\''+id+'\\',\\'note\\',\\'icc_note_'+id+'\\',this)">Add note</button></div></div>';
  h+='<label>Outcome / ICC recommendation (saved with the complaint)</label><textarea id="icc_out_'+id+'" rows="3">'+esc(c.outcome||'')+'</textarea>'+
    '<button type="button" class="btn btn-sm btn-ol" onclick="iccUpdate(\\''+id+'\\',{outcome:el(\\'icc_out_'+id+'\\').value})">Save outcome</button>';
  h+='<h3 style="margin-top:14px;color:#fde68a;font-size:15px">Report to complainant</h3><textarea id="icc_rep_'+id+'" rows="4">'+esc(iccDefaultReport(c))+'</textarea>'+
    '<button type="button" class="btn btn-sm" style="background:#16a34a" onclick="iccReport(\\''+id+'\\',\\'whatsapp\\',this)">Send on WhatsApp</button>'+
    (c.email?'<button type="button" class="btn btn-sm gold" onclick="iccReport(\\''+id+'\\',\\'mail\\',this)">Send by mail</button>':'<small style="color:#94a3b8"> No email given — use WhatsApp.</small>');
  h+=iccLogs('Reports sent',c.reports)+iccLogs('Calls',c.calls)+iccLogs('ICC notes',c.notes);
  return h+'</div>';
}
function iccReplace(c){
  if(!c) return;
  ICC.complaints=(ICC.complaints||[]).map(function(x){return x.id===c.id?c:x;});
}
function iccUpdate(id,patch){
  iccCall('update',Object.assign({id:id},patch)).then(function(j){iccReplace(j.complaint);iccDraw();}).catch(function(e){alert(e.message);iccDraw();});
}
function iccAct(id,op,inputId,btn){
  window.suiteTapFeedback&&window.suiteTapFeedback(btn);
  var t=(el(inputId).value||'').trim();
  if(op==='note'&&!t){alert('Please write the note.');return;}
  iccCall(op,{id:id,text:t}).then(function(j){iccReplace(j.complaint);iccDraw();}).catch(function(e){alert(e.message);});
}
function iccReport(id,channel,btn){
  window.suiteTapFeedback&&window.suiteTapFeedback(btn);
  var c=(ICC.complaints||[]).filter(function(x){return x.id===id;})[0];if(!c) return;
  var t=(el('icc_rep_'+id).value||'').trim();if(!t){alert('Please write the report.');return;}
  if(channel==='whatsapp'){
    var n=String(c.mobile||'').replace(/\\D/g,'');if(n.length===10) n='91'+n;
    window.open('https://wa.me/'+n+'?text='+encodeURIComponent(t),'_blank');
  }
  btn.disabled=true;
  iccCall('report',{id:id,channel:channel,text:t}).then(function(j){iccReplace(j.complaint);iccDraw();if(channel==='mail') alert('Mail sent to the complainant.');})
    .catch(function(e){alert(e.message);btn.disabled=false;});
}


function isDemoMode(){return false;}
function isMgmtPortal(){
  var q=new URLSearchParams(location.search);
  return OTP_ROLE==='management'||q.get('portal')==='management'||q.get('suite_role')==='management';
}
if(isMgmtPortal()) OTP_ROLE='management';

var HOD_MENU_REF=[["Branch Dashboard","Dept time · categories · 24h tips"],["Register Phone Complaints","Register guard complaints by phone"],["Received Complaints","Assign · clocks · search"],["Delayed Complaints","Past 24 hours — priority"],["Complaint Analysis","Root cause · scientific plan"],["Delayed Complaint Analysis","Who delayed · improve response"],["Communication to Complainant","All outbound messages"],["Feedback","Send satisfaction form to complainants"],["Operations Staff","Ops team for assignment"],["Department Staff","Dept dropdown + email"],["Wage Slip","Client · month · send each person their wage slip"],["Registered ICC Complaints","POSH Act · ICC · returns · QR · complaint list"]];
var MGMT_MENU_REF=[["Branch Dashboard","All branches · KPIs · trends"],["Register Phone Complaints","Phone complaints · all branches"],["Received Complaints","All branches · assign · clocks"],["Delayed Complaints","Past 24h · every branch"],["Complaint Analysis","Company-wide root cause"],["Delayed Complaint Analysis","Who delayed · all branches"],["Communication to Complainant","All outbound messages"],["Feedback Analysis","Guard satisfaction · averages"],["Operations Staff","Ops team — every branch"],["Department Staff","Dept staff — every branch"],["Wage Slip","Any branch · client · month · Payroll QR"],["Wage Slip Download Report","Site-wise · who downloaded · failed tries · date & time"],["Registered ICC Complaints","All branches · POSH Act · ICC · returns · QR"]];
var GUARD_CATS={"EPF":["Deducted More","Deducted Less","Not Deducted","SMS Not Received","Account Linking","Want to Withdraw","Other"],"ESIC":["Deducted More","Deducted Less","Not Deducted","Want Treatment / ESI Hospital","Other"],"ID Card":["Renewal","Lost","Damaged","Want ID Holder & Tag"],"Uniform":["Want Uniform","Want Shoe","Want Cap","Other"],"Wage":["Not Received","Less Paid","Excess Paid","Excess Deduction","Wrongly Paid","Wage slip Not received","Other"],"Other Support":["Promotion","Transfer","Counselling","Other"]};
var HOD_PAGE_HELP={"0":"Branch dashboard — colourful KPIs, then time per department, then complaint categories. Share by email with the usual Agile header and footer.","1":"Manual complaint registration — ask the guard to mention his Agile branch (Hyderabad-A, Hyderabad-B and Hi-Tech City are different). Fill Guard Name, ID, Mobile, Client name and Site / unit. Site is required so the case goes to the right city. Or share the common QR (guard mentions branch and writes the site). Save the common poster on the phone.","2":"Online registered complaints — open grievances from QR / form / WhatsApp. Assign Ops & Dept; transfer a complaint to the correct branch; watch the 24-hour clock.","3":"Combined complaints — assign Ops / Dept, see HOD·Ops·Dept time bars with staff names, remind staff, open case to close. Closed cases show here as Closed.","4":"Resolved complaints — closed cases with completion and feedback status.","5":"Delayed complaints — past 24 hours. Priority action and Director reminders.","6":"Complaints analysis — root cause, delay stages, who delayed, and how to improve response.","7":"Completion communication to guards — WhatsApp to the guard; copy to the branch HOD, Sr. VP and Director.","8":"Feedback — satisfaction form to the guard after resolution; copy to the branch HOD, Sr. VP and Director.","9":"Operations & Department staff — extra names. Assign / Remind also use HODs (name + email) from User Management and HR (hr@agilegroup.co.in).","10":"Wage Slip — select the client and the month to see the wage slip Payroll uploaded. Preview one, then Send next 20 on WhatsApp — each person gets only their own wage slip. You can also upload the Excel yourself.","11":"Registered ICC Complaints (POSH Act 2013) — the Act, ICC guidelines, your ICC members, annual returns, the complaint link and QR, then Complaint Status Enquiry (crest QR and the status link), then the complaint list with the 167-day lines, date boxes, call, and report to the complainant. Complaint details open only for ICC members."};
var MGMT_PAGE_HELP={"0":"All-branch dashboard — colourful KPIs, then branch-wise breakdown, time per department, complaint categories. Share by email with the usual Agile header and footer.","1":"Manual complaint registration — any branch. Ask the guard to mention his Agile branch (Hyderabad-A, Hyderabad-B and Hi-Tech City are different). Client name and Site / unit are required. If the site is on another city’s book, the case goes there. Share the common QR; guard mentions their branch and writes the site.","2":"Online registered complaints — open cases across every branch. Assign, transfer a complaint to the correct branch, remind, watch clocks.","3":"Combined complaints — all branches. Assign Ops / Dept, time bars with staff names, remind, open to close. Closed status updates on this page.","4":"Resolved complaints — closed cases across every branch.","5":"Delayed complaints — past 24 hours at every branch. Send reminders to HOD & Department.","6":"Complaints analysis — company-wide root cause, delay stages, who delayed.","7":"Completion communication to guards — WhatsApp to the guard; copy to the branch HOD, Sr. VP and Director.","8":"Feedback — guard satisfaction averages; every feedback mail copies the branch HOD, Sr. VP and Director.","9":"Operations & Department staff — extra names. Assign / Remind also use each branch’s HODs (name + email) from User Management and HR (hr@agilegroup.co.in).","10":"Wage Slip — pick a branch (or all), the client and the month. Preview, then Send next 20. Payroll QR codes (branch-wise, month-wise) are at the bottom.","11":"Wage Slip Download Report — pick the month. Each site shows who downloaded (date and time), who has not yet, and failed tries with date and time. Save list as Excel.","12":"Registered ICC Complaints (POSH Act 2013) — every branch. The Act, ICC guidelines, ICC members (add / edit), annual returns with upload, the complaint link and QR, then Complaint Status Enquiry (crest QR and the status link), then all complaints with the five status lines, date boxes, call, Pending / Closed and report to the complainant."};
var ALL_BRANCHES=[{"id":"br1","name":"Bangalore"},{"id":"br2","name":"Bhopal"},{"id":"br3","name":"Chennai"},{"id":"br4","name":"Corporate Office"},{"id":"br5","name":"Hi-Tech City"},{"id":"br6","name":"Hyderabad-A"},{"id":"br7","name":"Hyderabad-B"},{"id":"br8","name":"Kakinada"},{"id":"br9","name":"Kochi"},{"id":"br10","name":"Mumbai"},{"id":"br11","name":"Nellore"},{"id":"br12","name":"Puducherry"},{"id":"br13","name":"Surat"},{"id":"br14","name":"Tada"},{"id":"br15","name":"Tadipatri"},{"id":"br16","name":"Tirupati"},{"id":"br17","name":"Training Academy"},{"id":"br18","name":"Vijayawada"},{"id":"br19","name":"Visakhapatnam"}];
var S={tab:0,role:'hod',branchId:'',branchName:'',canAssign:true,complaints:[],ops:[],dept:[],comms:[],dash:{},delayed:{},analysis:{},events:[],shareUrl:'',search:'',selected:null,caseDetail:null,pageHelp:{},isManagement:false,branches:[],branchFilter:'',branchNames:{},liveData:null,regBranch:'',commsLoaded:false,feedback:[],feedbackSummary:{},hodContacts:[],waRows:null,waFilter:'ALL',waError:'',waBusy:false,waQr:'',waPairCode:''};
var MENU=HOD_MENU_REF.slice();

function useMgmtLayout(){return S.isManagement||isMgmtPortal();}
function dedupeBranchesClient(list){
  var seen={},out=[];
  (list||[]).forEach(function(b){
    var name=(b.name&&b.name!==b.id)?b.name:(branchLabel(b.id,b)||b.name||'');
    var key=String(name).toLowerCase().replace(/[_s]+/g,'-');
    if(seen[key]) return;
    seen[key]=1;
    out.push({id:b.id,name:name});
  });
  return out.sort(function(a,b){return String(a.name).localeCompare(String(b.name));});
}
function displayGuardName(c){
  var n=(c&&(c.guardName||c.name||'')).trim();
  return n||'Guard name not recorded';
}
function siteLabel(c){
  var a=String(c&&c.clientName||'').trim();
  var b=String(c&&c.location||'').trim();
  if(a&&b&&a.toLowerCase()!==b.toLowerCase()) return a+' — '+b;
  return a||b||'';
}
function siteLine(c){
  var s=siteLabel(c);
  if(s) return '<div style="margin-top:6px;color:#e2e8f0;font-size:13px"><b>Site:</b> '+esc(s)+'</div>';
  return '<div style="margin-top:6px;color:#f87171;font-size:13px;font-weight:700">Site: not written — send to the right city after filling the site</div>';
}
function fmtIstDateTime(iso){
  if(!iso) return '—';
  try{
    return new Date(iso).toLocaleString('en-IN',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:true,timeZone:'Asia/Kolkata'});
  }catch(e){return String(iso).slice(0,16).replace('T',' ');}
}
function formatBranchRaw(s){
  var t=String(s||'').trim().replace(/-(AP|TG|MH|GJ|UP|PY|TN|KA|KL|MP)$/i,'');
  var m=t.match(/hyd(?:erabad)?[s_-]*(?:zone[s_-]*)?([ab])/i);
  if(m) return 'Hyderabad-'+m[1].toUpperCase();
  if(/^hyds*zones*a$/i.test(t)) return 'Hyderabad-A';
  if(/^hyds*zones*b$/i.test(t)) return 'Hyderabad-B';
  if(/^karnataka$/i.test(t)||/^bengaluru$/i.test(t)||/^bangalore$/i.test(t)) return 'Bangalore';
  return t;
}
function resolveBranchClient(input){
  var q=String(input||'').trim();
  if(!q) return '';
  if(S.branchNames&&S.branchNames[q]) return q;
  var list=S.branches||[];
  var hit=list.find(function(b){return b.id===q||b.name===q;});
  if(hit) return hit.id;
  var pretty=formatBranchRaw(q);
  hit=list.find(function(b){return b.name===pretty||formatBranchRaw(b.name)===pretty;});
  if(hit) return hit.id;
  var key=q.toLowerCase().replace(/[_s]+/g,'-');
  var alias={'hyderabad-a':'Hyderabad-A','hyderabad-b':'Hyderabad-B','hyd-zone-a':'Hyderabad-A','hyd-zone-b':'Hyderabad-B','hyd-a':'Hyderabad-A','hyd-b':'Hyderabad-B','karnataka':'Bangalore','bengaluru':'Bangalore','bangalore':'Bangalore','b-karnataka':'Bangalore'};
  if(alias[key]){
    hit=list.find(function(b){return b.name===alias[key];});
    if(hit) return hit.id;
  }
  if(S.branchNames){
    for(var id in S.branchNames){
      if(S.branchNames[id]===q||S.branchNames[id]===pretty||formatBranchRaw(S.branchNames[id])===pretty) return id;
    }
  }
  return pretty||q;
}
function branchIdsMatch(a,b){
  if(!a&&!b) return true;
  if(!a||!b) return false;
  if(a===b) return true;
  return resolveBranchClient(a)===resolveBranchClient(b);
}
function allStaffList(kind){
  var src=S.liveData||{};
  return (kind==='ops'?(src.opsStaff||[]):(src.deptStaff||[])).filter(function(x){return x.active!==false;});
}
function staffForBranch(kind,branchId){
  var list=allStaffList(kind);
  if(!list.length) list=((kind==='ops'?S.ops:S.dept)||[]).filter(function(x){return x.active!==false;});
  // Department staff is company-wide — same list for every branch (includes HR)
  if(kind==='dept') return list;
  // Operations staff: ONLY the complaint / login branch — never fall back to Visakhapatnam etc.
  // Plus company-wide HOD/OM with no branch. Never another city.
  function opsOnThisBranch(s){
    if(!s.branchId) return true;
    if(branchIdsMatch(s.branchId,branchId)) return true;
    var want=String(branchLabel(branchId)||'').toLowerCase();
    var n=String(s.branchName||branchLabel(s.branchId)||'').toLowerCase();
    return !!(want&&n&&(n===want||(want.indexOf('bangalore')>=0&&(n.indexOf('bangalore')>=0||n.indexOf('bengaluru')>=0||n.indexOf('karnataka')>=0))));
  }
  if(!branchId) return list;
  return list.filter(opsOnThisBranch);
}
function branchLabel(id,row){
  if(row&&row.branchName) return row.branchName;
  if(S.branchNames[id]) return S.branchNames[id];
  var hit=S.branches.find(function(b){return b.id===id||String(b.name).toLowerCase()===String(id).toLowerCase();});
  if(hit) return hit.name;
  return formatBranchRaw(id)||id||'—';
}
function applyBranchFilter(list){
  if(!S.branchFilter) return list;
  return list.filter(function(x){return branchIdsMatch(x.branchId,S.branchFilter);});
}
function applyDataView(){
  var src=S.liveData||{};
  S.complaints=applyBranchFilter(src.complaints||[]);
  S.ops=(src.opsStaff||[]).filter(function(x){
    if(x.active===false) return false;
    if(!S.branchFilter||!x.branchId) return true;
    return branchIdsMatch(x.branchId,S.branchFilter);
  });
  // Department staff is the same for all branches — do not filter by branch
  S.dept=(src.deptStaff||[]).filter(function(x){return x.active!==false;});
  S.comms=(src.communications||[]).slice();
  if(S.branchFilter) S.comms=S.comms.filter(function(c){var row=(src.complaints||[]).find(function(x){return x.id===c.complaintId;});return !c.complaintId||!row||row.branchId===S.branchFilter;});
  S.dash=src.dashboard||{};
  S.delayed=src.delayedAnalysis||{};
  S.analysis=src.complaintAnalysis||{};
  S.events=src.events||[];
  S.feedback=src.feedback||[];
  S.feedbackSummary=src.feedbackSummary||{};
  if(S.branchFilter){
    var ids={};S.complaints.forEach(function(c){ids[c.id]=1;});
    S.events=S.events.filter(function(e){return ids[e.complaintId];});
  }
}

function pageIntro(){
  var help=(S.pageHelp&&S.pageHelp[S.tab])||'';
  if(help) return '<div class="page-help"><b>What this page does:</b> '+esc(help)+'</div>';
  return '';
}
function el(id){return document.getElementById(id)}
function esc(s){return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
function api(body){
  return fetch('/api/guards/data',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json','Cache-Control':'no-cache'},body:JSON.stringify(Object.assign({sessionToken:OTP_SESSION,_t:Date.now()},body||{}))})
    .then(function(r){
      return r.text().then(function(t){
        var j=null;
        try{j=t?JSON.parse(t):{};}catch(e){
          if(r.status===401){otpHandleUnauthorized();throw new Error('Session expired');}
          throw new Error((t||'Server error').slice(0,120).replace(/s+/g,' ').trim()||'Server error — please refresh');
        }
        if(r.status===401){otpHandleUnauthorized();throw new Error('Session expired');}
        return j;
      });
    });
}
function onOtpLogin(d){
  el('login').style.display='none';el('shell').style.display='block';
  S.email=(d&&d.email)||OTP_EMAIL||'';
  S.isManagement=isMgmtPortal();
  S.pageHelp=S.isManagement?MGMT_PAGE_HELP:HOD_PAGE_HELP;
  MENU=S.isManagement?MGMT_MENU_REF.slice():HOD_MENU_REF.slice();
  if(S.isManagement) S.tab=2;
  buildMenu();
  el('content').innerHTML='<p style="color:#94a3b8;padding:20px">Loading…</p>';
  load(false);
}
function logout(){otpLogout();}
function buildMenu(){
  if(!MENU||!MENU.length) return;
  var h='';MENU.forEach(function(m,i){if(!m) return;h+='<button class="mi'+(S.tab===i?' on':'')+'" onclick="tab('+i+')"><b>'+esc(m[0])+'</b><small>'+esc(m[1])+'</small></button>';});
  if(el('menu')) el('menu').innerHTML=h;
  if(el('topMenu')) el('topMenu').innerHTML=h;
}
function tab(n){S.tab=n;S.selected=null;S.caseDetail=null;buildMenu();render();document.getElementById('side').classList.remove('open');}
function load(fromRefresh){
  var btn=el('refreshBtn');if(btn) btn.textContent='↻ Loading…';
  if(!fromRefresh) el('content').innerHTML='<p style="color:#94a3b8;padding:20px">Loading…</p>';
  api({action:'load',search:S.search||'',branchId:S.branchFilter||'',live:true}).then(function(d){
    if(btn) btn.textContent='↻ Refresh';
    if(!d.ok){el('content').innerHTML='<p style="color:#f87171">'+esc(d.error||'Could not load')+'</p>';return;}
    S.role=d.role;S.branchId=d.branchId;S.branchName=d.branchName;S.canAssign=d.canAssign!==false;
    S.isManagement=d.role==='management'||isMgmtPortal();
    if(d.branches&&d.branches.length) S.branches=dedupeBranchesClient(d.branches);
    else if(S.isManagement) S.branches=dedupeBranchesClient(ALL_BRANCHES.slice()).filter(function(b){return isAgileBranchName(b.name);});
    S.branchNames={};
    (S.branches||[]).forEach(function(b){S.branchNames[b.id]=b.name;});
    (d.complaints||[]).concat(d.opsStaff||[]).concat(d.deptStaff||[]).forEach(function(row){
      if(row&&row.branchId&&row.branchName) S.branchNames[row.branchId]=row.branchName;
    });
    S.liveData={
      complaints:d.complaints||[],opsStaff:d.opsStaff||[],deptStaff:d.deptStaff||[],
      communications:d.communications||[],dashboard:d.dashboard||{},delayedAnalysis:d.delayedAnalysis||{},
      complaintAnalysis:d.complaintAnalysis||{},events:d.events||[],
      feedback:d.feedback||[],feedbackSummary:d.feedbackSummary||{}
    };
    S.feedback=d.feedback||[];
    S.feedbackSummary=d.feedbackSummary||{};
    S.hodContacts=d.hodContacts||[];
    S.comms=(d.communications||[]).slice();
    S.commsLoaded=Boolean((d.communications||[]).length);
    MENU=S.isManagement?MGMT_MENU_REF:HOD_MENU_REF;
    S.pageHelp=d.pageHelp||{};
    S.shareUrl=d.shareUrl||'';
    if(S.regBranch&&!isAgileBranchName(S.regBranch)) S.regBranch='';
    S.shareUrl=regUrlForBranch(S.isManagement?S.regBranch:S.branchName);
    applyDataView();
    el('sideBranch').textContent=(S.isManagement?'Management Portal · All branches':(d.branchName||'Branch'))+' · '+String(d.role||'').toUpperCase();
    el('userLine').textContent=(d.name||d.email)+' · '+(S.isManagement?'All branches':d.branchName)+' · '+((d.complaints||[]).length)+' registered complaints'+(fromRefresh?' · refreshed '+new Date().toLocaleTimeString('en-IN'):'');
    if(S.isManagement) el('content').classList.add('mgmt-wide'); else el('content').classList.remove('mgmt-wide');
    showMasterDirectoryLink(S.isManagement);
    if(!S.selected){
      try{
        var q=new URLSearchParams(location.search);
        var deep=String(q.get('case')||q.get('focus')||'').trim();
        if(deep) S.selected=deep;
      }catch(e){}
    }
    if(S.selected) return openCase(S.selected);
    render();
    api({action:'escalateDelayed'}).catch(function(){});
  }).catch(function(e){if(btn) btn.textContent='↻ Refresh';el('content').innerHTML='<p style="color:#f87171">'+esc(e.message)+'</p>';});
}
function slaPct(c){
  var start=new Date(c.registeredAt).getTime(),end=new Date(c.slaDeadline).getTime();
  return Math.min(100,Math.max(0,Math.round(((Date.now()-start)/(end-start))*100)));
}
function displayStatus(c){
  if(c.status==='solved') return '<span class="badge ok">Solved</span>';
  if(c.isDelayed) return '<span class="badge er">Delayed Response</span>';
  return '<span class="badge wn">Under process</span>';
}
function stageClocks(c){
  function hrs(a,b){if(!a||!b) return 0;return Math.max(0,Math.round(((new Date(b).getTime()-new Date(a).getTime())/3600000)*10)/10);}
  var now=new Date().toISOString(),end=c.solvedAt||now;
  var hod=c.assignedAt?hrs(c.registeredAt,c.assignedAt):hrs(c.registeredAt,now);
  var ops=c.assignedAt?hrs(c.assignedAt,c.opsCompletedAt||end):0;
  var dept=c.deptCompletedAt?hrs(c.opsCompletedAt||c.assignedAt,c.deptCompletedAt):c.assignedAt?hrs(c.opsCompletedAt||c.assignedAt,end):0;
  return {hod:hod,ops:ops,dept:dept};
}
function canRemind(){return S.isManagement||S.role==='management';}
function canDeleteComplaint(){return canRemind();}
function deleteComplaintBtn(c,inline){
  if(!canDeleteComplaint()) return '';
  var label=inline?'Delete':'Remove complaint';
  return '<button class="btn btn-sm btn-danger" type="button" onclick="deleteComplaint(\\''+esc(c.id)+'\\')">'+label+'</button>';
}
function deleteComplaint(id){
  if(!canDeleteComplaint()){alert('Director / Management only.');return;}
  var c=(S.complaints||[]).find(function(x){return x.id===id;})||(S.caseDetail&&S.caseDetail.complaint);
  var code=c?c.code:id;
  var guardName=c?displayGuardName(c):'';
  var msg='Remove complaint '+code+(guardName?' ('+guardName+')':'')+'?\\n\\nThis cannot be undone.';
  if(!confirm(msg)) return;
  api({action:'deleteComplaint',complaintId:id}).then(function(d){
    if(d.ok){
      alert('Deleted '+code);
      S.selected=null;S.caseDetail=null;
      load(true);
    } else alert(d.error||'Could not delete');
  });
}
function delayStage(c){
  var clk=stageClocks(c);
  var stages=[{n:'HOD / RM',h:clk.hod},{n:'Operations',h:clk.ops},{n:'Department',h:clk.dept}];
  stages.sort(function(a,b){return b.h-a.h;});
  return stages[0]&&stages[0].h>0?stages[0].n:'Awaiting assignment';
}
function deptTimeBarsHtml(c){
  var clk=stageClocks(c),mx=Math.max(clk.hod,clk.ops,clk.dept,1);
  function bar(lbl,cls,hrs){var w=Math.round((hrs/mx)*100);return '<div class="db-row"><span class="db-label">'+lbl+'</span><div class="db-track"><div class="db-fill '+cls+'" style="width:'+w+'%"></div></div><span class="db-hrs">'+hrs+'h</span></div>';}
  var h='<div class="dept-bars">'+bar('HOD','hod',clk.hod)+bar('Ops','ops',clk.ops)+bar('Dept','dept',clk.dept);
  h+='<div class="db-delay">Delayed at: <b>'+esc(delayStage(c))+'</b></div></div>';
  var pct=slaPct(c);
  h+='<div class="sla-overall"><small>Overall 24-hour clock</small><div class="sla-bar"><div class="sla-fill" style="width:'+pct+'%"></div></div></div>';
  return h;
}
function pieChartHtml(items){
  items=(items||[]).filter(function(x){return x.count>0;});
  if(!items.length) return '<p style="color:#b8a0a0">No data yet.</p>';
  var cols=['#ef4444','#f59e0b','#3b82f6','#22c55e','#a855f7','#ec4899','#14b8a6'];
  var total=items.reduce(function(s,x){return s+x.count;},0)||1;
  var acc=0,segs=[];
  items.forEach(function(it,i){var pct=(it.count/total)*100;segs.push(cols[i%cols.length]+' '+(acc)+'% '+(acc+pct)+'%');acc+=pct;});
  var h='<div class="pie-wrap"><div class="pie-chart" style="background:conic-gradient('+segs.join(',')+')"></div><div class="pie-legend">';
  items.forEach(function(it,i){h+='<div><span class="pie-dot" style="background:'+cols[i%cols.length]+'"></span><b>'+esc(it.cause||it.category||it.label)+'</b> — '+it.count+' ('+Math.round((it.count/total)*100)+'%)</div>';});
  return h+'</div></div>';
}
function sendReminder(id,target){
  sendReminderPick(id,target);
}
function hodMatchesBranch(h,branchId){
  if(branchIdsMatch(h.branchId,branchId)) return true;
  var want=String(formatBranchRaw(branchLabel(branchId))||'').toLowerCase();
  var have=String(formatBranchRaw(h.branchName||branchLabel(h.branchId))||'').toLowerCase();
  return !!(want&&have&&want===have);
}
function staffRoleLabel(o){
  return String(o&&o.roleLabel||'').trim()||'Operations';
}
function hodOptionsForBranch(branchId){
  var list=(S.hodContacts||[]).filter(function(h){return !h.branchId||hodMatchesBranch(h,branchId);});
  var seen={},h='';
  function addHod(em,name,role,br){
    em=String(em||'').trim();
    var key=em.toLowerCase();
    if(!em||em.indexOf('@')<0||seen[key]) return;
    seen[key]=1;
    h+='<option value="'+esc(em)+'">'+esc(role||'HOD')+' — '+esc(name||em)+' ('+esc(em)+')'+(br?' — '+esc(br):'')+'</option>';
  }
  list.forEach(function(hod){
    addHod(hod.email,hod.name,hod.roleLabel,hod.branchName||branchLabel(hod.branchId||branchId));
  });
  staffForBranch('ops',branchId).forEach(function(o){
    addHod(o.email,o.name,staffRoleLabel(o),o.branchName||branchLabel(o.branchId||branchId));
  });
  return h;
}
function reminderStaffOptions(branchId){
  var h='';
  staffForBranch('ops',branchId).forEach(function(o){
    h+='<option value="ops:'+esc(o.id)+'">'+esc(staffRoleLabel(o))+' — '+esc(o.name)+(o.email?' ('+esc(o.email)+')':'')+'</option>';
  });
  staffForBranch('dept',branchId).forEach(function(d){
    h+='<option value="dept:'+esc(d.id)+'">'+esc(d.department)+' — '+esc(d.name)+(d.email?' ('+esc(d.email)+')':'')+'</option>';
  });
  return h;
}
function reminderCellHtml(c){
  var hodOpts=hodOptionsForBranch(c.branchId);
  var staffOpts=reminderStaffOptions(c.branchId);
  var h='<div class="remind-cell">';
  h+='<label>HOD (select)</label><select id="hod_'+esc(c.id)+'"><option value="">— Select HOD —</option>'+hodOpts+'</select>';
  h+='<button class="btn btn-sm btn-ol" type="button" onclick="sendReminderPick(\\''+esc(c.id)+'\\',\\'hod\\')">Remind HOD</button>';
  h+='<label>Ops / Department (select)</label><select id="rstaff_'+esc(c.id)+'"><option value="">— Select staff —</option>'+staffOpts+'</select>';
  h+='<button class="btn btn-sm btn-ol" type="button" onclick="sendReminderPick(\\''+esc(c.id)+'\\',\\'department\\')">Remind staff</button>';
  if(!hodOpts&&!staffOpts) h+='<p style="font-size:11px;color:#fbbf24;margin-top:6px">No HOD or Operation Manager for this branch in User Management. Add them there, or add Ops/Dept staff in the left menu.</p>';
  return h+'</div>';
}
function sendReminderPick(id,target){
  if(!canRemind()){alert('Director / Management only.');return;}
  var body={action:'sendReminder',complaintId:id,target:target||'hod'};
  if(target==='hod'){
    var em=el('hod_'+id)&&el('hod_'+id).value;
    if(!em){alert('Please select HOD from the dropdown first.');var s=el('hod_'+id);if(s)s.focus();return;}
    body.hodEmail=em;
  } else {
    var pick=el('rstaff_'+id)&&el('rstaff_'+id).value;
    if(!pick){alert('Please select Operations or Department staff from the dropdown.');var s=el('rstaff_'+id);if(s)s.focus();return;}
    if(pick.indexOf('ops:')===0) body.opsStaffId=pick.slice(4);
    else if(pick.indexOf('dept:')===0) body.deptStaffId=pick.slice(5);
  }
  api(body).then(function(d){
    if(d.ok) alert('Reminder email sent.'); else alert(d.error||d.result?.error||'Could not send');
  });
}
function shareDashboard(){
  var inp=el('dashShareEmail');
  var to=(inp&&inp.value||'').trim();
  if(!to||to.indexOf('@')<0){alert('Please enter email address to send dashboard.');if(inp) inp.focus();return;}
  api({action:'shareDashboard',to:to,branchId:S.branchFilter||''}).then(function(d){
    if(d.ok) alert('Colourful dashboard shared by email to '+to+' (with Agile header & footer)'); else alert(d.error||'Could not share');
  });
}
function deptOptionsForBranch(branchId){
  var h='';
  staffForBranch('ops',branchId).forEach(function(o){
    if(o.email) h+='<option value="ops:'+esc(o.id)+'">'+esc(staffRoleLabel(o))+' — '+esc(o.name)+' ('+esc(o.email)+')</option>';
  });
  staffForBranch('dept',branchId).forEach(function(d){
    if(d.email) h+='<option value="dept:'+esc(d.id)+'">'+esc(d.department)+' — '+esc(d.name)+' ('+esc(d.email)+')</option>';
    else h+='<option value="dept:'+esc(d.id)+'">'+esc(d.department)+' — '+esc(d.name)+'</option>';
  });
  return h;
}
function sendStatus(id,target){
  if(!canRemind()){alert('Director / Management only.');return;}
  var toEmail='',deptStaffId='',opsStaffId='';
  if(target==='client'){
    var inp=el('cli_'+id);
    toEmail=(inp&&inp.value||'').trim();
    if(!toEmail||toEmail.indexOf('@')<0){alert('Please enter client email address.');if(inp) inp.focus();return;}
  } else if(target==='hod'){
    var hodSel=el('hodinf_'+id);
    toEmail=(hodSel&&hodSel.value||'').trim();
    if(!toEmail||toEmail.indexOf('@')<0){alert('Please select HOD from the dropdown.');if(hodSel) hodSel.focus();return;}
  } else {
    var sel=el('dept_'+id);
    var pick=(sel&&sel.value||'').trim();
    if(!pick){alert('Please select Operations or Department staff from the dropdown.');if(sel) sel.focus();return;}
    if(pick.indexOf('ops:')===0) opsStaffId=pick.slice(4);
    else if(pick.indexOf('dept:')===0) deptStaffId=pick.slice(5);
  }
  api({action:'sendStatusUpdate',complaintId:id,target:target,toEmail:toEmail,deptStaffId:deptStaffId,opsStaffId:opsStaffId}).then(function(d){
    if(d.ok) alert('Status email sent.'); else alert(d.error||d.result?.error||'Could not send');
  });
}
function sendFeedbackOne(id,ch){
  api({action:'sendFeedbackRequest',complaintId:id,channel:ch||'whatsapp'}).then(function(d){
    if(d.ok) alert('Feedback form sent'); else alert(d.error||'Could not send');
  });
}
function sendFeedbackBulk(ch){
  if(!confirm('Send feedback form to all solved complainants without feedback?')) return;
  api({action:'sendFeedbackBulk',channel:ch||'whatsapp',branchId:S.branchFilter||''}).then(function(d){
    if(d.ok) alert('Sent to '+d.sent+' of '+d.total+' complainants'); else alert(d.error||'Could not send');
  });
}
function clockHtml(c){
  var clk=stageClocks(c);
  return '<div class="clock">HOD: <b>'+clk.hod+'h</b> · Ops: <b>'+clk.ops+'h</b> · Dept: <b>'+clk.dept+'h</b></div>';
}
function searchBar(){
  return '<div class="search-row"><input id="searchQ" placeholder="Search by ID No. or Mobile" value="'+esc(S.search||'')+'" onkeydown="if(event.key===\\'Enter\\')doSearch()"><button class="btn btn-sm" onclick="doSearch()">Search</button><button class="btn btn-sm btn-ol" onclick="S.search=\\'\\';load()">Clear</button></div>';
}
function doSearch(){S.search=(el('searchQ')&&el('searchQ').value||'').trim();load();}
function filterList(list){if(!S.search) return list;var s=S.search.replace(/\\D/g,'');if(!s) return list;return list.filter(function(c){return String(c.idNo||'').replace(/\\D/g,'').indexOf(s)>=0||String(c.mobile||'').replace(/\\D/g,'').indexOf(s)>=0;});}
function assignedToNote(c){
  var lines=[];
  if(c.opsStaffName&&String(c.opsStaffName).trim()){
    var ops='Mr. '+esc(String(c.opsStaffName).trim())+' (Operations)';
    if(c.opsStaffBranchName) ops+=' · '+esc(c.opsStaffBranchName);
    lines.push(ops);
  }
  if(c.deptStaffName&&String(c.deptStaffName).trim()){
    var dept='Mr. '+esc(String(c.deptStaffName).trim());
    if(c.department) dept+=' — '+esc(c.department);
    if(c.deptStaffBranchName) dept+=' · '+esc(c.deptStaffBranchName);
    lines.push(dept);
  }
  if(!lines.length){
    if(c.department) return '<span class="assign-note"><b>Assigned to:</b> <span style="color:#fbbf24">Pending — '+esc(c.department)+' team ('+esc(branchLabel(c.branchId,c))+')</span></span>';
    return '<span class="assign-note"><b>Assigned to:</b> <span style="color:#fbbf24">Not yet assigned — '+esc(branchLabel(c.branchId,c))+'</span></span>';
  }
  var h='<span class="assign-note"><b>Assigned to</b> '+lines.join(' · ')+'</span>';
  if(c.assignmentMismatch) h+='<span class="assign-note" style="color:#f87171"><b>Wrong branch!</b> Re-assign using '+esc(branchLabel(c.branchId,c))+' staff only.</span>';
  return h;
}
function informStatusHtml(c){
  return '<label>Client email</label><input id="cli_'+esc(c.id)+'" type="email" placeholder="client@bank.com"><button class="btn btn-sm" type="button" onclick="sendStatus(\\''+esc(c.id)+'\\',\\'client\\')">Email client</button>'+
    '<label>HOD</label><select id="hodinf_'+esc(c.id)+'"><option value="">— Select HOD —</option>'+hodOptionsForBranch(c.branchId)+'</select><button class="btn btn-sm btn-ol" type="button" onclick="sendStatus(\\''+esc(c.id)+'\\',\\'hod\\')">Email HOD</button>'+
    '<label>Ops / Dept</label><select id="dept_'+esc(c.id)+'"><option value="">— Select —</option>'+deptOptionsForBranch(c.branchId)+'</select><button class="btn btn-sm btn-ol" type="button" onclick="sendStatus(\\''+esc(c.id)+'\\',\\'department\\')">Email staff</button>';
}
function complaintMgmtCards(list,opts){
  opts=opts||{};
  list=filterList(list);
  if(!list.length) return '<p style="color:#b8a0a0">No complaints in this list.</p>';
  var h='<div class="case-list">';
  list.slice().sort(function(a,b){return String(b.registeredAt).localeCompare(String(a.registeredAt));}).forEach(function(c){
    h+='<div class="case-card'+(c.assignmentMismatch?' mismatch':'')+'" onclick="openCase(\\''+esc(c.id)+'\\')">';
    h+='<div class="guard-banner">'+esc(displayGuardName(c))+'<small>ID '+esc(c.idNo||'—')+' · Mobile '+esc(c.mobile||'—')+'</small></div>';
    h+='<div class="case-head"><span class="branch-pill">'+esc(branchLabel(c.branchId,c))+'</span>';
    h+='<span style="font-weight:700;color:#93c5fd">'+esc(c.code)+'</span>';
    h+='<small style="color:#94a3b8">'+esc(c.registeredAtLabel||fmtIstDateTime(c.registeredAt))+'</small>';
    h+='<span style="margin-left:auto">'+displayStatus(c)+'</span></div>';
    h+='<div class="case-cat">'+esc(c.category)+' — '+esc(c.subCategory)+'</div>';
    h+=siteLine(c);
    h+=assignedToNote(c);
    h+='<div style="margin-top:10px">'+deptTimeBarsHtml(c)+'</div>';
    h+='<div class="case-foot" onclick="event.stopPropagation()">';
    h+='<button class="btn btn-sm" type="button" onclick="openCase(\\''+esc(c.id)+'\\')">Open & assign</button>';
    if(canDeleteComplaint()) h+=deleteComplaintBtn(c,false);
    if(opts.showActions&&canRemind()){
      h+='<details class="case-actions"><summary>Remind / Inform status</summary>';
      h+='<div style="margin-top:10px">'+reminderCellHtml(c)+'</div>';
      h+='<div class="status-cell" style="margin-top:10px">'+informStatusHtml(c)+'</div></details>';
    }
    h+='</div></div>';
  });
  return h+'</div>';
}
function complaintRows(list,click,opts){
  opts=opts||{};
  list=filterList(list);
  if(!list.length) return '<p style="color:#b8a0a0">No complaints in this list.</p>';
  var branchCol=S.isManagement?'<th>Branch</th>':'';
  var remindCol=(opts.showRemind&&canRemind())?'<th>Reminder</th>':'';
  var statusCol=(opts.showStatus&&canRemind())?'<th>Inform status</th>':'';
  var h='<div class="tblwrap"><table><thead><tr>'+branchCol+'<th>Code</th><th>Guard</th><th>Category</th><th>Time by department</th><th>Status</th><th></th>'+remindCol+statusCol+'</tr></thead><tbody>';
  list.slice().sort(function(a,b){return String(b.registeredAt).localeCompare(String(a.registeredAt));}).forEach(function(c){
    h+='<tr'+(click?' class="click" onclick="openCase(\\''+esc(c.id)+'\\')"':'')+'>';
    if(S.isManagement) h+='<td><b>'+esc(branchLabel(c.branchId,c))+'</b></td>';
    h+='<td><b>'+esc(c.code)+'</b><br><small>'+esc(c.registeredAtLabel||fmtIstDateTime(c.registeredAt))+'</small></td>';
    h+='<td><b style="font-size:15px;color:#f8fafc">'+esc(displayGuardName(c))+'</b><br><small>ID '+esc(c.idNo)+' · '+esc(c.mobile)+'</small></td>';
    h+='<td>'+esc(c.category)+'<br><small>'+esc(c.subCategory)+'</small>'+siteLine(c)+'</td>';
    h+='<td style="min-width:200px">'+deptTimeBarsHtml(c)+'</td><td>'+displayStatus(c)+(S.isManagement?'<br>'+assignedToNote(c):'')+'</td>';
    h+='<td onclick="event.stopPropagation()"><button class="btn btn-sm" type="button" onclick="openCase(\\''+esc(c.id)+'\\')">Open &amp; assign</button></td>';
    if(opts.showRemind&&canRemind()) h+='<td onclick="event.stopPropagation()">'+reminderCellHtml(c)+'</td>';
    if(opts.showStatus&&canRemind()) h+='<td class="status-cell" onclick="event.stopPropagation()">'+informStatusHtml(c)+'</td>';
    h+='</tr>';
  });
  return h+'</tbody></table></div>';
}
function render(){
  try{
    if(S.caseDetail) return renderCase();
    el('pageTitle').textContent=(MENU[S.tab]&&MENU[S.tab][0])||'Branch Dashboard';
    var fn=[rDash,rRegister,rReceived,rDelayed,rAnalysis,rDelayedA,rComms,rFeedback,rOps,rDept,rWage];
    if(S.isManagement) fn.push(rWageReport);
    fn.push(rIcc);
    var view=fn[S.tab];
    el('content').innerHTML=pageIntro()+(view?view():'');
    if(view===rWage) wsStart();
    if(view===rWageReport) wrStart();
    if(view===rIcc) iccStart();
  }catch(err){
    if(el('content')) el('content').innerHTML='<p style="color:#f87171">This page could not be drawn. '+esc(err&&err.message)+'</p>';
  }
}
function wsIsMgmt(){return !!S.isManagement;}
function wsBranchFilter(){return S.isManagement?(S.wageBranch||''):'';}
function wsCall(op,extra){
  return api(Object.assign({action:'wage',op:op,branchId:wsBranchFilter()},extra||{})).then(function(j){return {s:j&&j.ok?200:400,j:j||{}};});
}
function rWage(){
  var h='';
  if(S.isManagement){
    h+='<div class="panel" style="margin-bottom:12px"><label>Branch</label><select onchange="S.wageBranch=this.value===\\'ALL\\'?\\'\\':this.value;wsStart()">'+suiteMgmtBranchOptionsHtml(S.branches,S.wageBranch||'ALL')+'</select></div>';
  }
  return h+'<div id="ws_root"></div>';
}
function rWageReport(){return '<div id="wr_root"></div>';}
function rDash(){
  var d=S.dash||{},h='';
  if(S.isManagement){
    h+='<div class="panel" style="margin-bottom:12px"><label>Branch</label><select id="mgmtBr" onchange="S.branchFilter=this.value===\\'ALL\\'?\\'\\':this.value;load()">'+suiteMgmtBranchOptionsHtml(S.branches,S.branchFilter||'ALL')+'</select></div>';
  }
  h+='<div class="share-dash"><div><label style="font-size:12px;color:#b8a0a0;display:block;margin-bottom:4px">Email to send colourful dashboard (Agile header &amp; footer)</label><input id="dashShareEmail" type="email" placeholder="client@bank.com"></div><button class="btn btn-sm" onclick="shareDashboard()">Share dashboard by email</button><button class="btn btn-sm btn-ol" onclick="navigator.clipboard&&navigator.clipboard.writeText(location.href).then(function(){alert(\\'Link copied\\')})">Copy portal link</button></div>';
  h+='<p style="color:#94a3b8;font-size:12px;margin:-6px 0 12px">Shared mail uses the usual Agile letterhead header and suite footer, with the same colourful KPI cards and tables as this dashboard.</p>';
  h+='<div class="kgrid">';
  [['total','Total'],['received','Open'],['delayed','Delayed &gt;24h'],['solved','Solved'],['avgResponseHours','Avg hours (h)'],['slaCompliancePct','Within 24h %']].forEach(function(p){
    var v=d[p[0]];if(p[0]==='avgResponseHours') v=(v||0)+'h';else if(p[0]==='slaCompliancePct') v=(v||0)+'%';
    h+='<div class="kpi"><b>'+v+'</b><span>'+p[1]+'</span></div>';
  });
  h+='</div>';
  var openList=S.isManagement?(S.complaints||[]):(S.complaints||[]).filter(function(c){return c.status!=='solved';});
  h+='<div class="panel"><h3>Registered complaints ('+openList.length+')</h3>';
  h+='<p style="color:#b8a0a0;margin-bottom:10px">Live complaints for this login. Tap a row to open it. Delayed, Analysis, Staff, and Wage Slip are in the menu.</p>';
  h+=(useMgmtLayout()?complaintMgmtCards(openList,{showActions:false}):complaintRows(openList,true,{}));
  h+='</div>';
  var delayed=(S.complaints||[]).filter(function(c){return c.isDelayed&&c.status!=='solved';});
  // Locked order after KPI cards: branch table, then department hours, then category cards
  if(S.isManagement&&(d.byBranch||[]).length){h+='<div class="panel"><h3>Branch-wise breakdown</h3><div class="tblwrap"><table><tr><th>Branch</th><th>Total</th><th>Open</th><th>Delayed</th><th>Solved</th><th>Avg hours</th><th>Within 24h</th></tr>';
    d.byBranch.forEach(function(x){h+='<tr><td><b>'+esc(x.branchName)+'</b></td><td>'+x.total+'</td><td>'+x.received+'</td><td>'+x.delayed+'</td><td>'+x.solved+'</td><td>'+x.avgHours+'h</td><td>'+x.slaPct+'%</td></tr>';});
    h+='</table></div></div>';}
  if((d.byDepartment||[]).length){h+='<div class="panel"><h3>Time per department</h3><div class="tblwrap"><table><tr><th>Department</th><th>Cases</th><th>Avg hours</th><th>Delayed</th></tr>';
    d.byDepartment.forEach(function(x){h+='<tr><td>'+esc(x.department)+'</td><td>'+x.count+'</td><td>'+x.avgHours+'h</td><td>'+x.delayed+'</td></tr>';});
    h+='</table></div></div>';}
  if((d.topCategories||[]).length){h+='<div class="panel"><h3>Complaint categories</h3><div class="kgrid">';
    d.topCategories.forEach(function(c){h+='<div class="kpi"><b>'+c.count+'</b><span>'+esc(c.category)+' · avg '+c.avgHours+'h</span></div>';});
    h+='</div></div>';}
  if(delayed.length){
    h+='<div class="panel"><h3>Beyond 24 hours — all delayed complaints</h3><p style="color:#b8a0a0;margin-bottom:10px">Each case shows where time was spent (HOD · Ops · Dept) and overall 24-hour clock.</p>';
    delayed.forEach(function(c){
      h+='<div class="delay-card'+(c.assignmentMismatch?' mismatch':'')+'"><div class="guard-banner">'+esc(displayGuardName(c))+'<small>ID '+esc(c.idNo||'—')+' · '+esc(c.mobile||'—')+'</small></div>'+siteLine(c)+'<div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-top:8px"><div><span class="branch-pill">'+esc(branchLabel(c.branchId,c))+'</span> <b>'+esc(c.code)+'</b></div><div>'+displayStatus(c)+'</div></div>';
      h+='<p style="margin:6px 0;font-size:13px">'+esc(c.category)+' — '+esc(c.subCategory)+'</p>';
      if(S.isManagement) h+='<p style="margin:4px 0">'+assignedToNote(c)+'</p>';
      h+=deptTimeBarsHtml(c);
      if(canRemind()) h+='<div style="margin-top:8px" onclick="event.stopPropagation()"><details><summary style="color:#93c5fd;cursor:pointer">Remind / Inform</summary><div style="margin-top:8px">'+reminderCellHtml(c)+'</div></details></div>';
      h+='</div>';
    });
    h+='</div>';
  }
  if((d.hurdles||[]).length){h+='<div class="panel"><h3>Where it is delayed</h3>';d.hurdles.forEach(function(x){h+='<div class="alert '+(x.count>2?'red':'amber')+'"><b>'+esc(x.label)+' ('+x.count+')</b><br>'+esc(x.hint)+'</div>';});h+='</div>';}
  h+='<div class="panel"><h3>Suggestions to reduce response time (24 hours)</h3><ul class="suggest">';
  (d.suggestions||[]).forEach(function(s){h+='<li>'+esc(s)+'</li>';});h+='</ul></div>';
  return h;
}
function isAgileBranchName(name){
  var n=String(name||'').trim();
  if(!n) return false;
  if(/^others?$/i.test(n)||/^br(?:anch)?[s._-]*d*$/i.test(n)||/^b[_-]/i.test(n)) return false;
  if(/corporates*office|trainings*(academy|department|dept)|recruitment|^lucknow$/i.test(n)) return false;
  return true;
}
function agileBranchChoices(){
  return (S.branches||[]).filter(function(b){return isAgileBranchName(b.name);});
}
function isOtherDetail(v){return /^others?$/i.test(String(v||'').trim());}
function clientOk(s){
  var t=String(s||'').trim();
  if(/mahindra/i.test(t)) return true;
  if(/^(m\\s*&\\s*m|m\\s+and\\s+m|mnm|mm)$/i.test(t)) return true;
  return t.length>=3;
}
function regBranchForQr(){
  if(S.isManagement){
    var sel=el('regBranchSel');
    if(sel&&sel.value&&isAgileBranchName(sel.value)){S.regBranch=sel.value;return sel.value;}
    if(S.regBranch&&isAgileBranchName(S.regBranch)) return S.regBranch;
    return '';
  }
  return S.branchName||'';
}
function regUrlForBranch(branchName){
  return 'https://www.agilegroup-digital.co.in/guards/register?branch='+encodeURIComponent(branchName||'');
}
function rRegister(){
  var regBranch=regBranchForQr();
  var url=regUrlForBranch(regBranch);
  var qr='/api/qr?p=help-desk&s=600&v=2&d='+encodeURIComponent(url);
  var commonUrl='https://www.agilegroup-digital.co.in/guards/register';
  var commonPoster='https://www.agilegroup-digital.co.in/guards/complaint-poster';
  var commonQr='/api/qr?p=help-desk&s=600&v=2&d='+encodeURIComponent(commonUrl);
  var waText=encodeURIComponent('Agile Security Force — Guards Complaint\\nPlease mention your Agile branch on the form (Hyderabad-A, Hyderabad-B and Hi-Tech City are different).\\nBranch: '+regBranch+'\\nRegister here (no login):\\n'+url+'\\nOur response time: 24 hours');
  var cats='';Object.keys(GUARD_CATS||{}).forEach(function(k){cats+='<option value="'+esc(k)+'">'+esc(k)+'</option>';});
  var branchPick='';
  var agileBranches=agileBranchChoices();
  if(S.isManagement&&agileBranches.length){
    branchPick='<label>Please mention your Agile branch *</label><select id="regBranchSel" required onchange="S.regBranch=this.value;S.shareUrl=regUrlForBranch(this.value);render()">';
    branchPick+='<option value="">— mention the Agile branch —</option>';
    agileBranches.forEach(function(b){branchPick+='<option value="'+esc(b.name)+'"'+(b.name===regBranch?' selected':'')+'>'+esc(b.name)+'</option>';});
    branchPick+='</select>';
  }
  var h='<div class="panel reg-form"><h3>Register Phone Complaints</h3>';
  h+='<p style="color:#b8a0a0;margin-bottom:12px">Ask the guard to <b>mention his Agile branch</b>, then fill this form. Hyderabad-A, Hyderabad-B and Hi-Tech City are different. '+(regBranch?'This desk: <b>'+esc(regBranch)+'</b>. ':'')+'Response time: <b>24 hours</b>.</p>';
  h+=branchPick;
  h+='<div id="regMsg" style="display:none" class="alert amber"></div><div id="regOk" class="reg-ok" style="display:none"></div>';
  h+='<div class="row2"><div><label>Guard Name *</label><input id="regName" placeholder="Full name"></div><div><label>ID No. *</label><input id="regId" placeholder="Guard ID"></div></div>';
  h+='<label>Mobile Number *</label><input id="regMob" type="tel" placeholder="10-digit mobile">';
  h+='<div class="row2"><div><label>Client name *</label><input id="regClient" placeholder="HDFC Bank / M&amp;M / company name"></div><div><label>Site / unit *</label><input id="regSite" placeholder="Place of duty — not only the city"></div></div>';
  h+='<p style="color:#fecaca;font-size:13px;margin:0 0 10px;font-weight:600">Write the full site name. Hyderabad A and B are different — M&amp;M / Mahindra goes to Hyderabad-A.</p>';
  h+='<div class="row2"><div><label>Category *</label><select id="regCat" onchange="updateRegSubs()"><option value="">— Select —</option>'+cats+'</select></div>';
  h+='<div><label>Detail *</label><select id="regSub" onchange="updateRegNature()"><option value="">— Select category —</option></select></div></div>';
  h+='<label id="regNoteLbl">Describe complaint</label><textarea id="regNote" rows="3" placeholder="Guard explains the issue…"></textarea>';
  h+='<p id="regNoteHint" style="display:none;color:#fecaca;font-size:13px;margin:6px 0 0;font-weight:600">You selected Others — write the nature of the complaint so we can assign the right department.</p>';
  h+='<button class="btn btn-sm" onclick="submitControlComplaint()">Submit complaint</button>';
  h+='<button class="btn btn-sm btn-ol" onclick="resetControlForm()">Clear form</button></div>';
  h+='<div class="panel"><h3>Common QR — all branches (save on phone)</h3>';
  h+='<p style="color:#b8a0a0;margin-bottom:10px">One poster for every guard. They scan, <b>mention their branch</b> (Hyderabad-A, Hyderabad-B and Hi-Tech City are different), write the client and the site, and register. Not locked to one zone.</p>';
  h+='<div style="text-align:center;background:#fff;border-radius:12px;padding:12px;margin-bottom:10px"><img src="'+commonQr+'" width="220" alt="Common QR" style="background:#fff"></div>';
  h+='<input readonly value="'+esc(commonUrl)+'" onclick="this.select()">';
  h+='<button class="btn btn-sm" onclick="window.open(\\''+esc(commonPoster)+'\\',\\'_blank\\')">Open / print common poster</button>';
  h+='<button class="btn btn-sm btn-ol" onclick="navigator.clipboard&&navigator.clipboard.writeText(\\''+esc(commonUrl)+'\\').then(function(){alert(\\'Common link copied\\')})">Copy common link</button></div>';
  if(regBranch){
    h+='<div class="panel"><h3>This branch only (print at site)</h3><p style="color:#b8a0a0;margin-bottom:8px">Locked to <b>'+esc(regBranch)+'</b> — same as the old A-zone poster style.</p>';
    h+='<input readonly value="'+esc(url)+'" onclick="this.select()"><button class="btn btn-sm" onclick="navigator.clipboard&&navigator.clipboard.writeText(\\''+esc(url)+'\\').then(function(){alert(\\'Link copied\\')})">Copy branch link</button></div>';
    h+='<div class="share-grid"><div class="panel"><h3>This-branch QR</h3><img src="'+qr+'" width="260" alt="QR" style="background:#fff;padding:8px;border-radius:8px"><p style="color:#b8a0a0;font-size:13px;margin-top:8px">Print at this site only.</p></div>';
    h+='<div class="panel"><h3>Send to guard</h3><label>Mobile (WhatsApp)</label><input id="shareWa" placeholder="10-digit mobile"><button class="btn btn-sm" onclick="shareLink(\\'whatsapp\\')">Send WhatsApp</button>';
    h+='<label style="margin-top:12px">Email</label><input id="shareEmail" placeholder="email@agilegroup.co.in"><button class="btn btn-sm" onclick="shareLink(\\'email\\')">Send email</button>';
    h+='<button class="btn btn-sm btn-ol" onclick="window.open(\\'https://wa.me/?text='+waText+'\\',\\'_blank\\')">Open WhatsApp (pick contact)</button></div></div>';
  }
  return h;
}
function updateRegNature(){
  var other=isOtherDetail(el('regSub')?el('regSub').value:'');
  var lbl=el('regNoteLbl');
  var hint=el('regNoteHint');
  var note=el('regNote');
  if(lbl) lbl.textContent=other?'Nature of the complaint *':'Describe complaint';
  if(hint) hint.style.display=other?'block':'none';
  if(note) note.placeholder=other?'Write the reason — we need this to assign the right department.':'Guard explains the issue…';
}
function updateRegSubs(){
  var m=el('regCat')?el('regCat').value:'';
  var sub=el('regSub');if(!sub) return;
  sub.innerHTML='<option value="">— Select —</option>';
  (GUARD_CATS[m]||[]).forEach(function(s){sub.innerHTML+='<option value="'+esc(s)+'">'+esc(s)+'</option>';});
  updateRegNature();
}
function resetControlForm(){
  ['regName','regId','regMob','regClient','regSite','regNote'].forEach(function(id){var x=el(id);if(x) x.value='';});
  if(el('regCat')) el('regCat').value='';
  updateRegSubs();
  if(el('regMsg')) el('regMsg').style.display='none';
  if(el('regOk')) el('regOk').style.display='none';
}
function submitControlComplaint(){
  var regBranch=regBranchForQr();
  var payload={
    action:'register',
    branch:regBranch,
    guardName:(el('regName')&&el('regName').value||'').trim(),
    idNo:(el('regId')&&el('regId').value||'').trim(),
    mobile:(el('regMob')&&el('regMob').value||'').trim(),
    clientName:(el('regClient')&&el('regClient').value||'').trim(),
    location:(el('regSite')&&el('regSite').value||'').trim(),
    category:(el('regCat')&&el('regCat').value||''),
    subCategory:(el('regSub')&&el('regSub').value||''),
    complaintNote:(el('regNote')&&el('regNote').value||'').trim()
  };
  var msg=el('regMsg'),ok=el('regOk');
  if(!payload.guardName||!payload.idNo||!payload.mobile){
    if(msg){msg.style.display='block';msg.textContent='Please fill Guard Name, ID No. and Mobile.';}
    return;
  }
  if(!clientOk(payload.clientName)){
    if(msg){msg.style.display='block';msg.textContent='Please write the client name.';}
    return;
  }
  if(!payload.location||payload.location.length<3){
    if(msg){msg.style.display='block';msg.textContent='Please write the site / unit name (the place of duty).';}
    return;
  }
  if(!payload.branch){
    if(msg){msg.style.display='block';msg.textContent='Please mention the Agile branch the guard belongs to.';}
    return;
  }
  if(!payload.category||!payload.subCategory){
    if(msg){msg.style.display='block';msg.textContent='Please select Category and Detail.';}
    return;
  }
  if(isOtherDetail(payload.subCategory)&&payload.complaintNote.length<8){
    if(msg){msg.style.display='block';msg.textContent='Please write the nature of the complaint. We cannot assign a department without the reason.';}
    return;
  }
  if(msg){msg.style.display='block';msg.className='alert amber';msg.textContent='Checking the right city…';}
  fetch('/api/guards/data',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'lookupSiteBranch',branch:payload.branch,clientName:payload.clientName,location:payload.location,sessionToken:window.OTP_SESSION||''})})
    .then(function(r){return r.json().then(function(j){return{s:r.status,j:j};});})
    .then(function(look){
      var city=(look.s===200&&look.j.branchName)?look.j.branchName:payload.branch;
      var extra=(look.s===200&&look.j.autoMoved)?('\\n\\nThis client is on the '+city+' book, not '+(look.j.movedFromName||'the city you picked')+'.'):'';
      if(!confirm('Send this complaint to '+city+' for site '+payload.clientName+' / '+payload.location+'?'+extra)) {
        if(msg) msg.style.display='none';
        return null;
      }
      if(msg){msg.style.display='block';msg.className='alert amber';msg.textContent='Submitting…';}
      return fetch('/api/guards/data',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
    })
    .then(function(r){if(!r) return null;return r.json().then(function(j){return{s:r.status,j:j};});})
    .then(function(res){
      if(!res) return;
      if(res.s!==200){
        if(msg){msg.style.display='block';msg.className='alert red';msg.textContent=res.j.error||'Could not submit.';}
        return;
      }
      if(msg) msg.style.display='none';
      if(ok){
        ok.style.display='block';
        ok.innerHTML='<b>Complaint registered — '+esc(res.j.code)+'</b><br>'+esc(res.j.message||'')+
          (res.j.complaintId?' <button class="btn btn-sm" style="margin-top:8px" onclick="openCase(\\''+esc(res.j.complaintId)+'\\')">Assign now</button>':'')+
          ' <button class="btn btn-sm btn-ol" style="margin-top:8px" onclick="tab(2)">View received list</button>';
      }
      load(true);
      resetControlForm();
    }).catch(function(){
      if(msg){msg.style.display='block';msg.className='alert red';msg.textContent='Network error. Try again.';}
    });
}
function rReceived(){
  var list=S.isManagement?(S.complaints||[]):(S.complaints||[]).filter(function(c){return c.status!=='solved';});
  var intro='<p style="color:#b8a0a0;margin-bottom:10px"><b>'+list.length+'</b> registered complaint'+(list.length===1?'':'s')+(S.isManagement?' — open and solved.':' still open.')+' Guard name is on each card. Test entries are left out.</p>';
  var body=useMgmtLayout()
    ? complaintMgmtCards(list,{showActions:canRemind()})
    : complaintRows(list,true,{showRemind:canRemind(),showStatus:canRemind()});
  return searchBar()+'<div class="panel"><h3>Received complaints</h3>'+intro+body+'</div>';
}
function previewDelayedMail(){
  if(!canRemind()){alert('Director / Management only.');return;}
  api({action:'previewDelayedMail'}).then(function(d){
    if(!d.ok||!d.html){alert(d.error||'Could not open draft');return;}
    var w=window.open('','_blank');
    if(!w){alert('Please allow the new window to see the draft.');return;}
    w.document.open();
    w.document.write(d.html);
    w.document.close();
  });
}
function rDelayed(){
  var list=S.complaints.filter(function(c){return c.isDelayed&&c.status!=='solved';});
  var intro='<p style="color:#b8a0a0;margin-bottom:10px">'+(useMgmtLayout()?'Every branch — ':'')+'Past 24 hours. Staff and HOD must be from the <b>same branch</b> as the complaint. Every branch, including Puducherry, is mailed the balance complaints still to be sorted at <b>9:30 AM</b> (Director is copied). Colour bars show where it is held up.</p>';
  if(canRemind()) intro+='<p style="margin:0 0 12px"><button class="btn" type="button" onclick="previewDelayedMail()">View 9:30 AM mail draft</button></p>';
  var body=useMgmtLayout()
    ? complaintMgmtCards(list,{showActions:canRemind()})
    : complaintRows(list,true,{showRemind:canRemind(),showStatus:canRemind()});
  return searchBar()+'<div class="panel"><h3>Delayed complaints (&gt;24 hours)</h3>'+intro+body+'</div>';
}
function rAnalysis(){
  var a=S.analysis||{},h='<div class="panel"><h3>Root cause analysis</h3>'+pieChartHtml(a.rootCauses||[]);
  h+='<div class="tblwrap" style="margin-top:12px"><table><tr><th>Category</th><th>Count</th><th>Permanent fix</th></tr>';
  (a.rootCauses||[]).forEach(function(r){h+='<tr><td>'+esc(r.cause)+'</td><td>'+r.count+'</td><td>'+esc(r.action)+'</td></tr>';});
  h+='</table></div></div><div class="panel"><h3>Where is the delay?</h3><div class="tblwrap"><table><tr><th>Stage</th><th>Avg hours</th><th>Cases</th></tr>';
  (a.delayPoints||[]).forEach(function(p){h+='<tr><td>'+esc(p.stage)+'</td><td>'+p.avgHours+'h</td><td>'+p.cases+'</td></tr>';});
  h+='</table></div></div><div class="panel"><h3>How to reduce response time</h3><ul class="suggest">';
  (a.reduceResponseTime||[]).forEach(function(s){h+='<li>'+esc(s)+'</li>';});
  h+='</ul><h4 style="margin-top:14px;color:#f87171">Avoid permanently</h4><ul class="suggest">';
  (a.permanentFixes||[]).forEach(function(s){h+='<li>'+esc(s)+'</li>';});
  return h+'</ul></div>';
}
function rDelayedA(){
  var d=S.delayed||{},h='<div class="panel"><h3>Delayed complaint analysis</h3><p style="color:#b8a0a0">Who delayed · how to respond better · appreciation email on completion.</p>';
  h+='<div class="tblwrap"><table><tr><th>Person</th><th>Department</th><th>Cases</th><th>Avg hours</th><th>Tip</th></tr>';
  (d.byPerson||[]).forEach(function(x){h+='<tr><td>'+esc(x.name)+'</td><td>'+esc(x.department)+'</td><td>'+x.count+'</td><td>'+x.avgHours+'h</td><td>'+esc(x.tip)+'</td></tr>';});
  h+='</table></div></div>'+searchBar()+(useMgmtLayout()?complaintMgmtCards(d.cases||[],{showActions:canRemind()}):complaintRows(d.cases||[],true,{showRemind:true}));
  return h;
}
function rComms(){
  if(!isDemoMode()&&!S.commsLoaded&&!S.commsLoading){
    S.commsLoading=true;
    el('content').innerHTML=pageIntro()+'<p style="color:#b8a0a0;padding:12px">Loading messages…</p>';
    api({action:'loadComms',branchId:S.branchFilter||''}).then(function(d){
      S.commsLoading=false;
      if(d.ok){S.comms=(d.communications||[]).slice();S.commsLoaded=true;}
      render();
    }).catch(function(){S.commsLoading=false;el('content').innerHTML=pageIntro()+'<p style="color:#f87171">Could not load messages.</p>';});
    return '';
  }
  var list=S.comms.slice().sort(function(a,b){return String(b.sentAt).localeCompare(String(a.sentAt));});
  if(S.search) list=list.filter(function(c){var s=S.search.replace(/\\D/g,'');return !s||String(c.sentTo||'').replace(/\\D/g,'').indexOf(s)>=0||String(c.code||'').indexOf(S.search)>=0;});
  if(!list.length) return searchBar()+'<p style="color:#b8a0a0">No communications yet.</p>';
  var h=searchBar()+'<div class="tblwrap"><table><tr><th>Code</th><th>Type</th><th>Channel</th><th>Sent to</th><th>Date</th><th>Subject</th></tr>';
  list.forEach(function(c){h+='<tr><td><b>'+esc(c.code)+'</b></td><td>'+esc(c.type)+'</td><td>'+esc(c.channel)+'</td><td>'+esc(c.sentTo)+'</td><td>'+esc((c.sentAt||'').slice(0,16))+'</td><td>'+esc(c.subject)+'</td></tr>';});
  return h+'</table></div>';
}
function rFeedback(){
  if(S.isManagement) return rFeedbackAnalysis();
  var solved=S.complaints.filter(function(c){return c.status==='solved';});
  var fbIds={};(S.feedback||[]).forEach(function(f){fbIds[f.complaintId]=1;});
  var pending=solved.filter(function(c){return !fbIds[c.id];});
  var preview=solved[0]||null;
  var h='';
  if(preview){
    var fbUrl='https://www.agilegroup-digital.co.in/guards/feedback?code='+encodeURIComponent(preview.code);
    h+='<div class="panel"><h3>Preview — feedback form (what guard sees)</h3><p style="color:#b8a0a0;margin-bottom:10px">When a complaint is solved, the guard gets this link by WhatsApp. A copy of that mail goes to the branch HOD, Sr. VP and Director.</p>';
    h+='<p><b>Link for '+esc(preview.code)+':</b><br><input readonly value="'+esc(fbUrl)+'" onclick="this.select()" style="margin:8px 0"><br>';
    h+='<button class="btn btn-sm" onclick="window.open(\\''+esc(fbUrl)+'\\',\\'_blank\\')">Open feedback form →</button> ';
    h+='<button class="btn btn-sm btn-ol" onclick="navigator.clipboard&&navigator.clipboard.writeText(\\''+esc(fbUrl)+'\\').then(function(){alert(\\'Link copied\\')})">Copy link</button></p></div>';
  }
  h+='<div class="panel"><h3>Feedback — send to complainants</h3><p style="color:#b8a0a0">The guard gets the satisfaction form (1–5 stars) by WhatsApp. A copy goes to the branch HOD, Sr. VP and Director.</p>';
  h+='<button class="btn btn-sm" onclick="sendFeedbackBulk(\\'whatsapp\\')">Send to all pending (WhatsApp)</button> ';
  h+='<button class="btn btn-sm btn-ol" onclick="sendFeedbackBulk(\\'email\\')">Send to all pending (Email)</button></div>';
  if(!pending.length) return h+'<p style="color:#b8a0a0;margin-top:12px">All solved complainants have been sent feedback forms (or none solved yet).</p>';
  h+='<div class="tblwrap"><table><tr><th>Code</th><th>Guard</th><th>Mobile</th><th></th></tr>';
  pending.forEach(function(c){
    h+='<tr><td><b>'+esc(c.code)+'</b></td><td>'+esc(c.guardName)+'</td><td>'+esc(c.mobile)+'</td><td>';
    h+='<button class="btn btn-sm btn-ol" onclick="sendFeedbackOne(\\''+esc(c.id)+'\\',\\'whatsapp\\')">WhatsApp</button> ';
    h+='<button class="btn btn-sm btn-ol" onclick="sendFeedbackOne(\\''+esc(c.id)+'\\',\\'email\\')">Email</button></td></tr>';
  });
  return h+'</table></div>';
}
function rFeedbackAnalysis(){
  var fs=S.feedbackSummary||{},h='<div class="panel"><h3>Guard satisfaction — average</h3>';
  h+='<div class="kgrid"><div class="kpi"><b>'+(fs.avgRating||0)+'</b><span>Average rating (out of 5)</span></div>';
  h+='<div class="kpi"><b>'+(fs.total||0)+'</b><span>Responses received</span></div></div>';
  if((fs.byRating||{})[5]!==undefined){
    h+='<p style="margin-top:10px;color:#b8a0a0">5★: '+(fs.byRating[5]||0)+' · 4★: '+(fs.byRating[4]||0)+' · 3★: '+(fs.byRating[3]||0)+' · 2★: '+(fs.byRating[2]||0)+' · 1★: '+(fs.byRating[1]||0)+'</p>';
  }
  h+='</div>';
  if((fs.byBranch||[]).length){
    h+='<div class="panel"><h3>Satisfaction by branch</h3><div class="tblwrap"><table><tr><th>Branch</th><th>Responses</th><th>Avg rating</th></tr>';
    fs.byBranch.forEach(function(b){h+='<tr><td>'+esc(b.branchName||branchLabel(b.branchId))+'</td><td>'+b.count+'</td><td>'+b.avgRating+' ★</td></tr>';});
    h+='</table></div></div>';
  }
  var list=(S.feedback||[]).slice().sort(function(a,b){return String(b.submittedAt).localeCompare(String(a.submittedAt));});
  if(list.length){
    h+='<div class="panel"><h3>Recent feedback</h3><div class="tblwrap"><table><tr><th>Code</th><th>Guard</th><th>ID No.</th><th>Category</th><th>Branch</th><th>Rating</th><th>Comment</th><th>Date</th></tr>';
    list.slice(0,30).forEach(function(f){
      h+='<tr><td>'+esc(f.code)+'</td><td>'+esc(f.guardName)+'</td><td>'+esc(f.idNo||'—')+'</td><td>'+esc(f.category||'—')+'</td><td>'+esc(branchLabel(f.branchId,f))+'</td><td>'+f.rating+' ★</td><td>'+esc(f.comment)+'</td><td>'+esc(fmtIstDateTime(f.submittedAt))+'</td></tr>';
    });
    h+='</table></div></div>';
  } else h+='<p style="color:#b8a0a0">No feedback responses yet. Send forms from HOD Feedback menu.</p>';
  return h;
}
function rOps(){
  var branchCol=S.isManagement?'<th>Branch</th>':'';
  var h='<div class="panel"><h3>Operations staff</h3><p style="color:#b8a0a0">'+(S.isManagement?'Add Operations staff per branch. Assign dropdown shows only that branch’s Ops (never another city).':'Add Bangalore Operations staff here — used only for Bangalore complaints.')+'</p><button class="btn btn-sm" onclick="editOps(null)">+ Add staff</button></div><div class="tblwrap"><table><tr>'+branchCol+'<th>Name</th><th>Mobile</th><th>Email</th><th>Active</th><th></th></tr>';
  (S.ops||[]).forEach(function(o){h+='<tr>';if(S.isManagement) h+='<td>'+esc(o.branchName||branchLabel(o.branchId,o))+'</td>';h+='<td>'+esc(o.name)+'</td><td>'+esc(o.mobile)+'</td><td>'+esc(o.email)+'</td><td>'+(o.active?'<span class="badge ok">Yes</span>':'No')+'</td><td><button class="btn btn-sm btn-ol" onclick="editOps(\\''+esc(o.id)+'\\')">Edit</button></td></tr>';});
  return h+'</table></div><div id="staffForm"></div>';
}
function rDept(){
  var branchCol=S.isManagement?'<th>Branch</th>':'';
  var h='<div class="panel"><h3>Department staff</h3><p style="color:#b8a0a0">Same department list for all branches. Used when assigning complaints.</p><button class="btn btn-sm" onclick="editDept(null)">+ Add department staff</button></div><div class="tblwrap"><table><tr>'+branchCol+'<th>Department</th><th>Name</th><th>Email</th><th>Mobile</th><th></th></tr>';
  (S.dept||[]).forEach(function(o){h+='<tr>';if(S.isManagement) h+='<td>'+esc(o.branchName||branchLabel(o.branchId,o))+'</td>';h+='<td>'+esc(o.department)+'</td><td>'+esc(o.name)+'</td><td>'+esc(o.email)+'</td><td>'+esc(o.mobile)+'</td><td><button class="btn btn-sm btn-ol" onclick="editDept(\\''+esc(o.id)+'\\')">Edit</button></td></tr>';});
  return h+'</table></div><div id="staffForm"></div>';
}
function openCase(id){
  if(!id){alert('Could not open this complaint.');return;}
  S.selected=id;
  if(el('content')) el('content').innerHTML='<p style="color:#94a3b8;padding:20px">Opening complaint…</p>';
  api({action:'caseDetail',complaintId:id}).then(function(d){
    if(!d.ok||!d.complaint){alert(d.error||'Could not open complaint');S.selected=null;S.caseDetail=null;render();return;}
    S.caseDetail=d;
    // Always refresh lists from this case (Ops = branch-only; Dept = company-wide)
    if(!S.liveData) S.liveData={};
    if(Array.isArray(d.opsStaff)){
      S.liveData.opsStaff=d.opsStaff;
      S.ops=d.opsStaff.slice();
    }
    if(Array.isArray(d.deptStaff)){
      S.liveData.deptStaff=d.deptStaff;
      S.dept=d.deptStaff.slice();
    }
    renderCase();
  }).catch(function(e){
    alert((e&&e.message)||'Could not open complaint');
    S.selected=null;S.caseDetail=null;render();
  });
}
function renderCase(){
  var d=S.caseDetail,c=d.complaint;
  el('pageTitle').textContent='Case '+c.code;
  var h='<button class="btn btn-sm btn-ol" onclick="S.selected=null;S.caseDetail=null;render()">← Back</button>';
  h+='<div class="panel" style="margin-top:12px"><h3>'+esc(c.guardName)+' · '+esc(c.code)+'</h3>';
  if(S.isManagement) h+='<p><b>Branch:</b> '+esc(branchLabel(c.branchId,c))+'</p>';
  h+='<p>Received: <b>'+esc(c.registeredAtLabel||fmtIstDateTime(c.registeredAt))+'</b> (India time)</p>';
  h+='<p>ID: '+esc(c.idNo)+' · Mobile: '+esc(c.mobile)+' · '+displayStatus(c)+'</p>';
  h+=siteLine(c);
  h+='<p><b>'+esc(c.category)+'</b> — '+esc(c.subCategory)+'</p><p>'+esc(c.complaintNote)+'</p>';
  h+='<p>Ops: <b>'+esc(c.opsStaffName||'Unassigned')+'</b> · Dept: <b>'+esc(c.deptStaffName||c.department||'—')+'</b></p>';
  h+='<p>Assigned by: '+esc(c.assignedBy||'—')+'</p>'+clockHtml(c);
  h+='<p style="margin-top:8px"><b>24-hour SLA:</b></p><div class="sla-bar"><div class="sla-fill" style="width:'+slaPct(c)+'%"></div></div></div>';
  if(S.canAssign&&c.status!=='solved'){
    h+=transferBranchPanel(c);
    var opsPick=staffForBranch('ops',c.branchId);
    var deptPick=staffForBranch('dept',c.branchId);
    // Ops from caseDetail are already branch-scoped; Dept is company-wide
    if((!opsPick||!opsPick.length)&&d.opsStaff&&d.opsStaff.length){
      opsPick=d.opsStaff.filter(function(x){return x.active!==false&&branchIdsMatch(x.branchId,c.branchId);});
    }
    if((!deptPick||!deptPick.length)&&d.deptStaff&&d.deptStaff.length) deptPick=d.deptStaff.filter(function(x){return x.active!==false;});
    h+='<div class="panel"><h3>Assign (HOD / Operation Manager / Department)</h3>';
    if(opsPick.length){
      h+='<label>HOD / Operation Manager ('+esc(branchLabel(c.branchId,c))+' only)</label><select class="m-inp" id="asOps" style="width:100%;margin-bottom:10px"><option value="">— Select HOD or Operation Manager —</option>';
      opsPick.forEach(function(o){h+='<option value="'+esc(o.id)+'"'+(o.id===c.opsStaffId?' selected':'')+'>'+esc(staffRoleLabel(o))+' — '+esc(o.name)+(o.email?' ('+esc(o.email)+')':'')+'</option>';});
      h+='</select>';
    }else{
      h+='<input type="hidden" id="asOps" value="">';
      h+='<div style="margin:10px 0;padding:12px;border:1px solid #b45309;border-radius:10px;background:#1a1200">';
      h+='<b style="color:#fde68a">'+esc(branchLabel(c.branchId,c))+' has no HOD or Operation Manager in User Management — type one below</b>';
      h+='<p class="hint" style="margin-top:6px;color:#cbd5e1">One tap adds the name and assigns this complaint.</p>';
      h+='<label>Operations staff name *</label><input id="quickOpsName" placeholder="Type name here" style="width:100%;margin-bottom:8px">';
      h+='<label>Mobile</label><input id="quickOpsMobile" placeholder="10-digit mobile" style="width:100%;margin-bottom:8px">';
      h+='<label>Email</label><input id="quickOpsEmail" placeholder="name@agilegroup.co.in" style="width:100%;margin-bottom:8px">';
      h+='<button type="button" class="btn btn-sm gold" onclick="quickAddOpsThenAssign()">Save name and assign</button></div>';
    }
    if(deptPick.length){
      h+='<label>Department staff (same for all branches)</label><select class="m-inp" id="asDept" style="width:100%;margin-bottom:10px"><option value="">— Select department staff —</option>';
      deptPick.forEach(function(o){h+='<option value="'+esc(o.id)+'"'+(o.id===c.deptStaffId?' selected':'')+'>'+esc(o.department||'Dept')+' — '+esc(o.name)+(o.email?' ('+esc(o.email)+')':'')+'</option>';});
      h+='</select>';
    }else{
      h+='<input type="hidden" id="asDept" value="">';
      h+='<div style="margin:10px 0;padding:12px;border:1px solid #1d4ed8;border-radius:10px;background:#0b1220">';
      h+='<b style="color:#93c5fd">No Department names yet — type one below (optional)</b>';
      h+='<label>Department</label><input id="quickDeptDept" value="Operations" style="width:100%;margin-bottom:8px">';
      h+='<label>Name</label><input id="quickDeptName" placeholder="Department staff name" style="width:100%;margin-bottom:8px">';
      h+='<label>Email</label><input id="quickDeptEmail" placeholder="name@agilegroup.co.in" style="width:100%;margin-bottom:8px">';
      h+='<label>Mobile</label><input id="quickDeptMobile" placeholder="10-digit mobile" style="width:100%;margin-bottom:8px">';
      h+='<button type="button" class="btn btn-sm" onclick="quickAddDeptThenAssign()">Save Dept name and assign</button></div>';
    }
    h+='<label>Or department email</label><input id="asDeptEmail" value="'+esc(c.deptStaffEmail||'')+'" placeholder="finance@agilegroup.co.in" style="width:100%">';
    if(opsPick.length||deptPick.length){
      h+='<button type="button" class="btn btn-sm gold" style="margin-top:12px" onclick="assignCase()">Save assignment</button>';
    }
    h+='</div>';
  }
  if(c.status!=='solved'){
    h+='<div class="panel"><h3>Completion report — Operations</h3><textarea id="opsRes" rows="2" placeholder="What was done?">'+esc(c.opsResolution||'')+'</textarea><label>Assurance to avoid repeat</label><textarea id="assurance" rows="2" placeholder="We will make all necessary corrections…">'+esc(c.assuranceNote||'')+'</textarea><button type="button" class="btn btn-sm" onclick="submitOps()">Submit ops report</button></div>';
    h+='<div class="panel"><h3>Completion report — Department</h3><textarea id="deptRes" rows="2" placeholder="Department action taken">'+esc(c.deptResolution||'')+'</textarea><button type="button" class="btn btn-sm" onclick="submitDept()">Submit dept report</button></div>';
    h+='<div class="panel"><h3>Send completion letter to guard</h3><p style="color:#b8a0a0;font-size:13px">The guard gets the resolution and feedback form by WhatsApp. A copy goes to the branch HOD, Sr. VP and Director. Subject: Update on your issue : Resolved '+esc(c.code)+'</p><button type="button" class="btn btn-sm btn-ol" onclick="previewComplete()">Preview</button><button type="button" class="btn btn-sm" onclick="sendComplete(\\'whatsapp\\')">WhatsApp</button><button type="button" class="btn btn-sm" onclick="sendComplete(\\'email\\')">Email</button><button type="button" class="btn btn-sm btn-ol" onclick="openGuardWhatsApp()">Open WhatsApp on this phone</button></div>';
  } else {
    h+='<div class="panel"><h3>Send again to guard</h3><p style="color:#b8a0a0;font-size:13px">If WhatsApp did not go, send again or open WhatsApp on this phone.</p><button type="button" class="btn btn-sm" onclick="sendComplete(\\'whatsapp\\')">WhatsApp</button><button type="button" class="btn btn-sm btn-ol" onclick="openGuardWhatsApp()">Open WhatsApp on this phone</button></div>';
  }
  if(c.opsResolution) h+='<div class="panel"><h3>Ops report</h3><p>'+esc(c.opsResolution)+'</p></div>';
  if(c.deptResolution) h+='<div class="panel"><h3>Dept report</h3><p>'+esc(c.deptResolution)+'</p></div>';
  h+='<div class="panel"><h3>Timeline</h3><div class="timeline">';
  (d.events||[]).forEach(function(ev){h+='<div class="tl"><b>'+esc(ev.level)+' — '+esc(ev.action)+'</b><p>'+esc(ev.detail)+'</p><small>'+esc(ev.createdAt)+'</small></div>';});
  h+='</div></div>';
  if(canDeleteComplaint()) h+='<div class="panel" style="margin-top:12px;border-color:#7f1d1d"><h3 style="color:#f87171">Remove this complaint</h3><p style="color:#b8a0a0;font-size:13px">Permanently deletes this complaint. Use only for a genuine mistake — test entries are already removed automatically.</p>'+deleteComplaintBtn(c,false)+'</div>';
  el('content').innerHTML=h;
}
function transferBranchPanel(c){
  var agile=agileBranchChoices();
  if(!agile.length) return '';
  var cur=branchLabel(c.branchId,c);
  var h='<div class="panel"><h3>Transfer to the Branch</h3>';
  h+='<p style="color:#b8a0a0;font-size:13px;margin-bottom:10px">This complaint is with <b>'+esc(cur)+'</b>. Choose the correct branch and transfer it. That branch will receive it. Hyderabad-A, Hyderabad-B and Hi-Tech City stay separate.</p>';
  h+='<label>Correct branch</label><select id="xferBranch">';
  agile.forEach(function(b){h+='<option value="'+esc(b.name)+'"'+(b.name===cur||b.id===c.branchId?' selected':'')+'>'+esc(b.name)+'</option>';});
  h+='</select>';
  h+='<button type="button" class="btn btn-sm gold" style="margin-top:12px" onclick="transferComplaintBranch()">Transfer to the Branch</button></div>';
  return h;
}
function transferComplaintBranch(){
  if(!S.caseDetail||!S.caseDetail.complaint){alert('Open the complaint first.');return;}
  var branch=(el('xferBranch')&&el('xferBranch').value||'').trim();
  if(!branch){alert('Please choose the branch.');return;}
  var code=S.caseDetail.complaint.code;
  if(!confirm('Transfer '+code+' to '+branch+'?')) return;
  api({action:'transferComplaintBranch',complaintId:S.caseDetail.complaint.id,branch:branch}).then(function(d){
    if(!d.ok){alert(d.error||'Could not transfer');return;}
    alert(d.moved?('Transferred to '+d.branchName+'. That branch will see it.'):('This complaint is already with '+d.branchName+'.'));
    openCase(S.selected);
  }).catch(function(e){alert((e&&e.message)||'Could not transfer');});
}
function assignCase(){
  if(!S.caseDetail||!S.caseDetail.complaint){alert('Open the complaint first.');return;}
  var opsId=el('asOps')?el('asOps').value:'';
  var deptId=el('asDept')?el('asDept').value:'';
  var deptEmail=el('asDeptEmail')?String(el('asDeptEmail').value||'').trim():'';
  if(!opsId&&!deptId&&deptEmail.indexOf('@')<0){
    alert('Select HOD / Operation Manager or Department staff, then Save assignment.');
    return;
  }
  api({action:'assignComplaint',complaintId:S.caseDetail.complaint.id,opsStaffId:opsId,deptStaffId:deptId,deptStaffEmail:deptEmail}).then(function(d){
    if(d.ok){alert('Assignment saved.');openCase(S.selected);}
    else alert(d.error||'Could not save assignment');
  }).catch(function(e){alert((e&&e.message)||'Could not save assignment');});
}
function quickAddOpsThenAssign(){
  var name=(el('quickOpsName')&&el('quickOpsName').value||'').trim();
  if(!name){alert('Enter Operations staff name.');return;}
  var branchId=S.branchId||(S.caseDetail&&S.caseDetail.complaint&&S.caseDetail.complaint.branchId)||'';
  var complaintId=S.caseDetail.complaint.id;
  var deptEmail=(el('asDeptEmail')&&el('asDeptEmail').value)||'';
  var deptId=(el('asDept')&&el('asDept').value)||'';
  api({action:'saveOps',id:'',branchId:branchId,name:name,mobile:(el('quickOpsMobile')&&el('quickOpsMobile').value)||'',email:(el('quickOpsEmail')&&el('quickOpsEmail').value)||'',whatsApp:(el('quickOpsMobile')&&el('quickOpsMobile').value)||'',active:true}).then(function(d){
    if(!d.ok||!d.staff||!d.staff.id){alert(d.error||'Could not save Ops staff');return;}
    return api({action:'assignComplaint',complaintId:complaintId,opsStaffId:d.staff.id,deptStaffId:deptId,deptStaffEmail:deptEmail}).then(function(a){
      if(!a.ok){alert(a.error||'Name saved, but assignment failed. Open the case again and pick the name.');openCase(S.selected);return;}
      alert('Assigned to '+name+'.');
      openCase(S.selected);
    });
  });
}
function quickAddDeptThenAssign(){
  var name=(el('quickDeptName')&&el('quickDeptName').value||'').trim();
  var dept=(el('quickDeptDept')&&el('quickDeptDept').value||'').trim()||'Operations';
  if(!name){alert('Enter Department staff name.');return;}
  var branchId=S.branchId||(S.caseDetail&&S.caseDetail.complaint&&S.caseDetail.complaint.branchId)||'';
  var complaintId=S.caseDetail.complaint.id;
  var opsId=(el('asOps')&&el('asOps').value)||'';
  var deptEmail=(el('quickDeptEmail')&&el('quickDeptEmail').value)||(el('asDeptEmail')&&el('asDeptEmail').value)||'';
  api({action:'saveDept',id:'',branchId:branchId,department:dept,name:name,email:(el('quickDeptEmail')&&el('quickDeptEmail').value)||'',mobile:(el('quickDeptMobile')&&el('quickDeptMobile').value)||'',active:true}).then(function(d){
    if(!d.ok||!d.staff||!d.staff.id){alert(d.error||'Could not save Department staff');return;}
    return api({action:'assignComplaint',complaintId:complaintId,opsStaffId:opsId,deptStaffId:d.staff.id,deptStaffEmail:deptEmail}).then(function(a){
      if(!a.ok){alert(a.error||'Name saved, but assignment failed. Open the case again.');openCase(S.selected);return;}
      alert('Department assigned to '+name+'.');
      openCase(S.selected);
    });
  });
}
function submitOps(){
  if(!S.caseDetail||!S.caseDetail.complaint){alert('Open the complaint first.');return;}
  var note=el('opsRes')?String(el('opsRes').value||'').trim():'';
  if(!note){alert('Write what Operations did, then tap Submit ops report.');if(el('opsRes'))el('opsRes').focus();return;}
  var assurance=el('assurance')?el('assurance').value:'';
  api({action:'opsResolve',complaintId:S.caseDetail.complaint.id,opsResolution:note,assuranceNote:assurance}).then(function(d){
    if(d.ok){alert('Ops report saved.');openCase(S.selected);}
    else alert(d.error||'Could not save ops report');
  }).catch(function(e){alert((e&&e.message)||'Could not save ops report');});
}
function submitDept(){
  if(!S.caseDetail||!S.caseDetail.complaint){alert('Open the complaint first.');return;}
  var note=el('deptRes')?String(el('deptRes').value||'').trim():'';
  if(!note){alert('Write the Department action, then tap Submit dept report.');if(el('deptRes'))el('deptRes').focus();return;}
  var assurance=el('assurance')?el('assurance').value:'';
  api({action:'deptResolve',complaintId:S.caseDetail.complaint.id,deptResolution:note,assuranceNote:assurance}).then(function(d){
    if(d.ok){alert('Dept report saved.');openCase(S.selected);}
    else alert(d.error||'Could not save dept report');
  }).catch(function(e){alert((e&&e.message)||'Could not save dept report');});
}
function previewComplete(){
  if(!S.caseDetail||!S.caseDetail.complaint){alert('Open the complaint first.');return;}
  var assurance=el('assurance')?el('assurance').value:'';
  api({action:'previewCompletion',complaintId:S.caseDetail.complaint.id,assuranceNote:assurance}).then(function(d){
    if(!d.ok||!d.html){alert(d.error||'Could not open preview');return;}
    var w=window.open('','_blank');
    if(!w){alert('Please allow the new window to see the letter.');return;}
    w.document.open();
    w.document.write(d.html);
    w.document.close();
  }).catch(function(e){alert((e&&e.message)||'Could not open preview');});
}
function sendComplete(ch){
  if(!S.caseDetail||!S.caseDetail.complaint){alert('Open the complaint first.');return;}
  var assurance=el('assurance')?el('assurance').value:'';
  api({action:'sendCompletion',complaintId:S.caseDetail.complaint.id,channel:ch,assuranceNote:assurance}).then(function(d){
    if(d.ok){alert('Completion letter sent via '+ch);load(true);}
    else alert(d.error||(d.result&&d.result.error)||'Could not send. Use Open WhatsApp on this phone.');
  }).catch(function(e){alert((e&&e.message)||'Could not send. Use Open WhatsApp on this phone.');});
}
function openGuardWhatsApp(){
  if(!S.caseDetail||!S.caseDetail.complaint){alert('Open the complaint first.');return;}
  var c=S.caseDetail.complaint;
  var d=String(c.mobile||'').replace(/\\D/g,'');
  if(d.charAt(0)==='0'&&d.length===11)d=d.slice(1);
  if(d.length===10)d='91'+d;
  if(d.length<12){alert('This complaint has no mobile number.');return;}
  var note=(el('assurance')&&el('assurance').value)||c.assuranceNote||'The ID card is prepared by Fresh Card. Please contact the Regional Manager (Pondy) on +91 78937 52222.';
  var text='Agile Security Force\\n\\nDear '+(c.guardName||'Guard')+',\\n\\n'+note+'\\n\\nComplaint: '+(c.code||'')+'\\n\\nRegards,\\nAgile Guards';
  window.open('https://wa.me/'+d+'?text='+encodeURIComponent(text),'_blank');
}
function quickComplete(id){
  S.selected=id;
  openCase(id);
}
function shareLink(ch){
  var to=ch==='whatsapp'?el('shareWa').value:el('shareEmail').value;
  var url=regUrlForBranch(regBranchForQr());
  api({action:'shareLink',channel:ch,to:to,url:url}).then(function(d){if(d.ok)alert('Sent');else alert(d.error||'Could not send');});
}
function staffBranchField(currentId){
  if(S.isManagement&&(S.branches||[]).length){
    var h='<label>Branch *</label><select id="staffBranch">';
    S.branches.forEach(function(b){h+='<option value="'+esc(b.id)+'"'+(b.id===currentId?' selected':'')+'>'+esc(b.name)+'</option>';});
    return h+'</select>';
  }
  return '';
}
function editOps(id){
  var pool=allStaffList('ops').concat(S.ops);
  var o=null;
  if(id){for(var i=0;i<pool.length;i++){if(pool[i].id===id){o=pool[i];break;}}}
  if(!o) o={branchId:S.branchId||(S.branches[0]&&S.branches[0].id)||'',active:true};
  el('staffForm').innerHTML='<div class="panel"><h3>'+(id?'Edit':'Add')+' operations staff</h3>'+staffBranchField(o.branchId)+'<label>Name *</label><input id="oName" value="'+esc(o.name||'')+'"><label>Mobile</label><input id="oMob" value="'+esc(o.mobile||'')+'"><label>Email</label><input id="oEmail" value="'+esc(o.email||'')+'"><label>WhatsApp</label><input id="oWa" value="'+esc(o.whatsApp||'')+'"><button class="btn btn-sm" onclick="saveOps(\\''+esc(o.id||'')+'\\')">Save</button></div>';
}
function saveOps(id){
  var branchId=S.isManagement?(el('staffBranch')&&el('staffBranch').value):S.branchId;
  api({action:'saveOps',id:id||'',branchId:branchId,name:el('oName').value,mobile:el('oMob').value,email:el('oEmail').value,whatsApp:el('oWa').value,active:true}).then(function(d){if(d.ok){el('staffForm').innerHTML='';load();}else alert(d.error);});
}
function editDept(id){
  var pool=allStaffList('dept').concat(S.dept);
  var o=null;
  if(id){for(var i=0;i<pool.length;i++){if(pool[i].id===id){o=pool[i];break;}}}
  if(!o) o={branchId:S.branchId||(S.branches[0]&&S.branches[0].id)||'',active:true,department:'Operations'};
  el('staffForm').innerHTML='<div class="panel"><h3>'+(id?'Edit':'Add')+' department staff</h3>'+staffBranchField(o.branchId)+'<label>Department *</label><input id="dDept" value="'+esc(o.department||'')+'"><label>Name *</label><input id="dName" value="'+esc(o.name||'')+'"><label>Email</label><input id="dEmail" value="'+esc(o.email||'')+'"><label>Mobile</label><input id="dMob" value="'+esc(o.mobile||'')+'"><button class="btn btn-sm" onclick="saveDept(\\''+esc(o.id||'')+'\\')">Save</button></div>';
}
function saveDept(id){
  var branchId=S.isManagement?(el('staffBranch')&&el('staffBranch').value):S.branchId;
  api({action:'saveDept',id:id||'',branchId:branchId,department:el('dDept').value,name:el('dName').value,email:el('dEmail').value,mobile:el('dMob').value,active:true}).then(function(d){if(d.ok){el('staffForm').innerHTML='';load();}else alert(d.error);});
}
if(otpRestoreSession()) onOtpLogin({email:OTP_EMAIL});
</script>
</body></html>`
