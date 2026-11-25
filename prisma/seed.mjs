import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const OBJETIVO = 5;
const RESET = process.argv.includes("--reset");
const ANIO = new Date().getFullYear();
const PASSWORD_POR_DEFECTO = "Ferreteria2026";

const ROLES = [
  { nombre: "ADMINISTRADOR", descripcion: "Control total del sistema", estado: true },
  { nombre: "ADMINISTRATIVO", descripcion: "Gestiona usuarios, clientes y operaciones", estado: true },
  { nombre: "VENDEDOR", descripcion: "Registra ventas y atiende clientes", estado: true },
  { nombre: "ALMACENERO", descripcion: "Gestiona el stock y los movimientos de inventario", estado: true },
  { nombre: "CONTADOR", descripcion: "Accede a los reportes y cierres de caja", estado: true },
];

const USUARIOS = [
  {
    nombre: "Carlos",
    apellido: "Ramírez",
    usuario: "cramirez",
    password: PASSWORD_POR_DEFECTO,
    telefono: "70011122",
    correo: "cramirez@luminex.bo",
    estado: true,
    rol: "ADMINISTRATIVO",
  },
  {
    nombre: "María",
    apellido: "López",
    usuario: "mlopez",
    password: PASSWORD_POR_DEFECTO,
    telefono: "70122334",
    correo: "mlopez@luminex.bo",
    estado: true,
    rol: "ALMACENERO",
  },
];

const CATEGORIAS = [
  { nombre: "Pinturas y solventes", descripcion: "Pinturas, barnices y disolventes", estado: true },
  { nombre: "Seguridad industrial", descripcion: "EPP y elementos de protección", estado: true },
  { nombre: "Jardinería", descripcion: "Herramientas y insumos de jardín", estado: true },
  { nombre: "Automotriz", descripcion: "Repuestos y accesorios para vehículos", estado: true },
  { nombre: "Maquinaria y equipos", descripcion: "Herramientas eléctricas y maquinaria", estado: true },
];

const PRODUCTOS = [
  {
    codigo: "PRD-001",
    nombre: "Cable THHN 12 AWG",
    descripcion: "Cable de cobre forrado para instalación eléctrica",
    unidad_medida: "Metro",
    precio_compra: 3.2,
    precio_venta: 5.5,
    stock_minimo: 50,
    stock_inicial: 120,
    ubicacion: "Estante A-1",
  },
  {
    codigo: "PRD-002",
    nombre: "Martillo de acero 16 oz",
    descripcion: "Martillo de mango reforzado para uso profesional",
    unidad_medida: "Unidad",
    precio_compra: 38,
    precio_venta: 62,
    stock_minimo: 5,
    stock_inicial: 24,
    ubicacion: "Estante A-2",
  },
  {
    codigo: "PRD-003",
    nombre: "Tee PVC 1/2 pulgada",
    descripcion: "Accesorio de unión para tubería PVC presión",
    unidad_medida: "Unidad",
    precio_compra: 2.8,
    precio_venta: 5,
    stock_minimo: 40,
    stock_inicial: 150,
    ubicacion: "Estante B-1",
  },
  {
    codigo: "PRD-004",
    nombre: "Cemento Portland 50 kg",
    descripcion: "Cemento de uso general para concreto y mortero",
    unidad_medida: "Bolsa",
    precio_compra: 32.5,
    precio_venta: 45,
    stock_minimo: 80,
    stock_inicial: 60,
    ubicacion: "Bodega",
  },
  {
    codigo: "PRD-005",
    nombre: "Tornillo parker 1 pulgada",
    descripcion: "Tornillo de acero galvanizado para madera",
    unidad_medida: "Unidad",
    precio_compra: 0.35,
    precio_venta: 0.7,
    stock_minimo: 100,
    stock_inicial: 300,
    ubicacion: "Estante C-3",
  },
];

const PROVEEDORES = [
  {
    razon_social: "Industrias Metálicas del Oriente S.R.L.",
    contacto: "Fernando Ortiz",
    nit: "1024567890",
    telefono: "70123456",
    correo: "ventas@imetOriente.bo",
    direccion: "Av. Cristo Redentor 4to anillo",
    estado: true,
  },
  {
    razon_social: "Comercial Ferretero Boliviana S.A.",
    contacto: "Silvia Nair",
    nit: "1032546987",
    telefono: "70234567",
    correo: "compras@cferretero.bo",
    direccion: "Calle Ballivián 128",
    estado: true,
  },
  {
    razon_social: "Distribuidora Eléctrica Andina",
    contacto: "Marcelo Aduro",
    nit: "1041587936",
    telefono: "70345678",
    correo: "electrica@deandina.bo",
    direccion: "Zona Industrial, calle 7",
    estado: true,
  },
  {
    razon_social: "Suministros de Plomería Suárez",
    contacto: "Rosa Suárez",
    nit: "1052639478",
    telefono: "70456789",
    correo: "info@plomeriasuarez.bo",
    direccion: "Av. Cristo Redentor 1200",
    estado: true,
  },
  {
    razon_social: "Importadora de Herramientas Corona",
    contacto: "Iván Salazar",
    nit: "1063749586",
    telefono: "70567890",
    correo: "importaciones@corona.bo",
    direccion: "Calle Sucre 340",
    estado: true,
  },
];

const CLIENTES = [
  {
    nombre: "Lucía",
    apellido: "Mendoza",
    ci_nit: "5488123",
    telefono: "70611223",
    correo: "lucia.mendoza@correo.bo",
    direccion: "Av. Siempre Viva 450",
    estado: true,
  },
  {
    nombre: "Roberto",
    apellido: "Vargas",
    ci_nit: "1029384",
    telefono: "70722334",
    correo: "rvargas@correo.bo",
    direccion: "Barrio San Pedro, calle 8",
    estado: true,
  },
  {
    nombre: "Marianela",
    apellido: "Ríos",
    ci_nit: "8891245",
    telefono: "70833445",
    correo: "marianela.rios@correo.bo",
    direccion: "Av. 6 de Agosto 1120",
    estado: true,
  },
  {
    nombre: "Constructora Andina",
    apellido: "S.R.L.",
    ci_nit: "3014567892",
    telefono: "70255667",
    correo: "compras@constructoraandina.bo",
    direccion: "Av. Cristo Redentor 3500, Of. 402",
    estado: true,
  },
];

const COMPRAS = [
  { producto: "PRD-001", cantidad: 100, precio_unitario: 3.2, proveedor: 0, usuario: "ADMINISTRADOR" },
  { producto: "PRD-002", cantidad: 10, precio_unitario: 38, proveedor: 1, usuario: "ADMINISTRADOR" },
  { producto: "PRD-003", cantidad: 60, precio_unitario: 2.8, proveedor: 3, usuario: "ADMINISTRADOR" },
  { producto: "PRD-004", cantidad: 25, precio_unitario: 32.5, proveedor: 2, usuario: "ADMINISTRADOR" },
  { producto: "PRD-005", cantidad: 200, precio_unitario: 0.35, proveedor: 4, usuario: "ADMINISTRADOR" },
];

const VENTAS = [
  { producto: "PRD-001", cantidad: 20, precio_unitario: 5.5, descuento: 0, cliente: 0, usuario: "VENDEDOR", metodo_pago: "EFECTIVO", estado: "REGISTRADA" },
  { producto: "PRD-002", cantidad: 4, precio_unitario: 62, descuento: 8, cliente: 1, usuario: "ADMINISTRADOR", metodo_pago: "TARJETA", estado: "REGISTRADA" },
  { producto: "PRD-003", cantidad: 30, precio_unitario: 5, descuento: 0, cliente: 2, usuario: "VENDEDOR", metodo_pago: "TRANSFERENCIA", estado: "REGISTRADA" },
  { producto: "PRD-004", cantidad: 10, precio_unitario: 45, descuento: 20, cliente: 4, usuario: "ADMINISTRADOR", metodo_pago: "TARJETA", estado: "REGISTRADA" },
  { producto: "PRD-005", cantidad: 50, precio_unitario: 0.7, descuento: 0, cliente: 1, usuario: "VENDEDOR", metodo_pago: "EFECTIVO", estado: "ANULADA" },
];

function faltan(modelo, objetivo = OBJETIVO) {
  return objetivo - txCount[modelo];
}

const txCount = {};

async function recount(modelo) {
  txCount[modelo] = await prisma[modelo].count();
  return txCount[modelo];
}

async function reset() {
  await prisma.detalle_venta.deleteMany({});
  await prisma.ventas.deleteMany({});
  await prisma.detalle_compra.deleteMany({});
  await prisma.compras.deleteMany({});
  await prisma.movimientos_inventario.deleteMany({});
  await prisma.inventario.deleteMany({});
  await prisma.productos.deleteMany({});
  await prisma.categorias.deleteMany({});
  await prisma.proveedores.deleteMany({});
  await prisma.clientes.deleteMany({});
  await prisma.usuarios.deleteMany({});
  await prisma.roles.deleteMany({});
}

const TABLAS = [
  "roles",
  "usuarios",
  "categorias",
  "clientes",
  "proveedores",
  "productos",
  "inventario",
  "movimientos_inventario",
  "ventas",
  "detalle_venta",
  "compras",
  "detalle_compra",
];

if (RESET) {
  await reset();
}

const passwords = await Promise.all(
  USUARIOS.map((u) => bcrypt.hash(u.password, 10))
);

await prisma.$transaction(
  async (tx) => {
    for (const tabla of TABLAS) txCount[tabla] = await tx[tabla].count();

    for (const rol of ROLES) {
      if (!faltan("roles")) break;
      await tx.roles.upsert({ where: { nombre: rol.nombre }, update: {}, create: rol });
      txCount.roles++;
    }

    const roles = await tx.roles.findMany();
    const rolPorNombre = new Map(roles.map((r) => [r.nombre, r.id_rol]));

    for (let i = 0; i < USUARIOS.length && faltan("usuarios"); i++) {
      const datos = { ...USUARIOS[i] };
      const rol = datos.rol;
      delete datos.rol;
      delete datos.password;
      await tx.usuarios.upsert({
        where: { usuario: datos.usuario },
        update: {},
        create: { ...datos, password: passwords[i], roles: { connect: { id_rol: rolPorNombre.get(rol) } } },
      });
      txCount.usuarios++;
    }

    const usuarios = await tx.usuarios.findMany();
    const nombrePorRolId = new Map(roles.map((r) => [r.id_rol, r.nombre]));
    const usuarioPorRol = (rol) => usuarios.find((u) => nombrePorRolId.get(u.id_rol) === rol)?.id_usuario;
    const idUsuarioPorDefecto =
      usuarioPorRol("ADMINISTRADOR") ?? usuarioPorRol("ADMINISTRATIVO") ?? usuarios[0].id_usuario;

    for (const categoria of CATEGORIAS) {
      if (!faltan("categorias")) break;
      await tx.categorias.upsert({ where: { nombre: categoria.nombre }, update: {}, create: categoria });
      txCount.categorias++;
    }

    const categorias = await tx.categorias.findMany({ orderBy: { id_categoria: "asc" } });

    for (let i = 0; i < PROVEEDORES.length && faltan("proveedores"); i++) {
      await tx.proveedores.create({ data: PROVEEDORES[i] });
      txCount.proveedores++;
    }

    const proveedores = await tx.proveedores.findMany({ orderBy: { id_proveedor: "asc" } });

    for (let i = 0; i < PRODUCTOS.length && faltan("productos"); i++) {
      const datos = { ...PRODUCTOS[i] };
      delete datos.stock_inicial;
      delete datos.ubicacion;
      const id_proveedor = proveedores[i % proveedores.length].id_proveedor;
      await tx.productos.upsert({
        where: { codigo: datos.codigo },
        update: { id_proveedor },
        create: {
          ...datos,
          id_categoria: categorias[i % categorias.length].id_categoria,
          id_proveedor,
        },
      });
      txCount.productos++;
    }

    const productos = await tx.productos.findMany({ orderBy: { codigo: "asc" } });
    const productoPorCodigo = new Map(productos.map((p) => [p.codigo, p]));
    const stockInicialPorCodigo = new Map(PRODUCTOS.map((p) => [p.codigo, p.stock_inicial]));
    const ubicacionPorCodigo = new Map(PRODUCTOS.map((p) => [p.codigo, p.ubicacion]));
    const proveedorPorCodigo = new Map(
      PRODUCTOS.map((p, i) => [p.codigo, proveedores[i % proveedores.length].id_proveedor])
    );

    for (const producto of productos) {
      const id_proveedor = proveedorPorCodigo.get(producto.codigo);
      if (id_proveedor && producto.id_proveedor !== id_proveedor) {
        await tx.productos.update({
          where: { id_producto: producto.id_producto },
          data: { id_proveedor },
        });
      }
    }

    for (let i = 0; i < CLIENTES.length && faltan("clientes"); i++) {
      await tx.clientes.create({ data: CLIENTES[i] });
      txCount.clientes++;
    }

    const clientes = await tx.clientes.findMany({ orderBy: { id_cliente: "asc" } });

    const totalPorCodigo = new Map(PRODUCTOS.map((p) => [p.codigo, stockInicialPorCodigo.get(p.codigo)]));
    const descontadoPorCodigo = new Map();

    for (const compra of COMPRAS) {
      totalPorCodigo.set(compra.producto, totalPorCodigo.get(compra.producto) + compra.cantidad);
    }

    for (const venta of VENTAS) {
      if (venta.estado !== "REGISTRADA") continue;
      descontadoPorCodigo.set(
        venta.producto,
        (descontadoPorCodigo.get(venta.producto) ?? 0) + venta.cantidad
      );
    }

    for (const producto of productos) {
      const inicial = stockInicialPorCodigo.get(producto.codigo);
      const ubicacion = ubicacionPorCodigo.get(producto.codigo);
      const inicializado = inicial !== undefined;
      const total = inicializado
        ? totalPorCodigo.get(producto.codigo) - (descontadoPorCodigo.get(producto.codigo) ?? 0)
        : producto.stock_minimo;
      const stockMinimo = inicializado
        ? new Map(PRODUCTOS.map((p) => [p.codigo, p.stock_minimo])).get(producto.codigo)
        : producto.stock_minimo;

      await tx.inventario.upsert({
        where: { id_producto: producto.id_producto },
        update: {
          stock_actual: Math.max(0, total),
          stock_minimo: stockMinimo,
          ubicacion,
          fecha_actualizacion: new Date(),
        },
        create: {
          id_producto: producto.id_producto,
          stock_actual: Math.max(0, total),
          stock_minimo: stockMinimo,
          ubicacion,
        },
      });
      txCount.inventario++;
    }

    for (const producto of productos) {
      if (!faltan("movimientos_inventario")) break;
      const inicial = stockInicialPorCodigo.get(producto.codigo);
      if (inicial === undefined) continue;
      await tx.movimientos_inventario.create({
        data: {
          id_producto: producto.id_producto,
          id_usuario: usuarioPorRol("ADMINISTRADOR") ?? idUsuarioPorDefecto,
          tipo_movimiento: "ENTRADA",
          cantidad: inicial,
          motivo: "Registro inicial de producto",
          fecha_movimiento: new Date(ANIO, 0, 8, 9, 0, 0),
        },
      });
      txCount.movimientos_inventario++;
    }

    let correlativo = await tx.ventas.count({
      where: { numero_factura: { startsWith: `FV-${ANIO}-` } },
    });

    for (let i = 0; i < VENTAS.length && faltan("ventas"); i++) {
      const venta = VENTAS[i];
      const producto = productoPorCodigo.get(venta.producto);
      const base = venta.cantidad * venta.precio_unitario;
      const descuentoLinea = Math.min(venta.descuento, base);
      const subtotal = base - descuentoLinea;
      correlativo++;
      const numeroFactura = `FV-${ANIO}-${String(correlativo).padStart(6, "0")}`;

      await tx.ventas.create({
        data: {
          id_cliente: clientes[venta.cliente % clientes.length].id_cliente,
          id_usuario: usuarioPorRol(venta.usuario) ?? idUsuarioPorDefecto,
          fecha_venta: new Date(ANIO, 1 + i, 3 + i, 10 + i, 30, 0),
          numero_factura: numeroFactura,
          tipo_comprobante: i % 2 === 0 ? "FACTURA" : "NOTA VENTA",
          metodo_pago: venta.metodo_pago,
          subtotal,
          descuento: 0,
          total: subtotal,
          estado: venta.estado,
          observaciones: venta.estado === "ANULADA" ? "Venta anulada por devolución del cliente" : null,
          detalle_venta: {
            create: {
              id_producto: producto.id_producto,
              cantidad: venta.cantidad,
              precio_unitario: venta.precio_unitario,
              descuento: descuentoLinea,
              subtotal,
            },
          },
        },
      });
      txCount.ventas++;
      txCount.detalle_venta++;
    }

    for (let i = 0; i < COMPRAS.length && faltan("compras"); i++) {
      const compra = COMPRAS[i];
      const producto = productoPorCodigo.get(compra.producto);
      const subtotal = compra.cantidad * compra.precio_unitario;

      await tx.compras.create({
        data: {
          id_proveedor: proveedores[compra.proveedor % proveedores.length].id_proveedor,
          id_usuario: usuarioPorRol(compra.usuario) ?? idUsuarioPorDefecto,
          fecha_compra: new Date(ANIO, 0, 20 + i, 8 + i, 15, 0),
          numero_factura: `FC-${ANIO}-${String(i + 1).padStart(5, "0")}`,
          tipo_comprobante: i % 2 === 0 ? "FACTURA" : "NOTA DE DÉBITO",
          subtotal,
          descuento: 0,
          total: subtotal,
          estado: i === COMPRAS.length - 1 ? "PENDIENTE" : "REGISTRADA",
          observaciones: null,
          detalle_compra: {
            create: {
              id_producto: producto.id_producto,
              cantidad: compra.cantidad,
              precio_unitario: compra.precio_unitario,
              subtotal,
            },
          },
        },
      });
      txCount.compras++;
      txCount.detalle_compra++;
    }

    return txCount;
  },
  { timeout: 60000, maxWait: 10000 }
);

const conteoFinal = {};
for (const tabla of TABLAS) conteoFinal[tabla] = await recount(tabla);

for (const tabla of TABLAS) {
  const total = conteoFinal[tabla];
  console.log(`${total === OBJETIVO ? "OK  " : "!!  "}${tabla.padEnd(22)} ${total}`);
}

console.log(`\nSemilla aplicada${RESET ? " con --reset" : ""}. Usuarios de prueba: ${PASSWORD_POR_DEFECTO}`);

await prisma.$disconnect();