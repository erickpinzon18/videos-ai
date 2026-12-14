"""Baja la estructura 3D de una molécula desde PubChem (gratis, sin clave) y la guarda para <Molecule>.

Uso: python3 tools/molecule.py <nombre-en-inglés|CID> [archivo-salida]
  python3 tools/molecule.py caffeine          → src/kit/molecules/caffeine.json
  python3 tools/molecule.py "acetylsalicylic acid" aspirina
Luego en el episodio:  import cafeina from "../../src/kit/molecules/caffeine.json";
"""
import json
import os
import subprocess
import sys
import urllib.parse

EL = {1: "H", 6: "C", 7: "N", 8: "O", 9: "F", 11: "Na", 15: "P", 16: "S", 17: "Cl", 19: "K", 20: "Ca", 26: "Fe"}


def get(url):
    # curl usa los certificados del sistema (el Python de python.org a veces no los tiene)
    r = subprocess.run(["curl", "-sSfL", "--max-time", "30", url], capture_output=True)
    if r.returncode:
        raise RuntimeError(r.stderr.decode().strip())
    return json.loads(r.stdout)


def main():
    q = sys.argv[1]
    name = sys.argv[2] if len(sys.argv) > 2 else q.lower().replace(" ", "-")
    ns = "cid" if q.isdigit() else "name"
    base = "https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound"
    url = f"{base}/{ns}/{urllib.parse.quote(q)}/record/JSON?record_type=3d"
    try:
        rec = get(url)["PC_Compounds"][0]
        dims = 3
    except Exception:
        # algunas moléculas no tienen conformero 3D: usamos el 2D (plano)
        rec = get(f"{base}/{ns}/{urllib.parse.quote(q)}/record/JSON")["PC_Compounds"][0]
        dims = 2
    els = rec["atoms"]["element"]
    conf = rec["coords"][0]["conformers"][0]
    xs, ys = conf["x"], conf["y"]
    zs = conf.get("z", [0.0] * len(xs))
    atoms = [{"el": EL.get(e, "C"), "p": [round(x, 3), round(y, 3), round(z, 3)]} for e, x, y, z in zip(els, xs, ys, zs)]
    b = rec.get("bonds", {})
    bonds = [[a - 1, c - 1, o] for a, c, o in zip(b.get("aid1", []), b.get("aid2", []), b.get("order", []))]
    out = os.path.join(os.path.dirname(__file__), "..", "src", "kit", "molecules", f"{name}.json")
    json.dump({"name": q, "cid": rec["id"]["id"]["cid"], "dims": dims, "atoms": atoms, "bonds": bonds}, open(out, "w"), indent=0)
    print(f"{q}: {len(atoms)} átomos, {len(bonds)} enlaces ({dims}D) → {os.path.normpath(out)}")


if __name__ == "__main__":
    main()
