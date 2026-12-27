#!/usr/bin/env python3
"""Importa ilustrações CC0 (hitmanrepo/open-exercise-illustrations) para a biblioteca CONQUER.

Uso: python3 -I tools/importar-ilustracoes-cc0.py <pasta-do-clone> <ex.txt>
- lê o mapa aprovado (tools/mapa-ilustracoes-cc0.txt): "Nome CONQUER=id-da-fonte"
- valida cada arquivo (caminho dentro de images/, WebP legítimo, hash, dimensões)
- copia para public/conquer-exercises/<grupo>/<exercicio>/{start,end}.webp (sem duplicar por hash)
- gera supabase/migrations/017_midias_exercicios.sql
Nunca executa arquivos baixados; só lê e copia imagens validadas."""
import hashlib, json, os, re, shutil, sys, unicodedata
from PIL import Image

clone, exfile = os.path.realpath(sys.argv[1]), sys.argv[2]
root = os.path.dirname(os.path.dirname(os.path.realpath(__file__)))
src = {e['id']: e for e in json.load(open(os.path.join(clone, 'exercises.json'), encoding='utf8'))['exercises']}
group = {}
for l in open(exfile, encoding='utf8'):
    p = l.rstrip('\n').split('|'); group[p[0]] = p[1]
mapa = [l.rstrip('\n').rsplit('=', 1) for l in open(os.path.join(root, 'tools/mapa-ilustracoes-cc0.txt'), encoding='utf8') if l.strip()]

def slug(s):
    s = unicodedata.normalize('NFD', s).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')

out = os.path.join(root, 'public/conquer-exercises')
gslug = lambda g: slug(g).replace('posterior-de-coxa', 'posterior-coxa')
seen = {}   # sha256 -> caminho público
rows = []
q = lambda s: "'" + s.replace("'", "''") + "'"
for nome, sid in mapa:
    e = src[sid]
    for fr, rel in e['images'].items():
        fp = os.path.realpath(os.path.join(clone, rel))
        assert fp.startswith(os.path.join(clone, 'images') + os.sep), 'caminho inválido: ' + rel
        im = Image.open(fp); im.verify(); im = Image.open(fp)
        assert im.format == 'WEBP'
        data = open(fp, 'rb').read(); h = hashlib.sha256(data).hexdigest()
        if h not in seen:
            d = os.path.join(out, gslug(group[nome]), slug(nome)); os.makedirs(d, exist_ok=True)
            shutil.copyfile(fp, os.path.join(d, fr + '.webp'))
            seen[h] = f'/conquer-exercises/{gslug(group[nome])}/{slug(nome)}/{fr}.webp'
        rows.append((nome, 'primary' if fr == 'hold' else fr, fr in ('start', 'hold'), 0 if fr in ('start', 'hold') else 1, seen[h], h, im.size[0], im.size[1], f'{sid}/{fr}'))

vals = ',\n'.join(f"({q(n)},{q(r)},{str(p).lower()},{o},{q(u)},{q(h)},{w},{ht},{q(ref)})" for n, r, p, o, u, h, w, ht, ref in rows)
sql = open(os.path.join(root, 'tools/017_modelo.sql'), encoding='utf8').read().replace('/*VALORES*/', vals)
open(os.path.join(root, 'supabase/migrations/017_midias_exercicios.sql'), 'w', encoding='utf8').write(sql)
print('exercícios:', len(mapa), '| linhas de mídia:', len(rows), '| arquivos únicos:', len(seen))
