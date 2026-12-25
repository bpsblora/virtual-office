"""Build the self-contained demo for a phone (never the production site)."""
import base64
import json
import mimetypes
import posixpath
import re
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from package_pages import ROOT, public_files


def build():
    files = {p.relative_to(ROOT).as_posix(): p for p in public_files()
             if p.resolve() == p and p.is_file()}

    def uri(name):
        mime = mimetypes.guess_type(name)[0] or "application/octet-stream"
        return "data:" + mime + ";base64," + base64.b64encode(files[name].read_bytes()).decode()

    def text(name):
        return files[name].read_text(encoding="utf-8")

    def css(match):
        name = match[1]
        def inline(url):
            path = posixpath.normpath(posixpath.join(posixpath.dirname(name), url[1]))
            return 'url("' + uri(path) + '")'
        return '<style>' + re.sub(r'url\("([^"]+)"\)', inline, text(name)) + '</style>'

    page = text("index.html").replace("./assets/logo.svg", uri("assets/logo.svg"))
    page = re.sub(r'<link rel="stylesheet" href="\./([^"]+)" />', css, page)
    page = re.sub(r'<a (?:id="demo-link"|href="\./(?:karakter|aset)\.html")[^>]*>[^<]*</a>', "", page)
    phaser = base64.b64encode(files["vendor/phaser.min.js"].read_bytes()).decode()
    page = page.replace('<script src="./vendor/phaser.min.js"></script>',
                        '<script src="data:text/javascript;base64,' + phaser + '"></script>')
    modules = {}
    def include(name):
        if name in modules:
            return
        module = text(name)
        if name == "js/main.js":
            original = 'const demo = params.has("demo");'
            if module.count(original) != 1:
                raise ValueError("Mode simulasi tidak ditemukan.")
            module = module.replace(original, 'const demo = true;')
        if name == "js/ui.js":
            module = re.sub(r' *\$\("demo-link"\)\.[^\n]*', '', module)
        if name == "js/network/config.js":
            module = 'export const ENDPOINT = "disabled";'
        if name == "js/admin/store.js":
            # File URLs have opaque origins. Use the same validator in the page.
            a = module.index("  function verify(layout)")
            b = module.index("  if (published === undefined)", a)
            module = module[:a] + """  async function verify(layout) {
    await new Promise(done => setTimeout(done, 32));
    return model.inspect(layout).data;
  }
""" + module[b:]
        refs = {}
        modules[name] = [module, refs]
        for path in re.findall(r'\bfrom\s+"(\.[^"]+\.js)"', module):
            dep = posixpath.normpath(posixpath.join(posixpath.dirname(name), path))
            refs[path] = dep
            include(dep)

    include("js/main.js")
    assets = {"./" + name: uri(name) for name in files if name.endswith((".json", ".png"))}
    data = json.dumps([modules, assets], separators=(",", ":")).replace("<", r"\u003c")
    boot = """
    const [modules, assets] = DATA;
    const nativeFetch = window.fetch.bind(window);
    window.fetch = path => Object.hasOwn(assets, path)
      ? nativeFetch(assets[path]) : Promise.reject(Error("Hanya berkas simulasi yang tersedia."));
    const urls = new Map();
    function link(name) {
      if (urls.has(name)) return urls.get(name);
      let [source, refs] = modules[name];
      for (const [path, dep] of Object.entries(refs))
        source = source.replaceAll(JSON.stringify(path), JSON.stringify(link(dep)));
      const url = URL.createObjectURL(new Blob([source], {type: "text/javascript"}));
      urls.set(name, url);
      return url;
    }
    await import(link("js/main.js"));
    """.replace("DATA", data)
    phone = (ROOT / "tools" / "phone.js").read_text(encoding="utf-8")
    page = page.replace('<script type="module" src="./js/main.js"></script>',
                        '<script type="module">\n' + phone + '\n' + boot + '</script>')
    if "script.google.com" in page or "SIREJA_ADMIN_PASSWORD" in page:
        raise ValueError("Periksa paket simulasi.")
    return page


if __name__ == "__main__":
    if len(sys.argv) != 2 or Path(sys.argv[1]).suffix != ".html":
        raise SystemExit("python -B tools/phone_demo.py TARGET.html")
    with Path(sys.argv[1]).open("x", encoding="utf-8") as file:
        file.write(build())
