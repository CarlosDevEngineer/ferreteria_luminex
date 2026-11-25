export const proyecto = {
  titulo: "Ferretería Luminex — Sistema ERP",
  subtitulo: "Pruebas de software · Técnicas de caja blanca",
  framework: "Next.js 16 (App Router) · React 19 · Prisma 6 · PostgreSQL · Vitest 3",
  ejecucion: "npm test  →  vitest run",
  fecha: "8 de octubre de 2026",
};

export const fichas = [
  {
    num: 1,
    modulo: "USUARIOS",
    id: "CB-Usuarios-01",
    funcionalidad: "Validación de los campos obligatorios en el alta de usuarios.",
    archivo: "app/api/usuarios/route.ts — función POST(), línea 34",
    entrada: [
      "<b>Operación:</b> POST http://localhost:3000/api/usuarios",
      "<b>Sesión:</b> cookie <code>session</code> con rol ADMINISTRADOR",
      "<b>Cuerpo JSON:</b> { \"nombre\": \"Carlos\", \"apellido\": \"\", \"usuario\": \"\",<br>&nbsp;&nbsp;\"password\": \"\", \"id_rol\": 0 } &nbsp;(campos obligatorios vacíos)",
    ],
    condiciones: [
      "<b>C1 (L34)</b> Si algún obligatorio es vacío → se retorna 400.",
      "<b>C2 (L41-49)</b> Si todos están presentes → continúa hacia la consulta y el alta.",
    ],
    esperado:
      "HTTP 400 con { error: \"Nombre, apellido, usuario, contraseña y rol son obligatorios\" }. Ningún registro se inserta en la tabla usuarios.",
    obtenido:
      "HTTP 400 y el mensaje exacto esperado. Las aserciones not.toHaveBeenCalled() confirmaron que usuarios.findUnique y usuarios.create no se ejecutaron. Coincide con lo esperado.",
    estado: "APROBADO",
    evidencia: "tests/caja-blanca-5.test.ts › 5 pruebas de caja blanca › CB-Usuarios-01",
  },
  {
    num: 2,
    modulo: "CLIENTES",
    id: "CB-Clientes-01",
    funcionalidad: "Validación del campo obligatorio nombre en el alta de clientes.",
    archivo: "app/api/clientes/route.ts — función POST(), línea 48",
    entrada: [
      "<b>Operación:</b> POST http://localhost:3000/api/clientes",
      "<b>Sesión:</b> cookie <code>session</code> vigente",
      "<b>Cuerpo JSON:</b> { \"apellido\": \"Pérez\", \"ci_nit\": \"1234567\" } &nbsp;(sin nombre)",
    ],
    condiciones: [
      "<b>C1 (L41)</b> asStr(body.nombre) sobre un campo ausente → cadena vacía.",
      "<b>C2 (L48)</b> <code>if (!nombre)</code> es verdadero → se retorna 400 antes de crear.",
    ],
    esperado:
      "HTTP 400 con { error: \"El nombre es obligatorio\" }. No se ejecuta ninguna inserción en la tabla clientes.",
    obtenido:
      "HTTP 400 y el mensaje exacto esperado. La aserción not.toHaveBeenCalled() confirmó que clientes.create no fue invocado. Coincide con lo esperado.",
    estado: "APROBADO",
    evidencia: "tests/caja-blanca-5.test.ts › 5 pruebas de caja blanca › CB-Clientes-01",
  },
  {
    num: 3,
    modulo: "PROVEEDORES",
    id: "CB-Proveedores-01",
    funcionalidad: "Búsqueda de proveedores: rama del parámetro q vacío (filtro sin condiciones).",
    archivo: "app/api/proveedores/route.ts — función GET(), líneas 11-22",
    entrada: [
      "<b>Operación:</b> GET http://localhost:3000/api/proveedores?q=%20%20",
      "<b>Sesión:</b> cookie <code>session</code> vigente",
      "<b>Parámetro:</b> q = \"  \" (solo espacios, para ejercitar el recorte de asStr())",
    ],
    condiciones: [
      "<b>C1 (L11)</b> asStr() recorta la cadena → q = \"\" (vacía).",
      "<b>C2 (L14)</b> Operador ternario: con q vacío se toma la rama falsa → where = {}.",
    ],
    esperado:
      "prisma.proveedores.findMany se invoca con where = {} (sin clausula OR), orderBy { razon_social: \"asc\" } e include { _count: { select: { compras: true } } }.",
    obtenido:
      "El where capturado por el mock es un objeto vacío {}, sin ninguna rama OR; orderBy e include coinciden con lo especificado. Coincide con lo esperado.",
    estado: "APROBADO",
    evidencia: "tests/caja-blanca-5.test.ts › 5 pruebas de caja blanca › CB-Proveedores-01",
  },
  {
    num: 4,
    modulo: "PRODUCTOS",
    id: "CB-Productos-01",
    funcionalidad: "Alta de producto: rama condicional que registra el movimiento inicial cuando stock_actual > 0.",
    archivo: "app/api/productos/route.ts — función POST(), línea 103",
    entrada: [
      "<b>Operación:</b> POST http://localhost:3000/api/productos",
      "<b>Sesión:</b> cookie <code>session</code> con sub = 1",
      "<b>Cuerpo JSON:</b> { \"id_categoria\": 1, \"codigo\": \"MART-001\",<br>&nbsp;&nbsp;\"nombre\": \"Martillo\", \"unidad_medida\": \"UND\",<br>&nbsp;&nbsp;\"stock_minimo\": 5, \"stock_actual\": 20, \"ubicacion\": \"A-1\" }",
    ],
    condiciones: [
      "<b>C1 (L59-76)</b> Obligatorios, categoría activa y código único → no se retorna error.",
      "<b>C2 (L103)</b> <code>if (stockActual > 0)</code>: con 20 es verdadero → se inserta el movimiento ENTRADA.",
    ],
    esperado:
      "HTTP 201. Se crea el producto y su inventario con stock_actual = 20, y un movimiento de tipo ENTRADA con cantidad 20 y motivo \"Registro inicial de producto\".",
    obtenido:
      "HTTP 201; inventario.create se ejecutó una vez y movimientos_inventario.create una vez con tipo ENTRADA, cantidad 20, motivo \"Registro inicial de producto\" e id_usuario 1. Coincide con lo esperado.",
    estado: "APROBADO",
    evidencia: "tests/caja-blanca-5.test.ts › 5 pruebas de caja blanca › CB-Productos-01",
  },
  {
    num: 5,
    modulo: "COMPRAS",
    id: "CB-Compras-01",
    funcionalidad: "Cálculo de totales de la compra con el descuento acotado al subtotal y total nunca negativo.",
    archivo: "app/api/compras/route.ts — función POST(), líneas 107-109",
    entrada: [
      "<b>Operación:</b> POST http://localhost:3000/api/compras",
      "<b>Sesión:</b> cookie <code>session</code> con rol ADMINISTRADOR",
      "<b>Cuerpo JSON:</b> { \"id_proveedor\": 9, \"descuento\": 500,<br>&nbsp;&nbsp;\"items\": [ { \"id_producto\": 1, \"cantidad\": 4, \"precio_unitario\": 25 },<br>&nbsp;&nbsp;&nbsp;&nbsp;{ \"id_producto\": 2, \"cantidad\": 3, \"precio_unitario\": 100 } ] }",
    ],
    condiciones: [
      "<b>C1 (L107)</b> subtotal = (4 × 25) + (3 × 100) = 400.",
      "<b>C2 (L108)</b> descuento = Math.min(500, 400) → acotado al subtotal: 400.",
      "<b>C3 (L109)</b> total = Math.max(0, 400 − 400) → nunca resulta negativo: 0.",
      "<b>C4 (L131-149)</b> El producto con inventario incrementa el stock; el que no lo tiene crea la fila.",
    ],
    esperado:
      "HTTP 201. compras.create recibe subtotal = 400, descuento = 400 y total = 0; el detalle contiene las 2 líneas de la compra.",
    obtenido:
      "HTTP 201; subtotal 400, descuento 400 y total 0 (el descuento de 500 se acotó al subtotal). inventario.update se invocó con { increment: 4 } e inventario.create una vez, más 2 movimientos ENTRADA. Coincide con lo esperado.",
    estado: "APROBADO",
    evidencia: "tests/caja-blanca-5.test.ts › 5 pruebas de caja blanca › CB-Compras-01",
  },
];
