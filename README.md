# DS Flower Shop — Catálogo de flores

Catálogo estático preparado para GitHub Pages y conectado a Supabase.

## Contenido

- `index.html`: página principal del catálogo (entrada de GitHub Pages).
- `catalogoprincipal.html`: acceso alternativo al catálogo.
- `admin.html`: panel privado para administrar las flores.
- `config.js`: URL y clave publishable de Supabase.
- `supabase-client.js`: cliente JavaScript de Supabase.
- `styles.css`: estilos adaptables.
- `sql/supabase_setup.sql`: tablas, políticas RLS y bucket de imágenes.
- `static/`: coloca aquí `logo.jpeg`.

Este proyecto es únicamente un catálogo informativo. No incluye carrito,
compras, pagos, pedidos ni cuentas de clientes.

## 1. Preparar Supabase

1. Crea un proyecto en https://supabase.com/.
2. Abre **SQL Editor** y ejecuta todo el archivo `sql/supabase_setup.sql`.
3. En **Authentication > Users**, crea tu usuario administrador con correo y contraseña.
4. Copia el UUID del usuario recién creado.
5. En SQL Editor ejecuta (reemplaza el UUID):

```sql
insert into public.catalog_admins(user_id)
values ('PEGA_AQUI_EL_UUID')
on conflict do nothing;
```

6. En **Project Settings > API** (o **Connect**) copia la Project URL y la clave
   **publishable** (`sb_publishable_...`) o la clave `anon` heredada.

## 2. Configurar el proyecto

Edita `config.js` y reemplaza los valores de ejemplo:

```js
window.SUPABASE_URL = "https://TU-PROYECTO.supabase.co";
window.SUPABASE_PUBLISHABLE_KEY = "sb_publishable_TU_CLAVE";
```

No uses nunca `service_role` ni una clave `secret` en el repositorio o navegador.
La clave publishable/anon está diseñada para uso público; RLS restringe los
permisos reales. No desactives las políticas RLS.

Coloca tu logotipo en `static/logo.jpeg`.

## 3. Subirlo a GitHub

1. Entra a https://github.com/ y crea un repositorio nuevo.
2. Puedes llamarlo `DS-Flower-Shop`.
3. Sube el contenido de esta carpeta a la raíz del repositorio. Es importante
   que `index.html`, `admin.html`, `config.js`, `styles.css` y las demás carpetas
   queden en la raíz como aparecen aquí; no subas solamente el ZIP.
4. En GitHub abre **Settings > Pages**.
5. En **Build and deployment**, elige **Deploy from a branch**.
6. Selecciona la rama `main` y la carpeta `/(root)`, y guarda.
7. Espera a que GitHub Pages publique el sitio.

## 4. Direcciones

Para un repositorio llamado `DS-Flower-Shop`:

- Catálogo: `https://TU-USUARIO.github.io/DS-Flower-Shop/`
- Administración: `https://TU-USUARIO.github.io/DS-Flower-Shop/admin.html`

Si publicas el repositorio como `TU-USUARIO.github.io`, las direcciones serán
`https://TU-USUARIO.github.io/` y `https://TU-USUARIO.github.io/admin.html`.

## 5. Seguridad y mantenimiento

- El catálogo es público; las flores activas y las imágenes públicas se pueden ver.
- El panel `admin.html` no está enlazado desde el catálogo, pero ocultar su URL
  no es una medida de seguridad. La autenticación de Supabase y las políticas
  RLS protegen las operaciones administrativas.
- Solo el usuario cuyo UUID esté en `catalog_admins` podrá crear, editar,
  ocultar o eliminar flores y administrar imágenes.
- No publiques claves `service_role` o `secret`.
- Si cambias la URL o clave del proyecto, actualiza `config.js`.
- GitHub Pages aloja los archivos estáticos; Supabase guarda los datos y fotos.
- Para cambiar el catálogo no necesitas volver a subir el HTML: entra en
  `admin.html` y administra las flores.

## Documentación

- GitHub Pages: https://docs.github.com/pages
- Supabase JavaScript: https://supabase.com/docs/reference/javascript/installing
- Supabase RLS: https://supabase.com/docs/guides/database/postgres/row-level-security
- Supabase Storage: https://supabase.com/docs/guides/storage
