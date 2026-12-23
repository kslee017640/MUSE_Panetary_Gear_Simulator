const fs=require('node:fs'),crypto=require('node:crypto');
const source=fs.readFileSync('Codex_FWD_V6.8.html');
const key=crypto.randomBytes(32), iv=crypto.randomBytes(12);
const cipher=crypto.createCipheriv('aes-256-gcm',key,iv);
const data=Buffer.concat([cipher.update(source),cipher.final(),cipher.getAuthTag()]);
fs.writeFileSync('Codex_FWD_V6.8_Auto.html',`<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>V6.8</title>
<body>
<p id="status" style="background:#112332;color:#ecf6ff;font:16px sans-serif;padding:6vw">V6.8을 여는 중입니다.</p><noscript>자바스크립트를 허용해 주세요.</noscript>
<script>
// Embedded key for automatic opening. This file has no access control.
window.addEventListener("load",()=>{
(async function(){
 const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
 const key=await crypto.subtle.importKey("raw",bytes("${key.toString('base64')}"),"AES-GCM",false,["decrypt"]);
 const content=await crypto.subtle.decrypt({name:"AES-GCM",iv:bytes("${iv.toString('base64')}")},key,bytes("${data.toString('base64')}"));
 const source=new TextDecoder().decode(content);
 document.open();
 document.write(source);
 document.close();
})().catch(()=>{document.getElementById("status").textContent="실행하지 못했습니다. 원본 파일을 다시 받아 최신 Chrome 또는 Edge에서 열어 주세요."});
},{once:true});
</script></body></html>`,{mode:0o600});
