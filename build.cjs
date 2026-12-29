// Produce one portable HTML file from the same source used by index.html.
const fs=require('node:fs');
const read=f=>fs.readFileSync(__dirname+'/'+f,'utf8');
const out=read('index.html').replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read('style.css')+'</style>').replace(/<script src="([a-z]+\.js)"><\/script>/g,(_,f)=>'<script>\n'+read(f)+'\n</script>');
fs.writeFileSync(process.argv[2]||'Growth.html',out);
