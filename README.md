# Daiana Layos Apparel

Tienda Next.js con catálogo, carrito, solicitudes de pedido y panel de administración.

## Ejecutar

```bash
npm install
npm run dev
```

Abre `http://localhost:3000` para la portada y `http://localhost:3000/admin` para administrar. La colección completa está en `/coleccion`, la historia de la marca en `/nuestra-esencia` y la guía interactiva en `/guia-de-tallas`. El archivo `.env` local contiene una contraseña de administración generada para este entorno; cámbiala antes de publicar. No compartas ni subas `.env` al repositorio.

## Datos y operación

El catálogo inicial contiene seis piezas, precios, descripciones, tallas y fotos extraídas del catálogo 2025. Las solicitudes llegan al panel como **Nuevo**. El subtotal no incluye envío ni personalizaciones y no representa un pago recibido. Confirma estos detalles con la clienta por WhatsApp y actualiza el estado del pedido en el panel.

La portada muestra tres piezas destacadas; el admin controla cuáles se destacan y cuáles están visibles. La guía de tallas usa los rangos de busto del catálogo para sugerir una talla de referencia y muestra, con una figura de puntos giratoria, cómo medir busto, cintura y cadera. Para cintura, cadera o valores fuera de los rangos publicados, la clienta debe confirmar el ajuste por WhatsApp.

- En desarrollo, si PostgreSQL no está disponible, se usa `data/store.json` en el equipo local. Este archivo se crea al guardar el primer cambio y está ignorado por Git.
- En producción, `DATABASE_URL` es obligatorio. La aplicación crea `StoreState` si falta y guarda el estado de forma atómica en Neon PostgreSQL mediante el cliente `postgres`.
- Las seis fotos originales se conservan en `public/catalog` como respaldo. El catálogo activo en Neon usa Vercel Blob. El almacén conectado es privado: la tienda sirve las imágenes desde `/api/images`, y el token `BLOB_READ_WRITE_TOKEN` permanece en el servidor. El formulario del admin acepta JPG, PNG o WebP de hasta 4 MB para respetar el límite de las funciones de Vercel. Sin el token, solo en desarrollo se guardan en `public/uploads`; no sirven como almacenamiento persistente en producción.
- Configura `ADMIN_PASSWORD` y `ADMIN_SESSION_SECRET` en el entorno de producción. El acceso usa una cookie firmada de 12 horas.

Prisma no es necesario para esta implementación. El panel guarda catálogo, pedidos y ajustes visuales en el registro `StoreState` de Neon. En **Sitio y ajustes** puedes editar los colores del fondo, texto y acento, además de la intensidad y el contraste de las sombras neumórficas. La vista previa muestra el contraste del texto; el panel exige al menos 4.5:1 antes de guardar. Antes de integrar pagos, hay que definir pasarela, impuestos, política de envíos y confirmación de inventario.
