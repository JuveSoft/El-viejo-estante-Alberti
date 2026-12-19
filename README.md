# El-viejo-estante-Alberti
Artículos, Repuestos y Accesorios del automóvil de otra época

Los índices usan un estilo minimalista de carta de bar: fondo carbón, letras
claras, detalles cobre y separadores finos, definido en
[estilos/caratula.css](estilos/caratula.css), sin depender de una imagen.
Los enlaces conservan sus posiciones y destinos; el menú crece si el texto
necesita más espacio en pantallas pequeñas.
Los enlaces de regreso se distinguen por el fondo verde claro y el texto azul
intenso. En los índices, la flecha de regreso apunta a la izquierda.

## Actualizar los estilos

En cada clon, ejecutá una vez `git config --local core.hooksPath .githooks`
desde la raíz del proyecto. Con PHP disponible (incluido en XAMPP), el hook
de cada commit actualiza `?v=` según el CSS preparado e incluye los enlaces
actualizados sin agregar otras ediciones pendientes. Para actualizar las
versiones manualmente, ejecutá `php .\versionar-css.php`.

## Buscar por marca de auto

Desde el índice, **Buscar repuestos por marca de auto** abre [la búsqueda general](buscar.html).
Permite combinar estante, marca de auto y **Marca del producto**. Cada catálogo
también tiene ambos filtros de marca, con cuatro artículos por página y ampliación
de fotos al tocar. **Mostrar todos** limpia todos los filtros.
Los filtros se presentan en una barra compacta: dos columnas en el teléfono
y una fila en pantallas más anchas, conservando las etiquetas y los selectores
nativos para facilitar su uso táctil.

El filtro de producto usa `marca` (o el campo anterior `Marca`). Agrupa códigos
como `Genoud 1050` y `Genoud 2040` bajo **Genoud**, y `SM APK 128` / `SM FI-58`
bajo **SM**, sin cambiar el detalle que muestra la ficha. Las demás marcas se
usan completas, sin recortar nombres compuestos. Un campo vacío o ausente aparece
al elegir **Sin especificar** en este filtro, sin atribuirle un fabricante.

Cada artículo tiene una lista explícita de marcas compatibles:

```js
marcasAuto: ["Citroën", "Peugeot", "Renault"],
```

Un repuesto multimarca aparece al seleccionar cualquiera de esas marcas, sin
duplicarlo. `marca` (o el campo anterior `Marca`) sigue siendo la marca del repuesto.
Usar nombres consistentes: `Volkswagen`, `Alfa Romeo`, `Citroën`, `SEAT`, etc.
No usar modelos como nombres de marca.

`marcasAuto: []` indica **Sin especificar**, no compatibilidad universal. Los artículos
con "Varios", referencias genéricas o un motor sin marca de auto confirmada se mantienen
visibles en "Todas las marcas" y "Sin especificar". En aplicaciones parcialmente
identificadas se cargan solo las marcas claras: por ejemplo, "Corsa / Alfa / Varios"
incluye Alfa Romeo, sin atribuir Corsa a Chevrolet u Opel. Torino queda pendiente de
identificar su aplicación IKA/Renault. La clasificación parte de las descripciones
existentes y modelos identificables; no reemplaza la verificación de compatibilidad.

Los archivos de datos se registran en `window.catalogos`; `base` conserva la ubicación
de sus imágenes tanto desde su página como desde la búsqueda general. Editar un
artículo en su archivo original actualiza ambas vistas.

En [Reguladores de voltaje](estante_encendido/reguladores_voltaje/index.html)
hay 11 fichas con precio a consultar. Los modelos C de 6 V y 12 V son distintos.
Las aplicaciones se tomaron de las fotos y sus nombres; ampliá la etiqueta
para confirmar el modelo antes de elegir el repuesto.

La búsqueda general incluye reguladores de voltaje, platinos, platino y condensador,
tapas, bujías, cables de bujías, portalámparas, lámparas, bombas de combustible, bombas de
agua, filtros de aceite, plásticos delanteros y traseros, insignias, parrillas y varios de accesorios y motor. Las aplicaciones y precios sin confirmar se muestran
sin atribuir compatibilidades y como **Consultar precio**, respectivamente.
No incluye el catálogo antiguo de tapas ni las plantillas de correas, embragues
y filtros generales, que todavía tienen datos de ejemplo.
Para incorporar otro catálogo terminado, agregar su etiqueta `<script data-catalogo>`
en [buscar.html](buscar.html), antes de [js/scripts.js](js/scripts.js).

Las insignias incluyen 25 fotos de Peugeot, Renault, Fiat, Chevrolet y
otras variantes. Las dos fichas originales conservan su precio de $ 2.500;
las demás muestran **Consultar precio**. El fabricante del repuesto queda
sin especificar y las aplicaciones se toman de las fotos y los nombres de
archivo, sin agregar modelos no indicados.

La carga informa errores si falta un catálogo o un artículo tiene `marcasAuto`
inválido. Los filtros no corrigen las fotos faltantes ni las aplicaciones originales.

En bujías se incorporaron nueve fichas de Motorcraft, Bosch y Wega, para un
total de 33. Se conservan los códigos y las aplicaciones indicadas por las fotos;
la marca del fabricante no se usa para inferir la marca de auto compatible.
Las tres lámparas tienen su [catálogo propio](Iluminacion/lamparas/index.html),
separado de los ocho portalámparas y accesible desde el índice de iluminación.
Las bujías nuevas muestran **Consultar precio**. Las lámparas tienen precios
cargados de **$ 20.000** (Osram H7), **$ 8.000** (9007) y **$ 5.000** (6 V).
No se asigna compatibilidad por marca de auto a una lámpara solo por su formato
o potencia.

En bombas de combustible, las fichas nuevas toman la aplicación indicada en el
nombre de cada foto, sin ampliar compatibilidades. La marca del repuesto queda
vacía cuando no está confirmada y se cargó un precio provisorio de **$ 45.000-**
para las nueve fichas nuevas, pendiente de actualización por el responsable.
Las tres fichas anteriores sin foto (Fiat 128, Perkins y Ford V8) conservan sus
precios y muestran **Foto pendiente**; no se fusionaron con otros artículos.
La foto de la Ford Pick-up 1992 se referencia desde bombas de agua, donde está
guardada. Los nombres de archivo originales se conservan aunque tengan errores
de escritura; las correcciones se muestran en la aplicación del artículo.

Los plásticos delanteros incluyen las fotos cuyos nombres indican `del` o
`delantero`. Las aplicaciones, años y lados provienen de esos nombres y deben
confirmarse; la marca del repuesto queda sin especificar y el precio como
**Consultar precio**. Los plásticos traseros tienen una página separada y suman
tres fotos identificadas como `tras`; las dos fichas Chevrolet existentes conservan
sus precios. El campo «Trasero» se retiró de marca del producto porque no indica
fabricante. Las fotos sin posición identificada en el nombre se dejaron pendientes.

Se incorporaron otras trece bombas de combustible a partir de las fotos nuevas:
doce identificadas como **Kobla** y una de Renault 4 / 6 sin fabricante confirmado.
Estas fichas muestran **Consultar precio** y mantienen separadas las variantes
de Taunus, Sierra y las versiones con/sin retorno. Los años y aplicaciones
provienen de los nombres de archivo y requieren verificar compatibilidad.
El nombre de la foto de Valiant repite la serie II; la serie exacta queda
**a confirmar**, sin corregirla por suposición. Perkins 6-354 se identifica como
diésel y no se atribuye a una marca de auto. Las 19 fichas anteriores no cambian:
el catálogo reúne 32 artículos y sigue compartido con la búsqueda general.

En bombas de agua se reemplazaron los datos de ejemplo por las dos fotos de
Fiat 147 diésel y Fiat Duna / Uno con motor Tipo, con marca **Heliodino** y precio
provisorio de **$ 45.000-** cada una. Las aplicaciones parten de los nombres de
archivo; la compatibilidad con aire acondicionado requiere confirmación.
La foto de la bomba de nafta Ford guardada en esa carpeta sigue perteneciendo
solo al catálogo de combustible.

Las tapas de radiador Nap tienen 23 fichas, identificadas por los códigos de las
imágenes y disponibles en el índice de refrigeración y la búsqueda general. Las
20 fichas de modelos con código de letra tienen precio de $ 7.000 y las tres fichas
de modelos japoneses, de $ 10.000. No se asignaron marcas de auto sin confirmar. La imagen
identificada en su archivo como `FG-9` muestra el código **FJ9**.
La cuarta tarjeta de la última página abre las ocho hojas del catálogo en un
panel integrado, sin modal ni paginación: las hojas aparecen una debajo de otra
y se recorren con scroll. Se pueden ampliar y volver sin perder la página ni los filtros. Las hojas
son imágenes generadas a partir del PDF; si se modifica el PDF, hay que
actualizarlas también. El panel ofrece además la descarga del PDF original.

En accesorios se agregaron plásticos delanteros transparentes para Fiat Duna / Uno
y Ford Falcon, y un juego de punteras para Fiat Súper Europa. Las fichas existentes
de plásticos traseros Ford F-100 con y sin marcha atrás usan las nuevas fotos.
Los precios de estas fichas quedan como **Consultar precio**.

Se incorporaron otras nueve fotos de plásticos: tres delanteros (Chevrolet 400,
Ford Falcon y Renault), cinco traseros (Chevrolet 400 Rally, Fiat 600, Renault 12,
Chevrolet 400 y marcha atrás Renault) y un lateral de Citroën 2CV en accesorios
varios. Los dos Renault sin modelo identificado quedan **a confirmar** y las
fichas nuevas muestran **Consultar precio**, sin cambiar los precios anteriores.
Las imágenes conservan sus carpetas y nombres originales.

El índice de encendido abre directamente [Automáticos y varios de encendido](estante_encendido/Varios/index.html),
también disponible en la búsqueda general. Sus 15 fichas cubren siete automáticos,
dos avances de vacío, un temporizador PU 2501, un conmutador, cubrebornes y tres
terminales de batería. Los precios se editan en su archivo de datos. Las aplicaciones parten de los
nombres de las imágenes, sin ampliar compatibilidades. Perkins no se atribuye
a una marca de auto y las aplicaciones genéricas quedan sin especificar.

Para comprobar los datos y las rutas de los catálogos con Node.js:

```powershell
node --test tests\catalogos.test.cjs
```
