import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { build } from 'vite'

// Relative links and embedded scripts let each page run from a project
// subpath or a local folder. Each page keeps the license of its dependencies.
const read = file => readFile(file, 'utf8')
const license = await read('LICENSE')
const threeLicense = await read('node_modules/three/LICENSE')
const notices = '\n<!-- WeedsJS\n' + license.trim() + '\n\nThree.js\n' + threeLicense.trim() + '\n-->\n'

await mkdir('dist', { recursive: true })
for (const [page, entry] of [['index', 'main'], ['example', 'example'], ['plants', 'plants'], ['contact', 'contact'], ['climbers', 'climbers'], ['moss', 'moss'], ['trees', 'trees'], ['turf', 'turf'], ['rows', 'rows'], ['grove', 'grove'], ['cards', 'cards'], ['coat', 'coat'], ['shrubs', 'shrubs']]) {
  const html = await read('lab/' + page + '.html')
  const bundle = await build({
    configFile: false,
    build: {
      write: false,
      lib: { entry: 'lab/' + entry + '.js', formats: ['es'] }
    }
  })
  const { output } = Array.isArray(bundle) ? bundle[0] : bundle
  if (output.length !== 1 || !output[0].isEntry) throw new Error('Expected one inline module')
  const tag = '<script type="module" src="./' + entry + '.js"></script>'
  if (!html.includes(tag)) throw new Error('Missing module tag in ' + page)
  const js = output[0].code.replaceAll('</script', '<\\/script')
  const content = html.replace(tag, () => '<script type="module">' + js + '</script>')
  await writeFile('dist/' + page + '.html', content + notices)
}
