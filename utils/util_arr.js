import "./util_str.js"

if (!Array.prototype.decodeUnicodeEscapes) {
    Object.defineProperty(Array.prototype, 'decodeUnicodeEscapes', {
        value: function () {
            const decodeItem = (item) => {
                if (typeof item === 'string') {
                    return item.decodeUnicodeEscapes();
                }
                if (Array.isArray(item)) {
                    return item.decodeUnicodeEscapes();
                }
                if (item !== null && typeof item === 'object') {
                    const decodedObj = {};
                    for (const key of Object.keys(item)) {
                        decodedObj[key] = decodeItem(item[key]);
                    }
                    return decodedObj;
                }
                return item;
            };
            return this.map(decodeItem);
        },
        enumerable: false, // 关键：避免被 for...in 遍历到
        configurable: true,
        writable: true
    });
}