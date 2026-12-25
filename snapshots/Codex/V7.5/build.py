from pathlib import Path
html=Path('template.html').read_text()
import base64
html=html.replace('</head>','<style>'+Path('drive70.css').read_text()+'</style></head>',1).replace('  /* INSERT_GEAR69 */',Path('drive70.js').read_text()+'\n  /* INSERT_GEAR69 */')
html=html.replace('  /* INSERT_GEAR69 */',Path('gear69.js').read_text())
html=html.replace('</head>','<style>'+Path('home68.css').read_text()+'</style></head>',1).replace('/* NV_SCRIPT */','/* NV_SCRIPT */\n'+Path('home68.js').read_text())
html=html.replace('</head>','<style>'+Path('quick68.css').read_text()+'</style></head>',1).replace('  /* INSERT_HEV64 */',Path('impact68.js').read_text()+'\n'+Path('report68.js').read_text()+'\n'+Path('rank68.js').read_text()+'\n'+Path('strength68.js').read_text()+'\n'+Path('package68.js').read_text()+'\n'+Path('compare68.js').read_text()+'\n'+Path('design68.js').read_text()+'\n'+Path('quick68.js').read_text()+'\n  /* INSERT_HEV64 */')
html=html.replace('</head>','<style>'+Path('diagnostic.css').read_text()+'</style><script>'+Path('diagnostic.js').read_text()+'</script></head>',1)
html=html.replace('</head>','''<style>
.radiusHint{font-size:13px;line-height:1.55;display:block;margin:4px 0;overflow-wrap:anywhere}
.radiusAlert{color:#81300a;background:#ffebd2;padding:9px;border-radius:9px}
.radiusAlert button,#cxLab .radiusAlert button{margin:5px 0 0;background:#114f72;color:white;padding:8px;border:0;border-radius:6px;cursor:pointer;font-weight:bold}
</style><script>'''+Path('radius.js').read_text()+'</script></head>',1)
lever=Path("lever65.html").read_text().replace("INSERT_LEVER_SVG",base64.b64encode(Path("lever.svg").read_bytes()).decode())
html=html.replace("<!-- LEVER65 -->",lever).replace("</head>","<style>"+Path("lever65.css").read_text()+"</style></head>",1).replace("  /* INSERT_HEV64 */",Path("lever65.js").read_text()+"\n  /* INSERT_HEV64 */")
html=html.replace("  /* INSERT_HEV64 */",Path("concept64.js").read_text()).replace("/* NV_SCRIPT */",Path("nv.js").read_text()).replace("/* NV_STYLE */",Path("nv.css").read_text())
html=html.replace("</head>","<style>"+Path("glass75.css").read_text()+"</style></head>",1)
html=html.replace("</body>\n</html>", "<script>"+Path("glass75.js").read_text()+"</script></body>\n</html>")
assert html.count('/* INSERT_FWD_SCRIPT */')==1
Path('Codex_FWD_V7.5.html').write_text(html.replace('/* INSERT_FWD_SCRIPT */',Path('lab.js').read_text()))
