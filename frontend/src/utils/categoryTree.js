
export function buildCategoryTree(rawList = []) {
    const items = Array.isArray(rawList) ? rawList : [];
    const map = new Map();

    // 1. Tạo node chuẩn cho từng danh mục
    for (const item of items) {
        if (!item || item.id == null) continue;
        map.set(Number(item.id), {
            ...item,
            id: Number(item.id),
            parentId: item.parentId != null ? Number(item.parentId) : null,
            children: [],
        });
    }

    // 2. Nếu backend trả sẵn mảng children lồng bên trong thì nạp thêm
    for (const item of items) {
        if (Array.isArray(item?.children)) {
            for (const child of item.children) {
                if (!child || child.id == null) continue;
                const childId = Number(child.id);
                const parentId =
                    child.parentId != null ? Number(child.parentId) : Number(item.id);
                if (!map.has(childId)) {
                    map.set(childId, {
                        ...child,
                        id: childId,
                        parentId,
                        children: [],
                    });
                } else if (map.get(childId).parentId == null) {
                    map.get(childId).parentId = parentId;
                }
            }
        }
    }

    // 3. Gắn con vào đúng cha
    const roots = [];
    for (const node of map.values()) {
        if (node.parentId && map.has(node.parentId)) {
            map.get(node.parentId).children.push(node);
        } else {
            roots.push(node);
        }
    }

    return roots;
}