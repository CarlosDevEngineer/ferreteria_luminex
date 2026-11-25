import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// Elimina los residuos de las ejecuciones de verificacion (prefijo QA-).
const productos = await prisma.productos.findMany({
  where: { codigo: { startsWith: "QA-" } },
  select: { id_producto: true },
});
const ids = productos.map((p) => p.id_producto);

const clientes = await prisma.clientes.findMany({
  where: { ci_nit: { startsWith: "QA-" } },
  select: { id_cliente: true },
});
const idClientes = clientes.map((c) => c.id_cliente);

const mov = await prisma.movimientos_inventario.deleteMany({ where: { id_producto: { in: ids } } });
const detVenta = await prisma.detalle_venta.deleteMany({ where: { id_producto: { in: ids } } });
const ventas = await prisma.ventas.deleteMany({ where: { id_cliente: { in: idClientes } } });
const inv = await prisma.inventario.deleteMany({ where: { id_producto: { in: ids } } });
const prods = await prisma.productos.deleteMany({ where: { id_producto: { in: ids } } });
const clients = await prisma.clientes.deleteMany({ where: { id_cliente: { in: idClientes } } });
const cats = await prisma.categorias.deleteMany({ where: { nombre: "QA-CAT" } });

console.log(`Residuos eliminados -> movimientos:${mov.count} detalles_venta:${detVenta.count} ventas:${ventas.count}`);
console.log(`inventario:${inv.count} productos:${prods.count} clientes:${clients.count} categorias:${cats.count}`);

console.log("Estado final:");
console.log("  ventas:", await prisma.ventas.count());
console.log("  productos QA restantes:", await prisma.productos.count({ where: { codigo: { startsWith: "QA-" } } }));
console.log("  clientes QA restantes:", await prisma.clientes.count({ where: { ci_nit: { startsWith: "QA-" } } }));

await prisma.$disconnect();
