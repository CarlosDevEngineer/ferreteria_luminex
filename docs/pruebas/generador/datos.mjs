export const proyecto = {
  titulo: "Ferretería Luminex — Sistema ERP",
  subtitulo: "Pruebas de software · Técnicas de caja blanca y caja negra",
  framework: "Next.js 16 (App Router) · React 19 · Prisma 6 · PostgreSQL · Vitest 3",
  ejecucion: "npm test  →  vitest run",
  fecha: "27 de septiembre de 2026",
};

export const modulos = [
  {
    num: 1,
    nombre: "USUARIOS",
    descripcion:
      "Administração de las cuentas de usuario del sistema: alta con verificación de rol, cifrado de contraseña y control de acceso por perfil.",
    casos: [
      {
        tipo: "blanca",
        id: "CB-Usuarios-01",
        funcionalidad:
          "Alta de usuario del sistema con validación de integridad referencial del rol y cifrado de la contraseña mediante bcrypt (coste 10).",
        archivo:
          "app/api/usuarios/route.ts — función POST() (líneas 15-64)<br>Auxiliares: lib/api.ts → requireAdmin() (8-25), asStr() (37-39), asInt() (27-30)",
        entrada: [
          "<b>Operación:</b> POST http://localhost:3000/api/usuarios",
          "<b>Cabecera:</b> Content-Type: application/json",
          "<b>Sesión:</b> cookie <code>session</code> con rol ADMINISTRADOR (sub = 1)",
          "<b>Cuerpo JSON:</b> { \"nombre\": \"Carlos\", \"apellido\": \"Ramírez\", \"usuario\": \"cramirez\",<br>&nbsp;&nbsp;\"password\": \"Ferreteria2026\", \"id_rol\": 2, \"telefono\": \"70011122\",<br>&nbsp;&nbsp;\"correo\": \"cramirez@luminex.bo\" }",
        ],
        condiciones: [
          "<b>C1 (L16-17)</b> requireAdmin(): la sesión existe y su rol pertenece a ADMIN_ROLES → continúa el flujo.",
          "<b>C2 (L30)</b> Obligatorios: nombre, apellido, usuario, password e id_rol distintos de cadena vacía → no se retorna 400.",
          "<b>C3 (L37-40)</b> Unicidad: usuarios.findUnique({ usuario: 'cramirez' }) devuelve null → no se retorna 409.",
          "<b>C4 (L42-45)</b> Integridad referencial: el rol id_rol = 2 existe y tiene estado = true → no se retorna 400.",
          "<b>C5 (L47)</b> Cifrado: se ejecuta bcrypt.hash(password, 10).",
          "<b>C6 (L28)</b> Estado por defecto: estado = (body.estado !== false) → true.",
        ],
        caminos: [
          "requireAdmin() resuelve la sesión desde la cookie y valida el perfil (C1).",
          "request.json() se procesa con .catch(() => null); los campos se normalizan con asStr() y asInt() (trim + truncado).",
          "Se evalúa C2: todas las condiciones son verdaderas → se omite la respuesta 400.",
          "Se evalúa C3: no existe duplicado → se omite la respuesta 409.",
          "Se evalúa C4: el rol está activo → se omite la respuesta 400.",
          "bcrypt.hash genera una cadena de 60 caracteres con prefijo $2b$10$.",
          "prisma.usuarios.create inserta el registro con la contraseña cifrada y las relaciones incluidas.",
          "La ruta responde 201 Created con el usuario y su rol.",
        ],
        esperado:
          "HTTP 201 Created. Cuerpo { ok: true, usuario: { id_usuario, nombre, apellido, usuario, id_rol: 2, estado: true, roles: {...} } }. El campo password persistido es un hash bcrypt de 60 caracteres cuyo prefijo indica coste 10 y resulta distinto de la contraseña en claro; la verificación bcrypt.compare() con la contraseña original devuelve true.",
        obtenido:
          "HTTP 201 Created; ok = true. usuarios.findUnique fue invocado con { where: { usuario: 'cramirez' } } y roles.findUnique con { where: { id_rol: 2 } }. usuarios.create se ejecutó una sola vez con estado = true e id_rol = 2. El valor almacenado en password presenta formato $2b$10$ y bcrypt.compare() devolvió true, confirmando el cifrado. El comportamiento coincide con lo esperado.",
        estado: "APROBADO",
        evidencia: "tests/usuarios.test.ts › Módulo Usuarios › PRUEBA DE CAJA BLANCA — CB-Usuarios-01",
      },
      {
        tipo: "negra",
        id: "CN-Usuarios-01",
        funcionalidad:
          "Rechazo del alta de un usuario cuyo nombre de acceso ya se encuentra registrado (clase de equivalencia: valores duplicados).",
        precondiciones: [
          "Existe en la base de datos un usuario con nombre de acceso <code>cramirez</code>.",
          "El actor mantiene una sesión vigente con rol ADMINISTRADOR.",
          "La tabla usuarios no ha sido modificada desde el inicio de la prueba.",
        ],
        entrada: [
          "<b>Operación:</b> POST http://localhost:3000/api/usuarios",
          "<b>Sesión:</b> cookie <code>session</code> con rol ADMINISTRADOR (sub = 1)",
          "<b>Cuerpo JSON:</b> idéntico al caso CB-Usuarios-01, es decir, <code>usuario = \"cramirez\"</code>.",
        ],
        esperado:
          "HTTP 409 Conflict. Cuerpo { error: \"El nombre de usuario ya existe\" }. Ningún registro nuevo es insertado en la tabla usuarios, es decir, el número de usuarios del sistema permanece inalterado.",
        obtenido:
          "HTTP 409 Conflict; error = \"El nombre de usuario ya existe\". Las aserciones not.toHaveBeenCalled() confirmaron que prisma.usuarios.create y prisma.roles.findUnique no fueron ejecutados, por lo que no se insertó ningún registro. La respuesta coincide con lo esperado.",
        estado: "APROBADO",
        evidencia: "tests/usuarios.test.ts › Módulo Usuarios › PRUEBA DE CAJA NEGRA — CN-Usuarios-01",
      },
    ],
  },

  {
    num: 2,
    nombre: "CLIENTES",
    descripcion:
      "Gestión de la cartera de clientes: registro, consulta ordenada, búsqueda multicampo y actualización de sus datos.",
    casos: [
      {
        tipo: "blanca",
        id: "CB-Clientes-01",
        funcionalidad:
          "Construcción del predicado de búsqueda whereCliente(): construcción del operador OR con cuatro ramas y con la rama de salida rápida por parámetro ausente.",
        archivo:
          "app/api/clientes/route.ts — función whereCliente() (líneas 7-17), invocada por GET() (líneas 19-33)",
        entrada: [
          "<b>Operación A:</b> GET http://localhost:3000/api/clientes?q=%20123%20",
          "<b>Operación B:</b> GET http://localhost:3000/api/clientes &nbsp;(sin parámetro <code>q</code>)",
          "<b>Sesión:</b> cookie <code>session</code> con rol ADMINISTRADOR (sub = 1)",
          "<b>Parámetro:</b> q = \" 123 \" (espacios delimitadores para ejercitar el recorte de asStr())",
        ],
        condiciones: [
          "<b>C1 (L8)</b> Condición de salida rápida <code>if (!q) return {}</code>: con q = '123' la condición es falsa y se construye el OR; sin q la condición es verdadera y devuelve un filtro vacío.",
          "<b>C2 (L10-15)</b> Cuatro ramas al mismo nivel dentro del mismo array: nombre, apellido, ci_nit y telefono.",
          "<b>C3 (L11-13)</b> Tres ramas declaran <code>mode: \"insensitive\"</code> (comparación sin distinción de mayúsculas y minúsculas).",
          "<b>C4 (L14)</b> La rama telefono se emite sin <code>mode</code>, por lo que Prisma aplica la collation por defecto de PostgreSQL.",
          "<b>C5 (L28-29)</b> Proyección: include solicita el contador de ventas asociadas y orderBy ordena por nombre ascendente.",
        ],
        caminos: [
          "GET() valida la sesión mediante requireSession() y extrae q de la URL con asStr() → ' 123 ' se convierte en '123'.",
          "Se invoca whereCliente('123'): C1 se evalúa falsa.",
          "C2 construye el array OR con cuatro objetos, uno por campo indexable.",
          "C3 y C4 determinan el modo de comparación de cada rama; la rama telefono queda sin modo explícito.",
          "findMany recibe el filtro, la proyección y el orden; la ruta responde 200 con el conjunto de clientes.",
          "Segundo escenario: whereCliente('') dispara C1 verdadera y devuelve {}, Recovery total de clientes.",
        ],
        esperado:
          "whereCliente('123') devuelve un objeto con la clave OR que contiene exactamente 4 elementos: { nombre: { contains: '123', mode: 'insensitive' } }, { apellido: { contains: '123', mode: 'insensitive' } }, { ci_nit: { contains: '123', mode: 'insensitive' } } y { telefono: { contains: '123' } }. whereCliente('') devuelve un objeto vacío. La consulta se emite con orderBy { nombre: 'asc' } e include { _count: { select: { ventas: true } } }.",
        obtenido:
          "El filtro capturado por el mock presenta un array OR de 4 elementos; los índices 0, 1 y 2 coinciden literalmente con las ramas esperadas e incluyen mode = 'insensitive'; el índice 3 corresponde a telefono y se emite sin la propiedad mode. En el escenario sin q el where capturado es un objeto vacío ({}). orderBy e include coinciden exactamente con lo especificado.",
        estado: "APROBADO",
        evidencia: "tests/clientes.test.ts › Módulo Clientes › PRUEBA DE CAJA BLANCA — CB-Clientes-01",
      },
      {
        tipo: "negra",
        id: "CN-Clientes-01",
        funcionalidad: "Rechazo del alta de un cliente cuando el dato obligatorio nombre no fue proporcionado.",
        precondiciones: [
          "El actor dispone de una sesión vigente (cualquier perfil autenticado).",
          "La colección de clientes no ha sido alterada desde el inicio de la prueba.",
        ],
        entrada: [
          "<b>Operación:</b> POST http://localhost:3000/api/clientes",
          "<b>Sesión:</b> cookie <code>session</code> con rol ADMINISTRADOR (sub = 1)",
          "<b>Cuerpo JSON:</b> { \"nombre\": \"   \", \"apellido\": \"Pérez\", \"ci_nit\": \"1234567\" }",
        ],
        esperado:
          "HTTP 400 Bad Request. Cuerpo { error: \"El nombre es obligatorio\" }. No se ejecuta ninguna inserción en la tabla clientes.",
        obtenido:
          "HTTP 400 Bad Request; error = \"El nombre es obligatorio\". La aserción not.toHaveBeenCalled() confirmó que prisma.clientes.create no fue invocado. La cadena compuesta únicamente por espacios fue normalizada a cadena vacía por asStr() y rechazada por la validación de la línea 48. La respuesta coincide con lo esperado.",
        estado: "APROBADO",
        evidencia: "tests/clientes.test.ts › Módulo Clientes › PRUEBA DE CAJA NEGRA — CN-Clientes-01",
      },
    ],
  },

  {
    num: 3,
    nombre: "PROVEEDORES",
    descripcion:
      "Manejo de la cadena de suministro: alta de proveedores con normalización de campos, búsqueda por razón social, NIT o contacto.",
    casos: [
      {
        tipo: "blanca",
        id: "CB-Proveedores-01",
        funcionalidad:
          "Alta de proveedor con normalización de cadenas de texto (recorte de espacios) y conversión de valores vacíos o no textuales a NULL.",
        archivo:
          "app/api/proveedores/route.ts — función POST() (líneas 30-53)<br>Auxiliares: lib/api.ts → requireSession() (8-14), asStr() (37-39)",
        entrada: [
          "<b>Operación:</b> POST http://localhost:3000/api/proveedores",
          "<b>Sesión:</b> cookie <code>session</code> con rol ADMINISTRADOR (sub = 1)",
          "<b>Cuerpo JSON:</b> { \"razon_social\": \"   Aceros del Norte S.A.   \",<br>&nbsp;&nbsp;\"contacto\": \"\", \"nit\": \" 1234567 \", \"telefono\": null,<br>&nbsp;&nbsp;\"correo\": \"   \", \"direccion\": \"\" }",
        ],
        condiciones: [
          "<b>C1 (L31-32)</b> requireSession(): la sesión existe y no es nula → continúa el flujo.",
          "<b>C2 (L38)</b> asStr() aplica String.trim(): la razón social queda normalizada antes de evaluar la obligatoriedad.",
          "<b>C3 (L37-39)</b> <code>if (!razonSocial)</code>: tras el recorte la cadena es truthy → no se retorna 400.",
          "<b>C4 (L44-48)</b> Expresión <code>asStr(x) || null</code>: las cadenas vacías se transforman en NULL en los campos opcionales.",
          "<b>C5 (L38 + L44)</b> asStr() sobre un valor no textual (telefono = null) devuelve cadena vacía y termina en NULL.",
        ],
        caminos: [
          "requireSession() valida la cookie y devuelve la sesión (C1).",
          "El cuerpo se lee con request.json().catch(() => null) y cada campo pasa por asStr().",
          "C2 recorta la razón social; C3 evalúa la condición de obligatoriedad y la evalúa como falsa.",
          "Se aplican los especificadores de campo en la llamada a proveedores.create.",
          "C4 y C5 convierten contacto, telefono, correo y direccion en NULL, conservando nit con su recorte.",
          "prisma.proveedores.create inserta el registro y la ruta responde 201 Created.",
        ],
        esperado:
          "HTTP 201 Created con cuerpo { ok: true, proveedor }. prisma.proveedores.create se invoca con razon_social = \"Aceros del Norte S.A.\" (espacios recortados), nit = \"1234567\" (espacios recortados) y los campos contacto, telefono, correo y direccion con valor null.",
        obtenido:
          "HTTP 201 Created; ok = true; proveedores.create fue invocado exactamente una vez. El argumento contiene razon_social = \"Aceros del Norte S.A.\" y nit = \"1234567\", ambas cadenas recortadas, mientras que los campos opcionales contacto, telefono, correo y direccion se persistieron con valor null. La aserción sobre la forma exacta del argumento de creación confirmó cada campo. La respuesta coincide con lo esperado.",
        estado: "APROBADO",
        evidencia: "tests/proveedores.test.ts › Módulo Proveedores › PRUEBA DE CAJA BLANCA — CB-Proveedores-01",
      },
      {
        tipo: "negra",
        id: "CN-Proveedores-01",
        funcionalidad:
          "Control de acceso: rechazo de la consulta del catálogo de proveedores a un usuario no autenticado.",
        precondiciones: [
          "El navegador no envía la cookie <code>session</code>, o la cookie presente ha caducado.",
          "El usuario no ha iniciado sesión en el sistema.",
        ],
        entrada: [
          "<b>Operación:</b> GET http://localhost:3000/api/proveedores",
          "<b>Cabecera Cookie:</b> ausente",
          "<b>Parámetros de consulta:</b> ninguno",
        ],
        esperado:
          "HTTP 401 Unauthorized. Cuerpo { error: \"No autorizado\" }. La consulta a la base de datos no llega a ejecutarse, de modo que ningún dato de proveedores se expone al solicitante.",
        obtenido:
          "HTTP 401 Unauthorized; error = \"No autorizado\". La aserción not.toHaveBeenCalled() confirmó que prisma.proveedores.findMany no fue invocado. La función requireSession() (lib/api.ts:8-14) interceptó la petición y devolvió la respuesta de error antes de acceder a los datos. La respuesta coincide con lo esperado.",
        estado: "APROBADO",
        evidencia: "tests/proveedores.test.ts › Módulo Proveedores › PRUEBA DE CAJA NEGRA — CN-Proveedores-01",
      },
    ],
  },

  {
    num: 4,
    nombre: "PRODUCTOS",
    descripcion:
      "Catálogo maestro de artículos: alta transaccional que crea el producto junto a su inventario y deja traza del movimiento inicial de existencias.",
    casos: [
      {
        tipo: "blanca",
        id: "CB-Productos-01",
        funcionalidad:
          "Alta de producto mediante transacción: creación conjunta de producto, inventario y movimiento de inventario condicionado al valor del stock inicial.",
        archivo:
          "app/api/productos/route.ts — función POST() (líneas 39-119)<br>Rama condicional analizada: línea 103 (<code>if (stockActual > 0)</code>)",
        entrada: [
          "<b>Operación:</b> POST http://localhost:3000/api/productos",
          "<b>Sesión:</b> cookie <code>session</code> con sub = 5 (id_usuario de la sesión)",
          "<b>Escenario A — rama verdadera:</b> { \"id_categoria\": 2, \"codigo\": \"PRD-001\",<br>&nbsp;&nbsp;\"nombre\": \"Cemento Portland\", \"descripcion\": \"Cemento de uso general 50 kg\",<br>&nbsp;&nbsp;\"unidad_medida\": \"Bolsa\", \"precio_compra\": 32.5, \"precio_venta\": 45,<br>&nbsp;&nbsp;\"stock_minimo\": 10, \"stock_actual\": 50, \"ubicacion\": \"Estante A-1\" }",
          "<b>Escenario B — rama falsa:</b> el mismo cuerpo con \"stock_actual\": 0",
        ],
        condiciones: [
          "<b>C1 (L40-41)</b> requireSession(): la sesión es válida → continúa.",
          "<b>C2 (L43)</b> idUsuarioSesion = asInt(session.sub) = 5, utilizado para la trazabilidad del movimiento.",
          "<b>C3 (L59-64)</b> Obligatorios: id_categoria, codigo, nombre y unidad_medida presentes → no se retorna 400.",
          "<b>C4 (L66-71)</b> La categoría 2 existe y tiene estado = true → no se retorna 400.",
          "<b>C5 (L73-76)</b> El código 'PRD-001' no está registrado → no se retorna 409.",
          "<b>C6 (L78)</b> Las tres escrituras se ejecutan dentro de prisma.$transaction, garantizando atomicidad.",
          "<b>C7 (L103)</b> <code>if (stockActual > 0)</code>: con 50 la condición es verdadera y se inserta el movimiento; con 0 es falsa y se omite.",
        ],
        caminos: [
          "requireSession() valida la sesión y C2 extrae el identificador del usuario (5).",
          "Se validan los obligatorios (C3) y la existencia y estado de la categoría (C4).",
          "Se comprueba la unicidad del código (C5); al no existir duplicado se continúa.",
          "Se abre la transacción y se crea el producto con todos sus atributos (L79-92).",
          "Dentro de la misma transacción se crea el inventario asociado con stock_actual, stock_minimo y ubicacion (L94-101).",
          "C7 se cumple: se inserta el movimiento de tipo ENTRADA con el motivo \"Registro inicial de producto\" (L103-113).",
          "La transacción se confirma y la ruta responde 201 Created.",
          "Contraste de la rama: con stock_actual = 0, C7 es falsa, el inventario se actualiza pero no se registra movimiento; la transacción contiene 2 de las 3 operaciones.",
        ],
        esperado:
          "HTTP 201 Created con cuerpo { ok: true, producto }. La transacción contiene 3 operaciones, y la tercera es movimientos_inventario.create({ data: { id_producto: 101, id_usuario: 5, tipo_movimiento: \"ENTRADA\", cantidad: 50, motivo: \"Registro inicial de producto\" } }). El inventario se crea con { id_producto: 101, stock_actual: 50, stock_minimo: 10, ubicacion: \"Estante A-1\" }. En el escenario B, la respuesta es 201 y no se crea ningún movimiento de inventario.",
        obtenido:
          "HTTP 201 Created; ok = true. $transaction fue invocado una vez. productos.create e inventario.create se ejecutaron una vez cada uno, y el inventario recibió { id_producto: 101, stock_actual: 50, stock_minimo: 10, ubicacion: \"Estante A-1\" }. movimientos_inventario.create se invocó exactamente una vez con los valores id_producto = 101, id_usuario = 5, tipo_movimiento = \"ENTRADA\", cantidad = 50 y motivo = \"Registro inicial de producto\". En el escenario B la ruta respondió 201 y no hubo ninguna llamada a movimientos_inventario.create. Comportamiento conforme a lo esperado.",
        estado: "APROBADO",
        evidencia: "tests/productos.test.ts › Módulo Productos › PRUEBA DE CAJA BLANCA — CB-Productos-01",
      },
      {
        tipo: "negra",
        id: "CN-Productos-01",
        funcionalidad:
          "Rechazo del alta de un producto cuyo código ya se encuentra registrado (restricción de unicidad de clave de negocio).",
        precondiciones: [
          "Existe un producto con el código <code>PRD-001</code> en el catálogo.",
          "La categoría <code>id_categoria = 2</code> se encuentra registrada y activa.",
          "El actor mantiene una sesión vigente.",
        ],
        entrada: [
          "<b>Operación:</b> POST http://localhost:3000/api/productos",
          "<b>Cuerpo JSON:</b> cuerpo completo del escenario A de CB-Productos-01, cuyo campo <code>codigo</code> ya está en uso.",
        ],
        esperado:
          "HTTP 409 Conflict. Cuerpo { error: \"El código de producto ya existe\" }. No se abre ninguna transacción: ni el producto ni su inventario son creados, y la respuesta no contiene datos del producto.",
        obtenido:
          "HTTP 409 Conflict; error = \"El código de producto ya existe\". Las aserciones de no invocación confirmaron que prisma.$transaction, productos.create e inventario.create no fueron ejecutados, por lo que no se generó ningún registro. La respuesta coincide con lo esperado.",
        estado: "APROBADO",
        evidencia: "tests/productos.test.ts › Módulo Productos › PRUEBA DE CAJA NEGRA — CN-Productos-01",
      },
    ],
  },

  {
    num: 5,
    nombre: "COMPRAS",
    descripcion:
      "Ingreso de mercadería: registro de compras a proveedores con incremento automático del stock y asiento de auditoría por partida.",
    casos: [
      {
        tipo: "blanca",
        id: "CB-Compras-01",
        funcionalidad:
          "Cálculo de los totales de la compra con saturación del descuento global al subtotal, garantía de total no negativo y actualización del inventario por partidas.",
        archivo:
          "app/api/compras/route.ts — función POST() (líneas 41-165)<br>Cálculo de totales: 107-109 · Actualización de inventario y asientos: 131-158",
        entrada: [
          "<b>Operación:</b> POST http://localhost:3000/api/compras",
          "<b>Sesión:</b> cookie <code>session</code> con rol ADMINISTRADOR (sub = 1)",
          "<b>Cuerpo JSON:</b> { \"id_proveedor\": 3,<br>&nbsp;&nbsp;\"items\": [ { \"id_producto\": 1, \"cantidad\": 10, \"precio_unitario\": 25 },<br>&nbsp;&nbsp;&nbsp;&nbsp;{ \"id_producto\": 2, \"cantidad\": 4, \"precio_unitario\": 50 } ],<br>&nbsp;&nbsp;\"descuento\": 1000, \"numero_factura\": \"0001-0012\" }",
          "<b>Estado previo:</b> producto 1 con stock 20; producto 2 con stock 5; proveedor 3 activo",
        ],
        condiciones: [
          "<b>C1 (L42-43)</b> requireAdmin(): el rol pertenece a ADMIN_ROLES → continúa.",
          "<b>C2 (L48-50)</b> La colección items contiene elementos → no se retorna 400.",
          "<b>C3 (L59-66)</b> id_proveedor está presente, el proveedor existe y está activo.",
          "<b>C4 (L77-82)</b> Cada partida cumple id_producto ≠ 0, cantidad > 0 y precio_unitario > 0.",
          "<b>C5 (L96-105)</b> Importe base por partida = cantidad × precio_unitario.",
          "<b>C6 (L108)</b> descuentoAplicado = Math.min(descuentoGlobal, subtotal) → el descuento queda acotado al 450.",
          "<b>C7 (L109)</b> total = Math.max(0, subtotal − descuentoAplicado) → el total nunca resulta negativo.",
          "<b>C8 (L131-149)</b> El inventario existe → se incrementa; si no existiera → se crea con la cantidad comprada.",
          "<b>C9 (L150-158)</b> Por cada partida se asienta un movimiento de tipo ENTRADA.",
        ],
        caminos: [
          "requireAdmin() valida la sesión y el perfil del actor (C1).",
          "Se valida el contenido de items (C2) y la referencia del proveedor (C3).",
          "Se valida partida por partida la terna producto / cantidad / precio (C4).",
          "C5 calcula los importes: 10 × 25 = 250 y 4 × 50 = 200; el subtotal acumula 450.",
          "C6 acota el descuento de 1000 al subtotal: min(1000, 450) = 450.",
          "C7 calcula el total: max(0, 450 − 450) = 0, sin presentar importe negativo.",
          "Se abre la transacción: compras.create con el detalle anidado (112-129).",
          "C8 incrementa el stock de ambas partidas y C9 registra los dos movimientos ENTRADA con motivo \"Compra a proveedor\".",
          "La transacción se confirma y la ruta responde 201 Created.",
        ],
        esperado:
          "HTTP 201 Created. compras.create recibe subtotal = 450, descuento = 450 y total = 0. El detalle anidado contiene [{ id_producto: 1, cantidad: 10, precio_unitario: 25, subtotal: 250 }, { id_producto: 2, cantidad: 4, precio_unitario: 50, subtotal: 200 }]. inventario.update se invoca dos veces con stock_actual: { increment: N } y fecha_actualizacion. Se registran dos movimientos de tipo ENTRADA con el motivo \"Compra a proveedor\".",
        obtenido:
          "HTTP 201 Created; ok = true. El argumento de compras.create presenta detalle_compra.create con los dos objetos esperados (subtotales 250 y 200), subtotal = 450, descuento = 450 y total = 0, lo que confirma la saturación del descuento y la protección frente a totales negativos. inventario.update fue invocado 2 veces, la primera con { where: { id_producto: 1 }, data: { stock_actual: { increment: 10 }, fecha_actualizacion: Date } }. movimientos_inventario.create fue invocado 2 veces, la primera con id_producto = 1, id_usuario = 1, tipo_movimiento = \"ENTRADA\", cantidad = 10 y motivo = \"Compra a proveedor\". Todo coincide con lo esperado.",
        estado: "APROBADO",
        evidencia: "tests/compras.test.ts › Módulo Compras › PRUEBA DE CAJA BLANCA — CB-Compras-01",
      },
      {
        tipo: "negra",
        id: "CN-Compras-01",
        funcionalidad: "Rechazo de una compra que no contiene ninguna partida (partida vacía).",
        precondiciones: [
          "El actor mantiene una sesión con rol ADMINISTRADOR o ADMINISTRATIVO.",
          "El proveedor 3 se encuentra dado de alta y activo en el maestro.",
        ],
        entrada: [
          "<b>Operación:</b> POST http://localhost:3000/api/compras",
          "<b>Cuerpo JSON:</b> { \"id_proveedor\": 3, \"items\": [], \"descuento\": 0 }",
        ],
        esperado:
          "HTTP 400 Bad Request. Cuerpo { error: \"Agrega al menos un producto a la compra\" }. No se consulta el proveedor, no se abre ninguna transacción y no se altera el stock.",
        obtenido:
          "HTTP 400 Bad Request; error = \"Agrega al menos un producto a la compra\". Las aserciones de no invocación confirmaron que prisma.proveedores.findUnique y prisma.$transaction no fueron ejecutados. La validación de la línea 48 detuvo el flujo antes de cualquier acceso a los datos. La respuesta coincide con lo esperado.",
        estado: "APROBADO",
        evidencia: "tests/compras.test.ts › Módulo Compras › PRUEBA DE CAJA NEGRA — CN-Compras-01",
      },
    ],
  },

  {
    num: 6,
    nombre: "VENTAS",
    descripcion:
      "Registro de ventas con emisión de correlativo anual, cálculo de descuentos por línea, descuento de existencias y validación de stock.",
    casos: [
      {
        tipo: "blanca",
        id: "CB-Ventas-01",
        funcionalidad:
          "Registro de venta con generación del correlativo FV-AAAA-000000, acotamiento del descuento de línea al importe base y descuento atómico de existencias.",
        archivo:
          "app/api/ventas/route.ts — función POST() (líneas 61-228)<br>Correlativo: 158-163 · Detalle y totales: 165-182 · Asiento de salida: 205-221",
        entrada: [
          "<b>Operación:</b> POST http://localhost:3000/api/ventas",
          "<b>Sesión:</b> cookie <code>session</code> con rol VENDEDOR (sub = 7)",
          "<b>Reloj del sistema:</b> fijado en 2026-03-15T10:30:00.000Z para hacer determinista el correlativo",
          "<b>Cuerpo JSON:</b> { \"id_cliente\": 30,<br>&nbsp;&nbsp;\"items\": [ { \"id_producto\": 1, \"cantidad\": 2, \"descuento\": 20 } ],<br>&nbsp;&nbsp;\"metodo_pago\": \"TARJETA\" }",
          "<b>Estado previo:</b> producto 1 activo, precio_venta = 45, stock_actual = 100; ventas.count = 0",
        ],
        condiciones: [
          "<b>C1 (L62-63)</b> requireSession(): la sesión es válida → continúa.",
          "<b>C2 (L68-70)</b> items contiene al menos un elemento → no se retorna 400.",
          "<b>C3 (L73-75)</b> metodo_pago pertenece a { EFECTIVO, TARJETA, TRANSFERENCIA } → se conserva el valor; en caso contrario se usaría EFECTIVO.",
          "<b>C4 (L85-90)</b> El cliente 30 existe en la base de datos.",
          "<b>C5 (L128-130)</b> Cada partida tiene id_producto válido y cantidad mayor que cero.",
          "<b>C6 (L139-156)</b> El producto existe, está activo, tiene inventario y su stock (100) cubre la cantidad solicitada (2).",
          "<b>C7 (L158-163)</b> prefijo = \"FV-2026-\" y número = String(count + 1).padStart(6, \"0\").",
          "<b>C8 (L170)</b> descuentoLinea = Math.min(descuento, base) → el descuento nunca supera el importe de la línea.",
          "<b>C9 (L180-182)</b> subtotal, descuento aplicado y total calculado con las protecciones Math.min y Math.max.",
        ],
        caminos: [
          "requireSession() valida la cookie y C2 confirma la existencia de partidas.",
          "C3 valida el método de pago y C4 confirma la existencia del cliente.",
          "C5 valida la partida y el producto se carga con su inventario mediante findMany.",
          "C6 supera las cuatro comprobaciones: existencia, estado activo, inventario presente y stock suficiente.",
          "C7 cuenta las ventas con el prefijo del ejercicio y construye el correlativo FV-2026-000001.",
          "C8 calcula la base 2 × 45 = 90, acota el descuento a min(20, 90) = 20 y obtiene un subtotal de línea de 70.",
          "C9 agrega el subtotal y, al no existir descuento global, aplica descuento = 0 y total = 70.",
          "Dentro de la transacción se crea la venta y, por cada partida, se descuenta el stock y se asienta el movimiento SALIDA con el motivo \"Venta FV-2026-000001\".",
          "La transacción se confirma y la ruta responde 201 Created.",
        ],
        esperado:
          "HTTP 201 Created con cuerpo { ok: true, venta }. ventas.count se invoca con { where: { numero_factura: { startsWith: \"FV-2026-\" } } }. ventas.create recibe numero_factura = \"FV-2026-000001\", detalle [{ id_producto: 1, cantidad: 2, precio_unitario: 45, descuento: 20, subtotal: 70 }], subtotal = 70, descuento = 0, total = 70, metodo_pago = \"TARJETA\" e id_usuario = 7. inventario.update descuenta 2 unidades y se crea un movimiento SALIDA de 2 unidades con motivo \"Venta FV-2026-000001\".",
        obtenido:
          "HTTP 201 Created; ok = true. ventas.count fue invocado con el prefijo \"FV-2026-\", lo que confirma la dependencia del correlativo del año en curso. El correlativo persistido es \"FV-2026-000001\". El detalle presenta precio_unitario = 45, descuento = 20 y subtotal = 70; los totales son subtotal = 70, descuento = 0 y total = 70, con metodo_pago = \"TARJETA\" e id_usuario = 7. inventario.update se invocó con { stock_actual: { decrement: 2 }, fecha_actualizacion: Date } y el movimiento se registró con tipo_movimiento = \"SALIDA\", cantidad = 2 y motivo = \"Venta FV-2026-000001\". Todos los valores coinciden con lo esperado.",
        estado: "APROBADO",
        evidencia: "tests/ventas.test.ts › Módulo Ventas › PRUEBA DE CAJA BLANCA — CB-Ventas-01",
      },
      {
        tipo: "negra",
        id: "CN-Ventas-01",
        funcionalidad:
          "Rechazo de una venta cuando la cantidad solicitada excede el stock disponible (prueba de límite superior).",
        precondiciones: [
          "El producto \"Cemento Portland\" (id 1) tiene stock_actual = 3 en su inventario.",
          "El cliente 30 se encuentra registrado.",
          "El actor mantiene una sesión vigente.",
        ],
        entrada: [
          "<b>Operación:</b> POST http://localhost:3000/api/ventas",
          "<b>Cuerpo JSON:</b> { \"id_cliente\": 30, \"items\": [ { \"id_producto\": 1, \"cantidad\": 10 } ] }",
        ],
        esperado:
          "HTTP 400 Bad Request. Cuerpo { error: \"Stock insuficiente de \\\"Cemento Portland\\\" (disponible: 3)\" }. No se genera correlativo, no se abre ninguna transacción, el stock no se modifica y no queda venta registrada.",
        obtenido:
          "HTTP 400 Bad Request; error = \"Stock insuficiente de \\\"Cemento Portland\\\" (disponible: 3)\". Las aserciones de no invocación confirmaron que ventas.count, prisma.$transaction e inventario.update no fueron ejecutados. El control de stock de la línea 150 impidió la venta y el stock permanece en 3 unidades. La respuesta coincide con lo esperado.",
        estado: "APROBADO",
        evidencia: "tests/ventas.test.ts › Módulo Ventas › PRUEBA DE CAJA NEGRA — CN-Ventas-01",
      },
    ],
  },

  {
    num: 7,
    nombre: "INVENTARIO",
    descripcion:
      "Control de existencias: ajuste manual de cantidades con clasificación automática del movimiento y trazabilidad de cada asiento.",
    casos: [
      {
        tipo: "blanca",
        id: "CB-Inventario-01",
        funcionalidad:
          "Ajuste manual de existencias: derivación del tipo de movimiento a partir del signo de la diferencia, registro del valor absoluto y omisión del asiento cuando no existe variación.",
        archivo:
          "app/api/inventario/[id]/route.ts — función PUT() (líneas 6-61)<br>Cálculo de la diferencia: línea 30 · Selección del tipo de movimiento: 45-55",
        entrada: [
          "<b>Operación:</b> PUT http://localhost:3000/api/inventario/1",
          "<b>Sesión:</b> cookie <code>session</code> con sub = 3",
          "<b>Estado previo:</b> inventario del producto 1 con stock_actual = 50 y stock_minimo = 10",
          "<b>Escenario A:</b> { \"stock_actual\": 65 } &nbsp;→&nbsp; <b>Escenario B:</b> { \"stock_actual\": 20 } &nbsp;→&nbsp; <b>Escenario C:</b> { \"stock_actual\": 50 }",
        ],
        condiciones: [
          "<b>C1 (L10-11)</b> requireSession(): la sesión es válida → continúa.",
          "<b>C2 (L14-15)</b> asInt(id) = 1: identificador de producto convertible a entero.",
          "<b>C3 (L19-25)</b> Al menos uno de los tres campos (stock_actual, stock_minimo, ubicacion) fue enviado.",
          "<b>C4 (L27-28)</b> El inventario asociado al producto existe en la base de datos.",
          "<b>C5 (L30)</b> dif = stockActual ≥ 0 ? stockActual − inv.stock_actual : 0.",
          "<b>C6 (L50)</b> dif > 0 → tipo_movimiento = \"ENTRADA\"; dif < 0 → tipo_movimiento = \"SALIDA\".",
          "<b>C7 (L51)</b> cantidad = Math.abs(dif): el asiento se registra siempre en valor absoluto.",
          "<b>C8 (L45)</b> <code>if (stockActual >= 0 &amp;&amp; dif !== 0)</code>: con dif = 0 no se genera asiento.",
        ],
        caminos: [
          "requireSession() valida la sesión (C1) y asInt() convierte el identificador de la ruta (C2).",
          "El cuerpo se lee y se determina el valor centinela -1 para los campos ausentes (C3).",
          "Se localiza el inventario del producto (C4) y se calcula la diferencia (C5).",
          "Escenario A: dif = 65 − 50 = +15; C6 selecciona ENTRADA y C7 registra la cantidad 15.",
          "Escenario B: dif = 20 − 50 = −30; C6 selecciona SALIDA y C7 registra la cantidad 30 en valor absoluto.",
          "Escenario C: dif = 50 − 50 = 0; C8 se evalúa falsa, el inventario se actualiza sin generar asiento.",
          "En los tres escenarios la operación se ejecuta dentro de prisma.$transaction y se responde 200.",
        ],
        esperado:
          "HTTP 200 con cuerpo { ok: true, inventario }. Escenario A: un movimiento de tipo ENTRADA con cantidad 15, id_usuario = 3 y motivo \"Ajuste manual de stock\". Escenario B: un movimiento de tipo SALIDA con cantidad 30. Escenario C: inventario.update se invoca una sola vez y no se crea ningún movimiento. La fecha_actualizacion se refresca en todos los casos.",
        obtenido:
          "HTTP 200; ok = true. Escenario A: movimientos_inventario.create fue invocado con { id_producto: 1, id_usuario: 3, tipo_movimiento: \"ENTRADA\", cantidad: 15, motivo: \"Ajuste manual de stock\" }. Escenario B: la misma llamada con tipo_movimiento = \"SALIDA\" y cantidad = 30, confirmando el uso del valor absoluto. Escenario C: inventario.update se ejecutó una vez y la aserción not.toHaveBeenCalled() sobre movimientos_inventario.create confirmó que no se asienta movimiento cuando no hay variación. El comportamiento coincide con lo esperado.",
        estado: "APROBADO",
        evidencia: "tests/inventario.test.ts › Módulo Inventario › PRUEBA DE CAJA BLANCA — CB-Inventario-01",
      },
      {
        tipo: "negra",
        id: "CN-Inventario-01",
        funcionalidad:
          "Rechazo de la actualización del inventario cuando la petición no contiene ningún campo modificable.",
        precondiciones: [
          "El actor mantiene una sesión vigente.",
          "El producto con identificador 1 tiene inventario registrado en la base de datos.",
        ],
        entrada: [
          "<b>Operación:</b> PUT http://localhost:3000/api/inventario/1",
          "<b>Sesión:</b> cookie <code>session</code> con sub = 3",
          "<b>Cuerpo JSON:</b> { } &nbsp;(objeto vacío)",
        ],
        esperado:
          "HTTP 400 Bad Request. Cuerpo { error: \"No hay datos para actualizar\" }. No se realiza ninguna consulta ni ninguna actualización sobre el inventario; las existencias permanecen inalteradas.",
        obtenido:
          "HTTP 400 Bad Request; error = \"No hay datos para actualizar\". Las aserciones de no invocación confirmaron que inventario.findUnique e inventario.update no fueron ejecutados, por lo que no se accedió al registro. La validación de la línea 23 detectó la ausencia de campos modificables. La respuesta coincide con lo esperado.",
        estado: "APROBADO",
        evidencia: "tests/inventario.test.ts › Módulo Inventario › PRUEBA DE CAJA NEGRA — CN-Inventario-01",
      },
    ],
  },
];
