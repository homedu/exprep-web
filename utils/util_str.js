import { expand, trimTail, caseVariants, extractGuids } from './utils.js';

if (!String.prototype.expand) {
    String.prototype.expand = function (...chars) {
        return expand(this.toString(), ...chars);
    };
}

if (!String.prototype.trimTail) {
    String.prototype.trimTail = function (...chars) {
        return trimTail(this.toString(), ...chars);
    };
}

if (!String.prototype.caseVariants) {
    String.prototype.caseVariants = function (...extra) {
        return caseVariants(this.toString(), ...extra);
    };
}

if (!String.prototype.part) {
    String.prototype.part = function (index, ...separators) {
        const str = this.toString();
        const seps = separators.length > 0 ? separators : ["/"];
        // 对每个分隔符进行正则特殊字符转义（例如 "." 需转义为 "\."），然后用 "|" 拼接
        const pattern = seps.map(sep => String(sep).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
        const regex = new RegExp(pattern);
        const parts = str.split(regex);
        return parts.at(index) ?? '';
    };
}

if (!String.prototype.mustEnd) {
    String.prototype.mustEnd = function (tail, ignoreCase = false) {
        const str = this.toString();
        if (ignoreCase) {
            return str.toLowerCase().endsWith(tail.toLowerCase()) ? str : str + tail;
        }
        return str.endsWith(tail) ? str : str + tail;
    };
}

if (!String.prototype.isValidGuid) {
    String.prototype.isValidGuid = function (part = 0) {
        if (part === 0) {
            const guidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
            return guidRegex.test(this.toString());
        } else if (part === 1) {
            const guidRegex = /^[0-9a-fA-F]{8}$/;
            return guidRegex.test(this.toString());
        } else if (part === 2 || part === 3 || part === 4) {
            const guidRegex = /^[0-9a-fA-F]{4}$/;
            return guidRegex.test(this.toString());
        } else if (part === 5) {
            const guidRegex = /^[0-9a-fA-F]{12}$/;
            return guidRegex.test(this.toString());
        }
        return false
    };
}

if (!String.prototype.extractGuids) {
    String.prototype.extractGuids = function () {
        return extractGuids(this.toString());
    }
}

if (!String.prototype.toLiteral) {
    String.prototype.toLiteral = function () {
        const str = this.toString();
        return str.replace(/[\r\n\t]/g, (match) => {
            if (match === '\n') return '\\n';
            if (match === '\r') return '\\r';
            if (match === '\t') return '\\t';
            return match;
        });
    }
}

if (!String.prototype.fromLiteral) {
    String.prototype.fromLiteral = function () {
        const str = this.toString();
        return str.replace(/\\([nrt])/g, (match, char) => {
            if (char === 'n') return '\n';
            if (char === 'r') return '\r';
            if (char === 't') return '\t';
            return match;
        });
    };
}

// if (!String.prototype.replaceNth) {
//     String.prototype.replaceNth = function (target, index, replacement) {
//         const str = this.toString();
//         let count = 0; // 计数器，记录当前是第几次匹配（从0开始）
//         const regex = new RegExp(target, 'g'); // 使用 RegExp 创建全局正则，动态匹配传入的字符
//         return str.replace(regex, (match) => {
//             if (count === index) {
//                 count++;
//                 return replacement; // 匹配到指定次数，换成新字符
//             }
//             count++;
//             return match; // 不是我们要的目标，原样返回不作修改
//         });
//     }
// }

if (!String.prototype.replaceNth) {
    String.prototype.replaceNth = function (target, index, replacement) {
        const str = this.toString();
        if (target === "" || index < 0) {
            return str;
        }
        let count = 0;
        let pos = 0;
        while (true) {
            const found = str.indexOf(target, pos);
            if (found === -1) {
                return str; // 出现次数不足，原样返回
            }
            if (count === index) {
                return str.slice(0, found) + replacement + str.slice(found + target.length);
            }
            count++;
            pos = found + target.length; // 跳过本次匹配，行为与 /g 一致（不重叠匹配）
        }
    };
}

// only for front-end
if (!String.prototype.isHTML) {
    String.prototype.isHTML = function () {
        const str = this.toString();
        const doc = document.createElement('div');
        doc.innerHTML = str;
        // 遍历子节点，判断是否存在 nodeType === 1 (即 Element 元素节点)
        const children = doc.childNodes;
        for (let i = 0; i < children.length; i++) {
            if (children[i].nodeType === 1) {
                return true;
            }
        }
        return false;
    }
}

if (!String.prototype.decodeUnicodeEscapes) {
    String.prototype.decodeUnicodeEscapes = function () {
        const str = this.toString();
        return str.replace(/\\+u([0-9a-fA-F]{4})/g, (_, hex) =>
            String.fromCharCode(parseInt(hex, 16))
        );
    }
}
