# Daiana Layos Apparel

Tienda Next.js con catálogo, carrito, solicitudes de pedido y panel de administración.

## Ejecutar

```bash
npm install
npm run dev
```

Abre `http://localhost:3000` para la tienda y `http://localhost:3000/admin` para administrar. El archivo `.env` local contiene una contraseña de administración generada para este entorno; cámbiala antes de publicar. No compartas ni subas `.env` al repositorio.

## Datos y operación

El catálogo inicial contiene seis piezas, precios, descripciones, tallas y fotos extraídas del catálogo 2025. Las solicitudes llegan al panel como **Nuevo**. El subtotal no incluye envío ni personalizaciones y no representa un pago recibido. Confirma estos detalles con la clienta por WhatsApp y actualiza el estado del pedido en el panel.

- En desarrollo, si PostgreSQL no está disponible, se usa `data/store.json` en el equipo local. Este archivo se crea al guardar el primer cambio y está ignorado por Git.
- En producción, `DATABASE_URL` es obligatorio. La aplicación crea `StoreState` si falta y guarda el estado de forma atómica en PostgreSQL. También hay una migración equivalente en `prisma/migrations`.
- Las seis fotos originales se conservan en `public/catalog` como respaldo. El catálogo activo en Neon usa Vercel Blob. El almacén conectado es privado: la tienda sirve las imágenes desde `/api/images`, y el token `BLOB_READ_WRITE_TOKEN` permanece en el servidor. El formulario del admin acepta JPG, PNG o WebP de hasta 4 MB para respetar el límite de las funciones de Vercel. Sin el token, solo en desarrollo se guardan en `public/uploads`; no sirven como almacenamiento persistente en producción.
- Configura `ADMIN_PASSWORD` y `ADMIN_SESSION_SECRET` en el entorno de producción. El acceso usa una cookie firmada de 12 horas.

La configuración de Prisma previa y sus tablas de productos y pedidos se conserva, pero esta implementación usa `StoreState` para que el catálogo, los ajustes y las solicitudes compartan una sola fuente de datos. Antes de integrar pagos, hay que definir pasarela, impuestos, política de envíos y confirmación de inventario.
