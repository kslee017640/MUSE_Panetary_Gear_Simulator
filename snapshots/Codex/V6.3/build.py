from pathlib import Path
html=Path('template.html').read_text()
html=html.replace("/* NV_SCRIPT */",Path("nv.js").read_text()).replace("/* NV_STYLE */",Path("nv.css").read_text())
assert html.count('/* INSERT_FWD_SCRIPT */')==1
Path('Codex_FWD_V6.3.html').write_text(html.replace('/* INSERT_FWD_SCRIPT */',Path('lab.js').read_text()))
