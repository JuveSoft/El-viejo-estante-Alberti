(window.catalogos = window.catalogos || []).push({
    base: new URL(".", document.currentScript.src).href,

    estante: "Repuestos de motor",
    categoria: "Filtros de combustible",

    productos: [
        {
            foto: "img/Filtro_nafta_Honda_Varios_88-96.png",
            aplicacion: "Honda / Varios 1988-1996",
            marcasAuto: ["Honda"],
            precio: "$ 15.000"
        },
        {
            foto: "img/filtro_combust_MWM_S-10_elctronica.png",
            aplicacion: "Chevrolet S-10 - MWM electrónica",
            marcasAuto: ["Chevrolet"],
            precio: "$ 15.000"
        },
        {
            foto: "img/filtr_combust_VW_focus_1532171.png",
            aplicacion: "Ford Focus - Original 1S52 7171",
            marcasAuto: ["Ford"],
            marca: "Original",
            precio: "$ 15.000"
        }
    ]
});
