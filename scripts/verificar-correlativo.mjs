import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function seed() {
  const rol = await prisma.roles.upsert({
    where: { id_rol: 1 },
    update: {},
    create: { id_rol: 1, nombre: "ADMINISTRADOR", estado: true },
  });
  const usuario = await prisma.usuarios.upsert({
    where: { usuario: "qa_concurrencia" },
    update: {},
    create: {
      nombre: "QA",
      apellido: "Concurrencia",
      usuario: "qa_concurrencia",
      password: await bcrypt.hash("x", 4),
      id_rol: rol.id_rol,
      estado: true,
    },
  });
  const categoria = await prisma.categorias.upsert({
    where: { nombre: "QA-CAT" },
    update: {},
    create: { nombre: "QA-CAT", estado: true },
  });
  const proveedor = await prisma.proveedores.upsert({
    where: { razon_social: "QA-PROVEEDOR" },
    update: {},
    create: { razon_social: "QA-PROVEEDOR", estado: true },
  });
  const cliente = await prisma.clientes.create({
    data: { nombre: "Cliente QA", ci_nit: `QA-${Date.now()}` },
  });
  const productos = [];
  for (let i = 1; i <= 5; i++) {
    const p = await prisma.productos.create({
      data: {
        id_categoria: categoria.id_categoria,
        id_proveedor: proveedor.id_proveedor,
        codigo: `QA-${Date.now()}-${i}`,
        nombre: `Producto QA ${i}`,
        unidad_medida: "Unidad",
        precio_venta: 100,
      },
    });
    await prisma.inventario.create({
      data: { id_producto: p.id_producto, stock_actual: 100, stock_minimo: 1 },
    });
    productos.push(p);
  }
  return { usuario, cliente, productos };
}

// Mismo cuerpo de logica de negocio que POST /api/ventas, pero con el
// correlativo calculado dentro de la transaccion bajo lock consultivo.
async function registrarVenta({ usuario, cliente, producto }) {
  return prisma.$transaction(async (tx) => {
    const year = new Date().getFullYear();
    const prefix = `FV-${year}-`;

    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`ventas_factura:${year}`}))`;

    const countFacturas = await tx.ventas.count({
      where: { numero_factura: { startsWith: prefix } },
    });
    const numeroFactura = `${prefix}${String(countFacturas + 1).padStart(6, "0")}`;

    const v = await tx.ventas.create({
      data: {
        id_cliente: cliente.id_cliente,
        id_usuario: usuario.id_usuario,
        numero_factura: numeroFactura,
        metodo_pago: "EFECTIVO",
        subtotal: 200,
        total: 200,
        detalle_venta: {
          create: [{ id_producto: producto.id_producto, cantidad: 2, precio_unitario: 100, subtotal: 200 }],
        },
      },
    });
    await tx.inventario.update({
      where: { id_producto: producto.id_producto },
      data: { stock_actual: { decrement: 2 }, fecha_actualizacion: new Date() },
    });
    return v.numero_factura;
  });
}

const seedData = await seed();
console.log("Seed listo. Lanzando 5 ventas en paralelo...");

const numeros = await Promise.all(
  seedData.productos.map((p) => registrarVenta({ usuario: seedData.usuario, cliente: seedData.cliente, producto: p }))
);

const unicos = new Set(numeros);
console.log("Correlativos emitidos:", numeros.join(", "));
console.log("Correlativos distintos:", unicos.size, "de", numeros.length);

const year = new Date().getFullYear();
const enBd = await prisma.ventas.findMany({
  where: { numero_factura: { startsWith: `FV-${year}-` } },
  select: { numero_factura: true },
});
const enBdUnicos = new Set(enBd.map((v) => v.numero_factura));

console.log("En base de datos:", enBd.length, "ventas,", enBdUnicos.size, "numeros distintos");
console.log(unicos.size === numeros.length && enBdUnicos.size === enBd.length
  ? "RESULTADO: OK - ningun correlativo duplicado bajo concurrencia"
  : "RESULTADO: FALLO - se detectaron correlativos duplicados");

// Limpieza
const ids = seedData.productos.map((p) => p.id_producto);
await prisma.movimientos_inventario.deleteMany({ where: { id_producto: { in: ids } } });
await prisma.detalle_venta.deleteMany({ where: { id_producto: { in: ids } } });
await prisma.ventas.deleteMany({ where: { id_cliente: seedData.cliente.id_cliente } });
await prisma.clientes.deleteMany({ where: { id_cliente: seedData.cliente.id_cliente } });
await prisma.inventario.deleteMany({ where: { id_producto: { in: ids } } });
await prisma.productos.deleteMany({ where: { id_producto: { in: ids } } });
await prisma.categorias.deleteMany({ where: { nombre: "QA-CAT" } });
console.log("Limpieza completada.");

await prisma.$disconnect();
