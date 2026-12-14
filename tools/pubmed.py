"""Busca evidencia en PubMed (NCBI E-utilities, gratis) y escribe episodes/<slug>/evidence.md para revisar.

Uso:
  python3 tools/pubmed.py <slug> "<consulta en inglés>" [--max 8] [--years 15] [--tipo review|meta|rct|guia|todos]

Ejemplos:
  python3 tools/pubmed.py plaquetas "platelet plug formation hemostasis" --tipo review
  python3 tools/pubmed.py aspirina "aspirin chewed acute myocardial infarction" --tipo rct

Cada fuente queda con título, revista, año, PMID, DOI, enlace y un extracto del resumen.
La puerta "Evidencia" es tuya: marca [x] en las fuentes que apruebas antes de escribir el guion.
"""
import argparse
import datetime
import json
import os
import re
import subprocess
import time
import urllib.parse
import xml.etree.ElementTree as ET

EUTILS = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils"
TIPOS = {
    "review": "(review[pt] OR systematic review[pt])",
    "meta": "meta-analysis[pt]",
    "rct": "randomized controlled trial[pt]",
    "guia": "(guideline[pt] OR practice guideline[pt])",
    "todos": "",
}


def get(path, **params):
    params.setdefault("tool", "videos-ai")
    url = f"{EUTILS}/{path}?{urllib.parse.urlencode(params)}"
    # curl usa los certificados del sistema (el Python de python.org a veces no los tiene)
    r = subprocess.run(["curl", "-sSfL", "--max-time", "40", url], capture_output=True)
    if r.returncode:
        raise RuntimeError(r.stderr.decode().strip())
    data = r.stdout
    time.sleep(0.35)  # límite de NCBI sin API key: 3 peticiones/s
    return data


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("slug")
    ap.add_argument("query")
    ap.add_argument("--max", type=int, default=8)
    ap.add_argument("--years", type=int, default=15)
    ap.add_argument("--tipo", default="todos", choices=TIPOS.keys())
    a = ap.parse_args()

    y = datetime.date.today().year
    term = f"({a.query}) AND ({y - a.years}:{y}[dp])"
    if TIPOS[a.tipo]:
        term += f" AND {TIPOS[a.tipo]}"
    ids = json.loads(get("esearch.fcgi", db="pubmed", term=term, retmax=a.max, sort="relevance", retmode="json"))["esearchresult"]["idlist"]
    if not ids:
        print("Sin resultados. Prueba otra consulta en inglés, más años o --tipo todos.")
        return
    root = ET.fromstring(get("efetch.fcgi", db="pubmed", id=",".join(ids), retmode="xml"))

    rows = []
    for art in root.findall(".//PubmedArticle"):
        pmid = art.findtext(".//PMID")
        title = "".join(art.find(".//ArticleTitle").itertext()).strip()
        journal = art.findtext(".//Journal/ISOAbbreviation") or art.findtext(".//Journal/Title") or ""
        year = art.findtext(".//PubDate/Year") or (art.findtext(".//PubDate/MedlineDate") or "")[:4]
        doi = next((e.text for e in art.findall(".//ArticleId") if e.get("IdType") == "doi"), None)
        types = [t.text for t in art.findall(".//PublicationType")]
        abstract = " ".join("".join(x.itertext()) for x in art.findall(".//Abstract/AbstractText"))
        abstract = re.sub(r"\s+", " ", abstract).strip()
        authors = art.findall(".//Author")
        first = authors[0].findtext("LastName") if authors else ""
        rows.append(dict(pmid=pmid, title=title, journal=journal, year=year, doi=doi, types=types, abstract=abstract, first=first, n=len(authors)))

    out_dir = os.path.join(os.path.dirname(__file__), "..", "episodes", a.slug)
    os.makedirs(out_dir, exist_ok=True)
    path = os.path.join(out_dir, "evidence.md")
    L = [f"# Evidencia: {a.slug}", "", f"Consulta PubMed: `{term}`  ", f"Fecha: {datetime.date.today()}", "",
         "Marca [x] las fuentes aprobadas y escribe debajo de cada una la **cifra o dato clave** que usará el guion.", ""]
    for i, r in enumerate(rows, 1):
        etal = " et al." if r["n"] > 1 else ""
        L += [
            f"## {i}. [ ] {r['title']}",
            f"- {r['first']}{etal} · *{r['journal']}* · {r['year']} · {', '.join(t for t in r['types'] if t != 'Journal Article') or 'Artículo'}",
            f"- PMID [{r['pmid']}](https://pubmed.ncbi.nlm.nih.gov/{r['pmid']}/)" + (f" · DOI [{r['doi']}](https://doi.org/{r['doi']})" if r["doi"] else ""),
            "",
            f"> {r['abstract'][:900]}{'…' if len(r['abstract']) > 900 else ''}" if r["abstract"] else "> (sin resumen)",
            "",
            "**Dato clave:** ",
            "",
        ]
    open(path, "w", encoding="utf-8").write("\n".join(L))
    print(f"{len(rows)} fuentes → {os.path.normpath(path)}")
    for r in rows:
        print(f"  PMID {r['pmid']} ({r['year']}) {r['title'][:90]}")


if __name__ == "__main__":
    main()
