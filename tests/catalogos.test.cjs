const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { pathToFileURL } = require("node:url");

const raiz = path.resolve(__dirname, "..");
const pagina = fs.readFileSync(path.join(raiz, "buscar.html"), "utf8");
const fuentes = [...pagina.matchAll(/<script data-catalogo src="([^"]+)"/g)]
    .map(coincidencia => path.join(raiz, ...coincidencia[1].split("/")));
const marcasValidas = new Set([
    "Alfa Romeo", "BMW", "Chevrolet", "Citroën", "Dodge", "Fiat", "Ford",
    "IKA", "Jeep", "Kaiser", "Lada", "Peugeot", "Renault",
    "SEAT", "Siam", "Toyota", "Volkswagen"
]);

test("los plásticos delanteros cubren solo las fotos identificadas y conservan sus aplicaciones", () => {
    const fuente = path.join(raiz, "estante_accesorios", "estante_motor", "plasticos", "delanteros.js");
    assert.ok(fuentes.includes(fuente));
    const catalogo = cargar([fuente])[0];
    assert.equal(catalogo.estante, "Accesorios");
    assert.equal(catalogo.categoria, "Plásticos delanteros");
    const imagenes = fs.readdirSync(path.join(path.dirname(fuente), "img"))
        .filter(nombre => /(?:^|[_-])del(?:antero)?(?:[_\-.]|$)/i.test(nombre));
    assert.equal(imagenes.length, 11);
    assert.equal(catalogo.productos.length, imagenes.length);
    for(const foto of imagenes){
        const productos = catalogo.productos.filter(p => p.foto === `img/${foto}`);
        assert.equal(productos.length, 1, foto);
        assert.ok(productos[0].aplicacion.includes("Delantero"), foto);
        assert.equal(productos[0].precio, "Consultar precio");
        assert.equal(productos[0].marca ?? productos[0].Marca ?? "", "");
    }
    for(const [modelo, marca] of [
        ["Ford F-100", "Ford"], ["Ford Falcon", "Ford"], ["Fiat 128 SE", "Fiat"],
        ["Fiat Spazio", "Fiat"], ["Fiat Palio / Siena", "Fiat"],
        ["Peugeot Partner", "Peugeot"], ["Volkswagen Polo / Caddy", "Volkswagen"],
        ["Renault 12", "Renault"], ["Volkswagen 1500", "Volkswagen"]
    ]){
        const productos = catalogo.productos.filter(p => p.aplicacion.startsWith(modelo));
        assert.ok(productos.length > 0, modelo);
        assert.ok(productos.every(p => JSON.stringify(p.marcasAuto) === JSON.stringify([marca])), modelo);
    }
    assert.equal(catalogo.productos.filter(p => p.aplicacion.includes("izquierdo / derecho")).length, 4);
});

function cargar(archivos){
    const contexto = vm.createContext({ window: {}, document: {}, URL });
    for(const archivo of archivos){
        contexto.document.currentScript = { src: pathToFileURL(archivo).href };
        vm.runInContext(fs.readFileSync(archivo, "utf8"), contexto, { filename: archivo });
    }
    return contexto.window.catalogos;
}

test("los reguladores de Encendido cubren las fotos y distinguen los modelos C de 6 y 12 V", () => {
    const carpeta = path.join(raiz, "estante_encendido", "reguladores_voltaje");
    const fuente = path.join(carpeta, "reguladores.js");
    assert.ok(fuentes.includes(fuente));
    const { productos } = cargar([fuente])[0];
    const fotos = fs.readdirSync(path.join(carpeta, "img")).filter(f => /\.png$/i.test(f));
    assert.deepEqual(Array.from(productos, p => p.foto).sort(), fotos.map(f => `img/${f}`).sort());
    const modelosC = productos.filter(p => p.codigo === "C");
    assert.equal(modelosC.length, 2);
    assert.ok(modelosC.some(p => p.aplicacion.startsWith("6 V") && p.marcasAuto.includes("Volkswagen")));
    assert.ok(modelosC.some(p => p.aplicacion.startsWith("12 V") && p.marcasAuto.includes("Mercedes-Benz")));
    const visor = cargarVisor(false, cargar([fuente]));
    visor('filtroMarca.value = "Fiat"; filtroMarcaProducto.value = "Garef"; filtrar()');
    assert.equal(visor("filtrados.length"), 1);
    assert.ok(visor('filtrados[0].marcasAuto.includes("Peugeot")'));
});

test("los nueve plásticos nuevos aparecen una sola vez en la posición correspondiente", () => {
    const casos = [
        ["delanteros", "img/plast_del_chevr-400_60-64.png", "Chevrolet", "1960-1964"],
        ["delanteros", "img/plast_del_falcon_62-72.png", "Ford", "1962-1972"],
        ["delanteros", "../traseros/img/plast_del_reanault_posicion_guiño.png", "Renault", "Modelo a confirmar"],
        ["traseros", "img/chevr_400_tras_rally.png", "Chevrolet", "Rally"],
        ["traseros", "img/plast_tras_Fiat-600.png", "Fiat", "Fiat 600"],
        ["traseros", "img/plast_tras_R-12_78_en_adelante.png", "Renault", "desde 1978"],
        ["traseros", "img/plast_tras_chevr_400_68-71.png", "Chevrolet", "1968-1971"],
        ["traseros", "img/plast_tras_renault_marcha_atras.png", "Renault", "Modelo a confirmar"],
        ["varios", "../plasticos/traseros/img/plast_lateral_giro_posicion_citroen_2CV.png", "Citroën", "lateral"]
    ];
    const catalogos = cargar(fuentes);
    for(const [seccion, foto, marca, descripcion] of casos){
        const fuente = seccion === "varios"
            ? path.join(raiz, "estante_accesorios", "varios", "varios.js")
            : path.join(raiz, "estante_accesorios", "plasticos", seccion, `${seccion}.js`);
        assert.ok(fuentes.includes(fuente));
        const catalogo = cargar([fuente])[0];
        const producto = catalogo.productos.find(p => p.foto === foto);
        assert.ok(producto, foto);
        assert.deepEqual(Array.from(producto.marcasAuto), [marca]);
        assert.ok(producto.aplicacion.includes(descripcion), foto);
        assert.equal(producto.precio, "Consultar precio");
        const archivo = new URL(foto, catalogo.base).href;
        assert.ok(fs.existsSync(path.resolve(path.dirname(fuente), ...foto.split("/"))));
        assert.equal(catalogos.flatMap(c => c.productos.map(p => new URL(p.foto, c.base).href))
            .filter(ruta => ruta === archivo).length, 1, foto);
    }
});

test("automáticos y varios de encendido cubren las imágenes y cargan sus datos sin errores", () => {
    const fuente = path.join(raiz, "estante_encendido", "Varios", "varios_encendido.js");
    assert.ok(fuentes.includes(fuente));
    const catalogo = cargar([fuente])[0];
    const fotos = fs.readdirSync(path.join(path.dirname(fuente), "img"))
        .filter(foto => /\.(png|jpe?g|webp)$/i.test(foto));
    assert.equal(catalogo.estante, "Encendido");
    assert.equal(catalogo.productos.length, 15);
    assert.equal(catalogo.productos.length, fotos.length);
    const precios = new Map([
        ["automatico_arranque_chevr-400.png", "$ 60.000-"],
        ["automatico_arranque_ford-sierra_R-11.png", "$ 45.000-"],
        ["automatico_arranque_perkins.png", "$ 50.000-"],
        ["automatico_arranque_peug-403-404-504_indiel.png", "$ 50.000-"],
        ["automatico_Dodge-1500.png", "$ 40.000-"]
    ]);
    for(const foto of fotos){
        const fichas = catalogo.productos.filter(p => p.foto === `img/${foto}`);
        assert.equal(fichas.length, 1, foto);
        const ficha = fichas[0];
        if(precios.has(foto)){
            assert.equal(ficha.precio, precios.get(foto));
        } else {
            assert.ok(typeof ficha.precio === "string" && ficha.precio.trim(), foto);
        }
        ficha.marcasAuto.forEach(marca => assert.ok(marcasValidas.has(marca), marca));
    }
    const producto = foto => catalogo.productos.find(p => p.foto === `img/${foto}`);
    assert.deepEqual(Array.from(producto("automatico_arranque_chevr-400.png").marcasAuto), ["Chevrolet", "Ford"]);
    assert.deepEqual(Array.from(producto("automatico_arranque_ford-sierra_R-11.png").marcasAuto), ["Ford", "Renault"]);
    assert.deepEqual(Array.from(producto("automatico_arranque_perkins.png").marcasAuto), []);
    assert.deepEqual(Array.from(producto("automatico_F-128.png").marcasAuto), ["Fiat"]);
    assert.deepEqual(Array.from(producto("automatico_VW_gacel_tria.png").marcasAuto), ["Volkswagen"]);
    assert.deepEqual(Array.from(producto("avance_vacio_fiat_peugeot.png").marcasAuto), ["Fiat", "Peugeot"]);
    assert.equal(producto("conmutador_ignicion.png").marcasAuto.length, 0);
    assert.equal(producto("jgo_cubre_bornes_goma.png").marcasAuto.length, 0);
    const indice = fs.readFileSync(path.join(raiz, "estante_encendido", "indice.html"), "utf8");
    assert.match(indice, /href="Varios\/index\.html"/);
    assert.doesNotMatch(indice, /href="Varios\/indice\.html"/);
    const fichas = fs.readFileSync(path.join(path.dirname(fuente), "index.html"), "utf8");
    assert.match(fichas, /href="\.\.\/indice\.html"/);
    const indiceVarios = fs.readFileSync(path.join(path.dirname(fuente), "indice.html"), "utf8");
    assert.match(indiceVarios, /href="index\.html"/);
    assert.match(indiceVarios, /http-equiv="refresh" content="0; url=index\.html"/);
});

test("las nuevas fotos de accesorios aparecen en sus catálogos y en la búsqueda", () => {
    const casos = [
        ["plasticos/delanteros/delanteros.js", "img/del_duna_uno.png", "Fiat", "Duna / Uno"],
        ["plasticos/delanteros/delanteros.js", "img/falcon_del.png", "Ford", "Falcon"],
        ["plasticos/traseros/traseros.js", "img/tras_F-100_c_marcha atras.png", "Ford", "con marcha atrás"],
        ["plasticos/traseros/traseros.js", "img/tras_F-100_s_marcha atras.png", "Ford", "sin marcha atrás"],
        ["varios/varios.js", "../jgo_punteras_super_europa.png", "Fiat", "punteras Fiat Súper Europa"]
    ];
    for(const [archivo, foto, marca, aplicacion] of casos){
        const fuente = path.join(raiz, "estante_accesorios", ...archivo.split("/"));
        assert.ok(fuentes.includes(fuente), archivo);
        const catalogo = cargar([fuente])[0];
        const encontrados = catalogo.productos.filter(p => p.foto === foto);
        assert.equal(encontrados.length, 1, foto);
        const producto = encontrados[0];
        assert.ok(producto.aplicacion.includes(aplicacion), foto);
        assert.deepEqual(Array.from(producto.marcasAuto), [marca]);
        assert.equal(producto.precio, "Consultar precio");
        assert.ok(fs.existsSync(path.resolve(path.dirname(fuente), ...foto.split("/"))), foto);
    }
    const traseros = cargar([path.join(raiz, "estante_accesorios", "plasticos", "traseros", "traseros.js")])[0];
    assert.equal(traseros.productos.filter(p => p.aplicacion.includes("Ford F-100")).length, 2);
});

test("las tapas de radiador cubren las fotos y tienen precios cargados", () => {
    const fuente = path.join(raiz, "estante_refrigeracion", "tapas", "tapas.js");
    assert.ok(fuentes.includes(fuente));
    const catalogo = cargar([fuente])[0];
    const fotos = fs.readdirSync(path.join(path.dirname(fuente), "img"))
        .filter(nombre => /\.(png|jpe?g|webp)$/i.test(nombre));
    assert.equal(fotos.length, 23);
    assert.equal(catalogo.productos.length, fotos.length);
    for(const foto of fotos){
        const encontrados = catalogo.productos.filter(p => p.foto === `img/${foto}`);
        assert.equal(encontrados.length, 1, foto);
        const producto = encontrados[0];
        assert.ok(producto.codigo, foto);
        assert.equal(producto.marca, "Nap");
        assert.equal(producto.marcasAuto.length, 0);
        assert.ok(typeof producto.precio === "string" && producto.precio.trim(), foto);
    }
    assert.equal(catalogo.productos.find(p => p.foto === "img/nap_FJ-8_FG-9.png").codigo, "FJ8 / FJ9");
    const indicePrincipal = fs.readFileSync(path.join(raiz, "indice.html"), "utf8");
    const indice = fs.readFileSync(path.join(raiz, "estante_refrigeracion", "indice.html"), "utf8");
    assert.match(indicePrincipal, /href="estante_refrigeracion\/indice\.html"/);
    assert.match(indice, /href="index\.html"/);
    assert.equal(new URL(catalogo.pagina, catalogo.base).href,
        pathToFileURL(path.join(raiz, "estante_refrigeracion", "index.html")).href);
});

test("las insignias cubren las fotos y conservan sus precios y marcas de auto", () => {
    const fuente = path.join(raiz, "estante_accesorios", "insignias", "insignias.js");
    assert.ok(fuentes.includes(fuente));
    const catalogo = cargar([fuente])[0];
    assert.equal(catalogo.estante, "Accesorios");
    assert.equal(catalogo.categoria, "Insignias");
    const fotos = fs.readdirSync(path.join(path.dirname(fuente), "img"))
        .filter(nombre => /\.(webp|png|jpe?g)$/i.test(nombre));
    assert.equal(fotos.length, 25);
    assert.equal(catalogo.productos.length, fotos.length);
    for(const foto of fotos){
        const encontrados = catalogo.productos.filter(p => p.foto === `img/${foto}`);
        assert.equal(encontrados.length, 1, foto);
        const producto = encontrados[0];
        assert.deepEqual(Array.from(producto.marcasAuto),
            [foto.startsWith("ins_peug") ? "Peugeot" : "Renault"]);
        assert.equal(producto.marca ?? producto.Marca ?? "", "");
        assert.equal(producto.precio,
            ["ins_peug-405.webp", "ins_peug-505-SRi.webp"].includes(foto)
                ? "$ 2.500-" : "Consultar precio");
    }
    assert.ok(catalogo.productos.some(p => p.aplicacion === "Peugeot SR Injection"));
    const indice = fs.readFileSync(path.join(raiz, "estante_accesorios", "indice.html"), "utf8");
    assert.match(indice, /href="insignias\/"[^>]*>\s*EL ESTANTE DE LAS INSIGNIAS/);
});

test("los catálogos comparten datos sin colisiones", () => {
    assert.ok(fuentes.length > 0);
    const catalogos = cargar(fuentes);
    assert.equal(catalogos.length, fuentes.length);
    catalogos.forEach((catalogo, i) => {
        assert.ok(catalogo.estante && catalogo.categoria);
        assert.ok(catalogo.productos.length > 0);
        const local = cargar([fuentes[i]])[0];
        assert.equal(JSON.stringify(catalogo), JSON.stringify(local));
        assert.equal(catalogo.base, new URL(".", pathToFileURL(fuentes[i])).href);
        for(const producto of catalogo.productos){
            assert.ok(Array.isArray(producto.marcasAuto), producto.aplicacion);
            assert.equal(new Set(producto.marcasAuto).size, producto.marcasAuto.length);
            producto.marcasAuto.forEach(marca => assert.ok(marcasValidas.has(marca), marca));
        }
    });
});

test("bujías y cables usan sus fotos y páginas correctas", () => {
    const fuenteBujias = path.join(raiz, "estante_encendido", "Bujias", "bujias.js");
    const fuenteCables = path.join(raiz, "estante_encendido",
        "Cable de bujías_y_Bujías", "cables.js");
    assert.ok(fuentes.includes(fuenteBujias));
    assert.ok(fuentes.includes(fuenteCables));

    for(const [fuente, categoria, cantidad] of [
        [fuenteBujias, "Bujías", 33],
        [fuenteCables, "Cables de bujías", 5]
    ]){
        const catalogo = cargar([fuente])[0];
        const productos = catalogo.productos;
        const directorioImagenes = path.join(path.dirname(fuente), "img");
        const fotos = fs.readdirSync(directorioImagenes)
            .filter(nombre => /\.(png|jpe?g|webp)$/i.test(nombre));
        assert.equal(catalogo.categoria, categoria);
        assert.equal(productos.length, cantidad);
        assert.equal(fotos.length, cantidad);
        for(const producto of productos){
            const archivo = path.resolve(path.dirname(fuente), ...producto.foto.split("/"));
            assert.ok(fs.existsSync(archivo), producto.foto);
            assert.equal(productos.filter(p => p.foto === producto.foto).length, 1);
            assert.equal(producto.precio, "Consultar precio");
        }
        for(const foto of fotos){
            assert.equal(productos.filter(p => p.foto === `img/${foto}`).length, 1, foto);
        }
    }

    const indice = fs.readFileSync(path.join(raiz, "estante_encendido", "indice.html"), "utf8");
    assert.match(indice, /href="Bujias\/indice\.html"/);
    for(const ruta of [
        path.join(raiz, "estante_encendido", "Bujias", "indice.html"),
        path.join(raiz, "estante_encendido", "Cable de bujías_y_Bujías", "index.html")
    ]){
        assert.ok(fs.existsSync(ruta), ruta);
    }
});

test("las nueve bujías agregadas conservan códigos, fabricantes y aplicaciones identificadas", () => {
    const fuente = path.join(raiz, "estante_encendido", "Bujias", "bujias.js");
    const nuevas = cargar([fuente])[0].productos.slice(24);
    assert.equal(nuevas.length, 9);
    for(const codigo of ["AGSF22C", "AGSF32C", "AGSP32C", "AGSR32C"]){
        const producto = nuevas.find(p => p.aplicacion === `Motorcraft ${codigo}`);
        assert.ok(producto, codigo);
        assert.equal(producto.marca, "Motorcraft");
        assert.equal(producto.marcasAuto.length, 0);
    }
    const h56 = nuevas.find(p => p.aplicacion.startsWith("Bosch H56"));
    assert.deepEqual(Array.from(h56.marcasAuto), ["Ford", "Renault"]);
    for(const marca of ["Bosch", "Wega"]){
        assert.ok(nuevas.some(p => p.marca === marca && p.marcasAuto.includes("Ford")));
    }
    assert.ok(nuevas.every(p => p.precio === "Consultar precio"));
});

test("las lámparas tienen catálogo propio y cubren las fotos sin mezclarse con portalámparas", () => {
    const fuente = path.join(raiz, "Iluminacion", "lamparas", "lamparas.js");
    assert.ok(fuentes.includes(fuente));
    const catalogo = cargar([fuente])[0];
    assert.equal(catalogo.categoria, "Lámparas");
    assert.equal(catalogo.estante, "Iluminación");
    assert.equal(catalogo.productos.length, 3);
    assert.deepEqual(Array.from(catalogo.productos, p => p.foto), [
        "../img/Osram_h7_cool_blue.png",
        "../img/Lamp_9007_100_80.png",
        "../img/lamp_6v_45W40.jpg"
    ]);
    assert.equal(catalogo.productos[0].marca, "Osram");
    assert.match(catalogo.productos[0].aplicacion, /12 V - 55 W/);
    assert.deepEqual(Array.from(catalogo.productos, p => p.precio), [
        "$ 20.000,-", "$ 8.000,-", "$ 5.000,-"
    ]);
    for(const producto of catalogo.productos){
        const archivo = path.resolve(path.dirname(fuente), ...producto.foto.split("/"));
        assert.ok(fs.readdirSync(path.dirname(archivo)).includes(path.basename(archivo)));
        assert.equal(producto.marcasAuto.length, 0);
    }
    const portalamparas = cargar(fuentes).find(c => c.categoria === "Portalámparas");
    assert.equal(portalamparas.productos.length, 8);
    const indice = fs.readFileSync(path.join(raiz, "Iluminacion", "indice.html"), "utf8");
    assert.match(indice, /href="lamparas\/index\.html"/);
});

test("multimarca y fabricantes de repuestos son campos separados", () => {
    const productos = cargar(fuentes).flatMap(c => c.productos);
    const tapa = productos.find(p => p.foto.endsWith("Tapa_distr_genoud_1075_Varios.jpeg"));
    assert.deepEqual(Array.from(tapa.marcasAuto), ["Citroën", "Peugeot", "Renault"]);
    for(const marca of tapa.marcasAuto){
        assert.equal(productos.filter(p => p.marcasAuto.includes(marca) && p === tapa).length, 1);
    }
    assert.equal(tapa.marca, "Genoud 1075");
    assert.equal(productos.some(p => p.marcasAuto.includes("Genoud")), false);
    const perkins = productos.filter(p => p.aplicacion === "Motor Perkins");
    assert.ok(perkins.length > 0);
    assert.ok(perkins.every(p => p.marcasAuto.length === 0));
    assert.ok(productos.filter(p => p.aplicacion.includes("Torino"))
        .every(p => p.marcasAuto.length === 0));
});

test("las páginas de origen cargan su catálogo y el visor compartido", () => {
    for(const fuente of fuentes){
        const directorio = path.dirname(fuente);
        const catalogo = cargar([fuente])[0];
        const paginaCatalogo = path.resolve(directorio, catalogo.pagina ?? "index.html");
        const directorioPagina = path.dirname(paginaCatalogo);
        const html = fs.readFileSync(paginaCatalogo, "utf8");
        const scripts = [...html.matchAll(/<script[^>]*src="([^"]+)"/g)]
            .map(coincidencia => path.resolve(directorioPagina, ...coincidencia[1].split("/")));
        assert.ok(scripts.includes(fuente), fuente);
        assert.ok(scripts.includes(path.join(raiz, "js", "scripts.js")));
        scripts.forEach(script => assert.ok(fs.existsSync(script), script));
        const estilos = [...html.matchAll(/<link[^>]*href="([^"]+)"/g)];
        estilos.forEach(([, href]) =>
            assert.ok(fs.existsSync(path.resolve(directorioPagina, ...href.split("/"))), href));
    }
});

test("los plásticos traseros mantienen las fichas existentes y agregan las fotos traseras", () => {
    const fuente = path.join(raiz, "estante_accesorios", "estante_motor", "plasticos", "traseros.js");
    assert.ok(fuentes.includes(fuente));
    const catalogo = cargar([fuente])[0];
    assert.equal(catalogo.estante, "Accesorios");
    assert.equal(catalogo.categoria, "Plásticos traseros");
    assert.equal(catalogo.pagina, "traseros.html");
    assert.equal(catalogo.productos.length, 5);
    for(const foto of fs.readdirSync(path.join(path.dirname(fuente), "img"))
        .filter(nombre => /(?:^|[_-])tras(?:ero)?(?:[_\-.]|$)/i.test(nombre))){
        const producto = catalogo.productos.find(p => p.foto === `img/${foto}`);
        assert.ok(producto, foto);
        assert.equal(producto.precio, "Consultar precio");
    }
    for(const producto of catalogo.productos){
        const archivo = path.resolve(path.dirname(fuente), ...producto.foto.split("/"));
        assert.ok(fs.existsSync(archivo), producto.foto);
        assert.equal(producto.marca ?? producto.Marca ?? "", "");
    }
    const originales = catalogo.productos.slice(0, 2);
    assert.ok(originales.every(p => p.precio === "$ 15.000-" &&
        JSON.stringify(p.marcasAuto) === JSON.stringify(["Chevrolet"])));
    assert.ok(catalogo.productos.some(p => p.aplicacion.includes("marcha atrás")));
    assert.ok(catalogo.productos.some(p => p.aplicacion.includes("rojo")));
});

test("las páginas de plásticos enlazan entre sí y regresan al índice principal", () => {
    const directorio = path.join(raiz, "estante_accesorios", "estante_motor", "plasticos");
    for(const [pagina, otra] of [["index.html", "traseros.html"], ["traseros.html", "index.html"]]){
        const html = fs.readFileSync(path.join(directorio, pagina), "utf8");
        const enlaces = [...html.matchAll(/<a\s+href="([^"]+)"/g)]
            .map(coincidencia => path.resolve(directorio, ...coincidencia[1].split("/")));
        assert.ok(enlaces.includes(path.join(directorio, otra)));
        assert.ok(enlaces.includes(path.join(raiz, "indice.html")));
        enlaces.forEach(enlace => assert.ok(fs.existsSync(enlace), enlace));
    }
});

const fuenteBombas = path.join(raiz, "estante_bombas_combustible_agua",
    "bombas_combustible", "bombas_combustible.js");

test("las bombas de combustible tienen fotos existentes con mayúsculas exactas", () => {
    const catalogo = cargar([fuenteBombas])[0];
    for(const producto of catalogo.productos){
        const archivo = path.resolve(path.dirname(fuenteBombas), ...producto.foto.split("/"));
        assert.ok(fs.existsSync(archivo), producto.foto);
        assert.ok(fs.readdirSync(path.dirname(archivo)).includes(path.basename(archivo)),
            producto.foto);
    }
});

test("todas las fotos de bombas de combustible tienen ficha y las nueve incorporaciones originales conservan sus datos", () => {
    const productos = cargar([fuenteBombas])[0].productos;
    const fotos = fs.readdirSync(path.join(path.dirname(fuenteBombas), "img"))
        .filter(nombre => /\.(png|webp)$/i.test(nombre));
    for(const foto of fotos){
        assert.equal(productos.filter(p => p.foto === `img/${foto}`).length, 1, foto);
    }
    const nuevas = productos.slice(0, 19).filter(p => p.foto.endsWith(".png"));
    assert.equal(nuevas.length, 9);
    for(const producto of nuevas){
        assert.equal(producto.Marca, "");
        assert.equal(producto.precio, "$ 45.000-");
    }
    const esperadas = [
        ["IKA - Motor de 4 cilindros", ["IKA"]],
        ["Fiat Regata 100 / Weekend - Motor 1.6", ["Fiat"]],
        ["Motor Perkins 6-305 - Pata corta", []],
        ["Renault 12 / 18 - Motor 1.4", ["Renault"]],
        ["Renault 12 / 18 - Motor 1.4 - Con retorno", ["Renault"]],
        ["Citroën 3CV", ["Citroën"]],
        ["Volkswagen Escarabajo / Kombi", ["Volkswagen"]],
        ["Ford Fairlane V8", ["Ford"]],
        ["Ford Pick-up 1992 - Con retorno", ["Ford"]]
    ];
    for(const [aplicacion, marcas] of esperadas){
        const producto = nuevas.find(p => p.aplicacion === aplicacion);
        assert.ok(producto, aplicacion);
        assert.deepEqual(Array.from(producto.marcasAuto), marcas);
    }
});

test("las trece bombas agregadas tienen aplicaciones, marcas y precios pendientes sin mezclar variantes", () => {
    const catalogo = cargar([fuenteBombas])[0];
    const esperadas = [
        ["Bomba_kobla_1129_r-11_c.retorno.png", "Renault 11 - Con retorno - Kobla 1129", ["Renault"], "Kobla"],
        ["Kobla_nafta-Ford_Taunus_Equipo_original_hsta_85.png", "Ford Taunus - Equipo original hasta 1985", ["Ford"], "Kobla"],
        ["Kobla_nafta_Citroen_3CV-Ami 8.png", "Citroën 3CV / Ami 8", ["Citroën"], "Kobla"],
        ["kobla_diesel_Perkins_6-354_6 cilindros_Iny-Directa_Todos.png", "Motor Perkins 6-354 diésel - 6 cilindros - Inyección directa", [], "Kobla"],
        ["kobla_nafta_Ford_F100-150_Pick-Up_6_cil_Con-retorno-89.png", "Ford F100 / F150 Pick-up - 6 cilindros - Con retorno - 1989", ["Ford"], "Kobla"],
        ["kobla_nafta_Ford_Sierra_ 2.3-XR4_Todos.png", "Ford Sierra 2.3 / XR4", ["Ford"], "Kobla"],
        ["kobla_nafta_Siam_Di-Tella_Todos..png", "Siam Di Tella", ["Siam"], "Kobla"],
        ["kobla_nafta_Sierra_1.6_Todos.png", "Ford Sierra 1.6", ["Ford"], "Kobla"],
        ["kobla_nafta_Taunus_Equipo_original_77-80.png", "Ford Taunus - Equipo original 1977-1980", ["Ford"], "Kobla"],
        ["kobla_nafta_Taunus_Equipo_original_hasta_81-82.png", "Ford Taunus - Equipo original hasta 1981-1982", ["Ford"], "Kobla"],
        ["kobla_nafta_Valiant_II-II-IV_Polara_Pick-Up_Todos.png", "Valiant / Dodge Polara / Pick-up - Serie de Valiant a confirmar", ["Dodge"], "Kobla"],
        ["kobla_nafta__Taunus_Equipo_original_74-77.png", "Ford Taunus - Equipo original 1974-1977", ["Ford"], "Kobla"],
        ["nafta_R4-R6_Sin_retorno_Brazo_Largo84.png", "Renault 4 / 6 - Sin retorno - Brazo largo - 1984", ["Renault"], ""]
    ];
    assert.equal(catalogo.productos.length, 32);
    assert.equal(catalogo.productos.filter(p => p.precio === "Consultar precio").length, 13);
    for(const [foto, aplicacion, marcas, marca] of esperadas){
        const producto = catalogo.productos.find(p => p.foto === `img/${foto}`);
        assert.ok(producto, foto);
        assert.equal(producto.aplicacion, aplicacion);
        assert.deepEqual(Array.from(producto.marcasAuto), marcas);
        assert.equal(producto.Marca, marca);
        assert.equal(producto.precio, "Consultar precio");
    }
    const generales = cargar(fuentes).filter(c => c.categoria === "Bombas de combustible");
    assert.equal(generales.length, 1);
    assert.equal(JSON.stringify(generales[0]), JSON.stringify(catalogo));
});

test("las bombas pendientes de foto conservan sus fichas y precios originales", () => {
    const productos = cargar([fuenteBombas])[0].productos;
    const pendientes = productos.filter(p => p.foto === "img/foto_pendiente.svg");
    assert.equal(productos.length, 32);
    assert.equal(pendientes.length, 3);
    for(const [aplicacion, precio] of [
        ["Fiat 128 / Varios", "$ 40.000-"],
        ["Motor Perkins", "$ 48.000-"],
        ["Ford V8", "$ 50.000-"]
    ]){
        assert.ok(pendientes.some(p => p.aplicacion === aplicacion && p.precio === precio));
    }
    assert.ok(productos.every(p => !p.aplicacion.includes("Reanult")));
});

test("las bombas de agua reemplazan la plantilla y aparecen en la búsqueda general", () => {
    const fuente = path.join(raiz, "estante_bombas_combustible_agua",
        "bombas_agua", "bombas_agua.js");
    assert.ok(fuentes.includes(fuente));
    const catalogo = cargar([fuente])[0];
    assert.equal(catalogo.estante, "Bombas de combustible y agua");
    assert.equal(catalogo.categoria, "Bombas de agua");
    assert.deepEqual(Array.from(catalogo.productos, p => p.aplicacion), [
        "Fiat 147 diésel", "Fiat Duna / Uno - Motor Tipo"
    ]);
    const fotos = fs.readdirSync(path.join(path.dirname(fuente), "img"))
        .filter(nombre => nombre.startsWith("bomba_agua_"));
    assert.equal(fotos.length, 2);
    for(const producto of catalogo.productos){
        assert.deepEqual(Array.from(producto.marcasAuto), ["Fiat"]);
        assert.equal(producto.marca, "Heliodino");
        assert.equal(producto.precio, "$ 45.000-");
        const archivo = path.resolve(path.dirname(fuente), ...producto.foto.split("/"));
        assert.ok(fs.existsSync(archivo), producto.foto);
        assert.ok(fotos.includes(path.basename(archivo)), producto.foto);
    }
    for(const foto of fotos){
        assert.equal(catalogo.productos.filter(p => p.foto === `img/${foto}`).length, 1);
    }
    const generales = cargar(fuentes).filter(c => c.categoria === "Bombas de agua");
    assert.equal(generales.length, 1);
    assert.equal(JSON.stringify(generales[0]), JSON.stringify(catalogo));
});

function cargarVisor(general = true, catalogos = cargar(fuentes)){
    const elementos = new Map();
    function elemento(){
        return {
            value: "", children: [], eventos: {}, textContent: "", className: "",
            classList: { add(){} },
            append(...hijos){ this.children.push(...hijos); },
            appendChild(hijo){ this.append(hijo); },
            prepend(hijo){ this.children.unshift(hijo); },
            after(){},
            add(opcion){ this.children.push(opcion); },
            replaceChildren(){ this.children = []; },
            setAttribute(){},
            addEventListener(tipo, accion){ this.eventos[tipo] = accion; },
            querySelectorAll(){ return []; },
            querySelector(){ return elemento(); }
        };
    }
    const contexto = vm.createContext({
        window: { catalogos, addEventListener(){} },
        URL,
        Option: function(text, value){ return { text, value }; },
        document: {
            body: Object.assign(elemento(), { dataset: { catalogo: general ? "general" : "" } }),
            currentScript: { src: pathToFileURL(path.join(raiz, "js", "scripts.js")).href },
            querySelector(selector){
                if(!elementos.has(selector)) elementos.set(selector, elemento());
                return elementos.get(selector);
            },
            querySelectorAll(){ return { length: general ? catalogos.length : 0 }; },
            getElementById(id){
                if(id === "acceso-catalogo-pdf" && (general || catalogos[0].categoria !== "Tapas de radiador")) return null;
                return this.querySelector(`#${id}`);
            },
            createElement: elemento
        }
    });
    vm.runInContext(fs.readFileSync(path.join(raiz, "js", "scripts.js"), "utf8"), contexto);
    return expresion => vm.runInContext(expresion, contexto);
}

test("el acceso al PDF de tapas aparece solo en la última página con resultados", () => {
    const fuente = path.join(raiz, "estante_refrigeracion", "tapas", "tapas.js");
    const evaluar = cargarVisor(false, cargar([fuente]));
    assert.equal(evaluar("accesoCatalogoPdf.hidden"), true);
    evaluar("anterior.eventos.click()");
    assert.equal(evaluar("contador.textContent"), "Página 6 de 6");
    assert.equal(evaluar("accesoCatalogoPdf.hidden"), false);
    assert.equal(evaluar("hoja.children.length"), 4);
    assert.equal(evaluar("hoja.children[3] === accesoCatalogoPdf"), true);
    assert.equal(evaluar("resumen.textContent"), "23 artículos");
    evaluar("siguiente.eventos.click()");
    assert.equal(evaluar("accesoCatalogoPdf.hidden"), true);
    assert.equal(evaluar("hoja.children.includes(accesoCatalogoPdf)"), false);
    evaluar('filtroMarcaProducto.value = "otra"; filtrar()');
    assert.equal(evaluar("contador.textContent"), "Sin páginas");
    assert.equal(evaluar("accesoCatalogoPdf.hidden"), true);
    evaluar('filtroMarcaProducto.value = "Nap"; filtrar(); anterior.eventos.click()');
    assert.equal(evaluar("accesoCatalogoPdf.hidden"), false);

    const pdf = path.join(raiz, "estante_refrigeracion", "tapas", "img", "catalogo_marcas_ordenado.pdf");
    assert.equal(fs.readFileSync(pdf).subarray(0, 5).toString(), "%PDF-");
});

test("el catálogo de aplicaciones abre las ocho hojas sin salir de la página", () => {
    const elementos = new Map();
    const document = {
        createElement(){
            return {
                eventos: {},
                addEventListener(tipo, accion){ this.eventos[tipo] = accion; }
            };
        },
        querySelector(){ return this.getElementById("productos-tapas"); },
        getElementById(id){
            if(!elementos.has(id)){
                elementos.set(id, {
                    eventos: {}, style: {}, parentElement: {}, children: [],
                    replaceChildren(){ this.children = []; },
                    appendChild(hijo){ this.children.push(hijo); },
                    addEventListener(tipo, accion){ this.eventos[tipo] = accion; },
                    setAttribute(nombre, valor){ this[nombre] = valor; },
                    removeAttribute(nombre){ delete this[nombre]; },
                    focus(){ this.enfocado = true; }
                });
            }
            return elementos.get(id);
        }
    };
    const archivo = path.join(raiz, "estante_refrigeracion", "tapas", "catalogo-pdf.js");
    const contexto = vm.createContext({ document });
    vm.runInContext(fs.readFileSync(archivo, "utf8"), contexto);
    const obtener = id => document.getElementById(id);
    obtener("abrir-catalogo-pdf").eventos.click();
    assert.equal(obtener("catalogo-pdf").hidden, false);
    assert.equal(obtener("productos-tapas").hidden, true);
    assert.equal(obtener("acceso-catalogo-pdf").hidden, true);
    assert.equal(obtener("abrir-catalogo-pdf")["aria-expanded"], "true");
    assert.equal(obtener("documento-catalogo-pdf").children.length, 8);
    for(let i = 1; i <= 8; i++){
        const imagen = obtener("documento-catalogo-pdf").children[i - 1].src;
        assert.equal(imagen, `tapas/hojas-catalogo/pagina-${String(i).padStart(2, "0")}.png`);
        const ruta = path.join(raiz, "estante_refrigeracion", ...imagen.split("/"));
        assert.equal(fs.readFileSync(ruta).subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
    }
    obtener("ampliar-pdf").eventos.click();
    assert.equal(obtener("documento-catalogo-pdf").style.width, "150%");
    obtener("documento-catalogo-pdf").children[0].eventos.error();
    assert.equal(obtener("error-catalogo-pdf").hidden, false);
    obtener("cerrar-catalogo-pdf").eventos.click();
    assert.equal(obtener("catalogo-pdf").hidden, true);
    assert.equal(obtener("productos-tapas").hidden, false);
    assert.equal(obtener("acceso-catalogo-pdf").hidden, false);
    assert.equal(obtener("abrir-catalogo-pdf")["aria-expanded"], "false");
    assert.equal(obtener("abrir-catalogo-pdf").enfocado, true);
});

test("las tarjetas muestran el código y marcasAuto solo cuando están cargados", () => {
    const catalogo = [{
        base: "https://ejemplo.test/catalogo/",
        estante: "Repuestos",
        categoria: "Filtros",
        productos: [{
            foto: "filtro.webp",
            codigo: "AR1643PM",
            aplicacion: "Filtro aire Seat Cordoba",
            marcasAuto: ["Fiat", "SEAT"],
            Marca: "Kobla",
            precio: "Consultar precio"
        }, {
            foto: "otro-filtro.webp",
            aplicacion: "Filtro aire Cherokee",
            marcasAuto: [],
            Marca: "Kobla",
            precio: "Consultar precio"
        }]
    }];
    const evaluar = cargarVisor(false, catalogo);
    const elementos = JSON.parse(evaluar(`JSON.stringify(
        hoja.children.map(tarjeta => tarjeta.children.map(elemento => ({
            className: elemento.className,
            textContent: elemento.textContent
        })))
    )`));
    assert.deepEqual(elementos[0].map(elemento => elemento.className),
        ["imagen", "codigo", "dato", "marcas-auto", "marca", "precio"]);
    assert.equal(elementos[0][1].textContent, "Código: AR1643PM");
    assert.equal(elementos[0][3].textContent, "Fiat / SEAT");
    assert.equal(elementos[0][4].textContent, "Kobla");
    assert.deepEqual(elementos[1].map(elemento => elemento.className),
        ["imagen", "dato", "marca", "precio"]);
});

test("el filtro de producto agrupa códigos sin alterar marcas compuestas ni fichas", () => {
    const evaluar = cargarVisor();
    for(const [producto, esperado] of [
        [{ marca: "Genoud 1050" }, "Genoud"],
        [{ marca: "genoud 2040" }, "Genoud"],
        [{ marca: "SM APK 128" }, "SM"],
        [{ Marca: "Kobla" }, "Kobla"],
        [{ marca: "  Heliodino  " }, "Heliodino"],
        [{ marca: "Marca Compuesta" }, "Marca Compuesta"],
        [{ marca: "" }, ""],
        [{}, ""]
    ]){
        assert.equal(evaluar(`marcaDelProducto(${JSON.stringify(producto)})`), esperado);
    }
    assert.throws(() => evaluar('marcaDelProducto({ marca: 42, aplicacion: "Inválida" })'),
        /Marca del producto inválida/);
    assert.equal(evaluar('productos.find(p => p.marca === "Genoud 1075").marcaProducto'), "Genoud");
    const opciones = JSON.parse(evaluar('JSON.stringify(filtroMarcaProducto.children)'));
    assert.equal(opciones.filter(o => o.value === "Genoud").length, 1);
    assert.ok(opciones.some(o => o.value === "sin-especificar"));
    assert.ok(opciones.every(o => !/^Genoud \d/.test(o.value)));
});

test("la marca Moskvitch no aparece en los filtros y sus fichas se conservan", () => {
    const fuente = path.join(raiz, "estante_encendido", "tapas_distribuidor", "tapa_distribuidor.js");
    const catalogo = cargar([fuente])[0];
    const fichas = catalogo.productos.filter(p => p.foto === "img/Tapa_distrib_Fiat_Lada_Aleko.png");
    assert.equal(fichas.length, 2);
    for(const ficha of fichas){
        assert.deepEqual(Array.from(ficha.marcasAuto), ["Fiat", "Lada"]);
    }
    const evaluar = cargarVisor();
    assert.equal(evaluar('filtroMarca.children.some(opcion => opcion.value === "Moskvitch")'), false);
});

test("los tres filtros se combinan, reinician la página y se limpian juntos", () => {
    const evaluar = cargarVisor();
    evaluar(`filtroMarcaProducto.value = "Heliodino";
        filtroMarca.value = "Fiat";
        filtroEstante.value = "Bombas de combustible y agua";
        actual = 3;
        filtroMarcaProducto.eventos.change();`);
    assert.equal(evaluar("filtrados.length"), 2);
    assert.equal(evaluar("actual"), 0);
    assert.equal(evaluar("contador.textContent"), "Página 1 de 1");
    evaluar('filtroMarca.value = "Ford"; filtroMarca.eventos.change();');
    assert.equal(evaluar("filtrados.length"), 0);
    assert.equal(evaluar("contador.textContent"), "Sin páginas");
    assert.equal(evaluar("siguiente.disabled && anterior.disabled"), true);
    evaluar("limpiar.eventos.click();");
    assert.equal(evaluar("filtrados.length === productos.length"), true);
    assert.equal(evaluar('filtroMarcaProducto.value + filtroMarca.value + filtroEstante.value'), "");
    evaluar('filtroMarcaProducto.value = "sin-especificar"; filtrar();');
    assert.equal(evaluar("filtrados.length > 0 && filtrados.every(p => !p.marcaProducto)"), true);
});

test("el filtro de producto también funciona en el catálogo local", () => {
    const evaluar = cargarVisor(false, cargar([fuenteBombas]));
    evaluar('filtroMarcaProducto.value = "Kobla"; filtroMarcaProducto.eventos.change();');
    assert.equal(evaluar("filtroEstante"), null);
    assert.equal(evaluar("filtrados.length"), 22);
    assert.equal(evaluar("contador.textContent"), "Página 1 de 6");
    evaluar("siguiente.eventos.click();");
    assert.equal(evaluar("contador.textContent"), "Página 2 de 6");
    evaluar("limpiar.eventos.click();");
    assert.equal(evaluar("filtrados.length"), 32);
    assert.equal(evaluar("actual"), 0);
});
