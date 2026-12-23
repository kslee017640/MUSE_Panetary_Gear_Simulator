from zipfile import ZipFile,ZIP_DEFLATED
with ZipFile('Codex_FWD_V6.6_Kit.zip','w',ZIP_DEFLATED) as z:
 for f in ['Codex_FWD_V6.6.html','HANDOFF.md','lever65.png','lever.svg']:z.write(f)
 for f in 'template.html radius.js radius-test.cjs lab.js nv.js nv.css concept64.js build.py hev64.cjs calibration.cjs lever65.html lever65.js lever65.css lever.svg lever-test.cjs'.split():z.write(f,'dev/'+f)
