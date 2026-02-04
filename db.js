let allProducts = [];
let filteredProducts = [];
let currentPage = 1;
let pageSize = 10;
let sortOrder = { title: 'asc', price: 'asc' };

const apiURL = "https://api.escuelajs.co/api/v1/products";

// Fetch dữ liệu ban đầu
async function fetchProducts() {
    try {
        const response = await fetch(apiURL);
        allProducts = await response.json();
        filteredProducts = [...allProducts];
        renderTable();
    } catch (error) {
        console.error("Error fetching data:", error);
    }
}

// Hàm render bảng
function renderTable() {
    const start = (currentPage - 1) * pageSize;
    const end = start + parseInt(pageSize);
    const paginatedItems = filteredProducts.slice(start, end);

    const tbody = document.getElementById('productTableBody');
    tbody.innerHTML = '';

    paginatedItems.forEach(item => {
        // Lấy ảnh đầu tiên trong mảng và làm sạch nó
        const imgUrl = cleanImageUrl(item.images[0]);

        const row = `
            <tr title="${item.description}">
                <td>${item.id}</td>
                <td>${item.title}</td>
                <td>$${item.price}</td>
                <td>${item.category.name}</td>
                <td>
                    <img src="${imgUrl}" 
                    alt="${item.title}"
                    class="product-img rounded border"
                    onerror="this.src='https://placehold.co/150?text=Not+Found'">
                </td>
                <td>
                    <button class="btn btn-sm btn-info text-white" onclick="viewDetail(${item.id})">Detail</button>
                </td>
            </tr>
        `;
        tbody.innerHTML += row;
    });
    renderPagination();
}

// Tìm kiếm (onChanged)
document.getElementById('searchInput').addEventListener('input', (e) => {
    const text = e.target.value.toLowerCase();
    filteredProducts = allProducts.filter(p => p.title.toLowerCase().includes(text));
    currentPage = 1;
    renderTable();
});

// Sắp xếp
function sortTable(column) {
    const order = sortOrder[column] === 'asc' ? 'desc' : 'asc';
    sortOrder[column] = order;
    
    filteredProducts.sort((a, b) => {
        if (a[column] < b[column]) return order === 'asc' ? -1 : 1;
        if (a[column] > b[column]) return order === 'asc' ? 1 : -1;
        return 0;
    });
    renderTable();
}

// Phân trang
function renderPagination() {
    const totalPages = Math.ceil(filteredProducts.length / pageSize);
    let paginationHTML = '';
    for (let i = 1; i <= totalPages; i++) {
        paginationHTML += `<li class="page-item ${i === currentPage ? 'active' : ''}">
            <a class="page-link" href="#" onclick="changePage(${i})">${i}</a>
        </li>`;
    }
    document.getElementById('pagination').innerHTML = paginationHTML;
}

function changePage(page) {
    currentPage = page;
    renderTable();
}

function changePageSize() {
    pageSize = document.getElementById('pageSize').value;
    currentPage = 1;
    renderTable();
}

// Export CSV
function exportCSV() {
    const start = (currentPage - 1) * pageSize;
    const end = start + parseInt(pageSize);
    const currentData = filteredProducts.slice(start, end);

    let csvContent = "data:text/csv;charset=utf-8,ID,Title,Price,Category\n";
    currentData.forEach(row => {
        csvContent += `${row.id},"${row.title}",${row.price},"${row.category.name}"\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "products.csv");
    document.body.appendChild(link);
    link.click();
}

// Hàm xử lý URL ảnh để tránh lỗi dữ liệu từ API
function cleanImageUrl(url) {
    if (!url) return 'https://placehold.co/150?text=No+Image';

    try {
        // 1. Xử lý trường hợp URL bị bọc trong ngoặc vuông và nháy kép dư thừa
        // Ví dụ: ["https://i.imgur.com/xyz.jpg"] -> https://i.imgur.com/xyz.jpg
        let cleaned = url.replace(/[\[\]"]/g, "");

        // 2. Xử lý trường hợp dịch vụ placeimg.com (đã chết)
        // Nếu link chứa 'placeimg.com', ta đổi sang placeholder khác
        if (cleaned.includes('placeimg.com')) {
            return `https://placehold.co/150?text=Broken+Link`;
        }

        // 3. Kiểm tra xem có phải link thật không
        if (!cleaned.startsWith('http')) {
            return 'https://placehold.co/150?text=Invalid+URL';
        }

        return cleaned;
    } catch (error) {
        return 'https://placehold.co/150?text=Error';
    }
}
fetchProducts();