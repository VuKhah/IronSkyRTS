// Đóng gói thành một file HTML mở thẳng được: node dong-goi.cjs [file thử]
const esbuild=require('esbuild'),fs=require('fs'),path=require('path'),h=__dirname,thu=process.argv[2]
const vao=thu||'main.js',ra=thu?path.join(h,'thu.html'):path.join(h,'..','tran-bien.html')
const r=esbuild.buildSync({entryPoints:[path.join(h,vao)],bundle:true,format:'esm',minify:!thu,write:false,target:'es2022',legalComments:'none',loader:{'.glb':'base64'}})
const js=r.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')
const k=thu?'<!doctype html><meta charset=utf-8><body style="margin:0"><script type=module>/*MA*/</script>':fs.readFileSync(path.join(h,'khung.html'),'utf8')
fs.writeFileSync(ra,k.replace('/*MA*/',()=>js));console.log('xong',ra,Math.round(fs.statSync(ra).size/1024)+' KB')
