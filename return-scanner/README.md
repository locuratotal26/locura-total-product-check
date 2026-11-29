# LOCURA TOTAL RETURN SCANNER EUROPE — beta

Aplicación independiente en /return-scanner/. No reemplaza Product Check. Usa la misma cuenta autorizada de Supabase, tabla productos y almacenamiento privado locura-productos.

## Cómo probar
1. Servir el repositorio mediante HTTPS (o localhost) y abrir /return-scanner/index.html. GitHub muestra el código, no ejecuta la página.
2. Acceder con la cuenta existente. Escanear un código comercial con Chrome Android o fotografiar una etiqueta sin datos personales. La alternativa es una foto del artículo.
3. Revisar coincidencias, precio, estado físico y fotos. Solo marcar imágenes exactas y autorizadas.
4. Guardar borrador y comprobar que aparece en Product Check. No se publica en TikTok.

## Etiquetas y precios
- Escáner nativo y reconocimiento de texto mediante leer-etiqueta-devolucion, función nueva autorizada para el propietario. Reconoce los idiomas previstos; falta probar cada etiqueta real.
- LPN/FNSKU sin correspondencia no identifican por sí solos el artículo. Se acepta CSV exportado desde Excel o JSON. Encabezados: LPN, ASIN, EAN, nombre, marca, modelo. El listado queda local al navegador. No incluir datos personales.
- Ejemplo ficticio: LPN RR EJEMPLO;B0ABC12345; ;Producto ejemplo; ;
- Búsqueda europea por return-scanner-precios-europa: muestra enlaces y rangos orientativos cuando existen ofertas con fuentes; separa productos similares de coincidencias exactas. Omite precios no comprobados, incluidas monedas sin conversión verificada. No es una tasación.
- Las funciones nuevas reutilizan la clave de IA existente en servidor, con validación de JWT y propietario. Cada consulta puede consumir saldo de API. No se han modificado las funciones previas, tablas ni políticas.
- La cámara nativa depende del navegador. En otros navegadores usar foto o código manual.

## Validación
Se ha verificado sintaxis JS, correspondencia de IDs, clasificación de códigos y parser CSV con separadores y comillas; las funciones nuevas figuran activas en Supabase. No se han usado credenciales del usuario ni creado fichas de prueba en producción. Falta probar cámara, OCR, búsqueda real, permisos de guardado y rendimiento con paquetes reales.

## Limitaciones
No se puede identificar cualquier LPN sin un listado. La selección de fotos candidatas es automática, pero su confirmación se mantiene manual por identidad y derechos de uso. No hay publicación ni inicio de pujas: botón desactivado hasta verificar permisos/API de TikTok. No se garantiza 10–20 segundos. No se ha comprobado la configuración de GitHub Pages.
