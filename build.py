"""src/ klasörünü iki çıktıya birleştirir: tek başına HTML dosyası ve artifact sayfası."""
from pathlib import Path

root = Path(__file__).parent
src = root / "src"
css = (src / "style.css").read_text()
body = (src / "body.html").read_text()
js = "\n".join((src / f).read_text() for f in ["templates.js", "runtime.js", "ai.js", "shell.js"])
assert "</script" not in js.replace("<\\/script", ""), "JS içinde kaçışsız </script var"

title = "<title>Toolbox OS Pro</title>"
search = ('<meta name="claude:search" content="Toolbox OS Pro, tarayıcıda çalışan Türkçe bir mini işletim sistemi. '
          'Bir fikir yazınca yapay zekâ uygulama ya da oyun üretir, test eder ve ana ekrana kurar. '
          'Mağaza, notlar, asistan ve hazır oyunlar içerir; web OS ve AI uygulama oluşturucu olarak da bilinir.">')
fonts = ('<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700'
         '&family=JetBrains+Mono:wght@400&family=Sora:wght@600;700&display=swap">')
content = f"{fonts}\n<style>\n{css}</style>\n{body}<script>\n{js}</script>\n"

(root / "dist" / "artifact.html").write_text(
    f'{title}\n{search}\n<meta name="claude:viewport-fit-sides" content="cover">\n{content}')

standalone = ('<!DOCTYPE html>\n<html lang="tr">\n<head>\n<meta charset="utf-8">\n'
              '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'
              '<meta name="apple-mobile-web-app-capable" content="yes">\n'
              f'{title}\n</head>\n<body>\n{content}</body>\n</html>\n')
(root / "dist" / "Toolbox OS Pro.html").write_text(standalone)
for p in (root / "dist").iterdir():
    print(p.name, p.stat().st_size, "bayt")
