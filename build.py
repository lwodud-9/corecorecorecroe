"""Generate the offline browser edition from the modular project."""
from pathlib import Path
import re

root = Path(__file__).resolve().parent
source = root
html = (root / "game.html").read_text(encoding="utf-8")
style = (source / "style.css").read_text(encoding="utf-8")
script = []
for name in ("data.js", "stream.js", "wing.js", "combat.js", "routes.js", "frontier.js", "sim.js", "art.js", "study.js", "main.js"):
    code = (source / name).read_text(encoding="utf-8")
    code = re.sub(r"^import .*?;\n", "", code, flags=re.M)
    script.append(re.sub(r"^export ", "", code, flags=re.M))
html = html.replace('<link rel="stylesheet" href="style.css">', f"<style>{style}</style>")
bundle = "\n".join(script)
html = html.replace('<script type="module" src="main.js"></script>', f'<script type="module">\n{bundle}\n</script>')
(root / "index.html").write_text(html, encoding="utf-8")
