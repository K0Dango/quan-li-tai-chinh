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

module.exports = {
    parsePositiveInt,
};