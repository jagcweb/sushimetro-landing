# 🍣 Sushimetro — Landing Page

Landing page estática de **Sushimetro**, publicada con GitHub Pages (rama `master`) en [https://sushimetro.app/](https://sushimetro.app/).

## 📂 Estructura

```
├── index.html                 # Portada en español
├── en/index.html              # Portada en inglés (ver «Idiomas»)
├── contador-de-sushi/         # contador web (index.html, contador.css y contador.js)
├── calculadora-de-sushi/      # calculadora: piezas por persona y buffet rentable (index.html, calculadora.css y .js)
├── en/sushi-counter/          # el contador en inglés (mismo contador.js y contador.css)
├── en/sushi-calculator/       # la calculadora en inglés (mismo calculadora.js y calculadora.css)
├── blog/                      # artículos, solo en español
├── privacy-policy.html        # Política de privacidad
├── delete-account.html        # Eliminación de cuenta
├── 404.html                   # Página no encontrada
├── favicon.ico                # icono en la raíz (16, 32 y 48 px) para quien lo busca ahí
├── apple-touch-icon.png       # icono de iPhone y iPad (180 × 180)
├── robots.txt
├── sitemap.xml
├── CNAME                      # sushimetro.app
├── .nojekyll                  # ya no hace falta (no queda ninguna carpeta que empiece por _), pero no molesta
├── app/index.html             # aviso noindex que redirige a / (la app web se retiró, ver «App web (retirada)»)
├── auth/index.html            # vuelta del inicio de sesión de Google de la app de Android (ver abajo)
├── wrapped/                   # «Tu año en sushi»: resumen anual con la cuenta de Google (ver abajo)
├── assets/
│   ├── favicon.png
│   ├── icon-96.png
│   ├── icon-256.png
│   ├── og-image.png                  # el icono en 512 × 512; lo usan los JSON-LD del blog
│   ├── og-wrapped.png                # la de /wrapped/ (sin año: no hay que rehacerla cada diciembre)
│   ├── es/                           # portada en español (y redes del blog y del contador)
│   │   ├── og.png                    # imagen para redes (og:image / twitter:image), 1200 × 630
│   │   ├── screenshot-counter.png    # capturas reales de la app (1.2.5), 585 × 1266, sin marco
│   │   ├── *.webp                    # las que carga la portada; los PNG son los originales
│   │   ├── screenshot-stats.png
│   │   └── screenshot-history.png
│   ├── en/                           # lo mismo en inglés, para /en/
│   ├── sitio.css                     # estilos de las páginas interiores
│   └── consentimiento.js             # aviso de cookies de las páginas interiores
└── README.md
```

## 📲 Publicar el APK de descarga

Desde diciembre de 2026, los botones «Descargar» de la portada (menú, hero y `#descargar`) abren primero la guía para entrar como tester en la beta de Google Play (el modal `#beta`): hacen falta 12 testers durante 14 días para publicar en Play, y las instalaciones del APK no cuentan. El APK queda como alternativa: un enlace en el hero, otro en `#descargar` y otro dentro del modal. El APK **no vive en este repo** (supera el límite de 100 MB de GitHub para archivos normales): se publica como asset de un **GitHub Release** de este repositorio, que es público (el de la app es privado y sus releases no se pueden descargar sin sesión).

Los enlaces usan la URL de «la última release», así que **no hay que tocarlos al sacar versión**:

```
https://github.com/jagcweb/sushimetro-landing/releases/latest/download/sushimetro.apk
```

La app (compilación `preview`, la del APK) usa esa misma URL para su aviso de actualización.

Para publicar una nueva versión del APK:

```bash
# Desde la carpeta del proyecto "Sushi Counter"
eas build --platform android --profile preview
```

1. Descarga el `.apk` generado y renómbralo a `sushimetro.apk` (tiene que llamarse así).
2. Crea la release con un tag nuevo, marcada como la última:
   `gh release create apk-v1.2.4 sushimetro.apk -R jagcweb/sushimetro-landing --title "Sushimetro v1.2.4" --notes-file notas.md --latest`
3. Cambia el número de versión que se ve en las dos portadas, `index.html` y `en/index.html` (busca `1.2.4`).

Quien instaló la app desde Google Play no puede instalar el APK encima (cada una va firmada con una clave distinta), y al revés tampoco: hay que desinstalar antes. Entre APKs de esta web sí se puede actualizar encima, porque todos salen de la misma clave de EAS.

## 🌐 App web (retirada)

La versión web de la app que se servía en `/app/` (export de Expo) **se retiró el 14-dic-2026** tras una revisión de seguridad: solo queda la app de Android. `app/index.html` es ahora una página `noindex` que redirige a `/` y enlaza a Google Play; ninguna página de la web enlaza a `/app/` y ya no está en `sitemap.xml`.

- `auth/index.html`: vuelta del inicio de sesión de Google de la app de Android (pasa el token a sushi-counter:// y nada más; tiene que estar en las URI de redirección autorizadas del cliente web de OAuth). No borrar.

## 🧾 Tu año en sushi (`/wrapped/`)

`https://sushimetro.app/wrapped/` es el resumen del año de cada usuario. Entra con la misma cuenta de Google que usa en la app y ve sus estadísticas como una historia a pantalla completa: piezas, visitas, mejor visita, mes y día favoritos, restaurante, gasto, racha, rango, puesto en el ranking y perfil. Al final sale «la cuenta» del año, un tique que se puede compartir o guardar como imagen (1080 × 1920). Sin sesión se puede ver un ejemplo con datos inventados.

| Archivo | Qué hace |
|---|---|
| `index.html` | La página (sin build, como el blog) |
| `wrapped.css` | Estilos de la página, del tique y de la historia |
| `wrapped.js` | Sesión, estados del panel y lectura de los datos |
| `firebase.js` | SDK web de Firebase desde gstatic: inicio de sesión con Google, visitas (`sushi_logs`), resumen público (`user_stats`) y los dos recuentos del ranking |
| `resumen.js` | Cálculo del resumen. Copia de la lógica de la app: rangos, títulos de nivel, rachas por semana, restaurantes y comparaciones |
| `historia.js` | Las diapositivas y el reproductor (toques, flechas, pausa, atrás) |
| `tarjeta.js` | La cuenta: filas del tique e imagen para compartir |
| `ejemplo.js` | Historial inventado para «Ver un ejemplo» |
| `i18n.js` | Idioma (español o inglés), diccionario inglés y formatos de números, precios y fechas |

Notas:

- **Solo en diciembre**: del 1 al 31 de diciembre (con la hora del navegador) enseña el año en curso; con `?anio=2025` se ve otro (de 2020 en adelante). Del 1 de enero al 30 de noviembre, la página dice «El resumen de 2026 se cerró el 31 de diciembre. Vuelve el 1 de diciembre con tu 2027…», con un botón para descargar la app, y no carga la sesión ni el ejemplo (`isWrappedOpen` en `resumen.js`). No hay que tocar nada el 1 de enero.
- **Idiomas**: la página está en español y en inglés, en la misma dirección. El idioma sale de `?lang=es|en` (que se guarda), de `localStorage` `sushimetro_lang` (la misma clave que la portada) o, si no hay nada guardado, del navegador, como en la app. El selector ES/EN guarda la elección y recarga.
  - Los textos se escriben en español y pasan por `t('texto en español')`, que busca su traducción en el diccionario `EN` de `i18n.js`. **Cada texto nuevo necesita su clave en `EN`**; si falta, sale en español.
  - El HTML se queda en español para buscadores, redes y quien no tenga JavaScript (`<title>`, `og`, JSON-LD); lo que lleva `data-i18n` se traduce al cargar.
  - Números, fechas y precios salen de los formatos de `i18n.js`: «1.234,5» y «15,90 €» en español; en inglés, «1,234.5» y el símbolo de la moneda delante según el país del navegador ($, £…; € si no se sabe).
  - Rangos, títulos de nivel, rachas y logros copian el inglés de la app (`src/i18n/en/`): si cambian allí, hay que cambiarlos también en `EN`. Shogun, Itamae y Sushi God no se traducen.
- **Privacidad**: el resumen se calcula en el navegador con las visitas de la cuenta (las reglas de Firestore solo dejan leer las propias) y no se guarda en ningún sitio.
- **Enlace en la portada**: el trozo de tique encima del titular (`.hero-wrapped` en `index.html` y `en/index.html`). Está escondido (`hidden`) y un script corto lo enseña solo en diciembre, con el año en curso: la misma regla que `/wrapped/`, así que tampoco hay que tocarlo.
- **Enlace desde la app** (desde la 1.2.4): en diciembre, el resumen del año de la app tiene «Ver tu año como historia», que abre `/wrapped/?lang=es|en` con el idioma de la app. La regla de diciembre está copiada allí (`isYearStoryOpen` en `src/constants/resumen.js` de la app): si cambian la regla, la dirección o `?lang`, hay que cambiarlos también en la app.
- **Mismo proyecto de Firebase que la app** (la configuración web de `src/services/firebase.web.js`), con su propio inicio de sesión con Google. Necesita `sushimetro.app` en los dominios autorizados de Firebase.
- **Si cambian los rangos, los niveles o los cálculos en la app** (`src/constants/rankings.js`, `xp.js`, `streaks.js`, `restaurants.js`, `resumen.js`, `comparisons.js`, `limits.js`), hay que copiar el cambio en `wrapped/resumen.js`.
- **Cada diciembre**: la página ya pone el año sola, pero el texto fijo de `wrapped/index.html` (`<title>`, `og:title`, JSON-LD y miga de pan) dice «2026» para buscadores y redes. Cámbialo al año nuevo y actualiza el `lastmod` de `/wrapped/` en `sitemap.xml`.

## 🌍 Idiomas

- **La portada está en español (`/`) y en inglés (`/en/`)**. Son dos HTML completos, así que **cualquier cambio de la portada hay que hacerlo en los dos**: textos, estilos, scripts y número de versión.
- **No se redirige según el idioma**, para que los buscadores vean e indexen las dos. Las dos páginas y `sitemap.xml` llevan `hreflang` (`es` → `/`, `en` → `/en/`, `x-default` → `/en/`). En su lugar:
  - el selector EN/ES del menú lleva a la otra versión y conserva la consulta y el ancla (`?grupo=…`, `#beta`);
  - si el navegador pide el otro idioma y no hay nada elegido, sale un aviso arriba («Sushimetro is also in English» / «Sushimetro también está en español»).
  La elección (selector, aviso o su ×) se guarda en `localStorage` con la clave `sushimetro_lang`, la misma de `/wrapped/`. El idioma se detecta como en la app (`detectDeviceLanguage`): el primero del navegador que sea español o inglés, o un país de habla hispana; si nada coincide, inglés, y sin datos, español.
- **Capturas e imagen para redes, por idioma**, en `assets/es/` y `assets/en/`. Las capturas son de la app de verdad (la web exportada, con un historial de ejemplo), no imágenes generadas.
- **`/wrapped/`** también está en los dos idiomas, en la misma dirección: ver «Tu año en sushi».
- **El contador y la calculadora** tienen una página por idioma (`/contador-de-sushi/` y `/en/sushi-counter/`; `/calculadora-de-sushi/` y `/en/sushi-calculator/`) y comparten script: `contador.js`, `calculadora.js` y `assets/consentimiento.js` sacan el idioma del `lang` de la página.
- **Solo en español**: el blog, la política de privacidad y la eliminación de cuenta. El pie de `/en/` enlaza a la política con «(in Spanish)» y no enlaza al blog.

## 🔎 Buscadores

- **Google busca «contador de sushi»** y premia la página que cuenta ahí mismo. Por eso la portada, el blog y el pie enlazan a `/contador-de-sushi/`: no quites esos enlaces, que hasta el 26-dic-2026 Google no la había visitado nunca.
- **Capturas en WebP**: la portada carga los `.webp` de `assets/es/`, `assets/en/`, `assets/rangos/` y `assets/nigiri.webp`. Al cambiar un PNG, rehaz su WebP (calidad 90) y sube el `?v=`: `python -c "from PIL import Image; Image.open('a.png').save('a.webp', quality=90, method=6)"`. `/wrapped/` y las imágenes para redes siguen en PNG.
- **`sitemap.xml`**: pon en `lastmod` la fecha del último cambio de contenido, y añade ahí cada página nueva con su `hreflang` si está en los dos idiomas.
- **La calculadora** usa las cifras orientativas del artículo «¿Cuántas piezas de sushi se comen en un buffet libre?»: si cambian en uno, cámbialas en el otro (`RANGOS` en `calculadora.js`).
- **FAQ**: el texto de cada pregunta está dos veces, en la página y en su JSON-LD. Tienen que decir lo mismo.

## 🖼️ Iconos

- Todas las páginas enlazan `assets/favicon.png?v=2` y `apple-touch-icon.png`. El `?v=2` es para que los navegadores que tenían guardado el icono anterior pidan el nuevo. **Si se vuelve a cambiar el icono, súbelo a `?v=3` en todas las páginas**, también en `wrapped/`.
- `favicon.ico` y `apple-touch-icon.png` están en la raíz porque hay navegadores, buscadores y lectores de enlaces que los piden ahí aunque la página diga otra cosa.

## ✏️ Actualizar contenido

Todo el texto, paleta de colores y datos de ranking están escritos directamente en `index.html` y en su versión en inglés, `en/index.html` (no hay build ni dependencias):

- **Colores / tema**: variables CSS en `:root` al inicio del `<style>` (paleta calcada de `src/constants/theme.js` del proyecto principal).
- **Progresión** (`#progresion`): rango, nivel, misiones y ranking en pestañas. Cada panel tiene su id (`#rango`, `#nivel`, `#misiones`, `#ranking`) y un enlace con ese ancla abre su pestaña.
- **Ranking de ejemplo**: pestaña Ranking (`.lb-card`), con nombres inventados y marcado como ejemplo.
- **Capturas de pantalla**: sección `.screens`; las imágenes, en `assets/es/` y `assets/en/` (ver «Idiomas»).
- **«¿Sabías que...?»**: lista `FACTS` del script principal; los datos salen de `src/constants/comparisons.js` de la app (30 g, 8 cm de largo y 3 cm de alto por pieza).
- **Invitaciones a grupos**: `?grupo=CODIGO` (6 caracteres del alfabeto de la app: letras y números sin I, O, 0 ni 1) muestra arriba un aviso que se puede cerrar, con el código, un botón para copiarlo, los pasos para unirse y un enlace a la guía de instalación (`#invitacion`). Con un código no válido no aparece nada.
- **Email de contacto**: `hola@jagcweb.es` (footer y `privacy-policy.html`).

## 🚀 Publicar la landing

Al ser HTML/CSS puro sin build, puedes desplegarla tal cual en cualquier hosting estático:

- **Netlify / Vercel**: arrastra la carpeta o conéctala a un repo.
- **GitHub Pages**: sube el contenido a un repo y activa Pages.
- **Hosting propio**: sube la carpeta completa por FTP/SFTP.

Solo asegúrate de subir también las carpetas `assets/`, `en/`, `app/` y `auth/` y los iconos de la raíz junto con `index.html` y `privacy-policy.html`. El APK se sirve aparte, desde GitHub Releases (ver sección anterior).
