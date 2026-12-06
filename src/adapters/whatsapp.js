const e164 = /^\+[1-9]\d{7,14}$/u;

export function isPhoneNumber(value) {
    return typeof value === 'string' && e164.test(value);
}

export function whatsappUrl(number, message) {
    if (!isPhoneNumber(number)) return null;
    const url = new URL(`https://wa.me/${number.slice(1)}`);
    if (message) return `${url.href}?text=${encodeURIComponent(message)}`;
    return url.href;
}
