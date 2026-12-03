# ¿Prisma? ¡Quieto ahí!

La ruta del montaje es `/?config=prisma`. El máster descargado de la toma elegida de Suno está en `public/assets/prisma/master.m4a`. Los pies ingleses y los tiempos de palabra se guardan en `src/data/prismaLyrics.json`. La duración del audio es de 116,52 segundos.

El montaje anima capturas renderizadas por el Storybook oficial de Prisma Design System. Las historias y los estados capturados están en `capture-stories.mjs`, que admite el ejecutable de Chromium en `PRISMA_CHROME` y la ubicación del módulo Playwright en `PRISMA_PLAYWRIGHT`. Las banderas parten de los originales de ese mismo repositorio. `node scripts/assets/prisma/build-flags.mjs /ruta/a/prisma-design-system` genera sus capas raster. `python3 scripts/assets/prisma/build-beats.py` requiere FFmpeg y genera la envolvente a partir del máster.

## Dirección de arte

El Storybook es el escenario. El árbol, el canvas y el panel de reproducción forman parte de la puesta en escena. La letra aparece como variantes del propio panel, con castellano activado palabra por palabra y traducción inglesa debajo.

Se usó ImageGen para las poses de Frontie, con la imagen de la playa como referencia de identidad. Los prompts pidieron animación editorial de color plano, una cresta arcoíris visible, ojos ámbar y una chaqueta oscura con ribete lila. Se generaron por separado las poses de alcance, primer plano, acecho, caída, sonrisa asomada, águila ofendida y advertencia con la pata levantada. `build-storybook-art.mjs` prepara las poses raster y separa el antebrazo del cuerpo. `build-eagle.mjs` prepara el cuerpo y las alas del águila en tres capas. Las ilustraciones y la utilería que carga el montaje están en `public/assets/prisma/`. La portada está en `public/assets/covers-art/prisma.webp`.

Las historias de HighlightedCard aportan sus estados de advertencia, éxito e información. También se capturan los estados de Tabs, FieldLabel, Badge, Chip, Button, MessageBox, Switch, HistogramSlider y Accordion. Los rótulos especializados se aplican al texto del ejemplar durante la captura. `build-glyphs.mjs` genera los iconos raster a partir del mismo checkout de Prisma.

Para reproducir la envolvente de la voz usada en esta versión, separe el máster con HTDemucs y pase el WAV alineado a `build-beats.py --vocals /ruta/vocals.wav`. La única fuente de reproducción sigue siendo el máster descargado.

Con el mismo WAV de voz aislada se puede ejecutar `python3 scripts/assets/prisma/build-voice.py /ruta/vocals.wav` para regenerar `voice.bin`. La apertura de la boca interpola esa envolvente a 100 Hz. En `prismaLyrics.json`, `spokenEnd` marca el final medido de la voz de cada frase y `end` conserva el límite de lectura del subtítulo.
