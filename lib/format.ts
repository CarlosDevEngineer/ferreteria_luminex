export const dinero = new Intl.NumberFormat("es-BO", {
  style: "currency",
  currency: "BOB",
});

export const fecha = new Intl.DateTimeFormat("es", {
  dateStyle: "medium",
  timeStyle: "short",
});