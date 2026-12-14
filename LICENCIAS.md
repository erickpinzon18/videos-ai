# Licencias

## De este proyecto
| Qué | Licencia |
|---|---|
| Código (`src/`, `tools/`, `.claude/`, configuración) | [MIT](LICENSE): úsalo, modifícalo y compártelo, también comercialmente, conservando el aviso de copyright. |
| Contenido de los ejemplos (`episodes/demo`, `episodes/apendicitis`: guiones, textos de post, videos generados) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.es): puedes reutilizarlo citando la fuente. |
| Efectos y música de `public/sfx` y `public/music/ambient-pad.wav` | Sintetizados con `tools/make-sfx.sh` y `tools/make-music.sh`. Son parte del proyecto (MIT), sin derechos de terceros. |

Los videos que **tú** crees con este motor son tuyos, pero revisa las condiciones de terceros de abajo.

## De terceros (importante)
| Componente | Licencia | Qué implica para ti |
|---|---|---|
| [Remotion](https://www.remotion.dev/license) | Remotion License | **Gratis** para personas, organizaciones con fines de lucro de **hasta 3 empleados**, ONG y evaluación, incluso con uso comercial. **Clínicas, hospitales o empresas de 4 o más empleados necesitan una [Company License](https://www.remotion.pro)**. |
| Voces del sistema de macOS (`say`, `tools/voz-apple.sh`) | Licencia de macOS | Apple permite usarlas para contenido **personal y no comercial**. Si vas a monetizar o publicar como marca, **graba tu voz** (`tools/importar-voz.sh`). |
| three.js, React Three Fiber, drei, @react-three/postprocessing, React | MIT | Libre. |
| postprocessing | Zlib | Libre. |
| whisper.cpp y modelo Whisper large-v3-turbo | MIT | Libre. Corre en tu equipo: tu voz no se envía a ningún servidor. |
| Fuente Montserrat (Google Fonts) | SIL Open Font License 1.1 | Libre, incluso comercial. |
| PubMed (NCBI E-utilities) | Términos de uso de NCBI | Los resúmenes pertenecen a las revistas. `evidence.md` guarda extractos cortos para tu revisión; en el post cita por PMID y enlace, sin copiar resúmenes completos. |
| PubChem | Datos de dominio público (NCBI) | Libre; se agradece citar PubChem. |
| Música o modelos 3D que agregues | La de cada uno | Anótala en `public/music/CREDITS.md` o `public/models/CREDITS.md`. No uses canciones comerciales sin permiso. En TikTok o Instagram puedes poner música con licencia de la plataforma al publicar `video-sin-audio.mp4`. |

## Aviso médico
Este proyecto es una herramienta para crear material de **divulgación**. No es un dispositivo médico ni da consejo médico. La responsabilidad del contenido publicado es de quien lo publica.
