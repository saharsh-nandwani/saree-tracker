import sys
B='/home/claude/uvs/'
shell=open(B+'shell.html').read();css=open(B+'style.css').read()
js=''.join(open(B+f).read() for f in ['a_core.js','b_samples.js','c_views.js','d_design.js','d2_spec.js','e_staff.js'])
open(B+'index.html','w').write(shell.replace('/*CSS*/',css).replace('/*JS*/',js))
open('/tmp/uvs.js','w').write(js);print('built',len(js)//1024,'KB js')
