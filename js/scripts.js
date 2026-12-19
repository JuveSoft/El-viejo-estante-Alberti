const contenedor = document.querySelector(".contenedor");
const catalogosDisponibles = window.catalogos;
const esGeneral = document.body.dataset.catalogo === "general";
const esperados = document.querySelectorAll("script[data-catalogo]").length || 1;

function marcaDelProducto(producto){
    const marca = producto.marca ?? producto.Marca ?? "";
    if(typeof marca !== "string"){
        contenedor.textContent = "Hay un artículo con la marca del producto mal cargada.";
        throw new Error(`Marca del producto inválida: ${producto.aplicacion}`);
    }
    const nombre = marca.trim();
    // Estas marcas incluyen el código del repuesto en el mismo campo.
    const fabricante = /^(Genoud|SM)(?:\s|$)/i.exec(nombre);
    if(fabricante){
        return fabricante[1].toUpperCase() === "SM" ? "SM" : "Genoud";
    }
    return nombre;
}

if(!Array.isArray(catalogosDisponibles) || catalogosDisponibles.length !== esperados){
    contenedor.textContent = "No se pudieron cargar todos los catálogos. Recargá la página.";
    throw new Error("Faltan archivos de catálogo");
}

const productos = catalogosDisponibles.flatMap(catalogo => catalogo.productos.map(producto => {
    if(!Array.isArray(producto.marcasAuto) ||
       producto.marcasAuto.some(marca => typeof marca !== "string" || !marca.trim())){
        contenedor.textContent = "Hay un artículo con marcas de auto mal cargadas.";
        throw new Error(`marcasAuto inválido: ${producto.aplicacion}`);
    }
    return {
        ...producto,
        marcaProducto: marcaDelProducto(producto),
        estante: catalogo.estante,
        categoria: catalogo.categoria,
        base: catalogo.base,
        pagina: catalogo.pagina ?? "index.html"
    };
}));

document.getElementById("estante").textContent =
    esGeneral ? "Todos los estantes" : catalogosDisponibles[0].estante;
document.getElementById("categoria").textContent =
    esGeneral ? "Buscar por marca de auto" : catalogosDisponibles[0].categoria;
document.getElementById("categoria").hidden =
    document.getElementById("categoria").textContent ===
    document.getElementById("estante").textContent;

const filtros = document.createElement("div");
filtros.className = "filtros-catalogo";
contenedor.prepend(filtros);

function crearSelector(id, titulo, opcionTodas, valores){
    const campo = document.createElement("div");
    campo.className = "campo-filtro";
    const etiqueta = document.createElement("label");
    etiqueta.htmlFor = id;
    etiqueta.textContent = titulo;
    const selector = document.createElement("select");
    selector.id = id;
    selector.add(new Option(opcionTodas, ""));
    [...new Set(valores)].sort((a, b) => a.localeCompare(b, "es")).forEach(valor => {
        selector.add(new Option(valor, valor));
    });
    campo.append(etiqueta, selector);
    filtros.appendChild(campo);
    return selector;
}

const paginaGeneral = new URL("../buscar.html", document.currentScript.src).href;
const filtroEstante = crearSelector(
    "filtro-estante", "Estante", "Todos", productos.map(p => p.estante)
);
if(!esGeneral){
    filtroEstante.value = catalogosDisponibles[0].estante;
}
const filtroMarca = crearSelector(
    "filtro-marca", "Marca de auto", "Todas", productos.flatMap(p => p.marcasAuto)
);
filtroMarca.add(new Option("Sin especificar", "sin-especificar"));
const filtroMarcaProducto = crearSelector(
    "filtro-marca-producto", "Marca del producto", "Todas",
    productos.map(p => p.marcaProducto).filter(Boolean)
);
filtroMarcaProducto.add(new Option("Sin especificar", "sin-especificar"));

const limpiar = document.createElement("button");
limpiar.type = "button";
limpiar.textContent = "Mostrar todos";
filtros.appendChild(limpiar);

const resumen = document.createElement("p");
resumen.className = "resumen-resultados";
resumen.setAttribute("role", "status");
filtros.after(resumen);

const hoja = document.createElement("section");
hoja.className = "hoja";
contenedor.appendChild(hoja);
const contador = document.getElementById("contador");
const siguiente = document.getElementById("siguiente");
const anterior = document.getElementById("anterior");
const accesoCatalogoPdf = document.getElementById("acceso-catalogo-pdf");
let filtrados = productos;
let actual = 0;

function paginasCatalogo(){
    const ofertas = filtrados.filter(producto => producto.ofertaEspecial);
    const normales = filtrados.filter(producto => !producto.ofertaEspecial);
    const paginasNormales = Array.from(
        {length: Math.ceil(normales.length / 4)},
        (_, indice) => normales.slice(indice * 4, indice * 4 + 4)
    );
    return [...ofertas.map(producto => [producto]), ...paginasNormales];
}

function ajustarTamanioTexto(elemento){
    elemento.style.fontSize = "";
    const estiloInicial = window.getComputedStyle(elemento);
    let tamaño = parseFloat(estiloInicial.fontSize);
    const minimo = 7;

    while(tamaño > minimo &&
          (elemento.scrollWidth > elemento.clientWidth ||
           elemento.scrollHeight > elemento.clientHeight)){
        tamaño -= 0.5;
        elemento.style.fontSize = `${tamaño}px`;
    }
}

function ajustarTextosHoja(){
    hoja.querySelectorAll(".codigo, .dato, .marcas-auto, .marca, .precio p")
        .forEach(ajustarTamanioTexto);
}

function mostrarPagina(){
    hoja.replaceChildren();
    const paginas = paginasCatalogo();
    contador.textContent = paginas.length
        ? `Página ${actual + 1} de ${paginas.length}`
        : "Sin páginas";
    if(accesoCatalogoPdf){
        accesoCatalogoPdf.hidden = !paginas.length || actual !== paginas.length - 1;
    }
    anterior.disabled = siguiente.disabled = paginas.length <= 1;

    (paginas[actual] ?? []).forEach(producto => {
        const tarjeta = document.createElement("div");
        tarjeta.className = "card";
        if(producto.ofertaEspecial){
            tarjeta.classList.add("card-oferta");
        }
        const imagen = document.createElement("img");
        imagen.className = "imagen";
        imagen.src = new URL(producto.foto, producto.base).href;
        imagen.alt = producto.aplicacion;
        imagen.setAttribute("role", "button");
        imagen.tabIndex = 0;
        imagen.setAttribute("aria-haspopup", "dialog");
        imagen.setAttribute("aria-label", `Ampliar imagen: ${producto.aplicacion}`);
        imagen.title = "Haz clic o toca para ampliar";
        tarjeta.appendChild(imagen);

        if(esGeneral){
            const origen = document.createElement("a");
            origen.className = "origen-producto";
            origen.href = new URL(producto.pagina, producto.base).href;
            origen.textContent = `${producto.estante} · ${producto.categoria}`;
            tarjeta.appendChild(origen);
        }

        if(producto.ofertaEspecial){
            const cartel = document.createElement("div");
            cartel.className = "cartel-oferta";
            cartel.textContent = producto.textoOferta?.trim() || "OFERTA ESPECIAL";
            tarjeta.appendChild(cartel);
        }

        if(typeof producto.codigo === "string" && producto.codigo.trim()){
            const codigo = document.createElement("div");
            codigo.className = "codigo";
            codigo.textContent = `Código: ${producto.codigo.trim()}`;
            tarjeta.appendChild(codigo);
        }

        const dato = document.createElement("div");
        dato.className = "dato";
        dato.textContent = producto.aplicacion;
        if(producto.marcasAuto.length){
            dato.classList.add("dato-con-marcas-auto");
        }
        const marcasAuto = document.createElement("div");
        marcasAuto.className = "marcas-auto";
        marcasAuto.textContent = producto.resumenMarcas ?? producto.marcasAuto.join(" / ");
        const marca = document.createElement("div");
        marca.className = "marca";
        marca.textContent = producto.marca ?? producto.Marca ?? "";
        const precio = document.createElement("div");
        precio.className = "precio";
        if (/\d/.test(producto.precio)) {
            precio.classList.add("precio-numerico");
        }
        const importe = document.createElement("p");
        importe.textContent = producto.precio;
        precio.appendChild(importe);
        tarjeta.append(dato);
        if(producto.marcasAuto.length){
            tarjeta.append(marcasAuto);
        }
        tarjeta.append(marca, precio);
        hoja.appendChild(tarjeta);
    });
    if(accesoCatalogoPdf && !accesoCatalogoPdf.hidden){
        hoja.appendChild(accesoCatalogoPdf);
    }
    ajustarTextosHoja();
}

function filtrar(){
    filtrados = productos.filter(producto => {
        const coincideEstante = !filtroEstante.value ||
            producto.estante === filtroEstante.value;
        const coincideMarca = !filtroMarca.value ||
            (filtroMarca.value === "sin-especificar"
                ? producto.marcasAuto.length === 0
                : producto.marcasAuto.includes(filtroMarca.value));
        const coincideMarcaProducto = !filtroMarcaProducto.value ||
            (filtroMarcaProducto.value === "sin-especificar"
                ? !producto.marcaProducto
                : producto.marcaProducto === filtroMarcaProducto.value);
        return coincideEstante && coincideMarca && coincideMarcaProducto;
    });
    actual = 0;
    resumen.textContent = filtrados.length
        ? `${filtrados.length} artículo${filtrados.length === 1 ? "" : "s"}`
        : "No hay artículos para esta selección. Probá otra marca o estante.";
    mostrarPagina();
}

filtroMarca.addEventListener("change", filtrar);
filtroMarcaProducto.addEventListener("change", filtrar);
filtroEstante.addEventListener("change", () => {
    if(!esGeneral && !filtroEstante.value){
        window.location.assign(paginaGeneral);
        return;
    }
    filtrar();
});
limpiar.addEventListener("click", () => {
    filtroMarca.value = "";
    filtroMarcaProducto.value = "";
    filtroEstante.value = esGeneral ? "" : catalogosDisponibles[0].estante;
    filtrar();
});
siguiente.addEventListener("click", () => {
    const paginas = paginasCatalogo().length;
    actual = paginas ? (actual + 1) % paginas : 0;
    mostrarPagina();
});
anterior.addEventListener("click", () => {
    const paginas = paginasCatalogo().length;
    actual = paginas ? (actual + paginas - 1) % paginas : 0;
    mostrarPagina();
});

const visor = document.createElement("dialog");
visor.className = "visor-imagen";
visor.setAttribute("aria-label", "Imagen ampliada del producto");
visor.innerHTML = `
    <button class="cerrar-visor" type="button" aria-label="Cerrar imagen ampliada" autofocus>
        Cerrar &times;
    </button>
    <img class="imagen-ampliada" alt="" title="Toca la imagen para cerrar">
`;
document.body.appendChild(visor);

const imagenAmpliada = visor.querySelector(".imagen-ampliada");
let imagenOrigen;

contenedor.addEventListener("click", evento => {
    const imagen = evento.target.closest(".card .imagen");
    if(imagen){
        imagenOrigen = imagen;
        imagenAmpliada.src = imagen.currentSrc || imagen.src;
        imagenAmpliada.alt = imagen.alt;
        visor.showModal();
        document.documentElement.classList.add("visor-abierto");
    }
});

contenedor.addEventListener("keydown", evento => {
    if(evento.target.matches(".card .imagen") &&
       (evento.key === "Enter" || evento.key === " ")){
        evento.preventDefault();
        evento.target.click();
    }
});

visor.querySelector(".cerrar-visor").addEventListener("click", () => visor.close());
visor.addEventListener("click", evento => {
    if(evento.target === visor || evento.target === imagenAmpliada){
        visor.close();
    }
});
visor.addEventListener("keydown", evento => {
    if(evento.key === "Escape"){
        evento.preventDefault();
        visor.close();
    }
});
visor.addEventListener("close", () => {
    document.documentElement.classList.remove("visor-abierto");
    imagenAmpliada.removeAttribute("src");
    imagenOrigen.focus({ preventScroll: true });
});

filtrar();
window.addEventListener("resize", ajustarTextosHoja);
