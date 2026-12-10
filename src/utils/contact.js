// Utilidades de contacto. Nombres en inglés: buildEmail (armar el correo), copyToClipboard (copiar al portapapeles).
// Puedes renombrarlas a tu gusto.
// Docs: developer.mozilla.org, busca "Clipboard.writeText()". Solo funciona en HTTPS o localhost y tras un clic.

// El correo se arma al usarlo, así no queda escrito completo en el HTML. Es una barrera suave contra robots de spam;
// igual quedará visible en el código público de GitHub, así que usa un correo pensado para ser público.
export function buildEmail(contact) {
  return contact?.emailUser && contact?.emailDomain
    ? `${contact.emailUser}@${contact.emailDomain}`
    : "";
}

export async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}