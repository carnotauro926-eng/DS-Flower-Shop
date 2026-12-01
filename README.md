# DS Flower Shop — proyecto completo

Proyecto web responsive de catálogo de flores con registro/inicio de sesión, perfil de cliente, administrador, carrito y pedidos. SQLite guarda usuarios, productos, pedidos y detalle de pedidos.

## Requisitos
- Windows/macOS/Linux
- Node.js (versión LTS recomendada) y npm

## Instalación y ejecución
1. Descomprime el ZIP.
2. Abre la carpeta `DS_Flower_Shop_Proyecto`.
3. En esa carpeta abre una terminal.
4. Ejecuta:
   ```bash
   npm install
   npm start
   ```
5. Visita `http://localhost:3000`.

## Acceso administrador de demostración
- Correo: `admin@dsflower.local`
- Contraseña: `Admin1234!`

**Antes de usar en producción:** cambiar contraseña y correo del administrador, SESSION_SECRET, utilizar HTTPS, un almacén de sesiones persistente, respaldos, políticas de privacidad y términos, protección CSRF, validación adicional, y revisar configuración de seguridad. El acceso de demostración no debe usarse en una tienda pública tal cual.

## Funciones
- Diseño responsive para móvil, tablet y escritorio.
- Catálogo, filtros por categoría y existencias.
- Carrito guardado localmente en el navegador.
- Cuenta de cliente: registro, inicio de sesión y consulta de pedidos.
- Administrador: estadísticas, gestión de productos (agregar/editar/retirar), seguimiento y cambios de estado de pedidos.
- SQLite: `flower_shop.db` se crea automáticamente.
- Pedido con dirección, notas y opción de pago al recibir o coordinar transferencia.

## Pagos con tarjeta
El proyecto **no recopila datos de tarjetas** ni simula una transacción bancaria real. Para aceptar tarjetas de manera real, el comercio deberá contratar/configurar una pasarela (por ejemplo, Stripe, Mercado Pago u otra disponible), habilitar sus métodos de pago y cumplir sus requisitos fiscales, legales, de seguridad y de cuenta. La integración requiere credenciales y un flujo de servidor, no se deben guardar números de tarjeta ni CVV en SQLite. No publiques este sitio hasta que la configuración y seguridad hayan sido revisadas.

## Datos de muestra y contacto
El catálogo arranca con seis ejemplos. Imágenes de muestra requieren internet. Cambia teléfono, email, redes y contenido desde `public/index.html` antes de publicar.
