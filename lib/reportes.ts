export const METODOS_PAGO = ["EFECTIVO", "TARJETA", "TRANSFERENCIA"];

export type VentaReporte = {
  numero_factura: string | null;
  fecha_venta: string | Date;
  metodo_pago: string;
  subtotal: number;
  descuento: number;
  total: number;
  cliente: string;
  usuario: string;
  detalle: { producto: string; codigo: string; cantidad: number; subtotal: number }[];
};

export type CompraReporte = {
  numero_factura: string | null;
  fecha_compra: string | Date;
  subtotal: number;
  descuento: number;
  total: number;
  proveedor: string;
  usuario: string;
  detalle: { producto: string; codigo: string; cantidad: number; subtotal: number }[];
};

export type ProductoReporte = {
  codigo: string;
  nombre: string;
  unidad_medida: string;
  precio_compra: number;
  precio_venta: number;
  stock_actual: number;
  stock_minimo: number;
};

export function aFecha(valor: string | Date): Date {
  return valor instanceof Date ? valor : new Date(valor);
}

export function claveDia(valor: string | Date): string {
  return aFecha(valor).toISOString().slice(0, 10);
}

export function parseRango(
  desde: string | null,
  hasta: string | null
): { gte?: Date; lte?: Date } {
  const rango: { gte?: Date; lte?: Date } = {};

  if (desde && !Number.isNaN(new Date(desde).getTime())) {
    const ini = new Date(desde);
    ini.setHours(0, 0, 0, 0);
    rango.gte = ini;
  }

  if (hasta && !Number.isNaN(new Date(hasta).getTime())) {
    const fin = new Date(hasta);
    fin.setHours(23, 59, 59, 999);
    rango.lte = fin;
  }

  return rango;
}

export function totalDescuento(registros: { subtotal: number; descuento: number; total: number }[]) {
  return registros.reduce<{ subtotal: number; descuento: number; total: number }>(
    (acc, r) => ({
      subtotal: acc.subtotal + r.subtotal,
      descuento: acc.descuento + r.descuento,
      total: acc.total + r.total,
    }),
    { subtotal: 0, descuento: 0, total: 0 }
  );
}

export function resumenVentas(ventas: VentaReporte[]) {
  const { subtotal, descuento, total } = totalDescuento(ventas);
  const cantidad = ventas.length;
  return {
    cantidad,
    subtotal,
    descuento,
    total,
    ticket_promedio: cantidad > 0 ? Number((total / cantidad).toFixed(2)) : 0,
    productos_vendidos: ventas.reduce(
      (acc, v) => acc + v.detalle.reduce((s, d) => s + d.cantidad, 0),
      0
    ),
  };
}

export function ventasPorDia(ventas: VentaReporte[]) {
  const mapa = new Map<string, { dia: string; cantidad: number; total: number }>();

  for (const v of ventas) {
    const dia = claveDia(v.fecha_venta);
    const actual = mapa.get(dia) ?? { dia, cantidad: 0, total: 0 };
    actual.cantidad += 1;
    actual.total += v.total;
    mapa.set(dia, actual);
  }

  return [...mapa.values()]
    .map((r) => ({ ...r, total: Number(r.total.toFixed(2)) }))
    .sort((a, b) => a.dia.localeCompare(b.dia));
}

export function ventasPorProducto(ventas: VentaReporte[], limite = 10) {
  const mapa = new Map<
    string,
    { codigo: string; producto: string; cantidad: number; total: number }
  >();

  for (const v of ventas) {
    for (const d of v.detalle) {
      const actual = mapa.get(d.codigo) ?? {
        codigo: d.codigo,
        producto: d.producto,
        cantidad: 0,
        total: 0,
      };
      actual.cantidad += d.cantidad;
      actual.total += d.subtotal;
      mapa.set(d.codigo, actual);
    }
  }

  return [...mapa.values()]
    .map((r) => ({ ...r, total: Number(r.total.toFixed(2)) }))
    .sort((a, b) => b.cantidad - a.cantidad)
    .slice(0, limite);
}

export function ventasPorVendedor(ventas: VentaReporte[]) {
  const mapa = new Map<string, { vendedor: string; cantidad: number; total: number }>();

  for (const v of ventas) {
    const actual = mapa.get(v.usuario) ?? { vendedor: v.usuario, cantidad: 0, total: 0 };
    actual.cantidad += 1;
    actual.total += v.total;
    mapa.set(v.usuario, actual);
  }

  return [...mapa.values()]
    .map((r) => ({ ...r, total: Number(r.total.toFixed(2)) }))
    .sort((a, b) => b.total - a.total);
}

export function ventasPorMetodoPago(ventas: VentaReporte[]) {
  const mapa = new Map<string, { metodo: string; cantidad: number; total: number }>();

  for (const v of ventas) {
    const metodo = METODOS_PAGO.includes(v.metodo_pago) ? v.metodo_pago : "EFECTIVO";
    const actual = mapa.get(metodo) ?? { metodo, cantidad: 0, total: 0 };
    actual.cantidad += 1;
    actual.total += v.total;
    mapa.set(metodo, actual);
  }

  return [...mapa.values()]
    .map((r) => ({ ...r, total: Number(r.total.toFixed(2)) }))
    .sort((a, b) => b.total - a.total);
}

export function comprasPorProveedor(compras: CompraReporte[]) {
  const mapa = new Map<string, { proveedor: string; compras: number; total: number }>();

  for (const c of compras) {
    const actual = mapa.get(c.proveedor) ?? { proveedor: c.proveedor, compras: 0, total: 0 };
    actual.compras += 1;
    actual.total += c.total;
    mapa.set(c.proveedor, actual);
  }

  return [...mapa.values()]
    .map((r) => ({ ...r, total: Number(r.total.toFixed(2)) }))
    .sort((a, b) => b.total - a.total);
}

export function resumenInventario(productos: ProductoReporte[]) {
  const valorCosto = productos.reduce(
    (acc, p) => acc + p.stock_actual * p.precio_compra,
    0
  );
  const valorVenta = productos.reduce((acc, p) => acc + p.stock_actual * p.precio_venta, 0);
  const bajo = productos.filter(
    (p) => p.stock_actual <= p.stock_minimo
  ).length;

  return {
    productos: productos.length,
    unidades: productos.reduce((acc, p) => acc + p.stock_actual, 0),
    valor_costo: Number(valorCosto.toFixed(2)),
    valor_venta: Number(valorVenta.toFixed(2)),
    utilidad_potencial: Number((valorVenta - valorCosto).toFixed(2)),
    stock_bajo: bajo,
  };
}

function escapar(valor: string | number): string {
  const texto = String(valor ?? "");
  return `"${texto.replace(/"/g, '""')}"`;
}

export function aCSV(encabezados: string[], filas: (string | number)[][]): string {
  const lineas = [
    encabezados.map(escapar).join(";"),
    ...filas.map((fila) => fila.map(escapar).join(";")),
  ];
  return `\uFEFF${lineas.join("\r\n")}`;
}

export function ventasCSV(ventas: VentaReporte[]): string {
  return aCSV(
    ["Factura", "Fecha", "Cliente", "Vendedor", "Metodo de pago", "Subtotal", "Descuento", "Total"],
    ventas.map((v) => [
      v.numero_factura ?? "",
      claveDia(v.fecha_venta),
      v.cliente,
      v.usuario,
      v.metodo_pago,
      v.subtotal.toFixed(2),
      v.descuento.toFixed(2),
      v.total.toFixed(2),
    ])
  );
}

export function comprasCSV(compras: CompraReporte[]): string {
  return aCSV(
    ["Factura", "Fecha", "Proveedor", "Registró", "Subtotal", "Descuento", "Total"],
    compras.map((c) => [
      c.numero_factura ?? "",
      claveDia(c.fecha_compra),
      c.proveedor,
      c.usuario,
      c.subtotal.toFixed(2),
      c.descuento.toFixed(2),
      c.total.toFixed(2),
    ])
  );
}

export function inventarioCSV(productos: ProductoReporte[]): string {
  return aCSV(
    ["Codigo", "Producto", "Unidad", "Stock actual", "Stock minimo", "Precio compra", "Precio venta", "Valor costo", "Situacion"],
    productos.map((p) => [
      p.codigo,
      p.nombre,
      p.unidad_medida,
      p.stock_actual,
      p.stock_minimo,
      p.precio_compra.toFixed(2),
      p.precio_venta.toFixed(2),
      (p.stock_actual * p.precio_compra).toFixed(2),
      p.stock_actual <= p.stock_minimo ? "STOCK BAJO" : "OK",
    ])
  );
}
