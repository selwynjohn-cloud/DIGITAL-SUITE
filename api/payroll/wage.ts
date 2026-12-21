/**
 * Payroll Wage Slip upload page — /payroll/wage?k=TOKEN
 * Valid key shows a simple multi-file upload UI posting to /api/guards/data.
 */

import type { VercelRequest, VercelResponse } from '@vercel/node'
import { getMeta, UPLOAD_URL_BASE } from '../_lib/guards/wage-store.js'

export const maxDuration = 30

function esc(s: string) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function invalidPage() {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Wage Slip upload — not valid</title>
<style>
body{margin:0;min-height:100vh;display:grid;place-items:center;font-family:Georgia,"Times New Roman",serif;background:linear-gradient(160deg,#0b1220,#1e293b);color:#e2e8f0}
.card{max-width:440px;padding:28px;border:1px solid #334155;border-radius:16px;background:rgba(15,23,42,.85)}
h1{margin:0 0 8px;font-size:24px}p{color:#94a3b8;line-height:1.5}
</style></head><body><div class="card">
<h1>Link not valid</h1>
<p>This Wage Slip upload link is not valid or has been replaced. Ask Head Office / Management for the current Payroll QR.</p>
</div></body></html>`
}

function uploadPage(key: string) {
  const monthDefault = (() => {
    const d = new Date(Date.now() + 330 * 60000)
    let y = d.getUTCFullYear()
    let m = d.getUTCMonth() // 0-based current IST-ish; previous month
    if (m === 0) {
      m = 12
      y -= 1
    }
    return `${y}-${String(m).padStart(2, '0')}`
  })()

  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Wage Slip upload — Payroll</title>
<style>
:root{--bg:#0b1220;--card:#111827;--line:#334155;--text:#e2e8f0;--muted:#94a3b8;--gold:#fbbf24;--ok:#86efac;--bad:#fca5a5}
*{box-sizing:border-box}
body{margin:0;font-family:Georgia,"Times New Roman",serif;background:radial-gradient(1200px 600px at 10% -10%,#1e3a8a55,transparent),linear-gradient(165deg,#0b1220,#0f172a 45%,#1e293b);color:var(--text);min-height:100vh;padding:24px 14px 48px}
.wrap{max-width:640px;margin:0 auto}
.brand{font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:#93c5fd;margin:0 0 6px}
h1{margin:0 0 6px;font-size:28px}
.sub{color:var(--muted);margin:0 0 22px;line-height:1.45}
.card{background:rgba(17,24,39,.92);border:1px solid var(--line);border-radius:16px;padding:20px}
label{display:block;font-size:13px;color:var(--muted);margin:12px 0 6px}
input,select{width:100%;padding:12px 14px;border-radius:10px;border:1px solid #475569;background:#0b1220;color:var(--text);font-size:16px}
input[type=file]{padding:10px;border-style:dashed}
.btn{margin-top:16px;padding:12px 18px;border:0;border-radius:10px;font-weight:700;font-size:16px;cursor:pointer;background:linear-gradient(135deg,#fbbf24,#d97706);color:#111}
.btn:disabled{opacity:.55;cursor:wait}
.note{color:var(--muted);font-size:14px;margin-top:12px;line-height:1.45}
.msg{margin-top:14px;font-size:14px;line-height:1.5}
.ok{color:var(--ok)}.bad{color:var(--bad)}
</style></head><body><div class="wrap">
<p class="brand">Agile Security Force · Payroll</p>
<h1>Wage Slip upload</h1>
<p class="sub">Select the month, type your name, then choose all Excel Wage Slip files (all clients). Each file is stored under its unit / month.</p>
<div class="card">
<label>Month</label>
<input type="month" id="month" value="${esc(monthDefault)}">
<label>Your name</label>
<input id="by" placeholder="Payroll team member" autocomplete="name">
<label>Excel Wage Slip files</label>
<input id="files" type="file" multiple accept=".xlsx,.xls">
<button class="btn" id="go" type="button">Upload</button>
<p class="note">Files go to the Guards Wage Slip store. Branches send each person their slip separately. Self-service staff link: <a style="color:#93c5fd" href="https://www.agilegroup-digital.co.in/my-wage-slip">my-wage-slip</a></p>
<div class="msg" id="msg"></div>
</div>
</div>
<script>
var KEY=${JSON.stringify(key)};
var PART=1800000;
function $(id){return document.getElementById(id);}
function h(s){return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;');}
function read(f){return new Promise(function(ok,bad){var r=new FileReader();r.onload=function(){ok(String(r.result||''));};r.onerror=function(){bad(new Error('read'));};r.readAsDataURL(f);});}
function api(body){
  return fetch('/api/guards/data',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.assign({action:'wage',op:'upload',payroll:true,uploadKey:KEY},body||{}))})
    .then(function(r){return r.json().then(function(j){return {s:r.status,j:j||{}};});});
}
function ship(f,body,b64,note){
  var raw=String(b64||'').replace(/^data:[^,]*,/,'');
  if(raw.length<=PART){body.b64=raw;return api(Object.assign({op:'upload'},body));}
  var id='u'+Date.now().toString(36)+Math.random().toString(36).slice(2,10);
  var n=Math.ceil(raw.length/PART);
  function part(i){
    if(i>=n){note('Saving '+f.name+' …');body.uploadId=id;body.parts=n;return api(Object.assign({op:'upload'},body));}
    note('Uploading '+f.name+' … part '+(i+1)+' of '+n);
    return api({op:'uploadPart',uploadId:id,part:i,parts:n,data:raw.slice(i*PART,(i+1)*PART)}).then(function(r){
      if(!(r.j&&r.j.ok)) return r;
      return part(i+1);
    });
  }
  return part(0);
}
$('go').onclick=function(){
  var btn=$('go'), msg=$('msg');
  var files=$('files').files?Array.prototype.slice.call($('files').files):[];
  if(!files.length){alert('Choose the Wage Slip file(s) first.');return;}
  var month=$('month').value||'';
  var by=($('by').value||'').trim()||'Payroll';
  btn.disabled=true;
  var lines=[];
  function show(){msg.innerHTML=lines.join('<br>');}
  function next(i){
    if(i>=files.length){btn.disabled=false;return;}
    var f=files[i];
    if(f.size>15*1024*1024){lines.push('<span class="bad">✗ '+h(f.name)+' — too large (over 15 MB).</span>');show();next(i+1);return;}
    lines.push('Uploading '+h(f.name)+' …');show();
    read(f).then(function(b64){
      return ship(f,{fileName:f.name,month:month,clientName:'',uploadedBy:by,payroll:true},b64,function(t){lines[lines.length-1]=h(t);show();});
    }).then(function(res){
      var j=res.j||{};
      if(j.ok&&j.sheet){
        lines[lines.length-1]='<span class="ok">✓ '+h(j.sheet.unitName)+' — '+h(j.sheet.monthLabel)+' — '+(j.sheet.count||0)+' employees'+(j.replaced?' (replaced)':'')+'</span>';
      } else {
        lines[lines.length-1]='<span class="bad">✗ '+h(f.name)+' — '+h(j.error||'Could not upload. (Server may need wage wiring in guards/data.)')+'</span>';
      }
      show();next(i+1);
    }).catch(function(){lines[lines.length-1]='<span class="bad">✗ '+h(f.name)+' — network error</span>';show();next(i+1);});
  }
  next(0);
};
</script>
</body></html>`
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')

  const k = String(req.query.k ?? (req.body as { k?: string } | undefined)?.k ?? '').trim()
  if (!k) return res.status(200).send(invalidPage())

  const meta = await getMeta()
  if (!meta.uploadKey || meta.uploadKey !== k) {
    return res.status(200).send(invalidPage())
  }

  // Keep uploadUrl in sync if missing
  if (!meta.uploadUrl) {
    meta.uploadUrl = `${UPLOAD_URL_BASE}?k=${encodeURIComponent(k)}`
  }

  return res.status(200).send(uploadPage(k))
}
