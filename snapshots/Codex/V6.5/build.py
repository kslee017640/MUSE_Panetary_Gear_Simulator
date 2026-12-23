from pathlib import Path
html=Path('template.html').read_text()
import base64
lever=Path("lever65.html").read_text().replace("INSERT_LEVER_SVG",base64.b64encode(Path("lever.svg").read_bytes()).decode())
html=html.replace("<!-- LEVER65 -->",lever).replace("</head>","<style>"+Path("lever65.css").read_text()+"</style></head>",1).replace("  /* INSERT_HEV64 */",Path("lever65.js").read_text()+"\n  /* INSERT_HEV64 */")
html=html.replace("  /* INSERT_HEV64 */",Path("concept64.js").read_text()).replace("/* NV_SCRIPT */",Path("nv.js").read_text()).replace("/* NV_STYLE */",Path("nv.css").read_text())
assert html.count('/* INSERT_FWD_SCRIPT */')==1
Path('Codex_FWD_V6.5.html').write_text(html.replace('/* INSERT_FWD_SCRIPT */',Path('lab.js').read_text()))
