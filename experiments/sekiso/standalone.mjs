import { readFileSync, writeFileSync } from 'node:fs'
const html = readFileSync('dist/index.html','utf8')
  .replace(/<script[^>]+src="([^"]+)"[^>]*><\/script>/, (_, src) =>
    '<script type="module">' + readFileSync('dist' + src,'utf8').replace(/<\/script/gi,'<\\/script') + '</script>')
  .replace(/<link[^>]+href="([^"]+)"[^>]*>/, (_, src) =>
    '<style>' + readFileSync('dist' + src,'utf8') + '</style>')
writeFileSync('dist/SuperJson.html',html)
