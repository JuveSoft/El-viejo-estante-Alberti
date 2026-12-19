<?php
if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

$directorio = realpath($argv[1] ?? __DIR__);
if ($directorio === false) {
    throw new RuntimeException('No se encontró el directorio del catálogo.');
}
$versiones = [];
foreach (glob($directorio . '/estilos/*.css') as $archivo) {
    $css = file_get_contents($archivo);
    if ($css === false) {
        exit(1);
    }
    $versiones[basename($archivo)] = substr(hash('sha256', str_replace("\r\n", "\n", $css)), 0, 12);
}

function versionar(string $archivo, array $versiones, bool $copiaLocal = false): bool
{
    $html = file_get_contents($archivo);
    if ($html === false) {
        exit(1);
    }
    $nuevo = preg_replace_callback(
        '~(href="(?:\.\./)*estilos/([^"/?]+\.css))(?:\?v=[a-f0-9]+)?(?=")~',
        function ($enlace) use ($versiones, $copiaLocal) {
            if (!isset($versiones[$enlace[2]])) {
                if ($copiaLocal) {
                    return $enlace[0];
                }
                throw new RuntimeException("No existe estilos/" . $enlace[2]);
            }
            return $enlace[1] . '?v=' . $versiones[$enlace[2]];
        },
        $html
    );
    if ($nuevo === $html) {
        return false;
    }
    if ($nuevo === null || file_put_contents($archivo, $nuevo) !== strlen($nuevo)) {
        exit(1);
    }
    return true;
}

$archivos = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($directorio, FilesystemIterator::SKIP_DOTS));
foreach ($archivos as $pagina) {
    if ($pagina->getExtension() !== 'html' || !versionar($pagina->getPathname(), $versiones)) {
        continue;
    }
    $ruta = substr($pagina->getPathname(), strlen($directorio) + 1);
    $local = __DIR__ . '/' . $ruta;
    if (isset($argv[1]) && is_file($local) && !is_link($local)) {
        versionar($local, $versiones, true);
    }
    echo str_replace('\\', '/', $ruta), isset($argv[1]) ? "\0" : PHP_EOL;
}
