const FORMAT = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2 })

/** 5.98 → «5,98 €», como se escribe en España (con espacio fino que no se parte) */
export const euros = (amount: number) => FORMAT.format(amount)
