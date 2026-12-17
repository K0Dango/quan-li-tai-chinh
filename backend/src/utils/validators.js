function parsePositiveInt(value) {
    if (value === undefined || value === null || value === '') {
        return null;
    }

    if (typeof value === 'boolean' || typeof value === 'object') {
        return null;
    }

    const num = Number(value);
    if (!Number.isInteger(num) || num <= 0) {
        return null;
    }

    return num;
}

function parseTransactionDate(dateInput) {
    if (!dateInput) {
        return new Date();
    }

    const str = String(dateInput).trim();

    if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
        const parsed = new Date(`${str}T00:00:00.000`);

        if (
            parsed.getFullYear() !== Number(str.slice(0, 4)) ||
            parsed.getMonth() + 1 !== Number(str.slice(5, 7)) ||
            parsed.getDate() !== Number(str.slice(8, 10))
        ) {
            return null;
        }

        return parsed;
    }

    const normalized = str.includes(' ') && !str.includes('T')
        ? str.replace(' ', 'T')
        : str;

    const parsed = new Date(normalized);

    return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function parseAmount(value) {
    if (
        value === undefined ||
        value === null ||
        value === '' ||
        typeof value === 'boolean'
    ) {
        return null;
    }

    const amount = Number(value);

    if (!Number.isFinite(amount) || amount <= 0) {
        return null;
    }

    if (!/^\d+(\.\d{1,2})?$/.test(String(value).trim())) {
        return null;
    }

    return String(value).trim();
}

module.exports = {
    parsePositiveInt,
    parseTransactionDate,
    parseAmount,
};