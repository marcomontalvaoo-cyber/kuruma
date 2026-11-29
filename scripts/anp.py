"""Baixa o levantamento semanal de preços de combustíveis da ANP e grava data/combustivel.json.

Fonte oficial: ANP — Levantamento de Preços de Combustíveis (LPC), resumo semanal por
município e por estado. Roda no GitHub Actions (o navegador não pode baixar direto do gov.br).
"""
import io, os, json, re, sys, unicodedata, datetime, urllib.request, urllib.parse
import openpyxl

PAG = "https://www.gov.br/anp/pt-br/assuntos/precos-e-defesa-da-concorrencia/precos/levantamento-de-precos-de-combustiveis-ultimas-semanas-pesquisadas"
UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36"}
UFS = {"ACRE":"AC","ALAGOAS":"AL","AMAPA":"AP","AMAZONAS":"AM","BAHIA":"BA","CEARA":"CE","DISTRITO FEDERAL":"DF","ESPIRITO SANTO":"ES","GOIAS":"GO",
       "MARANHAO":"MA","MATO GROSSO":"MT","MATO GROSSO DO SUL":"MS","MINAS GERAIS":"MG","PARA":"PA","PARAIBA":"PB","PARANA":"PR","PERNAMBUCO":"PE","PIAUI":"PI",
       "RIO DE JANEIRO":"RJ","RIO GRANDE DO NORTE":"RN","RIO GRANDE DO SUL":"RS","RONDONIA":"RO","RORAIMA":"RR","SANTA CATARINA":"SC","SAO PAULO":"SP","SERGIPE":"SE","TOCANTINS":"TO"}

def norm(t):
    t = unicodedata.normalize("NFD", str(t or "")).encode("ascii", "ignore").decode()
    return re.sub(r"\s+", " ", t).strip().upper()

def prod(p):
    n = norm(p)
    if "ETANOL" in n: return "etanol"
    if "ADITIVADA" in n: return "aditivada"
    if "GASOLINA" in n: return "gasolina"
    if "S10" in n: return "dieselS10"
    if "DIESEL" in n: return "diesel"
    if "GNV" in n: return "gnv"
    if "GLP" in n: return "glp"
    return None

def num(v):
    if v is None or v == "": return None
    if isinstance(v, (int, float)): return round(float(v), 3)
    try: return round(float(str(v).replace(".", "").replace(",", ".") if "," in str(v) else str(v)), 3)
    except ValueError: return None

def data(v):
    if isinstance(v, (datetime.date, datetime.datetime)): return v.strftime("%Y-%m-%d")
    m = re.search(r"(\d{2})/(\d{2})/(\d{4})", str(v or ""))
    return f"{m.group(3)}-{m.group(2)}-{m.group(1)}" if m else None

def baixar(url, tempo=90):
    """Tenta algumas vezes; o gov.br às vezes derruba a conexão. Se falhar, tenta com o curl (HTTP/1.1)."""
    import subprocess, time
    erro = None
    for tentativa in range(3):
        try:
            req = urllib.request.Request(url, headers={**UA, "Accept": "*/*", "Accept-Language": "pt-BR,pt;q=0.9"})
            with urllib.request.urlopen(req, timeout=tempo) as r:
                return r.read()
        except Exception as e:
            erro = e; print(f"tentativa {tentativa+1} falhou: {e}"); time.sleep(5 * (tentativa + 1))
    for extra in (["--http1.1"], ["--http1.1", "-4"], ["--http2"]):
        r = subprocess.run(["curl", "-sSL", "--fail", "--retry", "3", "--retry-all-errors", "--max-time", str(tempo), "-A", UA["User-Agent"],
                            "-H", "Accept-Language: pt-BR,pt;q=0.9", *extra, url], capture_output=True)
        if r.returncode == 0 and r.stdout: return r.stdout
        print("curl", extra, "falhou:", r.stderr.decode(errors="ignore").strip()[:200])
    raise SystemExit(f"não consegui baixar {url}: {erro}")

def link_planilha():
    html = baixar(PAG).decode("utf-8", "ignore")
    links = re.findall(r'href="([^"]+\.xlsx)"', html, re.I)
    cand = [l for l in links if "resumo_semanal" in l.lower() or "semanal" in l.lower()]
    if not cand: raise SystemExit("não achei a planilha semanal na página da ANP")
    l = cand[0]
    return l if l.startswith("http") else urllib.parse.urljoin(PAG, l)

def ler(xlsx):
    wb = openpyxl.load_workbook(io.BytesIO(xlsx), read_only=True, data_only=True)
    municipios, estados, semana = {}, {}, {}
    for ws in wb.worksheets:
        rows = ws.iter_rows(values_only=True)
        cab = None
        for i, r in enumerate(rows):
            c = [norm(x) for x in r]
            if cab is None:
                if any("PRODUTO" in x for x in c) and any("MEDIO" in x and "REVENDA" in x for x in c):
                    cab = c
                    col = lambda f: next((k for k, x in enumerate(cab) if f(x)), -1)
                    cM, cE, cP = col(lambda x: "MUNICIPIO" in x), col(lambda x: x == "ESTADO" or x == "UF" or x.startswith("ESTADO")), col(lambda x: "PRODUTO" in x)
                    cMed, cMin, cMax = col(lambda x: "MEDIO" in x and "REVENDA" in x), col(lambda x: "MINIMO" in x and "REVENDA" in x), col(lambda x: "MAXIMO" in x and "REVENDA" in x)
                    cN, cDi, cDf = col(lambda x: "POSTOS" in x), col(lambda x: "DATA" in x and "INICIAL" in x), col(lambda x: "DATA" in x and "FINAL" in x)
                elif i > 60:
                    break
                continue
            if cE < 0 or cP < 0: continue
            uf = UFS.get(norm(r[cE]), norm(r[cE]) if len(norm(r[cE])) == 2 else None)
            k = prod(r[cP]); med = num(r[cMed])
            if not uf or not k or med is None: continue
            p = {"med": med, "min": num(r[cMin]) if cMin >= 0 else None, "max": num(r[cMax]) if cMax >= 0 else None, "n": num(r[cN]) if cN >= 0 else None}
            di, df = (data(r[cDi]) if cDi >= 0 else None), (data(r[cDf]) if cDf >= 0 else None)
            if df and df > semana.get("df", ""): semana = {"di": di, "df": df}
            alvo = municipios.setdefault(uf + "|" + norm(r[cM]), {}) if cM >= 0 else estados.setdefault(uf, {})
            alvo[k] = p
    return municipios, estados, semana

def main():
    url = sys.argv[1] if len(sys.argv) > 1 else link_planilha()
    print("planilha:", url)
    mun, est, sem = ler(baixar(url, 180))
    if not mun and not est: raise SystemExit("a planilha não trouxe preços")
    out = {"fonte": "ANP — Levantamento de Preços de Combustíveis (resumo semanal)", "url": url, "di": sem.get("di"), "df": sem.get("df"),
           "geradoEm": datetime.datetime.utcnow().strftime("%Y-%m-%dT%H:%MZ"), "municipios": mun, "estados": est}
    os.makedirs("data", exist_ok=True)
    with open("data/combustivel.json", "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    print(f"ok: {len(mun)} municípios, {len(est)} estados, semana {out['di']} a {out['df']}")

if __name__ == "__main__":
    main()
