"""Uso: python3 generar_mundo2.py  (reescribe los 10 niveles del Mundo 2 · La Nube dentro de js/niveles.js)

Reutiliza el generador del Mundo 1 (mismas reglas de salto, ya comprobadas) con la dificultad de los
niveles altos: el Mundo 2 empieza donde acabó el 1. Cambia nombres, objetos y semillas.
  2-5  lugarteniente (DDoS, tenientes.js) delante de la medalla, como en el Mundo 1.
  2-10 sin medalla: al final está Malware Smith (casilla Y). Al llegar, corrompe el código de Bit y el
       combate contra Bit corrupto ocurre en otro mapa: el interior de Bit (corrupto.js).
"""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import generar_niveles as g

NOMBRES = ["Cúmulo de Entrada", "Puerta de Enlace", "Valle de Descargas", "Lluvia de Datos", "Servidor Espejo",
           "Nimbo Encriptado", "Tormenta de Paquetes", "Granizo de Spam", "Ojo del Huracán", "Final: Ojo de la Tormenta"]
# Dificultad del generador (n del Mundo 1) que usa cada nivel: arranca como el 1-10 y acaba como el final
EQUIVALE = [9, 10, 11, 12, 13, 14, 15, 16, 17, 19]
OBJETOS = {0: "EB", 1: "LC", 2: "SB", 3: "ECB", 4: "LB", 5: "CSB", 6: "ELB", 7: "SCB", 8: "LEB", 9: "BLSB"}


def generar(i):
    n = EQUIVALE[i]
    antes = dict(g.OBJETOS)
    g.OBJETOS[n] = OBJETOS[i]
    try:
        nv = g.generar(n, 5000 + i * 37)
    finally:
        g.OBJETOS.clear(); g.OBJETOS.update(antes)
    nv["nombre"] = NOMBRES[i]
    nv["dificultad"] = round(min(1.6, nv["dificultad"] + 0.12), 2)
    if i == 9:   # final: Malware Smith en vez del jefe y sin medalla
        nv["mapa"] = [f.replace("X", "Y").replace("9", "0") for f in nv["mapa"]]
    return nv


if __name__ == "__main__":
    niveles = [generar(i) for i in range(10)]
    bloque = "// @@MUNDO2@@\n" + "\n".join(g.a_js(nv) for nv in niveles) + "\n  // @@FIN_MUNDO2@@"
    p = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "js", "niveles.js")
    s = open(p).read()
    s = re.sub(r"// @@MUNDO2@@.*?// @@FIN_MUNDO2@@", lambda _: bloque, s, flags=re.S)
    open(p, "w").write(s)
    print("mundo 2:", len(niveles), "niveles · columnas:", [len(nv["mapa"][0]) for nv in niveles])
