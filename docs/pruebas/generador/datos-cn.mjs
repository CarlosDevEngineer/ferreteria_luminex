export const proyecto = {
  titulo: "Ferretería Luminex — Sistema ERP",
  subtitulo: "Pruebas de software · Técnicas de caja negra",
  framework: "Next.js 16 (App Router) · React 19 · Prisma 6 · PostgreSQL · Vitest 3",
  ejecucion: "npm test  →  vitest run",
  fecha: "8 de octubre de 2026",
};

export const fichas = [
  {
    num: 1,
    modulo: "USUARIOS",
    id: "CN-Usuarios-01",
    funcionalidad: "Rechazo del alta de un usuario cuyo nombre de acceso ya existe (clase de equivalencia: valor duplicado).",
    precondiciones: [
      "Existe en el sistema un usuario con nombre de acceso <code>cramirez</code>.",
      "El actor mantiene una sesión vigente con rol ADMINISTRADOR.",
    ],
    entrada: [
      "<b>Operación:</b> POST http://localhost:3000/api/usuarios",
      "<b>Sesión:</b> cookie <code>session</code> con rol ADMINISTRADOR",
      "<b>Cuerpo JSON:</b> { \"nombre\": \"Carlos\", \"apellido\": \"Ramírez\",<br>&nbsp;&nbsp;\"usuario\": \"cramirez\", \"password\": \"Ferreteria2026\", \"id_rol\": 2 }",
    ],
    esperado:
      "HTTP 409 Conflict con { error: \"El nombre de usuario ya existe\" }. No se inserta ningún registro nuevo en la tabla usuarios.",
    obtenido:
      "HTTP 409 y el mensaje exacto esperado. La aserción not.toHaveBeenCalled() confirmó que usuarios.create no se ejecutó, por lo que no hubo inserción. Coincide con lo esperado.",
    estado: "APROBADO",
    evidencia: "tests/caja-negra-5.test.ts › 5 pruebas de caja negra › CN-Usuarios-01",
  },
  {
    num: 2,
    modulo: "CLIENTES",
    id: "CN-Clientes-01",
    funcionalidad: "Rechazo del alta de un cliente cuando no se proporciona el dato obligatorio nombre.",
    precondiciones: [
      "El actor dispone de una sesión vigente (cualquier perfil autenticado).",
      "La tabla de clientes no ha sido modificada desde el inicio de la prueba.",
    ],
    entrada: [
      "<b>Operación:</b> POST http://localhost:3000/api/clientes",
      "<b>Sesión:</b> cookie <code>session</code> vigente",
      "<b>Cuerpo JSON:</b> { \"apellido\": \"Pérez\", \"ci_nit\": \"1234567\" } &nbsp;(sin nombre)",
    ],
    esperado:
      "HTTP 400 Bad Request con { error: \"El nombre es obligatorio\" }. No se ejecuta ninguna inserción en la tabla clientes.",
    obtenido:
      "HTTP 400 y el mensaje exacto esperado. La aserción not.toHaveBeenCalled() confirmó que clientes.create no fue invocado. Coincide con lo esperado.",
    estado: "APROBADO",
    evidencia: "tests/caja-negra-5.test.ts › 5 pruebas de caja negra › CN-Clientes-01",
  },
  {
    num: 3,
    modulo: "PROVEEDORES",
    id: "CN-Proveedores-01",
    funcionalidad: "Control de acceso: rechazo de la consulta del catálogo de proveedores a un usuario no autenticado.",
    precondiciones: [
      "El navegador no envía la cookie <code>session</code>, o la cookie ha caducado.",
      "El usuario no ha iniciado sesión en el sistema.",
    ],
    entrada: [
      "<b>Operación:</b> GET http://localhost:3000/api/proveedores",
      "<b>Cabecera Cookie:</b> ausente",
      "<b>Parámetros de consulta:</b> ninguno",
    ],
    esperado:
      "HTTP 401 Unauthorized con { error: \"No autorizado\" }. La consulta a la base de datos no llega a ejecutarse y ningún dato se expone al solicitante.",
    obtenido:
      "HTTP 401 y el mensaje exacto esperado. La aserción not.toHaveBeenCalled() confirmó que proveedores.findMany no fue invocado. Coincide con lo esperado.",
    estado: "APROBADO",
    evidencia: "tests/caja-negra-5.test.ts › 5 pruebas de caja negra › CN-Proveedores-01",
  },
  {
    num: 4,
    modulo: "PRODUCTOS",
    id: "CN-Productos-01",
    funcionalidad: "Rechazo del alta de un producto cuyo código ya está registrado (restricción de unicidad).",
    precondiciones: [
      "Existe un producto con el código <code>MART-001</code> en el catálogo.",
      "La categoría <code>id_categoria = 1</code> está registrada y activa.",
      "El actor mantiene una sesión vigente.",
    ],
    entrada: [
      "<b>Operación:</b> POST http://localhost:3000/api/productos",
      "<b>Sesión:</b> cookie <code>session</code> vigente",
      "<b>Cuerpo JSON:</b> { \"id_categoria\": 1, \"codigo\": \"MART-001\",<br>&nbsp;&nbsp;\"nombre\": \"Martillo\", \"unidad_medida\": \"UND\" }",
    ],
    esperado:
      "HTTP 409 Conflict con { error: \"El código de producto ya existe\" }. No se abre ninguna transacción: ni el producto ni su inventario son creados.",
    obtenido:
      "HTTP 409 y el mensaje exacto esperado. La aserción not.toHaveBeenCalled() confirmó que prisma.$transaction no se ejecutó, por lo que no se creó ningún registro. Coincide con lo esperado.",
    estado: "APROBADO",
    evidencia: "tests/caja-negra-5.test.ts › 5 pruebas de caja negra › CN-Productos-01",
  },
  {
    num: 5,
    modulo: "COMPRAS",
    id: "CN-Compras-01",
    funcionalidad: "Rechazo de una compra que no contiene ninguna partida (lista de ítems vacía).",
    precondiciones: [
      "El actor mantiene una sesión con rol ADMINISTRADOR o ADMINISTRATIVO.",
      "El proveedor 9 se encuentra dado de alta y activo en el maestro.",
    ],
    entrada: [
      "<b>Operación:</b> POST http://localhost:3000/api/compras",
      "<b>Sesión:</b> cookie <code>session</code> con rol ADMINISTRADOR",
      "<b>Cuerpo JSON:</b> { \"id_proveedor\": 9, \"items\": [], \"descuento\": 0 }",
    ],
    esperado:
      "HTTP 400 Bad Request con { error: \"Agrega al menos un producto a la compra\" }. No se consulta el proveedor, no se abre transacción y el stock no se altera.",
    obtenido:
      "HTTP 400 y el mensaje exacto esperado. Las aserciones confirmaron que proveedores.findUnique y prisma.$transaction no fueron ejecutados. Coincide con lo esperado.",
    estado: "APROBADO",
    evidencia: "tests/caja-negra-5.test.ts › 5 pruebas de caja negra › CN-Compras-01",
  },
];
