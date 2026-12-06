# 🍣 Sushimetro — Landing Page

Landing page estática de **Sushimetro**, publicada con GitHub Pages (rama `master`) en [https://sushimetro.app/](https://sushimetro.app/).

## 📂 Estructura

```
├── index.html                 # Landing principal
├── privacy-policy.html        # Política de privacidad
├── delete-account.html        # Eliminación de cuenta
├── 404.html                   # Página no encontrada
├── robots.txt
├── sitemap.xml
├── CNAME                      # sushimetro.app
├── .nojekyll                  # que GitHub Pages sirva app/_expo tal cual (ver «App web»)
├── app/                       # app web (export de Expo, no se edita a mano)
├── wrapped/                   # «Tu año en sushi»: resumen anual con la cuenta de Google (ver abajo)
├── assets/
│   ├── favicon.png
│   ├── icon-96.png
│   ├── icon-256.png
│   ├── og-1200x630.png               # imagen para redes (og:image / twitter:image), 1200×630
│   ├── og-wrapped.png                # la de /wrapped/ (sin año: no hay que rehacerla cada diciembre)
│   ├── og-image.png                  # imagen anterior; la siguen usando los JSON-LD del blog
│   ├── screenshot-counter-clean.png  # contador sin el aviso de iniciar sesión (inicio y galería)
│   ├── screenshot-counter-new.png    # captura original con ese aviso, ya no enlazada
│   ├── screenshot-stats-new.png
│   ├── screenshot-achievements-new.png
│   ├── screenshot-counter.jpeg        # captura anterior, no enlazada
│   ├── screenshot-stats.jpeg
│   ├── screenshot-achievements.jpeg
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
   `gh release create apk-v1.2.1 sushimetro.apk -R jagcweb/sushimetro-landing --title "Sushimetro v1.2.1" --notes-file notas.md --latest`
3. Cambia el número de versión que se ve en `index.html` (busca `1.2.1`).

Quien instaló la app desde Google Play no puede instalar el APK encima (cada una va firmada con una clave distinta), y al revés tampoco: hay que desinstalar antes. Entre APKs de esta web sí se puede actualizar encima, porque todos salen de la misma clave de EAS.

## 🌐 App web (`/app/`)

`https://sushimetro.app/app/` es la misma app de Android exportada para el navegador (Expo + react-native-web): inicio de sesión con Google, contador, historial, estadísticas, logros, perfil y grupos. Sirve también en iPhone y en el ordenador, sin instalar nada. La carpeta `app/` **no se edita a mano**: es la salida de `npm run build:web` del proyecto de la app.

Para actualizarla:

```bash
# Desde la carpeta del proyecto "Sushi Counter"
npm run build:web          # genera dist-web/ con las rutas bajo /app/
```

1. Borra el contenido de `app/` en este repo y copia dentro el de `dist-web/` (los nombres de los bundles cambian en cada build, así que no basta con copiar encima).
2. Sube los cambios con un PR y mergéalo; Pages publica en uno o dos minutos.

Notas:

- **`.nojekyll`** tiene que seguir en la raíz. Sin él, Jekyll ignora las carpetas que empiezan por `_` (`app/_expo`, donde está el JavaScript) y `node_modules` (las fuentes de los iconos), y la app sale en blanco.
- **Inicio de sesión**: `sushimetro.app` tiene que estar en Firebase › Authentication › Settings › Authorized domains del proyecto `sushi-counter1`. Si no, la ventana de Google se cierra y la app avisa de que no se puede iniciar sesión.
- **Mismos datos que el móvil**: usa el mismo Firebase y las mismas reglas de Firestore que la app de Android, así que una cuenta ve lo mismo en los dos sitios.
- Detalles de la versión web (qué cambia respecto a Android) en `LANZAMIENTO.md` del proyecto de la app.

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

Notas:

- **El año**: en diciembre, el que está en curso; de enero a noviembre, el anterior. Con `?anio=2025` se ve otro (de 2020 en adelante).
- **Privacidad**: el resumen se calcula en el navegador con las visitas de la cuenta (las reglas de Firestore solo dejan leer las propias) y no se guarda en ningún sitio.
- **Enlace en la portada**: el trozo de tique encima del titular (`.hero-wrapped` en `index.html`). Un script de dos líneas le pone el año con la misma regla, así que tampoco hay que tocarlo.
- **Misma sesión que `/app/`**: mismo proyecto de Firebase, misma clave y misma persistencia, así que quien ya entró en la app web entra aquí directamente. También necesita `sushimetro.app` en los dominios autorizados de Firebase.
- **Si cambian los rangos, los niveles o los cálculos en la app** (`src/constants/rankings.js`, `xp.js`, `streaks.js`, `restaurants.js`, `resumen.js`, `comparisons.js`, `limits.js`), hay que copiar el cambio en `wrapped/resumen.js`.
- **Cada diciembre**: la página ya pone el año sola, pero el texto fijo de `wrapped/index.html` (`<title>`, `og:title`, JSON-LD y miga de pan) dice «2026» para buscadores y redes. Cámbialo al año nuevo y actualiza el `lastmod` de `/wrapped/` en `sitemap.xml`.

## ✏️ Actualizar contenido

Todo el texto, paleta de colores y datos de ranking están escritos directamente en `index.html` (no hay build ni dependencias):

- **Colores / tema**: variables CSS en `:root` al inicio del `<style>` (paleta calcada de `src/constants/theme.js` del proyecto principal).
- **Progresión** (`#progresion`): rango, nivel, misiones y ranking en pestañas. Cada panel tiene su id (`#rango`, `#nivel`, `#misiones`, `#ranking`) y un enlace con ese ancla abre su pestaña.
- **Ranking de ejemplo**: pestaña Ranking (`.lb-card`), con nombres inventados y marcado como ejemplo.
- **Capturas de pantalla**: sección `.screens`.
- **«¿Sabías que...?»**: lista `FACTS` del script principal; los datos salen de `src/constants/comparisons.js` de la app (30 g, 8 cm de largo y 3 cm de alto por pieza).
- **Invitaciones a grupos**: `?grupo=CODIGO` (6 caracteres del alfabeto de la app: letras y números sin I, O, 0 ni 1) muestra arriba un aviso que se puede cerrar, con el código, un botón para copiarlo, los pasos para unirse y un enlace a la guía de instalación (`#invitacion`). Con un código no válido no aparece nada.
- **Email de contacto**: `hola@jagcweb.es` (footer y `privacy-policy.html`).

## 🚀 Publicar la landing

Al ser HTML/CSS puro sin build, puedes desplegarla tal cual en cualquier hosting estático:

- **Netlify / Vercel**: arrastra la carpeta o conéctala a un repo.
- **GitHub Pages**: sube el contenido a un repo y activa Pages.
- **Hosting propio**: sube la carpeta completa por FTP/SFTP.

Solo asegúrate de subir también las carpetas `assets/` y `app/` junto con `index.html` y `privacy-policy.html`. El APK se sirve aparte, desde GitHub Releases (ver sección anterior).
