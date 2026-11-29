# LOCURA TOTAL RETURN SCANNER EUROPE

Primera versión de prueba, aislada en la rama return-scanner-europe. No sustituye a Product Check ni modifica su página original.

## Cómo probar
- Servir la carpeta del repositorio mediante HTTPS (o localhost para desarrollo); abrir return-scanner/index.html desde un navegador compatible. GitHub muestra el código, no ejecuta esta página.
- Entrar con la cuenta autorizada existente de Product Check. Se usa la misma tabla productos, el almacenamiento privado locura-productos y las funciones analizar-producto, buscar-producto-web, buscar-imagenes e importar-foto-web. No se han cambiado políticas de acceso, tablas ni funciones desplegadas.
- Escanear un GTIN (EAN/UPC) o ASIN, o escribirlo. Los códigos internos requieren una correspondencia. La foto alternativa es del producto, no de una etiqueta de envío con datos personales.
- Revisar las fuentes y los datos, confirmar únicamente las fotografías exactas y autorizadas, comprobar el estado físico y guardar como borrador. Las fotos confirmadas se guardan en el almacenamiento privado existente.
- Verificar que el borrador aparece en Product Check. No se publica en TikTok.

## Listado del proveedor
Ejemplo ficticio de JSON: [{"lpn":"LPN RR EJEMPLO","asin":"B0ABC12345","ean":"","name":"Producto de ejemplo","brand":"","model":""}].
No es un listado real. El archivo se almacena en el navegador; no incluir información personal. El sistema no puede deducir el contenido de un LPN desconocido. Las correspondencias ambiguas no se aceptan automáticamente.

## Pruebas realizadas
Sintaxis de scanner.js validada; identificadores HTML referenciados presentes. Pruebas de clasificación: GTIN válido e inválido, LPN, ASIN, FNSKU, y URL no reconocida. Esquema y políticas de las tablas y almacenamiento existentes inspeccionados sin cambiar datos. No se ha iniciado sesión como el usuario ni creado registros reales.

## Pendiente
Prueba de cámara y guardado autenticado en móvil y ordenador. OCR de texto impreso de etiquetas multilingües y correspondencias reales de proveedores, importación CSV/Excel y sincronización del listado entre dispositivos. La búsqueda existente responde en español y devuelve referencias de precio en euros cuando verifica la identidad; aún no realiza comparación sistemática entre países ni estima el precio de genéricos no identificados. Las fotos candidatas se confirman antes de guardar. No hay publicación ni inicio de pujas: el botón está desactivado hasta verificar permisos/API de TikTok. No desplegado en GitHub Pages ni fusionado con main.
