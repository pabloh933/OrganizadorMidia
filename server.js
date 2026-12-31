// Comandos para rodar no servidor, onde estas trocas levam segundos. Os dois mostram o que acharam e só mudam algo depois de um "sim".
// O texto vai sem acentos e com os nomes em \u, para sobreviver a qualquer terminal.
const py = x => Array.isArray(x) ? `[${x.map(py).join(', ')}]` : `"${x.replace(/[^\w .\/-]/gu, c => { const n = c.codePointAt(0); return (n > 0xffff ? '\\U' : '\\u') + n.toString(16).padStart(n > 0xffff ? 8 : 4, '0'); })}"`;
const wrap = body => `python3 -c "$(cat <<'FIM'\n${body.trim()}\nFIM\n)"`;

// Acha a pasta da midia no servidor: primeiro pelo nome; se nao houver, qualquer uma com as mesmas subpastas.
const FIND = (root, tops) => String.raw`
import os, re
PASTA, DENTRO = ${py(root)}, ${py(tops)}
def diz(*x): print(' '.join(str(y) for y in x).encode('utf-8', 'replace').decode('utf-8'))
def serve(p, igual): return (not igual or os.path.basename(p) == PASTA) and all(os.path.isdir(os.path.join(p, d)) for d in DENTRO)
def procura(lugar, fundo, igual):
    try: L = sorted(e.path for e in os.scandir(lugar) if e.is_dir(follow_symlinks=False) and not e.name.startswith('.'))
    except OSError: return None
    for p in L:
        if serve(p, igual): return p
    if fundo:
        for p in L:
            r = procura(p, fundo - 1, igual)
            if r: return r
base = os.getcwd() if DENTRO and serve(os.getcwd(), False) else None
for igual in ((True, False) if DENTRO else (True,)):
    for lugar in ('/mnt', '/volume1', '/share', '/srv', '/Volumes'): base = base or procura(lugar, 3, igual)
if not base: raise SystemExit('Nao achei a pasta ' + PASTA + '. Entre nela com cd e rode de novo.')
def pergunta(t):
    try: return input(t).strip().lower()
    except EOFError: return ''`;

// Nomes que o Chrome nao mostra. Nao sobrescreve nada e guarda os nomes antigos em um arquivo.
export const names = (root, tops) => wrap(FIND(root, tops) + String.raw`
some = r'?*"<>|\x00-\x1f\x7f\xad\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff\uf001-\uf07f'
ruim = re.compile('[' + some + r':\\]|^[\s~]|[\s.~]$')
def certo(n):
    n = re.sub('[' + some + ']', '', re.sub(r'[\t\r\n]', ' ', n))
    return re.sub(r'\s+', ' ', re.sub(r'[\\:]', ' ', n)).strip(' .~')
troca = []
for d, ds, fs in os.walk(base, topdown=False):
    if '/.' in d[len(base):] or '#recycle' in d: continue
    for n in fs + ds:
        if n.startswith('.') or n.startswith('#') or not ruim.search(n) or re.search(r'\.(url|lnk|scf)$', n, re.I): continue
        novo = certo(n)
        if not novo: continue
        if os.path.lexists(os.path.join(d, novo)): diz('JA EXISTE, fica como esta:', os.path.join(d, n)); continue
        troca.append((d, n, novo))
for d, n, novo in troca: diz(os.path.relpath(d, base) + '/\n   ' + repr(n) + '\n   ' + repr(novo))
diz('\nPasta:', base, '\nNomes para corrigir:', len(troca))
if troca and pergunta('Digite sim para renomear: ') == 'sim':
    log = os.path.expanduser('~/nomes-antigos.tsv'); feito = negado = 0
    with open(log, 'a', encoding='utf-8', errors='surrogateescape') as f:
        for d, n, novo in troca:
            if os.path.lexists(os.path.join(d, novo)): diz('JA EXISTE:', novo); continue
            try: os.rename(os.path.join(d, n), os.path.join(d, novo))
            except OSError as e: negado += isinstance(e, PermissionError); diz('NAO DEU:', n, e.strerror); continue
            f.write(os.path.join(d, n) + '\t' + novo + '\n'); feito += 1
    diz('Pronto:', feito, 'renomeados. Nomes antigos em', log)
    if negado: diz('Sem permissao em', negado, 'deles. Digite sudo, um espaco, cole o comando de novo e tecle Enter.')
else: diz('Nada mudou.')`);

// Mensagem do inicio do video. As regras sao as mesmas de intro.js. only: so esta pasta ou arquivo; kin: so estas mensagens.
export const intro = (root, tops, only = '', kin = '') => wrap(FIND(root, tops) + String.raw`
import json, struct, unicodedata, zlib, collections
SO, IGUAIS = ${py(only)}, ${py(kin)}
site = re.compile(r'https?:|www\.|\b[\w-]+\.(?:com|net|org|tv|ru|to|me|cc|la|info|site|online|xyz|club|vip|biz)\b|torrent|bludv|starck|comando|\brmz\b|encoder|uploader|release by', re.I)
def so(t): return re.sub(r'[\W_]+', ' ', re.sub('[\u0300-\u036f]', '', unicodedata.normalize('NFD', t)).lower()).strip()
def alheio(t, nome):
    if site.search(t): return True
    a = so(re.sub(r'^\s*(?:s\d+\s*e\d+|\d+\s*x\s*\d+|e?\d+)\s*[-\u2013.:]*\s*', '', t, count=1, flags=re.I)); b = so(re.sub(r'\.\w+$', '', nome))
    return not a or ' ' + a + ' ' not in ' ' + b + ' '
def vint(b, p, inteiro):
    n = 9 - b[p].bit_length(); v = b[p] if inteiro else b[p] & ((1 << (8 - n)) - 1)
    for k in range(1, n): v = v << 8 | b[p + k]
    return v, p + n, not inteiro and v == (1 << 7 * n) - 1
def filhos(b, i, e):
    while i < e:
        try: tipo, d, _ = vint(b, i, True); n, d, aberto = vint(b, d, False)
        except (IndexError, ValueError): return
        fim = 1 << 62 if aberto else d + n; yield tipo, i, d, fim; i = fim
def vazio(n): return bytes([0xEC, 0x80 | n - 2]) + bytes(n - 2) if n - 2 < 127 else bytes([0xEC, 0x40 | n - 3 >> 8, n - 3 & 255]) + bytes(n - 3)
def texto(b): return b.decode('utf-8', 'replace').rstrip('\0').strip()
def mkv(b):
    for tipo, i, d, fim in filhos(b, 0, len(b)):
        if tipo - 0x18538067: continue
        for c, i, x, z in filhos(b, d, len(b)):
            if c == 0x1F43B675: return '', []
            if c - 0x1549A966: continue
            if z > len(b): return None
            L = list(filhos(b, x, z)); T = [k for k in L if k[0] == 0x7BA9 and k[3] - k[1] < 16000]
            t = ' / '.join(y for y in (texto(b[k[2]:k[3]]) for k in T) if y)
            if not t: return '', []
            novo = [(k[1], vazio(k[3] - k[1])) for k in T]
            if L[0][0] == 0xBF and L[0][3] - L[0][2] == 4:
                r = bytearray(b[L[0][3]:z])
                for p, v in novo: r[p - L[0][3]:p - L[0][3] + len(v)] = v
                novo.append((L[0][2], struct.pack('<I', zlib.crc32(bytes(r)))))
            return t, novo
        return None
    return '', []
def caixas(b, i, e):
    while i + 8 <= e:
        n = struct.unpack('>I', b[i:i + 4])[0]
        if n < 8 or i + n > e: return
        yield b[i + 4:i + 8], i, i + 8, i + n; i += n
def mp4(f, tam):
    p = n = 0
    while p < tam - 16 and n < 60:
        f.seek(p); h = f.read(16); s = struct.unpack('>I', h[:4])[0]; s = struct.unpack('>Q', h[8:])[0] if s == 1 else s
        if h[4:8] == b'moov': f.seek(p); b = f.read(min(s or tam, 24000000)); break
        if s < 8: return '', []
        p += s; n += 1
    else: return '', []
    T, novo = [], []
    def nome(i, t):
        if t: T.append(t); novo.append((p + i + 4, b'free'))
    def meta(d, e):
        d = d + 4 if b[d + 4] == 0 and b[d + 8] >= 32 and b[d + 9] >= 32 else d
        for a, i, x, z in caixas(b, d, e):
            if a == b'ilst':
                for q, i, x2, z2 in caixas(b, x, z):
                    if q == b'\xa9nam': nome(i, next((texto(b[u + 8:w]) for o, _, u, w in caixas(b, x2, z2) if o == b'data'), ''))
    for a, i, x, z in caixas(b, 8, len(b)):
        if a == b'meta': meta(x, z)
        if a == b'udta':
            for q, i, x2, z2 in caixas(b, x, z):
                if q == b'meta': meta(x2, z2)
                if q == b'\xa9nam': nome(i, texto(b[x2 + 4:z2]))
    return (T[0], novo) if T else ('', [])
def le(p):
    with open(p, 'rb') as f:
        if re.search(r'\.(mp4|m4v|mov)$', p, re.I): return mp4(f, os.fstat(f.fileno()).st_size)
        b = f.read(65536); r = mkv(b)
        return r or mkv(b + f.read(4 << 20)) or ('', [])
def chave(n): return unicodedata.normalize('NFC', n).lower()
lugar = base
for n in filter(None, SO.split('/')):
    ali = os.path.join(lugar, n)
    if not os.path.lexists(ali): ali = next((e.path for e in os.scandir(lugar) if chave(e.name) == chave(n)), None)
    if not ali: raise SystemExit('Nao achei essa pasta em ' + base + '. Releia a pasta no site e copie o comando de novo.')
    lugar = ali
def mensagem(p):
    t, novo = le(p)
    return (t, novo) if t and alheio(t, os.path.basename(p)) and (not IGUAIS or re.sub(r'\d+', '#', t) == IGUAIS) else ('', [])
def arquivos():
    if os.path.isfile(lugar): yield lugar
    for d, ds, fs in os.walk(lugar):
        ds[:] = sorted(x for x in ds if not x.startswith(('.', '#', '@')))
        for n in sorted(fs):
            if not n.startswith('.') and re.search(r'\.(mkv|webm|mp4|m4v|mov)$', n, re.I): yield os.path.join(d, n)
log = os.path.expanduser('~/mensagens-antigas.jsonl'); lista, vistos, erros = [], 0, 0; diz('Pasta:', lugar)
for p in arquivos():
    vistos += 1
    if vistos % 200 == 0: print('Lendo:', vistos, end='\r', flush=True)
    try: t = mensagem(p)[0]
    except Exception: erros += 1; continue
    if t: lista.append((p, re.sub(r'\d+', '#', t)))
conta = collections.Counter(t for _, t in lista)
for t, n in conta.most_common(40): diz('%6d  %s' % (n, t[:100]))
if len(conta) > 40: diz('        e mais', len(conta) - 40, 'mensagens diferentes')
diz('\nVideos com mensagem:', len(lista), 'de', vistos, '(%d nao abriram)' % erros if erros else '')
volta = os.path.exists(log); r = pergunta('Digite sim para tirar' + (', ou desfazer para voltar as que ja tirou' if volta else '') + ': ') if lista or volta else ''
def grava(p, partes):
    s = os.stat(p); velho = []
    with open(p, 'r+b') as f:
        for pos, b in partes: f.seek(pos); velho.append((pos, f.read(len(b))))
        for pos, b in partes: f.seek(pos); f.write(b)
    os.utime(p, ns=(s.st_atime_ns, s.st_mtime_ns)); return velho
feito = negado = 0
if r == 'sim' and lista:
    with open(log, 'a') as f:
        for p, _ in lista:
            try:
                novo = mensagem(p)[1]
                if not novo: continue
                velho = grava(p, novo)
            except OSError as e: negado += isinstance(e, PermissionError); diz('NAO DEU:', p, e.strerror); continue
            f.write(json.dumps([p, os.path.getsize(p), [(a, b.hex()) for a, b in velho], [(a, b.hex()) for a, b in novo]]) + '\n'); feito += 1
    diz('Pronto: mensagem tirada de', feito, 'video.' if feito == 1 else 'videos.', 'Se quiser voltar, rode de novo e digite desfazer.')
elif r == 'desfazer' and volta:
    resta = []
    for l in open(log).readlines():
        p, tam, velho, novo = json.loads(l); ok = False
        try:
            with open(p, 'rb') as f: ok = os.path.getsize(p) == tam and all(f.seek(a) == a and f.read(len(b) // 2).hex() == b for a, b in novo)
            if ok: grava(p, [(a, bytes.fromhex(b)) for a, b in velho]); feito += 1
        except OSError as e: ok = False; negado += isinstance(e, PermissionError)
        if not ok: resta.append(l)
    with open(log, 'w') as f: f.writelines(resta)
    if not resta: os.remove(log)
    diz('Pronto:', feito, 'video voltou' if feito == 1 else 'videos voltaram', 'a ser como antes.', 'Sem voltar: %d, porque o arquivo mudou de lugar.' % len(resta) if resta and not negado else '')
else: diz('Nada mudou.')
if negado: diz('Sem permissao em', negado, 'deles. Digite sudo, um espaco, cole o comando de novo e tecle Enter.')`);
