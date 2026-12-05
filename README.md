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
├── assets/
│   ├── favicon.png
│   ├── icon-96.png
│   ├── icon-256.png
│   ├── og-1200x630.png               # imagen para redes (og:image / twitter:image), 1200×630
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

Desde la 1.2.0, el botón «Descargar» de la portada (hero y `#descargar`) baja directamente el APK, y debajo sigue la guía para entrar como tester en la beta de Google Play (`#beta`). El APK **no vive en este repo** (supera el límite de 100 MB de GitHub para archivos normales): se publica como asset de un **GitHub Release** de este repositorio, que es público (el de la app es privado y sus releases no se pueden descargar sin sesión).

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
