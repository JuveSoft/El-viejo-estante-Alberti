const accesoPdf = document.getElementById("abrir-catalogo-pdf");
const catalogoPdf = document.getElementById("catalogo-pdf");
const documentoPdf = document.getElementById("documento-catalogo-pdf");
const errorPdf = document.getElementById("error-catalogo-pdf");
const reducirPdf = document.getElementById("reducir-pdf");
const ampliarPdf = document.getElementById("ampliar-pdf");
const productosTapas = document.querySelector(".contenedor");
const accesoCatalogo = document.getElementById("acceso-catalogo-pdf");
const volverTapas = document.getElementById("cerrar-catalogo-pdf");
const totalPaginasPdf = 8;
let zoomPdf = 100;

function mostrarHojasPdf(){
    errorPdf.hidden = true;
    documentoPdf.replaceChildren();
    for(let pagina = 1; pagina <= totalPaginasPdf; pagina++){
        const imagen = document.createElement("img");
        imagen.alt = `Hoja ${pagina} del catálogo de aplicaciones`;
        imagen.src = `tapas/hojas-catalogo/pagina-${String(pagina).padStart(2, "0")}.png`;
        imagen.loading = "lazy";
        imagen.width = 1600;
        imagen.height = 2263;
        imagen.addEventListener("error", () => { errorPdf.hidden = false; });
        documentoPdf.appendChild(imagen);
    }
    documentoPdf.parentElement.scrollTop = 0;
    documentoPdf.parentElement.scrollLeft = 0;
}

function actualizarZoomPdf(){
    documentoPdf.style.width = `${zoomPdf}%`;
    reducirPdf.disabled = zoomPdf === 100;
    ampliarPdf.disabled = zoomPdf === 300;
}

accesoPdf.addEventListener("click", () => {
    zoomPdf = 100;
    mostrarHojasPdf();
    actualizarZoomPdf();
    productosTapas.hidden = true;
    accesoCatalogo.hidden = true;
    catalogoPdf.hidden = false;
    accesoPdf.setAttribute("aria-expanded", "true");
    volverTapas.focus();
});

reducirPdf.addEventListener("click", () => {
    zoomPdf = Math.max(100, zoomPdf - 50);
    actualizarZoomPdf();
});
ampliarPdf.addEventListener("click", () => {
    zoomPdf = Math.min(300, zoomPdf + 50);
    actualizarZoomPdf();
});
volverTapas.addEventListener("click", () => {
    catalogoPdf.hidden = true;
    productosTapas.hidden = false;
    accesoCatalogo.hidden = false;
    accesoPdf.setAttribute("aria-expanded", "false");
    documentoPdf.replaceChildren();
    accesoPdf.focus();
});
