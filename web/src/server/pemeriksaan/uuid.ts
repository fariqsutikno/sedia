/** Id dari alamat (URL) dicek bentuknya sebelum menyentuh basis data; bentuk salah = tidak ditemukan, bukan galat server. */
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
