let allProducts = [];
let filteredProducts = [];
let currentPage = 1;
let pageSize = 10;
let sortOrder = { title: 'asc', price: 'asc' };
let productModal;

const apiURL = "https://api.escuelajs.co/api/v1/products";

// 1. Khi trang web load xong
document.addEventListener('DOMContentLoaded', () => {
    // Khởi tạo Modal của Bootstrap
    const modalEl = document.getElementById('productModal');
    if (modalEl) {
        productModal = new bootstrap.Modal(modalEl);
    }
    
    // Gọi API lấy dữ liệu
    fetchProducts();

    // Lắng nghe sự kiện tìm kiếm
    document.getElementById('searchInput').addEventListener('input', handleSearch);
});

// 2. Hàm lấy dữ liệu từ API
async function fetchProducts() {
    try {
        const response = await fetch(apiURL);
        const data = await response.json();
        allProducts = data;
        filteredProducts = [...allProducts];
        renderTable();
    } catch (error) {
        console.error("Error fetching data:", error);
        alert("Cannot load data from API!");
    }
}

// 3. Hàm xử lý ảnh (Dùng để sửa lỗi ảnh "trắng" hoặc link hỏng)
function getCleanImageUrl(item) {
    try {
        let url = "";
        if (item.images && item.images.length > 0) url = item.images[0];
        else if (item.category && item.category.image) url = item.category.image;

        if (typeof url === 'string') {
            url = url.replace(/[\[\]"]/g, ""); // Xóa [ ] "
        }

        if (!url || url.includes("placeimg.com") || !url.startsWith("http")) {
            return "https://placehold.co/100x100?text=No+Image";
        }
        return url;
    } catch (e) {
        return "https://placehold.co/100x100?text=Error";
    }
}

// 4. Hàm hiển thị bảng dữ liệu
function renderTable() {
    const tbody = document.getElementById('productTableBody');
    if (!tbody) return;
    tbody.innerHTML = '';

    const start = (currentPage - 1) * pageSize;
    const end = start + parseInt(pageSize);
    const paginatedItems = filteredProducts.slice(start, end);

    paginatedItems.forEach(item => {
        const imgUrl = getCleanImageUrl(item);
        const categoryName = item.category ? item.category.name : "N/A";

        const row = `
            <tr title="${item.description}">
                <td>${item.id}</td>
                <td class="fw-medium">${item.title}</td>
                <td class="text-success fw-bold">$${item.price}</td>
                <td><span class="badge bg-info text-dark">${categoryName}</span></td>
                <td>
                    <img src="${imgUrl}" class="product-img" onerror="this.src='https://placehold.co/50?text=Err'">
                </td>
                <td>
                    <button class="btn btn-sm btn-outline-primary" onclick="viewDetail(${item.id})">Detail / Edit</button>
                </td>
            </tr>
        `;
        tbody.innerHTML += row;
    });

    renderPagination();
}

// 5. Tìm kiếm
function handleSearch(e) {
    const text = e.target.value.toLowerCase();
    filteredProducts = allProducts.filter(p => p.title.toLowerCase().includes(text));
    currentPage = 1;
    renderTable();
}

// 6. Sắp xếp
function sortTable(column) {
    const order = sortOrder[column] === 'asc' ? 'desc' : 'asc';
    sortOrder[column] = order;

    filteredProducts.sort((a, b) => {
        let vA = a[column];
        let vB = b[column];
        if (column === 'price') { vA = parseFloat(vA); vB = parseFloat(vB); }
        if (vA < vB) return order === 'asc' ? -1 : 1;
        if (vA > vB) return order === 'asc' ? 1 : -1;
        return 0;
    });
    renderTable();
}

// 7. Phân trang
function renderPagination() {
    const totalPages = Math.ceil(filteredProducts.length / pageSize);
    const paginationEl = document.getElementById('pagination');
    let html = '';
    
    for (let i = 1; i <= totalPages; i++) {
        if (totalPages > 10 && (i > 3 && i < totalPages - 2)) {
            if (i === 4) html += `<li class="page-item disabled"><span class="page-link">...</span></li>`;
            continue;
        }
        html += `
            <li class="page-item ${i === currentPage ? 'active' : ''}">
                <a class="page-link" href="#" onclick="changePage(${i})">${i}</a>
            </li>`;
    }
    paginationEl.innerHTML = html;
}

function changePage(p) { currentPage = p; renderTable(); }
function changePageSize() { pageSize = document.getElementById('pageSize').value; currentPage = 1; renderTable(); }

// 8. Export CSV
function exportCSV() {
    const start = (currentPage - 1) * pageSize;
    const currentData = filteredProducts.slice(start, start + parseInt(pageSize));
    
    let csv = "ID,Title,Price,Category\n";
    currentData.forEach(p => {
        csv += `${p.id},"${p.title.replace(/"/g, '""')}",${p.price},"${p.category ? p.category.name : ''}"\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.setAttribute("download", "data.csv");
    link.click();
}

// 9. Modal Logic (Create / Edit)
function openCreateModal() {
    document.getElementById('productForm').reset();
    document.getElementById('prodId').value = "";
    document.getElementById('modalTitle').innerText = "Create New Product";
    productModal.show();
}

async function viewDetail(id) {
    try {
        const res = await fetch(`${apiURL}/${id}`);
        const p = await res.json();
        
        document.getElementById('modalTitle').innerText = "Edit Product";
        document.getElementById('prodId').value = p.id;
        document.getElementById('prodTitle').value = p.title;
        document.getElementById('prodPrice').value = p.price;
        document.getElementById('prodDesc').value = p.description;
        
        productModal.show();
    } catch (e) { alert("Error loading details!"); }
}

async function saveProduct() {
    const id = document.getElementById('prodId').value;
    const data = {
        title: document.getElementById('prodTitle').value,
        price: parseInt(document.getElementById('prodPrice').value),
        description: document.getElementById('prodDesc').value,
        categoryId: 1, // Bắt buộc cho API Platzi
        images: ["https://i.imgur.com/QkIa5tT.jpeg"] // Ảnh mẫu của bạn
    };

    const method = id ? 'PUT' : 'POST';
    const url = id ? `${apiURL}/${id}` : apiURL;

    try {
        const res = await fetch(url, {
            method: method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        if (res.ok) {
            alert("Success!");
            productModal.hide();
            fetchProducts();
        }
    } catch (e) { alert("Error saving product!"); }
}