# Empezar desde cero (guía para médicos)

Esta guía es para alguien que nunca ha usado la terminal. Toma unos 30 minutos, casi todo de espera mientras se descarga.
Al terminar tendrás Claude Code instalado, este proyecto en tu computadora y el primer video de prueba funcionando.

**Qué necesitas:**
- Una Mac con unos 20 GB libres. En Windows, mira la nota al final.
- Una cuenta de Claude con plan **Pro o Max** (https://claude.ai/upgrade). Claude Code viene incluido.
- Tu contraseña de la Mac, porque la piden los instaladores.

---

## Paso 1. Abrir la Terminal

Presiona `⌘ + Espacio`, escribe **Terminal** y presiona Enter.
Todo lo que sigue se hace así: copias un comando, lo pegas en la Terminal y presionas Enter.

## Paso 2. Instalar las herramientas de Apple y Homebrew

Homebrew sirve para instalar programas desde la Terminal. Pega este comando:

```bash
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
```

- Cuando pida tu **contraseña**, escríbela aunque no se vea nada en la pantalla y presiona Enter.
- Si te pregunta por las *Command Line Tools* de Xcode, acepta. Incluyen `git`, que es lo que descarga el proyecto.
- Al terminar, Homebrew muestra en **Next steps** dos o tres líneas que empiezan con `echo` o `eval`. Cópialas y pégalas tal cual.

Para confirmar que quedó bien, escribe `brew --version`. Debe responder con un número de versión.

## Paso 3. Instalar Claude Code

```bash
curl -fsSL https://claude.ai/install.sh | bash
```

Cierra la Terminal y ábrela de nuevo. Luego escribe:

```bash
claude
```

La primera vez se abre el navegador para que inicies sesión con tu cuenta de Claude. Cuando termines, vuelve a la Terminal.

## Paso 4. Pedirle a Claude que instale el proyecto

Dentro de Claude Code, pega el prompt de la sección siguiente. Claude descarga el proyecto, instala todo y te muestra un video de ejemplo.
Mientras trabaja te va a pedir permiso para correr comandos: responde que sí (Enter, o "Yes, and don't ask again").

### Prompt de instalación

```text
Hola. Soy médico y quiero usar el proyecto https://github.com/erickpinzon18/videos-ai
para crear videos cortos de divulgación médica. No sé programar, así que explícame
todo en español sencillo y sin tecnicismos.

Por favor:
1. Revisa que tenga git, Homebrew y al menos 20 GB libres en disco. Si falta algo,
   dime exactamente qué pegar en la Terminal (yo escribo mi contraseña cuando haga falta).
2. Clona el repositorio en ~/Desktop/videos-ai y entra a esa carpeta.
3. Corre tools/setup.sh. Instala ffmpeg, whisper, Node y Python, y descarga un modelo
   de unos 570 MB. Si algo falla, arréglalo y vuelve a intentar.
4. Para comprobar que todo funciona, genera el borrador del episodio de ejemplo
   "infarto" con tools/draft.sh infarto y ábrelo para que lo vea.
5. Lee README.md, docs/EMPEZAR.md y la skill .claude/skills/medical-short/SKILL.md, y
   explícame en 10 líneas cómo voy a crear mis videos: qué me vas a pedir en cada etapa,
   cómo grabo mi voz y qué archivos me entregas.
6. Termina diciéndome exactamente qué hacer la próxima vez: abrir la Terminal,
   cd ~/Desktop/videos-ai, claude, y qué escribir para empezar un video nuevo.
```

---

## Cada vez que quieras hacer un video

1. Abre la Terminal.
2. Escribe:
   ```bash
   cd ~/Desktop/videos-ai
   claude
   ```
3. Pide el video. Por ejemplo:

   > Usa la skill medical-short para hacer un video de 45 s sobre **cuándo un dolor de cabeza es una urgencia**. Cierra con mi avatar explicando.

Claude se detiene en cuatro puntos para que apruebes:
1. **Evidencia:** te propone artículos de PubMed y tú eliges cuáles usar.
2. **Guion:** te da 3 aperturas posibles y el texto completo de la narración.
3. **Voz:** te pide grabar `narracion.txt` con la app de notas de voz del celular y pasarle el archivo.
   - Arrastra el archivo a la ventana de la Terminal: así se pega su ubicación.
   - Si quieres ver el video antes de grabar, pídele una voz provisional de Apple.
4. **Video:** te entrega los videos en `out/<tema>/`. Para abrir esa carpeta, escribe `open out/<tema>` en la Terminal.

Tú siempre revisas el contenido médico final. El proyecto ayuda a hacer el video, pero no sustituye tu criterio.

## Tu avatar

El proyecto trae un elenco de personajes en `src/kit/people/cast.tsx`. Ahí está, por ejemplo, `Cast.DrVic`, el avatar del Dr. Vic Armenta.

Para tener el tuyo, pásale a Claude una foto de frente y escribe:

> Crea mi avatar en Cast a partir de esta foto [arrastra la foto] y úsalo en el cierre de mis videos.

Claude ajusta el cabello, la barba, el tono de piel, la ropa y los accesorios para que se parezca a ti. Los avatares tienen el estilo de juguete 3D de toda la biblioteca: se reconocen, pero no son fotorrealistas.

## Actualizar el proyecto

Cuando haya mejoras nuevas, dile a Claude:

> Actualiza el proyecto con git pull y corre tools/setup.sh si cambiaron las dependencias.

## Si algo sale mal

- **Copia el error y pégaselo a Claude.** Casi siempre lo resuelve.
- Más soluciones en la sección *Problemas comunes* del [README](../README.md#6-problemas-comunes).
- **Windows:** instala WSL (Ubuntu) desde la Microsoft Store y sigue los pasos dentro de Ubuntu:
  - en lugar de Homebrew, usa `sudo apt install git curl`;
  - Claude Code se instala con el mismo comando;
  - la voz provisional de Apple no está disponible, así que graba tu voz.
